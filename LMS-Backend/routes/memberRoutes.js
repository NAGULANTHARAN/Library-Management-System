const express = require('express');
const router = express.Router();
const { getMembers, createMember, toggleMemberStatus, resetMemberPassword } = require('../controllers/memberController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, authorize('admin'), getMembers);
router.post('/', protect, authorize('admin'), createMember);
router.patch('/:id/status', protect, authorize('admin'), toggleMemberStatus);
router.post('/:id/reset-password', protect, authorize('admin'), resetMemberPassword);

module.exports = router;
