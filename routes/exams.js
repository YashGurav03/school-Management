const express = require('express');
const router = express.Router();
const { getAllExams, createExam, enterResults, getExamResults, getStudentResults } = require('../controllers/examController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/', getAllExams);
router.post('/', authorize('admin', 'teacher'), createExam);
router.post('/results', authorize('admin', 'teacher'), enterResults);
router.get('/:id/results', getExamResults);
router.get('/student/:student_id/results', getStudentResults);

module.exports = router;
