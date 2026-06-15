const db = require('../config/db');

// Get all exams
const getAllExams = async (req, res) => {
  try {
    const { class_id, subject_id } = req.query;
    let query = `
      SELECT e.*, c.name AS class_name, c.section, s.name AS subject_name, u.name AS created_by_name
      FROM exams e
      JOIN classes c ON e.class_id = c.id
      JOIN subjects s ON e.subject_id = s.id
      LEFT JOIN users u ON e.created_by = u.id
      WHERE 1=1
    `;
    const params = [];
    if (class_id) { query += ' AND e.class_id = ?'; params.push(class_id); }
    if (subject_id) { query += ' AND e.subject_id = ?'; params.push(subject_id); }
    query += ' ORDER BY e.exam_date DESC';

    const [exams] = await db.query(query, params);
    res.json({ success: true, data: exams });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Create exam
const createExam = async (req, res) => {
  try {
    const { name, type, class_id, subject_id, exam_date, total_marks, passing_marks, duration_minutes } = req.body;
    const [result] = await db.query(
      'INSERT INTO exams (name, type, class_id, subject_id, exam_date, total_marks, passing_marks, duration_minutes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, type, class_id, subject_id, exam_date, total_marks, passing_marks || null, duration_minutes || null, req.user.id]
    );
    res.status(201).json({ success: true, message: 'Exam created.', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Enter exam results
const enterResults = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { exam_id, results } = req.body;
    // results: [{ student_id, marks_obtained, remarks }]

    // Get exam total marks for grade calculation
    const [exams] = await conn.query('SELECT total_marks, passing_marks FROM exams WHERE id = ?', [exam_id]);
    if (exams.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Exam not found.' });
    }

    const { total_marks, passing_marks } = exams[0];

    for (const r of results) {
      const percentage = (r.marks_obtained / total_marks) * 100;
      let grade = 'F';
      if (percentage >= 90) grade = 'A+';
      else if (percentage >= 80) grade = 'A';
      else if (percentage >= 70) grade = 'B+';
      else if (percentage >= 60) grade = 'B';
      else if (percentage >= 50) grade = 'C';
      else if (percentage >= 40) grade = 'D';

      await conn.query(
        `INSERT INTO exam_results (exam_id, student_id, marks_obtained, grade, remarks)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE marks_obtained = ?, grade = ?, remarks = ?`,
        [exam_id, r.student_id, r.marks_obtained, grade, r.remarks || null,
         r.marks_obtained, grade, r.remarks || null]
      );
    }

    await conn.commit();
    res.json({ success: true, message: `Results saved for ${results.length} students.` });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// Get results for an exam
const getExamResults = async (req, res) => {
  try {
    const [results] = await db.query(`
      SELECT er.*, s.roll_number, u.name AS student_name
      FROM exam_results er
      JOIN students s ON er.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE er.exam_id = ?
      ORDER BY er.marks_obtained DESC
    `, [req.params.id]);

    const [exam] = await db.query('SELECT * FROM exams WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: results, exam: exam[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get student's results
const getStudentResults = async (req, res) => {
  try {
    const [results] = await db.query(`
      SELECT er.marks_obtained, er.grade, er.remarks,
             e.name AS exam_name, e.type, e.total_marks, e.exam_date,
             s.name AS subject_name, s.code AS subject_code
      FROM exam_results er
      JOIN exams e ON er.exam_id = e.id
      JOIN subjects s ON e.subject_id = s.id
      WHERE er.student_id = ?
      ORDER BY e.exam_date DESC
    `, [req.params.student_id]);
    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllExams, createExam, enterResults, getExamResults, getStudentResults };
