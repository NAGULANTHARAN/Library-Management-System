const express = require('express');
const router = express.Router();
const {
  getBooks,
  getBookById,
  searchBooks,
  getBookCategories,
  createBook,
  updateBook,
  deleteBook,
  importSingleBook,
  importByIsbn,
  importBulkBooks,
  getImportJobStatus,
  cancelImportJob,
  getImportHistory
} = require('../controllers/bookController');
const {
  getBookLanguages,
  getPopularBooks,
  getRecentBooks,
  getFreeBooks,
  getLibrarySections,
  getBookFormats,
  getRelatedBooks,
  readBook,
  downloadBook,
  getReadingProgress,
  saveReadingProgress
} = require('../controllers/digitalLibraryController');
const { protect, authorize } = require('../middleware/auth');

// Discovery, search, sections & metadata routes
router.get('/search', searchBooks);
router.get('/categories', getBookCategories);
router.get('/languages', getBookLanguages);
router.get('/popular', getPopularBooks);
router.get('/recent', getRecentBooks);
router.get('/free', getFreeBooks);
router.get('/sections', getLibrarySections);

// Legacy Import & Job Endpoints (Admin only)
router.post('/import', protect, authorize('admin'), importSingleBook);
router.post('/import/isbn', protect, authorize('admin'), importByIsbn);
router.post('/import/bulk', protect, authorize('admin'), importBulkBooks);
router.get('/import/jobs/:jobId', protect, authorize('admin'), getImportJobStatus);
router.post('/import/jobs/:jobId/cancel', protect, authorize('admin'), cancelImportJob);
router.get('/import/history', protect, authorize('admin'), getImportHistory);

// Core Book CRUD
router.route('/')
  .get(getBooks)
  .post(protect, authorize('admin'), createBook);

// Digital reading, downloading, formats, related & progress
router.get('/:id/read', readBook);
router.get('/:id/download', downloadBook);
router.get('/:id/formats', getBookFormats);
router.get('/:id/related', getRelatedBooks);
router.route('/:id/progress')
  .get(protect, getReadingProgress)
  .put(protect, saveReadingProgress);

router.route('/:id')
  .get(getBookById)
  .put(protect, authorize('admin'), updateBook)
  .delete(protect, authorize('admin'), deleteBook);

module.exports = router;
