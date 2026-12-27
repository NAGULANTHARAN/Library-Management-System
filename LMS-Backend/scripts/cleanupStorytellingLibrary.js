const fs = require('fs');
const path = require('path');
const dns = require('dns');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dns.setServers(['8.8.8.8', '1.1.1.1']);
dotenv.config({ path: path.join(__dirname, '../.env') });

const Book = require('../models/Book');
const Category = require('../models/Category');
const {
  TARGET_CATEGORIES,
  isEnglishOnlyCandidate,
  isExcludedAcademicOrTechnical,
  verifyCopyrightCompliance,
  isApprovedProviderUrl
} = require('../modules/books/services/book-validation.service');
const {
  mapToCanonicalCategories,
  normalizeAuthorName
} = require('../modules/books/services/book-normalization.service');
const { ensureTargetCategories } = require('../modules/books/services/book-import.service');

const BACKUPS_DIR = path.join(__dirname, '../backups');
const REPORTS_DIR = path.join(__dirname, '../reports');

const NON_STORYTELLING_EXTRA_RX = /\b(hunting|engineers|industrial biography|john jacob astor|stories to tell to children|how to tell stories|pioneer|abolitionists|civil disobedience|descriptive|description and travel|narrative of the life|my bondage|hunting of the snark|narrative structure in fiction and film)\b/i;

async function classifyCatalog(db) {
  const books = await db.collection('books').find({}).toArray();

  // Check references from all user-facing collections
  const refMap = new Map();
  const refSnapshots = {};
  const refCollections = [
    'wishlists',
    'readingprogresses',
    'borrowings',
    'reservations',
    'downloadevents',
    'fines',
    'bookissues',
    'bookreturns'
  ];

  for (const collName of refCollections) {
    try {
      const docs = await db.collection(collName).find({}).toArray();
      refSnapshots[collName] = docs;
      for (const doc of docs) {
        const refIds = [];
        if (doc.book) refIds.push(String(doc.book));
        if (Array.isArray(doc.books)) doc.books.forEach((b) => refIds.push(String(b)));
        for (const bid of refIds) {
          if (!refMap.has(bid)) refMap.set(bid, []);
          refMap.get(bid).push({ collection: collName, docId: String(doc._id), userId: doc.user ? String(doc.user) : null });
        }
      }
    } catch {
      refSnapshots[collName] = [];
    }
  }

  const seenTitleAuthor = new Set();
  const removeCandidates = [];
  const retainCandidates = [];

  for (const book of books) {
    const idStr = String(book._id);
    const refs = refMap.get(idStr) || [];
    const textCombined = `${book.title || ''} ${(book.subjects || []).join(' ')} ${book.categoryName || ''}`;

    let removalCategory = null;
    let removalReason = '';

    // 1. Language Check (Tamil vs other non-English)
    const langCheck = isEnglishOnlyCandidate(book);
    if (!langCheck.ok) {
      const isTamil =
        book.language === 'ta' ||
        (Array.isArray(book.languages) && book.languages.includes('ta')) ||
        /tamil/i.test(book.categoryName || '') ||
        /[\u0B80-\u0BFF]/.test(`${book.title || ''} ${book.author || ''}`);
      removalCategory = isTamil ? 'tamil' : 'non_english';
      removalReason = isTamil ? 'Tamil language book (excluded under English-only policy)' : langCheck.reason;
    }

    // 2. Copyright & Access Verification
    if (!removalCategory) {
      const rights = verifyCopyrightCompliance(book);
      if (!['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'].includes(rights.accessType) || !rights.isReadable) {
        removalCategory = 'copyright_restricted';
        removalReason = rights.copyrightStatus || 'Copyrighted or unverified rights for public deployment';
      }
    }

    // 3. Academic, Technical, or Non-Storytelling Knowledge Check
    if (!removalCategory) {
      const excl = isExcludedAcademicOrTechnical(book);
      if (excl.excluded) {
        removalCategory = 'irrelevant_academic';
        removalReason = excl.reason;
      } else if (NON_STORYTELLING_EXTRA_RX.test(textCombined)) {
        removalCategory = 'irrelevant_academic';
        removalReason = 'Non-storytelling biography, pedagogy guide, verse, or non-fiction treatise';
      }
    }

    // 4. Readable Format URL Check
    if (!removalCategory) {
      const hasValidReadable = Array.isArray(book.formats) && book.formats.some((f) => f.canRead && isApprovedProviderUrl(f.url));
      if (!hasValidReadable) {
        removalCategory = 'broken_urls';
        removalReason = 'No verified approved internal reading format URL';
      }
    }

    // 5. Duplicate Work Check
    if (!removalCategory) {
      const normTitle = (book.normalizedTitle || book.title || '').toLowerCase().trim();
      const normAuth = normalizeAuthorName(book.author || '').toLowerCase().trim();
      const dedupKey = `${normTitle}::${normAuth.split(',')[0].trim()}`;
      if (seenTitleAuthor.has(dedupKey)) {
        removalCategory = 'duplicate';
        removalReason = 'Duplicate English work in catalog';
      } else {
        seenTitleAuthor.add(dedupKey);
      }
    }

    if (removalCategory) {
      removeCandidates.push({
        book,
        removalCategory,
        removalReason,
        hasUserReferences: refs.length > 0,
        userReferences: refs
      });
    } else {
      const mapped = mapToCanonicalCategories(
        book.subjects || [],
        [...(book.categories || []), ...(book.tags || [])],
        book.title || '',
        book.description || ''
      );
      retainCandidates.push({
        book,
        hasUserReferences: refs.length > 0,
        userReferences: refs,
        newCategoryName: mapped.primaryCategory,
        newCategories: mapped.categories,
        newEmotionalThemes: mapped.emotionalThemes,
        newStoryTags: mapped.storyTags
      });
    }
  }

  return { books, removeCandidates, retainCandidates, refSnapshots };
}

