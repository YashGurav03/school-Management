const express = require('express');
const router = express.Router();
const { markAttendance, getClassAttendance, getStudentAttendance } = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.post('/mark', authorize('admin', 'teacher'), markAttendance);
router.get('/class', getClassAttendance);
router.get('/student/:student_id', getStudentAttendance);

module.exports = router;
