const Book = require('../models/Book');
const Category = require('../models/Category');
const BookImportJob = require('../models/BookImportJob');
const ActivityLog = require('../models/ActivityLog');
const providers = require('../modules/books/providers');
const { runImportJob, retryFailedImports } = require('../modules/books/services/book-import.service');
const { verifySingleBookLinks, verifyCatalogLinksBatch, runSynchronization } = require('../modules/books/services/book-sync.service');

// @desc    Trigger open-access book import job
// @route   POST /api/admin/books/import
// @access  Private (Admin only)
const triggerImport = async (req, res, next) => {
  try {
    const {
      limit = 100,
      source = 'all',
      category = 'all',
      query = ''
    } = req.body;

    // Enforce English-only storytelling policy on all imports
    const language = 'en';

    const requestedLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 1000);
    const selectedProviders = source === 'all'
      ? ['gutendex', 'gutenberg', 'standard_ebooks', 'wikisource', 'internet_archive']
      : [source];

    const jobId = `IMP-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const job = await BookImportJob.create({
      jobId,
      query: query.trim() || `English Storytelling Import (${category})`,
      importType: 'bulk',
      providers: selectedProviders,
      category,
      language,
      totalRequested: requestedLimit,
      status: 'pending',
      currentStage: 'Queued',
      initiatedBy: req.user._id,
      initiatedByName: req.user.name
    });

    setImmediate(() => {
      runImportJob(jobId).catch((err) => {
        console.error(`[AdminImport] Job ${jobId} failed:`, err.message);
      });
    });

    res.status(202).json({
      success: true,
      message: `Import job ${jobId} started (Target: ${requestedLimit} books)`,
      jobId,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Trigger immediate multi-source catalog synchronization
// @route   POST /api/admin/books/sync
// @access  Private (Admin only)
const triggerSync = async (req, res, next) => {
  try {
    setImmediate(() => {
      runSynchronization({
        initiatedBy: req.user._id,
        initiatedByName: req.user.name
      }).catch((err) => {
        console.error('[AdminSync] Sync failed:', err.message);
      });
    });

    res.status(202).json({
      success: true,
      message: 'Catalog synchronization job queued.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get active or latest import job status
// @route   GET /api/admin/books/import-status
// @access  Private (Admin only)
const getImportStatus = async (req, res, next) => {
  try {
    const jobId = req.query.jobId;
    let job = null;
    if (jobId) {
      job = await BookImportJob.findOne({ jobId });
    } else {
      job = await BookImportJob.findOne({ status: { $in: ['in_progress', 'pending'] } }).sort({ createdAt: -1 });
      if (!job) {
        job = await BookImportJob.findOne().sort({ createdAt: -1 });
      }
    }

    res.status(200).json({
      success: true,
      data: job
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get import & sync job history
// @route   GET /api/admin/books/import-history
// @access  Private (Admin only)
const getAdminImportHistory = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
    const jobs = await BookImportJob.find()
      .sort({ createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: jobs
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get real MongoDB Atlas digital library statistics
// @route   GET /api/admin/books/statistics
// @access  Private (Admin only)
const getBookStatistics = async (req, res, next) => {
  try {
    const activeFilter = { isPublished: { $ne: false }, bookStatus: { $ne: 'Archived' }, language: 'en' };
    const catMatch = (cats) => ({
      ...activeFilter,
      $or: [{ categoryName: { $in: cats } }, { categories: { $in: cats } }]
    });

    const [
      totalBooks,
      fullyReadableBooks,
      downloadableBooks,
      previewOnlyBooks,
      borrowOnlyBooks,
      englishBooks,
      romanceBooks,
      heartbreakBooks,
      philosophicalBooks,
      emotionalBooks,
      shortStoriesBooks,
      removedOrArchivedBooks,
      totalCategories,
      providerAgg,
      categoryAgg,
      jobAgg,
      lastSyncJob
    ] = await Promise.all([
      Book.countDocuments(activeFilter),
      Book.countDocuments({
        ...activeFilter,
        isReadable: true,
        accessType: { $in: ['PUBLIC_DOMAIN', 'OPEN_LICENSE', 'AUTHORIZED_FREE'] }
      }),
      Book.countDocuments({ ...activeFilter, isDownloadable: true }),
      Book.countDocuments({ ...activeFilter, accessType: 'PREVIEW_ONLY' }),
      Book.countDocuments({ ...activeFilter, accessType: 'BORROW_ONLY' }),
      Book.countDocuments({ ...activeFilter }),
      Book.countDocuments(catMatch(['Love & Romance', 'Classic Romantic Novels', 'First Love', 'Second Chance Romance', 'Long-Distance Relationships'])),
      Book.countDocuments(catMatch(['Heartbreak & Breakup', 'Lost Love', 'Unrequited Love', 'Tragic Romance'])),
      Book.countDocuments(catMatch(['Philosophical Fiction', 'Psychological Fiction'])),
      Book.countDocuments(catMatch(['Emotional Fiction', 'Healing & Hope', 'Loneliness & Isolation', 'Sacrifice & Humanity'])),
      Book.countDocuments(catMatch(['Meaningful Short Stories'])),
      Book.countDocuments({ $or: [{ bookStatus: 'Archived' }, { isPublished: false }] }),
      Category.countDocuments(),
      Book.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$source', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Book.aggregate([
        { $match: activeFilter },
        { $group: { _id: '$categoryName', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      BookImportJob.aggregate([
        {
          $group: {
            _id: null,
            duplicatesSkipped: { $sum: '$duplicateCount' },
            failedImports: { $sum: '$failedCount' },
            invalidUrls: { $sum: '$invalidUrlCount' }
          }
        }
      ]),
      BookImportJob.findOne({ status: 'completed' }).sort({ completedAt: -1 }).select('jobId completedAt importType')
    ]);

    const jobTotals = jobAgg[0] || { duplicatesSkipped: 0, failedImports: 0, invalidUrls: 0 };
    const activeProviders = providerAgg.filter((p) => p._id && p._id !== 'manual');

    res.status(200).json({
      success: true,
      data: {
        totalBooks,
        englishBooks,
        romanceBooks,
        heartbreakBooks,
        philosophicalBooks,
        emotionalBooks,
        shortStoriesBooks,
        fullyReadableBooks,
        downloadableBooks,
        previewOnlyBooks,
        borrowOnlyBooks,
        totalCategories,
        activeProvidersCount: activeProviders.length,
        duplicatesSkipped: jobTotals.duplicatesSkipped,
        failedImports: jobTotals.failedImports,
        invalidUrls: jobTotals.invalidUrls,
        removedOrArchivedBooks,
        lastSuccessfulSync: lastSyncJob ? lastSyncJob.completedAt : null,
        providerBreakdown: providerAgg.map((p) => ({ provider: p._id || 'manual', count: p.count })),
        categoryBreakdown: categoryAgg.map((c) => ({ category: c._id || 'General', count: c.count })),
        evaluatedExternalSources: providers.EVALUATED_EXTERNAL_SOURCES
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify single book URLs & copyright metadata
// @route   POST /api/admin/books/:id/verify
// @access  Private (Admin only)
const verifySingleBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }

    const result = await verifySingleBookLinks(book);
    res.status(200).json({
      success: true,
      message: 'Book links and rights verified',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify a batch of book links
// @route   POST /api/admin/books/verify-all
// @access  Private (Admin only)
const verifyAllBooks = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.body?.limit, 10) || 40, 100);
    const result = await verifyCatalogLinksBatch(limit);
    await ActivityLog.create({
      user: req.user._id,
      userName: req.user.name,
      userRole: 'admin',
      action: 'VERIFY_BOOK_LINKS',
      details: `Verified links for ${result.checkedBooks} books (${result.invalidLinksFound} invalid links detected).`
    });
    res.status(200).json({
      success: true,
      message: `Verified ${result.checkedBooks} books`,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Retry failed imports from recent jobs
// @route   POST /api/admin/books/retry-failed
// @access  Private (Admin only)
const retryFailed = async (req, res, next) => {
  try {
    const result = await retryFailedImports(req.user._id, req.user.name);
    res.status(200).json({
      success: true,
      message: `Retry completed: ${result.inserted} inserted, ${result.updated} updated, ${result.failed} failed`,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  triggerImport,
  triggerSync,
  getImportStatus,
  getAdminImportHistory,
  getBookStatistics,
  verifySingleBook,
  verifyAllBooks,
  retryFailed
};
