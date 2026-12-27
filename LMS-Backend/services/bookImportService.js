const Book = require('../models/Book');
const Counter = require('../models/Counter');
const BookImportJob = require('../models/BookImportJob');
const ActivityLog = require('../models/ActivityLog');
const { searchOpenLibrary, getOpenLibraryBookByIsbn } = require('./openLibraryService');
const {
  normalizeIsbn,
  matchesWithoutIsbn,
  mergeBookMetadata
} = require('../utils/isbnDeduplication');

/**
 * Searches Open Library,
 * deduplicates books in the batch, and returns unified results.
 */
const fetchAndMergeExternalBooks = async (query, limit = 20, page = 1) => {
  const fetchLimit = Math.min(Math.max(limit, 1), 50);

  let olBooks = [];
  try {
    const olResult = await searchOpenLibrary(query, fetchLimit, page);
    olBooks = olResult && olResult.books ? olResult.books : [];
  } catch (err) {
    console.warn('[OpenLibraryService] Open Library search failed:', err.message);
  }

  // Deduplicate and merge any duplicates within the incoming batch
  const mergedBatch = [];
  const isbnIndex = new Map(); // isbn -> item in mergedBatch
  const titleAuthorList = []; // items without isbn

  const processCandidate = (candidate) => {
    if (!candidate || !candidate.title) return;

    const { isbn10, isbn13, primaryIsbn } = normalizeIsbn(candidate.isbn || candidate.isbn13 || candidate.isbn10);
    const lookupIsbn = isbn13 || isbn10 || primaryIsbn;

    if (lookupIsbn) {
      if (isbnIndex.has(lookupIsbn)) {
        // Merge complementary fields into existing candidate
        const existing = isbnIndex.get(lookupIsbn);
        const { updates } = mergeBookMetadata(existing, candidate);
        Object.assign(existing, updates);
        return;
      }
    } else {
      // Check title + author match
      const matched = titleAuthorList.find(b => matchesWithoutIsbn(b, candidate));
      if (matched) {
        const { updates } = mergeBookMetadata(matched, candidate);
        Object.assign(matched, updates);
        return;
      }
    }

    // New unique candidate in batch
    mergedBatch.push(candidate);
    if (lookupIsbn) {
      if (isbn13) isbnIndex.set(isbn13, candidate);
      if (isbn10) isbnIndex.set(isbn10, candidate);
      if (primaryIsbn) isbnIndex.set(primaryIsbn, candidate);
    } else {
      titleAuthorList.push(candidate);
    }
  };

  olBooks.forEach(processCandidate);

  return {
    mergedBooks: mergedBatch,
    openLibraryCount: olBooks.length
  };
};

/**
 * Persists a normalized book into MongoDB Atlas.
 * Applies multi-stage deduplication:
 * 1. Checks matching ISBN-13, ISBN-10, or primary ISBN
 * 2. Checks matching Google Books Volume ID or Open Library Work/Edition IDs
 * 3. Fallback: conservative title + author matching for books without ISBN
 * 
 * Never overwrites physical inventory (totalCopies, availableCopies, borrowedCopies)
 */
