const db = require('../config/db');

const getDashboardStats = async (req, res) => {
  try {
    const [[{ totalStudents }]] = await db.query('SELECT COUNT(*) AS totalStudents FROM students');
    const [[{ totalTeachers }]] = await db.query('SELECT COUNT(*) AS totalTeachers FROM teachers');
    const [[{ totalClasses }]] = await db.query('SELECT COUNT(*) AS totalClasses FROM classes');
    const [[{ totalRevenue }]] = await db.query("SELECT COALESCE(SUM(amount_paid),0) AS totalRevenue FROM fee_payments WHERE status='paid'");

    // Today's attendance %
    const today = new Date().toISOString().slice(0, 10);
    const [[{ present }]] = await db.query("SELECT COUNT(*) AS present FROM attendance WHERE date=? AND status IN ('present','late')", [today]);
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM students');
    const attendanceToday = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

    // Recent notices
    const [notices] = await db.query('SELECT id, title, type, created_at FROM notices WHERE is_active=1 ORDER BY created_at DESC LIMIT 5');

    // Gender distribution
    const [genderStats] = await db.query('SELECT gender, COUNT(*) AS count FROM students GROUP BY gender');

    // Class-wise student count
    const [classStats] = await db.query(`
      SELECT c.name, c.section, COUNT(s.id) AS student_count
      FROM classes c LEFT JOIN students s ON s.class_id = c.id
      GROUP BY c.id ORDER BY c.name, c.section LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        totals: { students: totalStudents, teachers: totalTeachers, classes: totalClasses, revenue: totalRevenue },
        attendanceToday,
        notices,
        genderStats,
        classStats
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getDashboardStats };
