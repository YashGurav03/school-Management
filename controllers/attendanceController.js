const db = require('../config/db');

// Mark attendance for a class
const markAttendance = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { class_id, date, attendance } = req.body;
    // attendance: [{ student_id, status, remarks }]

    for (const record of attendance) {
      await conn.query(
        `INSERT INTO attendance (student_id, class_id, date, status, remarks, marked_by)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE status = ?, remarks = ?, marked_by = ?`,
        [record.student_id, class_id, date, record.status, record.remarks || null, req.user.id,
         record.status, record.remarks || null, req.user.id]
      );
    }

    await conn.commit();
    res.json({ success: true, message: `Attendance marked for ${attendance.length} students.` });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// Get attendance for a class on a specific date
const getClassAttendance = async (req, res) => {
  try {
    const { class_id, date } = req.query;
    const [records] = await db.query(`
      SELECT a.id, a.status, a.date, a.remarks,
             s.id AS student_id, s.roll_number, u.name AS student_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN attendance a ON a.student_id = s.id AND a.date = ?
      WHERE s.class_id = ?
      ORDER BY s.roll_number
    `, [date, class_id]);

    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get student attendance summary
const getStudentAttendance = async (req, res) => {
  try {
    const { student_id } = req.params;
    const { month, year } = req.query;

    let query = `
      SELECT a.date, a.status, a.remarks
      FROM attendance a
      WHERE a.student_id = ?
    `;
    const params = [student_id];

    if (month && year) {
      query += ' AND MONTH(a.date) = ? AND YEAR(a.date) = ?';
      params.push(month, year);
    }
    query += ' ORDER BY a.date DESC';

    const [records] = await db.query(query, params);

    // Summary
    const summary = records.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {});

    res.json({
      success: true,
      data: records,
      summary: {
        total: records.length,
        present: summary.present || 0,
        absent: summary.absent || 0,
        late: summary.late || 0,
        excused: summary.excused || 0,
        attendance_percentage: records.length > 0
          ? (((summary.present || 0) + (summary.late || 0)) / records.length * 100).toFixed(1)
          : 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { markAttendance, getClassAttendance, getStudentAttendance };
