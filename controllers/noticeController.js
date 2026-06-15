const db = require('../config/db');

const getAllNotices = async (req, res) => {
  try {
    const { role } = req.query;
    let query = `
      SELECT n.*, u.name AS published_by_name
      FROM notices n LEFT JOIN users u ON n.published_by = u.id
      WHERE n.is_active = 1
    `;
    const params = [];
    if (role && role !== 'all') {
      query += ' AND (n.target_role = ? OR n.target_role = "all")';
      params.push(role);
    }
    query += ' ORDER BY n.created_at DESC';
    const [notices] = await db.query(query, params);
    res.json({ success: true, data: notices });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const createNotice = async (req, res) => {
  try {
    const { title, content, type, target_role } = req.body;
    const [result] = await db.query(
      'INSERT INTO notices (title, content, type, target_role, published_by) VALUES (?, ?, ?, ?, ?)',
      [title, content, type || 'general', target_role || 'all', req.user.id]
    );
    res.status(201).json({ success: true, message: 'Notice created.', data: { id: result.insertId } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteNotice = async (req, res) => {
  try {
    await db.query('UPDATE notices SET is_active = 0 WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Notice removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllNotices, createNotice, deleteNotice };
