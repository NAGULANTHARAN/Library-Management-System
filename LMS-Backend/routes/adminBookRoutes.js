const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  triggerImport,
  triggerSync,
  getImportStatus,
  getAdminImportHistory,
  getBookStatistics,
  verifySingleBook,
  verifyAllBooks,
  retryFailed
} = require('../controllers/adminBookController');

router.use(protect, authorize('admin'));

router.post('/import', triggerImport);
router.post('/sync', triggerSync);
router.get('/import-status', getImportStatus);
router.get('/import-history', getAdminImportHistory);
router.get('/statistics', getBookStatistics);
router.post('/verify-all', verifyAllBooks);
router.post('/retry-failed', retryFailed);
router.post('/:id/verify', verifySingleBook);

module.exports = router;
