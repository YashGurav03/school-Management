const express = require('express');
const router = express.Router();
const { getFeeStructure, createFeeStructure, recordPayment, getStudentPayments, getPaymentReport } = require('../controllers/feeController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.get('/structure', getFeeStructure);
router.post('/structure', authorize('admin'), createFeeStructure);
router.post('/payment', authorize('admin'), recordPayment);
router.get('/student/:student_id', getStudentPayments);
router.get('/report', authorize('admin'), getPaymentReport);

module.exports = router;
