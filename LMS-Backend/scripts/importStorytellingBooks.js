const fs = require('fs');
const path = require('path');
const dns = require('dns');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dns.setServers(['8.8.8.8', '1.1.1.1']);
dotenv.config({ path: path.join(__dirname, '../.env') });

const Book = require('../models/Book');
const BookImportJob = require('../models/BookImportJob');
const Category = require('../models/Category');
const { runOpenAccessImport, clearCategoryMapCache } = require('../modules/books/services/book-import.service');

const REPORTS_DIR = path.join(__dirname, '../reports');

const csvEscape = (val) => {
  const s = String(val ?? '').replace(/\r?\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
};

async function main() {
  const args = process.argv.slice(2);
  const targetArg = args.find((a) => a.startsWith('--target='));
  const desiredActiveArg = args.find((a) => a.startsWith('--desired-active='));

  await mongoose.connect(process.env.MONGODB_URI);
  clearCategoryMapCache();

  const totalBeforeImport = await Book.countDocuments({
    isPublished: { $ne: false },
    bookStatus: { $ne: 'Archived' },
    language: 'en'
  });

  const target = desiredActiveArg
    ? Math.max(10, parseInt(desiredActiveArg.split('=')[1], 10) - totalBeforeImport)
    : (targetArg ? parseInt(targetArg.split('=')[1], 10) : 500);

  const jobId = `STORY-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const job = await BookImportJob.create({
    jobId,
    query: 'English Storytelling Library Expansion (500+ target)',
    importType: 'bulk',
    providers: ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
    category: 'all',
    language: 'en',
    totalRequested: target,
    status: 'in_progress',
    currentStage: 'Starting English storytelling import',
    initiatedByName: 'Storytelling Import CLI'
  });

  const stats = await runOpenAccessImport({
    target,
    selectedProviders: ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
    category: 'all',
    countNewOnly: true,
    job
  });

  job.status = 'completed';
  job.completedAt = new Date();
  job.currentStage = 'Completed';
  await job.save();

  // Gather verified database statistics after import
  const activeFilter = { isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en' };
  const [
    totalActiveAfter,
    totalDocsInCollection,
    archivedCount,
    byCategory,
    bySource,
    pdfCount,
    epubCount,
    txtCount,
    htmlCount,
    readableCount,
    downloadableCount,
    totalCategories,
    importedOrActiveBooks
  ] = await Promise.all([
    Book.countDocuments(activeFilter),
    Book.countDocuments(),
    Book.countDocuments({ $or: [{ bookStatus: 'Archived' }, { isPublished: false }] }),
    Book.aggregate([
      { $match: activeFilter },
      { $group: { _id: '$categoryName', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Book.aggregate([
      { $match: activeFilter },
      { $group: { _id: '$source', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Book.countDocuments({ ...activeFilter, 'formats.type': 'pdf', 'formats.canRead': true }),
    Book.countDocuments({ ...activeFilter, 'formats.type': 'epub', 'formats.canRead': true }),
    Book.countDocuments({ ...activeFilter, 'formats.type': 'txt', 'formats.canRead': true }),
    Book.countDocuments({ ...activeFilter, 'formats.type': 'html', 'formats.canRead': true }),
    Book.countDocuments({ ...activeFilter, isReadable: true }),
    Book.countDocuments({ ...activeFilter, isDownloadable: true }),
    Category.countDocuments(),
    Book.find(activeFilter)
      .sort({ createdAt: -1 })
      .select('bookId title author categoryName emotionalThemes language source sourceUrl readUrl formats accessType copyrightStatus createdAt')
      .lean()
  ]);

  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const jsonReportPath = path.join(REPORTS_DIR, 'english_storytelling_books_report.json');
  const csvReportPath = path.join(REPORTS_DIR, 'english_storytelling_books_report.csv');

  const catalogRows = importedOrActiveBooks.map((b) => ({
    bookId: b.bookId,
    title: b.title,
    author: b.author,
    category: b.categoryName,
    emotionalThemes: b.emotionalThemes || [],
    language: b.language,
    source: b.source,
    sourceUrl: b.sourceUrl || '',
    readUrl: b.readUrl || '',
    formats: (b.formats || []).filter((f) => f.canRead).map((f) => f.type),
    accessType: b.accessType,
    copyrightStatus: b.copyrightStatus
  }));

  fs.writeFileSync(
    jsonReportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        jobId,
        databaseName: mongoose.connection.db.databaseName,
        totalActiveBeforeImport: totalBeforeImport,
        newlyInserted: stats.inserted,
        updatedExisting: stats.updated,
        duplicatesSkipped: stats.duplicate,
        filteredOut: stats.filteredOutCount,
        invalidUrls: stats.invalidUrlCount,
        failed: stats.failed,
        totalActiveAfterImport: totalActiveAfter,
        totalDocumentsInBooksCollection: totalDocsInCollection,
        archivedOrUnpublishedCount: archivedCount,
        readableBooks: readableCount,
        downloadableBooks: downloadableCount,
        formatCompatibility: { pdf: pdfCount, epub: epubCount, txt: txtCount, html: htmlCount },
        totalCategories,
        byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
        bySource: bySource.map((s) => ({ source: s._id, count: s.count })),
        errorSamples: stats.errors.slice(0, 20),
        books: catalogRows
      },
      null,
      2
    ),
    'utf8'
  );

  const csvHeader = [
    'Book ID',
    'Title',
    'Author',
    'Category',
    'Language',
    'Source',
    'Source URL',
    'Verified Reading URL',
    'Available Formats',
    'Access Type',
    'Copyright Status'
  ].join(',');

  const csvLines = catalogRows.map((b) =>
    [
      csvEscape(b.bookId),
      csvEscape(b.title),
      csvEscape(b.author),
      csvEscape(b.category),
      csvEscape(b.language),
      csvEscape(b.source),
      csvEscape(b.sourceUrl),
      csvEscape(b.readUrl),
      csvEscape(b.formats.join('|')),
      csvEscape(b.accessType),
      csvEscape(b.copyrightStatus)
    ].join(',')
  );
  fs.writeFileSync(csvReportPath, [csvHeader, ...csvLines].join('\n'), 'utf8');

  console.log(
    JSON.stringify(
      {
        status: 'IMPORT_COMPLETE',
        jobId,
        databaseName: mongoose.connection.db.databaseName,
        totalActiveBeforeImport: totalBeforeImport,
        newlyInserted: stats.inserted,
        updatedExisting: stats.updated,
        duplicatesSkipped: stats.duplicate,
        filteredOut: stats.filteredOutCount,
        failed: stats.failed,
        totalActiveAfterImport: totalActiveAfter,
        readableBooks: readableCount,
        downloadableBooks: downloadableCount,
        formatCompatibility: { pdf: pdfCount, epub: epubCount, txt: txtCount, html: htmlCount },
        byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
        bySource: bySource.map((s) => ({ source: s._id, count: s.count })),
        jsonReportPath,
        csvReportPath
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
