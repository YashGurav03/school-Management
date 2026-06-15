const db = require('../config/db');
const bcrypt = require('bcryptjs');

// Get all students
const getAllStudents = async (req, res) => {
  try {
    const { class_id, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = `
      SELECT s.id, s.roll_number, s.date_of_birth, s.gender, s.blood_group,
             s.guardian_name, s.guardian_phone, s.guardian_email, s.admission_date,
             u.name, u.email, u.phone, u.is_active,
             c.name AS class_name, c.section
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN classes c ON s.class_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (class_id) { query += ' AND s.class_id = ?'; params.push(class_id); }
    if (search) {
      query += ' AND (u.name LIKE ? OR s.roll_number LIKE ? OR u.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countResult] = await db.query(`SELECT COUNT(*) AS total FROM (${query}) AS t`, params);
    query += ' ORDER BY s.roll_number LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [students] = await db.query(query, params);
    res.json({
      success: true,
      data: students,
      pagination: { total: countResult[0].total, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get single student
const getStudent = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, u.name, u.email, u.phone, u.address, u.is_active,
             c.name AS class_name, c.section, c.academic_year
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN classes c ON s.class_id = c.id
      WHERE s.id = ?
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Create student
const createStudent = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { name, email, password, phone, address, roll_number, class_id,
            date_of_birth, gender, blood_group, guardian_name, guardian_phone, guardian_email } = req.body;

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const hashed = await bcrypt.hash(password || 'Student@123', 10);
    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, "student", ?, ?)',
      [name, email, hashed, phone, address]
    );

    const [studentResult] = await conn.query(
      'INSERT INTO students (user_id, roll_number, class_id, date_of_birth, gender, blood_group, guardian_name, guardian_phone, guardian_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [userResult.insertId, roll_number, class_id || null, date_of_birth || null, gender || null, blood_group || null, guardian_name || null, guardian_phone || null, guardian_email || null]
    );

    await conn.commit();
    res.status(201).json({ success: true, message: 'Student created successfully.', data: { id: studentResult.insertId } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// Update student
const updateStudent = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { name, phone, address, class_id, date_of_birth, gender, blood_group,
            guardian_name, guardian_phone, guardian_email } = req.body;

    const [student] = await conn.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    await conn.query('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?',
      [name, phone, address, student[0].user_id]);

    await conn.query(
      'UPDATE students SET class_id = ?, date_of_birth = ?, gender = ?, blood_group = ?, guardian_name = ?, guardian_phone = ?, guardian_email = ? WHERE id = ?',
      [class_id, date_of_birth, gender, blood_group, guardian_name, guardian_phone, guardian_email, req.params.id]
    );

    await conn.commit();
    res.json({ success: true, message: 'Student updated successfully.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// Delete student
const deleteStudent = async (req, res) => {
  try {
    const [student] = await db.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });

    await db.query('DELETE FROM users WHERE id = ?', [student[0].user_id]);
    res.json({ success: true, message: 'Student deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllStudents, getStudent, createStudent, updateStudent, deleteStudent };
