const express = require('express');
const router = express.Router();
const { getAllClasses, getClass, createClass, updateClass, deleteClass, assignSubject } = require('../controllers/classController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', getAllClasses);
router.get('/:id', getClass);
router.post('/', authorize('admin'), createClass);
router.put('/:id', authorize('admin'), updateClass);
router.delete('/:id', authorize('admin'), deleteClass);
router.post('/:id/subjects', authorize('admin'), assignSubject);

module.exports = router;
