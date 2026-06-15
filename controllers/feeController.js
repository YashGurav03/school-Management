const db = require('../config/db');

// Get fee structure
const getFeeStructure = async (req, res) => {
  try {
    const { class_id, academic_year } = req.query;
    let query = `
      SELECT fs.*, c.name AS class_name, c.section
      FROM fee_structure fs
      JOIN classes c ON fs.class_id = c.id
      WHERE 1=1
    `;
    const params = [];
    if (class_id) { query += ' AND fs.class_id = ?'; params.push(class_id); }
    if (academic_year) { query += ' AND fs.academic_year = ?'; params.push(academic_year); }

    const [fees] = await db.query(query, params);
    res.json({ success: true, data: fees });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Create fee structure
const createFeeStructure = async (req, res) => {
  try {
    const { class_id, fee_type, amount, academic_year, due_date } = req.body;
    const [result] = await db.query(
      'INSERT INTO fee_structure (class_id, fee_type, amount, academic_year, due_date) VALUES (?, ?, ?, ?, ?)',
      [class_id, fee_type, amount, academic_year, due_date || null]
    );
    res.status(201).json({ success: true, message: 'Fee structure created.', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Record fee payment
const recordPayment = async (req, res) => {
  try {
    const { student_id, fee_structure_id, amount_paid, payment_method, transaction_id, remarks } = req.body;
    const [result] = await db.query(
      'INSERT INTO fee_payments (student_id, fee_structure_id, amount_paid, payment_method, transaction_id, status, remarks, received_by) VALUES (?, ?, ?, ?, ?, "paid", ?, ?)',
      [student_id, fee_structure_id, amount_paid, payment_method || 'cash', transaction_id || null, remarks || null, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Payment recorded.', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get student fee payments
const getStudentPayments = async (req, res) => {
  try {
    const [payments] = await db.query(`
      SELECT fp.*, fs.fee_type, fs.amount AS total_amount, fs.academic_year, fs.due_date,
             c.name AS class_name, u.name AS received_by_name
      FROM fee_payments fp
      JOIN fee_structure fs ON fp.fee_structure_id = fs.id
      JOIN classes c ON fs.class_id = c.id
      LEFT JOIN users u ON fp.received_by = u.id
      WHERE fp.student_id = ?
      ORDER BY fp.payment_date DESC
    `, [req.params.student_id]);
    res.json({ success: true, data: payments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get payment summary/report
const getPaymentReport = async (req, res) => {
  try {
    const { academic_year, month } = req.query;
    let query = `
      SELECT SUM(fp.amount_paid) AS total_collected,
             COUNT(*) AS total_transactions,
             fs.fee_type
      FROM fee_payments fp
      JOIN fee_structure fs ON fp.fee_structure_id = fs.id
      WHERE fp.status = 'paid'
    `;
    const params = [];
    if (academic_year) { query += ' AND fs.academic_year = ?'; params.push(academic_year); }
    if (month) { query += ' AND MONTH(fp.payment_date) = ?'; params.push(month); }
    query += ' GROUP BY fs.fee_type';

    const [report] = await db.query(query, params);
    res.json({ success: true, data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getFeeStructure, createFeeStructure, recordPayment, getStudentPayments, getPaymentReport };
