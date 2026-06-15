const express = require('express');
const router = express.Router();
const { getAllNotices, createNotice, deleteNotice } = require('../controllers/noticeController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', getAllNotices);
router.post('/', authorize('admin'), createNotice);
router.delete('/:id', authorize('admin'), deleteNotice);

module.exports = router;