const upsertBookRecord = async (bookData, options = {}) => {
  const { totalCopies = 0, shelfLocation = 'Shelf A-1' } = options;

  const { isbn10, isbn13, primaryIsbn } = normalizeIsbn(bookData.isbn || bookData.isbn13 || bookData.isbn10);
  const targetIsbn = isbn13 || isbn10 || primaryIsbn;

  let existingBook = null;

  // 1. Match by ISBN
  if (targetIsbn) {
    const isbnConditions = [];
    if (isbn13) isbnConditions.push({ isbn13 }, { isbn: isbn13 });
    if (isbn10) isbnConditions.push({ isbn10 }, { isbn: isbn10 });
    if (primaryIsbn) isbnConditions.push({ isbn: primaryIsbn });

    existingBook = await Book.findOne({ $or: isbnConditions });
  }

  // 2. Match by External Provider IDs
  if (!existingBook) {
    const idConditions = [];
    if (bookData.googleBooksVolumeIds && bookData.googleBooksVolumeIds.length > 0) {
      idConditions.push({ googleBooksVolumeIds: { $in: bookData.googleBooksVolumeIds } });
    }
    if (bookData.openLibraryWorkId) {
      idConditions.push({ openLibraryWorkId: bookData.openLibraryWorkId });
    }
    if (bookData.openLibraryEditionIds && bookData.openLibraryEditionIds.length > 0) {
      idConditions.push({ openLibraryEditionIds: { $in: bookData.openLibraryEditionIds } });
    }

    if (idConditions.length > 0) {
      existingBook = await Book.findOne({ $or: idConditions });
    }
  }

  // 3. Match by normalized title and author (for books with no ISBN)
  if (!existingBook && !targetIsbn) {
    const candidates = await Book.find({
      title: new RegExp(`^${bookData.title.trim()}$`, 'i')
    });
    existingBook = candidates.find(c => matchesWithoutIsbn(c, bookData));
  }

  // Case A: Book exists -> Merge metadata without touching inventory
  if (existingBook) {
    const { updates, modified } = mergeBookMetadata(existingBook, bookData);

    if (modified) {
      await Book.findByIdAndUpdate(existingBook._id, { $set: updates });
      return { status: 'updated', book: existingBook };
    }
    return { status: 'skipped', book: existingBook };
  }

  // Case B: Brand new book -> Concurrency-safe ID generation & insert
  const bookId = await Counter.getNextSequence('bookId', 'LIB-BK', 4);
  const initialCopies = parseInt(totalCopies, 10) || 0;

  const newBookDoc = {
    bookId,
    title: bookData.title,
    subtitle: bookData.subtitle || '',
    author: bookData.author || (bookData.authors && bookData.authors.join(', ')) || 'Unknown Author',
    authors: bookData.authors || [bookData.author || 'Unknown Author'],
    isbn10: isbn10 || '',
    isbn13: isbn13 || '',
    isbn: targetIsbn || '',
    publisher: bookData.publisher || '',
    publishedDate: bookData.publishedDate || '',
    categoryName: bookData.categoryName || (bookData.categories && bookData.categories[0]) || 'General',
    categories: bookData.categories || ['General'],
    language: bookData.language || 'en',
    numberOfPages: bookData.numberOfPages || bookData.pageCount || 0,
    pageCount: bookData.pageCount || bookData.numberOfPages || 0,
    description: bookData.description || '',
    coverImage: bookData.coverImage || '',
    thumbnailImage: bookData.thumbnailImage || bookData.coverImage || '',
    openLibraryWorkId: bookData.openLibraryWorkId || '',
    openLibraryEditionIds: bookData.openLibraryEditionIds || [],
    googleBooksVolumeIds: bookData.googleBooksVolumeIds || [],
    sourceProviders: bookData.sourceProviders || [bookData.source || 'manual'],
    externalLinks: bookData.externalLinks || {
      preview: bookData.previewLink || '',
      purchase: bookData.buyLink || bookData.externalPurchaseLink || '',
      info: ''
    },
    totalCopies: initialCopies,
    availableCopies: initialCopies,
    borrowedCopies: 0,
    shelfLocation: shelfLocation || 'Shelf A-1',
    bookStatus: initialCopies > 0 ? 'Available' : 'Out of Stock',
    averageRating: bookData.averageRating || 0,
    externalDataSource: bookData.source || 'dual_api',
    externalBookId: bookData.externalId || '',
    lastSyncedAt: new Date()
  };

  try {
    const createdBook = await Book.create(newBookDoc);
    return { status: 'inserted', book: createdBook };
  } catch (err) {
    // If a duplicate key race condition happened on unique index during concurrent imports
    if (err.code === 11000) {
      // Re-fetch existing and merge
      const matched = await Book.findOne({
        $or: [
          ...(isbn13 ? [{ isbn13 }] : []),
          ...(isbn10 ? [{ isbn10 }] : [])
        ]
      });
      if (matched) {
        const { updates } = mergeBookMetadata(matched, bookData);
        await Book.findByIdAndUpdate(matched._id, { $set: updates });
        return { status: 'updated', book: matched };
      }
      return { status: 'skipped', book: null };
    }
    throw err;
  }
};

/**
 * Execute an import job in the background with controlled batches
 */
const runImportJob = async (jobId) => {
  const job = await BookImportJob.findOne({ jobId });
  if (!job) return;

  job.status = 'in_progress';
  await job.save();

  try {
    const limit = job.totalRequested || 20;
    const batchSize = Math.min(limit, 40);
    const pagesNeeded = Math.ceil(limit / batchSize);

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;

    for (let page = 1; page <= pagesNeeded; page++) {
      // Check cancellation signal
      const currentStatus = await BookImportJob.findOne({ jobId }).select('cancelled');
      if (currentStatus && currentStatus.cancelled) {
        job.status = 'cancelled';
        job.completedAt = new Date();
        await job.save();
        console.log(`[Import Job ${jobId}] Cancelled by administrator.`);
        return;
      }

      const { mergedBooks } = await fetchAndMergeExternalBooks(job.query, batchSize, page);

      for (const candidate of mergedBooks) {
        if (inserted + updated + skipped >= limit) break;

        try {
          const result = await upsertBookRecord(candidate, { totalCopies: 0 });
          if (result.status === 'inserted') inserted++;
          else if (result.status === 'updated') updated++;
          else skipped++;
        } catch (itemErr) {
          failed++;
          job.errorLogs.push({
            bookTitle: candidate.title || 'Unknown',
            error: itemErr.message
          });
        }
      }

      // Update progress after each batch
      job.insertedCount = inserted;
      job.updatedCount = updated;
      job.skippedCount = skipped;
      job.failedCount = failed;
      job.totalFetched = inserted + updated + skipped + failed;
      await job.save();

      // Respect provider rate limits between pages
      if (page < pagesNeeded) {
        await new Promise(r => setTimeout(r, 600));
      }
    }

    job.status = 'completed';
    job.completedAt = new Date();
    await job.save();

    await ActivityLog.create({
      user: job.initiatedBy,
      userName: job.initiatedByName,
      userRole: 'admin',
      action: 'BULK_IMPORT_COMPLETED',
      details: `Imported ${inserted} new books, updated ${updated}, skipped ${skipped} for query "${job.query}".`
    });

    console.log(`[Import Job ${jobId}] Finished. Inserted: ${inserted}, Updated: ${updated}, Skipped: ${skipped}, Failed: ${failed}`);
  } catch (err) {
    job.status = 'failed';
    job.errorLogs.push({ bookTitle: 'Job Engine', error: err.message });
    job.completedAt = new Date();
    await job.save();
    console.error(`[Import Job ${jobId}] Fatal failure:`, err.message);
  }
};

module.exports = {
  fetchAndMergeExternalBooks,
  upsertBookRecord,
  runImportJob
};
