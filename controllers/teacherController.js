const db = require('../config/db');
const bcrypt = require('bcryptjs');

const getAllTeachers = async (req, res) => {
  try {
    const { search, department, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = `
      SELECT t.id, t.employee_id, t.department, t.qualification, t.experience_years,
             t.date_of_joining, t.salary,
             u.name, u.email, u.phone, u.is_active
      FROM teachers t
      JOIN users u ON t.user_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (department) { query += ' AND t.department = ?'; params.push(department); }
    if (search) {
      query += ' AND (u.name LIKE ? OR t.employee_id LIKE ? OR u.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countResult] = await db.query(`SELECT COUNT(*) AS total FROM (${query}) AS t`, params);
    query += ' ORDER BY u.name LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [teachers] = await db.query(query, params);
    res.json({
      success: true,
      data: teachers,
      pagination: { total: countResult[0].total, page: parseInt(page), limit: parseInt(limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getTeacher = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT t.*, u.name, u.email, u.phone, u.address, u.is_active
      FROM teachers t JOIN users u ON t.user_id = u.id WHERE t.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Teacher not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createTeacher = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { name, email, password, phone, address, employee_id, department,
            qualification, experience_years, date_of_joining, salary } = req.body;

    const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    const hashed = await bcrypt.hash(password || 'Teacher@123', 10);
    const [userResult] = await conn.query(
      'INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, "teacher", ?, ?)',
      [name, email, hashed, phone, address]
    );

    const [teacherResult] = await conn.query(
      'INSERT INTO teachers (user_id, employee_id, department, qualification, experience_years, date_of_joining, salary) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userResult.insertId, employee_id, department, qualification, experience_years || 0, date_of_joining || null, salary || null]
    );

    await conn.commit();
    res.status(201).json({ success: true, message: 'Teacher created successfully.', data: { id: teacherResult.insertId } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

const updateTeacher = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { name, phone, address, department, qualification, experience_years, salary } = req.body;

    const [teacher] = await conn.query('SELECT user_id FROM teachers WHERE id = ?', [req.params.id]);
    if (teacher.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    await conn.query('UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?',
      [name, phone, address, teacher[0].user_id]);
    await conn.query(
      'UPDATE teachers SET department = ?, qualification = ?, experience_years = ?, salary = ? WHERE id = ?',
      [department, qualification, experience_years, salary, req.params.id]
    );

    await conn.commit();
    res.json({ success: true, message: 'Teacher updated successfully.' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

const deleteTeacher = async (req, res) => {
  try {
    const [teacher] = await db.query('SELECT user_id FROM teachers WHERE id = ?', [req.params.id]);
    if (teacher.length === 0) return res.status(404).json({ success: false, message: 'Teacher not found.' });
    await db.query('DELETE FROM users WHERE id = ?', [teacher[0].user_id]);
    res.json({ success: true, message: 'Teacher deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllTeachers, getTeacher, createTeacher, updateTeacher, deleteTeacher };
