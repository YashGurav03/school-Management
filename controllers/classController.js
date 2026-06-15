const db = require('../config/db');

const getAllClasses = async (req, res) => {
  try {
    const [classes] = await db.query(`
      SELECT c.*, u.name AS teacher_name,
             (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id) AS student_count
      FROM classes c
      LEFT JOIN users u ON c.class_teacher_id = u.id
      ORDER BY c.name, c.section
    `);
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getClass = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, u.name AS teacher_name,
             (SELECT COUNT(*) FROM students s WHERE s.class_id = c.id) AS student_count
      FROM classes c LEFT JOIN users u ON c.class_teacher_id = u.id WHERE c.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Class not found.' });

    // Get subjects for this class
    const [subjects] = await db.query(`
      SELECT cs.id, sub.name AS subject_name, sub.code, u.name AS teacher_name
      FROM class_subjects cs
      JOIN subjects sub ON cs.subject_id = sub.id
      LEFT JOIN users u ON cs.teacher_id = u.id
      WHERE cs.class_id = ?
    `, [req.params.id]);

    res.json({ success: true, data: { ...rows[0], subjects } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createClass = async (req, res) => {
  try {
    const { name, section, academic_year, room_number, capacity, class_teacher_id } = req.body;
    const [result] = await db.query(
      'INSERT INTO classes (name, section, academic_year, room_number, capacity, class_teacher_id) VALUES (?, ?, ?, ?, ?, ?)',
      [name, section, academic_year, room_number, capacity || 40, class_teacher_id || null]
    );
    res.status(201).json({ success: true, message: 'Class created successfully.', data: { id: result.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Class with same name, section and year already exists.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateClass = async (req, res) => {
  try {
    const { name, section, room_number, capacity, class_teacher_id } = req.body;
    const [result] = await db.query(
      'UPDATE classes SET name = ?, section = ?, room_number = ?, capacity = ?, class_teacher_id = ? WHERE id = ?',
      [name, section, room_number, capacity, class_teacher_id || null, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Class not found.' });
    res.json({ success: true, message: 'Class updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteClass = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM classes WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Class not found.' });
    res.json({ success: true, message: 'Class deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Assign subject to class
const assignSubject = async (req, res) => {
  try {
    const { subject_id, teacher_id } = req.body;
    await db.query(
      'INSERT INTO class_subjects (class_id, subject_id, teacher_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE teacher_id = ?',
      [req.params.id, subject_id, teacher_id || null, teacher_id || null]
    );
    res.json({ success: true, message: 'Subject assigned successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllClasses, getClass, createClass, updateClass, deleteClass, assignSubject };