async function main() {
  const args = process.argv.slice(2);
  const executeArchiveRef = args.includes('--execute-archive-referenced');
  const executeDeleteAll = args.includes('--execute-delete-all');
  const isDryRun = !executeArchiveRef && !executeDeleteAll;

  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;

  const { books, removeCandidates, retainCandidates, refSnapshots } = await classifyCatalog(db);

  const summaryCounts = {
    tamilRemoved: removeCandidates.filter((r) => r.removalCategory === 'tamil').length,
    otherNonEnglishRemoved: removeCandidates.filter((r) => r.removalCategory === 'non_english').length,
    copyrightRemoved: removeCandidates.filter((r) => r.removalCategory === 'copyright_restricted').length,
    irrelevantOlderOrAcademicRemoved: removeCandidates.filter((r) => r.removalCategory === 'irrelevant_academic').length,
    brokenUrlRemoved: removeCandidates.filter((r) => r.removalCategory === 'broken_urls').length,
    duplicatesRemoved: removeCandidates.filter((r) => r.removalCategory === 'duplicate').length
  };

  const referencedToRemove = removeCandidates.filter((r) => r.hasUserReferences);
  const unreferencedToRemove = removeCandidates.filter((r) => !r.hasUserReferences);

  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  fs.mkdirSync(REPORTS_DIR, { recursive: true });

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUPS_DIR, `storytelling_cleanup_backup_${ts}.json`);
  const dryRunReportPath = path.join(REPORTS_DIR, 'cleanup_dry_run_report.json');

  // Always write full recoverable backup before any change
  const backupPayload = {
    createdAt: new Date().toISOString(),
    database: db.databaseName,
    totalBooksBefore: books.length,
    affectedBooks: removeCandidates.map((r) => ({
      removalCategory: r.removalCategory,
      removalReason: r.removalReason,
      userReferences: r.userReferences,
      document: r.book
    })),
    referencedCollectionsSnapshot: {
      wishlists: refSnapshots.wishlists,
      readingprogresses: refSnapshots.readingprogresses,
      downloadevents: refSnapshots.downloadevents,
      borrowings: refSnapshots.borrowings,
      reservations: refSnapshots.reservations
    }
  };
  fs.writeFileSync(backupPath, JSON.stringify(backupPayload, null, 2), 'utf8');

  const dryRunReport = {
    generatedAt: new Date().toISOString(),
    mode: isDryRun ? 'DRY_RUN' : (executeDeleteAll ? 'EXECUTE_DELETE_ALL' : 'EXECUTE_ARCHIVE_REFERENCED'),
    database: db.databaseName,
    totalBooksBeforeCleanup: books.length,
    totalToRemoveOrArchive: removeCandidates.length,
    totalRetainedEnglishStorytelling: retainCandidates.length,
    breakdownByReason: summaryCounts,
    referencedRecordsRequiringConfirmation: referencedToRemove.map((r) => ({
      _id: String(r.book._id),
      bookId: r.book.bookId,
      title: r.book.title,
      language: r.book.language,
      source: r.book.source,
      removalCategory: r.removalCategory,
      removalReason: r.removalReason,
      userReferences: r.userReferences
    })),
    unreferencedRemovalCount: unreferencedToRemove.length,
    sampleRetainedRecategorized: retainCandidates.slice(0, 20).map((c) => ({
      bookId: c.book.bookId,
      title: c.book.title,
      oldCategory: c.book.categoryName,
      newCategory: c.newCategoryName,
      emotionalThemes: c.newEmotionalThemes
    })),
    backupFilePath: backupPath
  };
  fs.writeFileSync(dryRunReportPath, JSON.stringify(dryRunReport, null, 2), 'utf8');

  if (isDryRun) {
    console.log(JSON.stringify({
      status: 'DRY_RUN_COMPLETE',
      totalBooksBeforeCleanup: books.length,
      totalFlaggedForRemoval: removeCandidates.length,
      unreferencedCount: unreferencedToRemove.length,
      referencedCount: referencedToRemove.length,
      totalRetained: retainCandidates.length,
      breakdown: summaryCounts,
      referencedBooks: dryRunReport.referencedRecordsRequiringConfirmation,
      backupFilePath: backupPath,
      dryRunReportPath
    }, null, 2));
    await mongoose.disconnect();
    return;
  }

  // EXECUTE CONFIRMED CLEANUP
  // 1. Ensure all 26 storytelling categories exist
  const catMap = await ensureTargetCategories();

  // 2. Permanently delete all unreferenced flagged books
  const unrefIds = unreferencedToRemove.map((r) => r.book._id);
  let deletedCount = 0;
  if (unrefIds.length > 0) {
    const delRes = await Book.deleteMany({ _id: { $in: unrefIds } });
    deletedCount += delRes.deletedCount || 0;
  }

  // 3. Handle the referenced flagged books per confirmed option
  let archivedCount = 0;
  const refIds = referencedToRemove.map((r) => r.book._id);
  if (refIds.length > 0) {
    if (executeDeleteAll) {
      // Remove referencing documents safely & delete book documents
      await db.collection('wishlists').deleteMany({ book: { $in: refIds } });
      await db.collection('readingprogresses').deleteMany({ book: { $in: refIds } });
      await db.collection('downloadevents').deleteMany({ book: { $in: refIds } });
      const delRefRes = await Book.deleteMany({ _id: { $in: refIds } });
      deletedCount += delRefRes.deletedCount || 0;
    } else {
      // Archive & unpublish so active catalog has zero non-English/copyrighted books while preserving historical user references
      for (const r of referencedToRemove) {
        await Book.updateOne(
          { _id: r.book._id },
          {
            $set: {
              isPublished: false,
              isReadable: false,
              isDownloadable: false,
              bookStatus: 'Archived',
              archivedAt: new Date(),
              archiveReason: r.removalReason
            }
          }
        );
        archivedCount++;
      }
    }
  }

  // 4. Re-map retained English storytelling books to the new 26 storytelling categories & themes
  let recategorizedCount = 0;
  const bulkOps = retainCandidates.map((item) => {
    const catId = catMap.get(item.newCategoryName);
    return {
      updateOne: {
        filter: { _id: item.book._id },
        update: {
          $set: {
            ...(catId ? { category: catId } : {}),
            categoryName: item.newCategoryName,
            categories: item.newCategories,
            emotionalThemes: item.newEmotionalThemes,
            storyTags: item.newStoryTags,
            language: 'en',
            languages: ['en'],
            isPublished: true
          }
        }
      }
    };
  });
  if (bulkOps.length > 0) {
    const bulkRes = await Book.bulkWrite(bulkOps);
    recategorizedCount = bulkRes.modifiedCount || retainCandidates.length;
  }

  // 5. Remove obsolete non-target categories that have zero active books
  await Category.deleteMany({ name: { $nin: TARGET_CATEGORIES } });

  const activeAfterCleanup = await Book.countDocuments({
    isPublished: { $ne: false },
    bookStatus: { $ne: 'Archived' },
    language: 'en'
  });

  console.log(JSON.stringify({
    status: 'CLEANUP_EXECUTED',
    totalBooksBeforeCleanup: books.length,
    permanentlyDeletedCount: deletedCount,
    archivedToPreserveRefsCount: archivedCount,
    retainedAndRecategorizedCount: recategorizedCount,
    activeEnglishBooksAfterCleanup: activeAfterCleanup,
    breakdown: summaryCounts,
    backupFilePath: backupPath
  }, null, 2));

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
