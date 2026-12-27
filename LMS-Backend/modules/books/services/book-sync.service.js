const Book = require('../../../models/Book');
const BookImportJob = require('../../../models/BookImportJob');
const ActivityLog = require('../../../models/ActivityLog');
const {
  verifyRemoteUrl,
  verifyCopyrightCompliance,
  isEnglishOnlyCandidate
} = require('./book-validation.service');
const { runOpenAccessImport } = require('./book-import.service');

const LOCK_TTL_MS = 2 * 60 * 60 * 1000;

/**
 * Verifies all reading & download URLs and copyright metadata on a single Book.
 */
const verifySingleBookLinks = async (book) => {
  if (!book) return null;

  const updatedFormats = [];
  let validCount = 0;
  let invalidCount = 0;

  for (const fmt of book.formats || []) {
    const fObj = fmt.toObject ? fmt.toObject() : { ...fmt };
    const check = await verifyRemoteUrl(fObj.url, 7000);
    if (check.ok) {
      validCount++;
      updatedFormats.push({
        ...fObj,
        fileSize: check.contentLength || fObj.fileSize || 0,
        lastVerifiedAt: new Date()
      });
    } else {
      invalidCount++;
      updatedFormats.push({
        ...fObj,
        canRead: false,
        canDownload: false,
        lastVerifiedAt: new Date()
      });
    }
  }

  let readUrl = book.readUrl;
  if (readUrl) {
    const readCheck = await verifyRemoteUrl(readUrl, 7000);
    if (!readCheck.ok) {
      const fallbackFmt = updatedFormats.find((f) => f.canRead);
      readUrl = fallbackFmt ? fallbackFmt.url : '';
    }
  }

  const langCheck = isEnglishOnlyCandidate(book);
  const rights = verifyCopyrightCompliance({
    ...book.toObject(),
    formats: updatedFormats,
    readUrl,
    copyright: book.accessType === 'PUBLIC_DOMAIN' ? false : undefined
  });

  const hasReadable = updatedFormats.some((f) => f.canRead) || Boolean(readUrl);
  const hasDownloadable = updatedFormats.some((f) => f.canDownload);

  book.formats = updatedFormats;
  book.readUrl = readUrl;
  book.accessType = rights.accessType;
  book.copyrightStatus = rights.copyrightStatus;
  book.permittedTerritories = rights.permittedTerritories;
  book.rightsVerifiedAt = new Date();
  book.isFree = rights.isFree;
  book.isReadable = langCheck.ok && rights.isReadable && hasReadable;
  book.isDownloadable = langCheck.ok && rights.isDownloadable && hasDownloadable;
  if (!langCheck.ok) {
    book.isPublished = false;
    book.importStatus = langCheck.ambiguous ? 'needs_review' : 'unavailable';
  } else {
    book.importStatus = book.isReadable ? 'verified' : 'unavailable';
  }
  book.lastSyncedAt = new Date();
  await book.save();

  return {
    bookId: book.bookId,
    title: book.title,
    validLinks: validCount,
    invalidLinks: invalidCount,
    importStatus: book.importStatus
  };
};

/**
 * Verifies a batch of catalog books ordered by oldest lastSyncedAt.
 */
const verifyCatalogLinksBatch = async (limit = 40) => {
  const books = await Book.find({ isReadable: true })
    .sort({ lastSyncedAt: 1 })
    .limit(limit);

  let verified = 0;
  let invalid = 0;
  const concurrency = 4;

  for (let i = 0; i < books.length; i += concurrency) {
    const chunk = books.slice(i, i + concurrency);
    const results = await Promise.all(
      chunk.map((b) => verifySingleBookLinks(b).catch(() => null))
    );
    for (const r of results) {
      if (!r) continue;
      verified++;
      invalid += r.invalidLinks;
    }
  }

  return { checkedBooks: verified, invalidLinksFound: invalid };
};

/**
 * Executes a full synchronization cycle with distributed MongoDB lock protection
 * so multiple server instances cannot run concurrent sync jobs.
 */
const runSynchronization = async ({ initiatedBy = null, initiatedByName = 'Scheduler' } = {}) => {
  const staleCutoff = new Date(Date.now() - LOCK_TTL_MS);
  const activeSync = await BookImportJob.findOne({
    importType: 'sync',
    status: 'in_progress',
    startedAt: { $gte: staleCutoff }
  });

  if (activeSync) {
    return {
      skipped: true,
      reason: `Sync job ${activeSync.jobId} is already running.`,
      jobId: activeSync.jobId
    };
  }

  const jobId = `SYNC-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const job = await BookImportJob.create({
    jobId,
    query: 'Scheduled Multi-Source Sync',
    importType: 'sync',
    status: 'in_progress',
    totalRequested: 50,
    currentStage: 'Verifying existing links...',
    initiatedBy,
    initiatedByName,
    startedAt: new Date()
  });

  try {
    const linkStats = await verifyCatalogLinksBatch(30);
    job.invalidUrlCount = linkStats.invalidLinksFound;
    job.currentStage = 'Discovering newly available open-access books...';
    await job.save();

    const importStats = await runOpenAccessImport({
      target: 50,
      selectedProviders: ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive'],
      category: 'all',
      countNewOnly: true,
      job
    });

    job.status = 'completed';
    job.currentStage = 'Synchronization completed';
    job.completedAt = new Date();
    await job.save();

    await ActivityLog.create({
      user: initiatedBy,
      userName: initiatedByName,
      userRole: 'admin',
      action: 'CATALOG_SYNC_COMPLETED',
      details: `Sync ${jobId}: inserted ${importStats.inserted}, updated ${importStats.updated}, checked ${linkStats.checkedBooks} books, invalid links ${linkStats.invalidLinksFound}.`
    });

    return { skipped: false, jobId, linkStats, importStats };
  } catch (err) {
    job.status = 'failed';
    job.currentStage = 'Failed';
    job.completedAt = new Date();
    job.errorLogs.push({ provider: 'sync', bookTitle: 'Sync Cycle', error: err.message });
    await job.save();
    throw err;
  }
};

module.exports = {
  verifySingleBookLinks,
  verifyCatalogLinksBatch,
  runSynchronization
};
