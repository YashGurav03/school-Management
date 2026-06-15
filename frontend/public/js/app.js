// ══════════════════════════════════════════
// School Management System - Frontend JS
// ══════════════════════════════════════════

const API = '/api';
let currentUser = null;
let currentPage = 'dashboard';

// ── API Helper ──────────────────────────
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('sms_token');
  const config = {
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...options
  };
  if (config.body && typeof config.body === 'object') config.body = JSON.stringify(config.body);
  const res = await fetch(`${API}${endpoint}`, config);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

// ── Toast ──────────────────────────────
function toast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ── Auth ───────────────────────────────
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  btn.disabled = true; btn.textContent = 'Signing in…';
  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: document.getElementById('email').value, password: document.getElementById('password').value }
    });
    localStorage.setItem('sms_token', data.data.token);
    currentUser = data.data.user;
    initApp();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Sign In';
  }
});

function logout() {
  localStorage.removeItem('sms_token');
  currentUser = null;
  document.getElementById('app').style.display = 'none';
  document.getElementById('auth-screen').style.display = 'flex';
}

async function initApp() {
  try {
    if (!currentUser) {
      const token = localStorage.getItem('sms_token');
      if (!token) return;
      const data = await apiFetch('/auth/profile');
      currentUser = data.data;
    }
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app').style.display = 'flex';
    document.getElementById('user-name').textContent = currentUser.name;
    document.getElementById('user-role').textContent = currentUser.role;
    document.getElementById('user-avatar-text').textContent = currentUser.name.charAt(0).toUpperCase();

    // Show/hide admin-only nav items
    document.querySelectorAll('[data-role="admin"]').forEach(el => {
      el.style.display = currentUser.role === 'admin' ? 'flex' : 'none';
    });

    navigateTo('dashboard');
  } catch (err) {
    localStorage.removeItem('sms_token');
  }
}

// ── Navigation ─────────────────────────
function navigateTo(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
  const titles = {
    dashboard: 'Dashboard', students: 'Students', teachers: 'Teachers',
    classes: 'Classes', attendance: 'Attendance', exams: 'Exams',
    fees: 'Fee Management', notices: 'Notices & Announcements'
  };
  document.getElementById('page-title').textContent = titles[page] || page;
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="empty-state"><p>Loading…</p></div>';
  pages[page]?.();
}

// ── PAGES ──────────────────────────────
const pages = {};

// Dashboard
pages.dashboard = async () => {
  const content = document.getElementById('page-content');
  try {
    const { data } = await apiFetch('/dashboard');
    const { totals, attendanceToday, notices, classStats } = data;
    content.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon blue">🎓</div>
          <div><h4>Total Students</h4><p>${totals.students}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">👨‍🏫</div>
          <div><h4>Teachers</h4><p>${totals.teachers}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber">🏫</div>
          <div><h4>Classes</h4><p>${totals.classes}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple">💰</div>
          <div><h4>Fee Collected</h4><p>₹${Number(totals.revenue).toLocaleString('en-IN')}</p></div>
        </div>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-header"><h3>📋 Recent Notices</h3></div>
          <div class="card-body">
            ${notices.length === 0 ? '<p class="text-muted">No notices.</p>' :
              notices.map(n => `
                <div class="notice-card">
                  <h4>${n.title}</h4>
                  <div class="notice-meta">${new Date(n.created_at).toLocaleDateString()}</div>
                </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>🏫 Classes Overview</h3></div>
          <div class="card-body">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Class</th><th>Section</th><th>Students</th></tr></thead>
                <tbody>
                  ${classStats.map(c => `
                    <tr><td>${c.name}</td><td>${c.section}</td><td>${c.student_count}</td></tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:20px">
        <div class="card-header"><h3>📊 Today's Attendance</h3></div>
        <div class="card-body">
          <div style="display:flex;align-items:center;gap:20px">
            <div style="font-size:48px;font-weight:800;color:var(--primary)">${attendanceToday}%</div>
            <div>
              <div style="width:200px;height:10px;background:var(--border);border-radius:99px;overflow:hidden">
                <div style="width:${attendanceToday}%;height:100%;background:var(--success);border-radius:99px"></div>
              </div>
              <p style="font-size:13px;color:var(--text-muted);margin-top:6px">Attendance rate today</p>
            </div>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    content.innerHTML = `<div class="card card-body"><p class="text-muted">${err.message}</p></div>`;
  }
};

// Students
pages.students = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>All Students</h3>
        ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" onclick="openStudentModal()">+ Add Student</button>' : ''}
      </div>
      <div class="card-body">
        <div class="search-bar">
          <div class="search-input-wrap">
            <span class="icon">🔍</span>
            <input type="text" class="search-input" id="student-search" placeholder="Search by name, roll no, email…" oninput="searchStudents(this.value)">
          </div>
        </div>
        <div id="students-table-wrap"><div class="empty-state"><p>Loading…</p></div></div>
      </div>
    </div>
    ${studentModal()}
  `;
  loadStudents();
};

async function loadStudents(search = '') {
  const wrap = document.getElementById('students-table-wrap');
  try {
    const { data } = await apiFetch(`/students?search=${encodeURIComponent(search)}&limit=50`);
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="icon">🎓</div><p>No students found.</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Roll No</th><th>Name</th><th>Class</th><th>Guardian</th><th>Phone</th><th>Status</th>${currentUser.role === 'admin' ? '<th>Actions</th>' : ''}</tr></thead>
          <tbody>
            ${data.map(s => `
              <tr>
                <td><span class="badge badge-blue">${s.roll_number}</span></td>
                <td class="fw-bold">${s.name}</td>
                <td>${s.class_name ? `${s.class_name} - ${s.section}` : '<span class="text-muted">—</span>'}</td>
                <td>${s.guardian_name || '<span class="text-muted">—</span>'}</td>
                <td>${s.phone || '<span class="text-muted">—</span>'}</td>
                <td><span class="badge ${s.is_active ? 'badge-green' : 'badge-red'}">${s.is_active ? 'Active' : 'Inactive'}</span></td>
                ${currentUser.role === 'admin' ? `<td><button class="btn btn-danger btn-sm" onclick="deleteStudent(${s.id})">Delete</button></td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

let searchTimeout;
function searchStudents(val) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => loadStudents(val), 350);
}

function studentModal() {
  return `
    <div class="modal-overlay" id="student-modal">
      <div class="modal">
        <div class="modal-header">
          <h3>Add New Student</h3>
          <button class="modal-close" onclick="closeModal('student-modal')">×</button>
        </div>
        <div class="modal-body">
          <form id="student-form" onsubmit="submitStudent(event)">
            <div class="form-row">
              <div class="form-group"><label>Full Name *</label><input class="form-control" id="s-name" required></div>
              <div class="form-group"><label>Email *</label><input class="form-control" type="email" id="s-email" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Roll Number *</label><input class="form-control" id="s-roll" required></div>
              <div class="form-group"><label>Phone</label><input class="form-control" id="s-phone"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Date of Birth</label><input class="form-control" type="date" id="s-dob"></div>
              <div class="form-group"><label>Gender</label>
                <select class="form-control" id="s-gender">
                  <option value="">Select</option>
                  <option>male</option><option>female</option><option>other</option>
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Class</label><select class="form-control" id="s-class"><option value="">Select Class</option></select></div>
              <div class="form-group"><label>Blood Group</label>
                <select class="form-control" id="s-blood">
                  <option value="">Select</option>
                  ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => `<option>${b}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="divider"></div>
            <div class="form-row">
              <div class="form-group"><label>Guardian Name</label><input class="form-control" id="s-guardian"></div>
              <div class="form-group"><label>Guardian Phone</label><input class="form-control" id="s-gphone"></div>
            </div>
            <div class="form-group"><label>Default Password</label><input class="form-control" id="s-pass" placeholder="Student@123"></div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('student-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Student</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

async function openStudentModal() {
  // Load classes into dropdown
  const sel = document.getElementById('s-class');
  try {
    const { data } = await apiFetch('/classes');
    sel.innerHTML = '<option value="">Select Class</option>' +
      data.map(c => `<option value="${c.id}">${c.name} - ${c.section}</option>`).join('');
  } catch (e) {}
  openModal('student-modal');
}

async function submitStudent(e) {
  e.preventDefault();
  try {
    await apiFetch('/students', {
      method: 'POST',
      body: {
        name: document.getElementById('s-name').value,
        email: document.getElementById('s-email').value,
        roll_number: document.getElementById('s-roll').value,
        phone: document.getElementById('s-phone').value,
        date_of_birth: document.getElementById('s-dob').value || null,
        gender: document.getElementById('s-gender').value || null,
        class_id: document.getElementById('s-class').value || null,
        blood_group: document.getElementById('s-blood').value || null,
        guardian_name: document.getElementById('s-guardian').value,
        guardian_phone: document.getElementById('s-gphone').value,
        password: document.getElementById('s-pass').value || 'Student@123'
      }
    });
    toast('Student created successfully!', 'success');
    closeModal('student-modal');
    loadStudents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteStudent(id) {
  if (!confirm('Delete this student? This cannot be undone.')) return;
  try {
    await apiFetch(`/students/${id}`, { method: 'DELETE' });
    toast('Student deleted.', 'success');
    loadStudents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Teachers
pages.teachers = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>All Teachers</h3>
        ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" onclick="openTeacherModal()">+ Add Teacher</button>' : ''}
      </div>
      <div class="card-body">
        <div id="teachers-table-wrap"><div class="empty-state"><p>Loading…</p></div></div>
      </div>
    </div>
    ${teacherModal()}
  `;
  loadTeachers();
};

async function loadTeachers() {
  const wrap = document.getElementById('teachers-table-wrap');
  try {
    const { data } = await apiFetch('/teachers?limit=50');
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="icon">👨‍🏫</div><p>No teachers found.</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Emp ID</th><th>Name</th><th>Department</th><th>Qualification</th><th>Experience</th><th>Phone</th>${currentUser.role === 'admin' ? '<th>Actions</th>' : ''}</tr></thead>
          <tbody>
            ${data.map(t => `
              <tr>
                <td><span class="badge badge-purple">${t.employee_id}</span></td>
                <td class="fw-bold">${t.name}</td>
                <td>${t.department || '<span class="text-muted">—</span>'}</td>
                <td>${t.qualification || '<span class="text-muted">—</span>'}</td>
                <td>${t.experience_years ? t.experience_years + ' yrs' : '<span class="text-muted">—</span>'}</td>
                <td>${t.phone || '<span class="text-muted">—</span>'}</td>
                ${currentUser.role === 'admin' ? `<td><button class="btn btn-danger btn-sm" onclick="deleteTeacher(${t.id})">Delete</button></td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

function teacherModal() {
  return `
    <div class="modal-overlay" id="teacher-modal">
      <div class="modal">
        <div class="modal-header">
          <h3>Add New Teacher</h3>
          <button class="modal-close" onclick="closeModal('teacher-modal')">×</button>
        </div>
        <div class="modal-body">
          <form onsubmit="submitTeacher(event)">
            <div class="form-row">
              <div class="form-group"><label>Full Name *</label><input class="form-control" id="t-name" required></div>
              <div class="form-group"><label>Email *</label><input class="form-control" type="email" id="t-email" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Employee ID *</label><input class="form-control" id="t-empid" required></div>
              <div class="form-group"><label>Phone</label><input class="form-control" id="t-phone"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Department</label><input class="form-control" id="t-dept"></div>
              <div class="form-group"><label>Qualification</label><input class="form-control" id="t-qual"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Experience (years)</label><input class="form-control" type="number" id="t-exp" min="0"></div>
              <div class="form-group"><label>Salary</label><input class="form-control" type="number" id="t-salary"></div>
            </div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('teacher-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Teacher</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
}

function openTeacherModal() { openModal('teacher-modal'); }

async function submitTeacher(e) {
  e.preventDefault();
  try {
    await apiFetch('/teachers', {
      method: 'POST',
      body: {
        name: document.getElementById('t-name').value,
        email: document.getElementById('t-email').value,
        employee_id: document.getElementById('t-empid').value,
        phone: document.getElementById('t-phone').value,
        department: document.getElementById('t-dept').value,
        qualification: document.getElementById('t-qual').value,
        experience_years: document.getElementById('t-exp').value || 0,
        salary: document.getElementById('t-salary').value || null
      }
    });
    toast('Teacher created!', 'success');
    closeModal('teacher-modal');
    loadTeachers();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteTeacher(id) {
  if (!confirm('Delete this teacher?')) return;
  try {
    await apiFetch(`/teachers/${id}`, { method: 'DELETE' });
    toast('Teacher deleted.', 'success');
    loadTeachers();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Classes
pages.classes = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>All Classes</h3>
        ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" onclick="openClassModal()">+ Add Class</button>' : ''}
      </div>
      <div class="card-body">
        <div id="classes-table-wrap"><div class="empty-state"><p>Loading…</p></div></div>
      </div>
    </div>
    <div class="modal-overlay" id="class-modal">
      <div class="modal">
        <div class="modal-header"><h3>Add Class</h3><button class="modal-close" onclick="closeModal('class-modal')">×</button></div>
        <div class="modal-body">
          <form onsubmit="submitClass(event)">
            <div class="form-row">
              <div class="form-group"><label>Class Name *</label><input class="form-control" id="c-name" placeholder="Grade 1" required></div>
              <div class="form-group"><label>Section *</label><input class="form-control" id="c-section" placeholder="A" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Academic Year *</label><input class="form-control" id="c-year" placeholder="2024-25" required></div>
              <div class="form-group"><label>Room Number</label><input class="form-control" id="c-room"></div>
            </div>
            <div class="form-group"><label>Capacity</label><input class="form-control" type="number" id="c-cap" value="40"></div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('class-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Class</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  loadClasses();
};

async function loadClasses() {
  const wrap = document.getElementById('classes-table-wrap');
  try {
    const { data } = await apiFetch('/classes');
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="icon">🏫</div><p>No classes found.</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Section</th><th>Year</th><th>Room</th><th>Capacity</th><th>Students</th><th>Class Teacher</th>${currentUser.role === 'admin' ? '<th>Actions</th>' : ''}</tr></thead>
          <tbody>
            ${data.map(c => `
              <tr>
                <td class="fw-bold">${c.name}</td>
                <td>${c.section}</td>
                <td>${c.academic_year}</td>
                <td>${c.room_number || '—'}</td>
                <td>${c.capacity}</td>
                <td><span class="badge badge-blue">${c.student_count}</span></td>
                <td>${c.teacher_name || '<span class="text-muted">—</span>'}</td>
                ${currentUser.role === 'admin' ? `<td><button class="btn btn-danger btn-sm" onclick="deleteClass(${c.id})">Delete</button></td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

function openClassModal() { openModal('class-modal'); }

async function submitClass(e) {
  e.preventDefault();
  try {
    await apiFetch('/classes', {
      method: 'POST',
      body: {
        name: document.getElementById('c-name').value,
        section: document.getElementById('c-section').value,
        academic_year: document.getElementById('c-year').value,
        room_number: document.getElementById('c-room').value,
        capacity: document.getElementById('c-cap').value || 40
      }
    });
    toast('Class created!', 'success');
    closeModal('class-modal');
    loadClasses();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteClass(id) {
  if (!confirm('Delete this class?')) return;
  try {
    await apiFetch(`/classes/${id}`, { method: 'DELETE' });
    toast('Class deleted.', 'success');
    loadClasses();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Attendance
pages.attendance = async () => {
  const content = document.getElementById('page-content');
  let classes = [];
  try { const r = await apiFetch('/classes'); classes = r.data; } catch (e) {}
  const today = new Date().toISOString().slice(0, 10);
  content.innerHTML = `
    <div class="card">
      <div class="card-header"><h3>Mark / View Attendance</h3></div>
      <div class="card-body">
        <div class="form-row" style="margin-bottom:16px">
          <div class="form-group">
            <label>Select Class</label>
            <select class="form-control" id="att-class" onchange="loadAttendanceStudents()">
              <option value="">— Choose Class —</option>
              ${classes.map(c => `<option value="${c.id}">${c.name} - ${c.section}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label>Date</label>
            <input type="date" class="form-control" id="att-date" value="${today}" onchange="loadAttendanceStudents()">
          </div>
        </div>
        <div id="att-students"></div>
        <div id="att-submit-wrap" style="display:none;margin-top:16px">
          <button class="btn btn-success" onclick="submitAttendance()">💾 Save Attendance</button>
        </div>
      </div>
    </div>
  `;
};

async function loadAttendanceStudents() {
  const classId = document.getElementById('att-class').value;
  const date = document.getElementById('att-date').value;
  const wrap = document.getElementById('att-students');
  const submitWrap = document.getElementById('att-submit-wrap');
  if (!classId || !date) { wrap.innerHTML = ''; submitWrap.style.display = 'none'; return; }

  try {
    const { data } = await apiFetch(`/attendance/class?class_id=${classId}&date=${date}`);
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><p>No students in this class.</p></div>';
      submitWrap.style.display = 'none';
      return;
    }
    wrap.innerHTML = data.map(s => `
      <div class="att-student-row">
        <div><strong>${s.roll_number}</strong> — ${s.student_name}</div>
        <div class="att-radio-group">
          ${['present','absent','late'].map(status => `
            <input type="radio" name="att-${s.student_id}" id="att-${s.student_id}-${status}" value="${status}" ${(s.status || 'present') === status ? 'checked' : ''}>
            <label for="att-${s.student_id}-${status}" class="${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</label>
          `).join('')}
        </div>
      </div>
    `).join('');
    submitWrap.style.display = currentUser.role !== 'student' ? 'block' : 'none';
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

async function submitAttendance() {
  const classId = document.getElementById('att-class').value;
  const date = document.getElementById('att-date').value;
  const rows = document.querySelectorAll('[name^="att-"]');
  const attendanceMap = {};
  rows.forEach(radio => {
    if (radio.checked) {
      const studentId = radio.name.replace('att-', '');
      attendanceMap[studentId] = radio.value;
    }
  });
  const attendance = Object.entries(attendanceMap).map(([student_id, status]) => ({ student_id: parseInt(student_id), status }));
  if (attendance.length === 0) { toast('No students found.', 'error'); return; }
  try {
    await apiFetch('/attendance/mark', { method: 'POST', body: { class_id: classId, date, attendance } });
    toast('Attendance saved!', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Exams
pages.exams = async () => {
  const content = document.getElementById('page-content');
  let classes = [], subjects = [];
  try {
    const [cr, sr] = await Promise.all([apiFetch('/classes'), apiFetch('/subjects')]);
    classes = cr.data; subjects = sr.data;
  } catch (e) {}

  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Exams</h3>
        ${currentUser.role !== 'student' ? '<button class="btn btn-primary btn-sm" onclick="openModal(\'exam-modal\')">+ Add Exam</button>' : ''}
      </div>
      <div class="card-body">
        <div id="exams-table-wrap"><div class="empty-state"><p>Loading…</p></div></div>
      </div>
    </div>
    <div class="modal-overlay" id="exam-modal">
      <div class="modal">
        <div class="modal-header"><h3>Add Exam</h3><button class="modal-close" onclick="closeModal('exam-modal')">×</button></div>
        <div class="modal-body">
          <form onsubmit="submitExam(event)">
            <div class="form-group"><label>Exam Name *</label><input class="form-control" id="ex-name" required></div>
            <div class="form-row">
              <div class="form-group"><label>Type</label>
                <select class="form-control" id="ex-type">
                  <option value="unit_test">Unit Test</option><option value="midterm">Midterm</option>
                  <option value="final">Final</option><option value="quiz">Quiz</option>
                </select>
              </div>
              <div class="form-group"><label>Exam Date</label><input class="form-control" type="date" id="ex-date"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Class *</label>
                <select class="form-control" id="ex-class" required>
                  <option value="">Select</option>
                  ${classes.map(c => `<option value="${c.id}">${c.name} - ${c.section}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Subject *</label>
                <select class="form-control" id="ex-subject" required>
                  <option value="">Select</option>
                  ${subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Total Marks *</label><input class="form-control" type="number" id="ex-total" required></div>
              <div class="form-group"><label>Passing Marks</label><input class="form-control" type="number" id="ex-pass"></div>
            </div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('exam-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Create Exam</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  loadExams();
};

async function loadExams() {
  const wrap = document.getElementById('exams-table-wrap');
  try {
    const { data } = await apiFetch('/exams');
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="icon">📝</div><p>No exams yet.</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Type</th><th>Class</th><th>Subject</th><th>Date</th><th>Total Marks</th></tr></thead>
          <tbody>
            ${data.map(e => `
              <tr>
                <td class="fw-bold">${e.name}</td>
                <td><span class="badge badge-amber">${e.type.replace('_', ' ')}</span></td>
                <td>${e.class_name} - ${e.section}</td>
                <td>${e.subject_name}</td>
                <td>${e.exam_date ? new Date(e.exam_date).toLocaleDateString() : '—'}</td>
                <td>${e.total_marks}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

async function submitExam(e) {
  e.preventDefault();
  try {
    await apiFetch('/exams', {
      method: 'POST',
      body: {
        name: document.getElementById('ex-name').value,
        type: document.getElementById('ex-type').value,
        class_id: document.getElementById('ex-class').value,
        subject_id: document.getElementById('ex-subject').value,
        exam_date: document.getElementById('ex-date').value || null,
        total_marks: document.getElementById('ex-total').value,
        passing_marks: document.getElementById('ex-pass').value || null
      }
    });
    toast('Exam created!', 'success');
    closeModal('exam-modal');
    loadExams();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Fees
pages.fees = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Fee Structure</h3>
        ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" onclick="openModal(\'fee-modal\')">+ Add Fee Structure</button>' : ''}
      </div>
      <div class="card-body">
        <div id="fees-table-wrap"><div class="empty-state"><p>Loading…</p></div></div>
      </div>
    </div>
    <div class="modal-overlay" id="fee-modal">
      <div class="modal">
        <div class="modal-header"><h3>Add Fee Structure</h3><button class="modal-close" onclick="closeModal('fee-modal')">×</button></div>
        <div class="modal-body">
          <form onsubmit="submitFeeStructure(event)" id="fee-form">
            <div class="form-group"><label>Class *</label>
              <select class="form-control" id="f-class" required><option value="">Loading…</option></select>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Fee Type *</label>
                <select class="form-control" id="f-type" required>
                  ${['tuition','transport','library','sports','lab','miscellaneous'].map(t => `<option>${t}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Amount (₹) *</label><input class="form-control" type="number" id="f-amount" required></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Academic Year *</label><input class="form-control" id="f-year" placeholder="2024-25" required></div>
              <div class="form-group"><label>Due Date</label><input class="form-control" type="date" id="f-due"></div>
            </div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('fee-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Save</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  loadFees();
  // Load classes into fee modal
  try {
    const { data } = await apiFetch('/classes');
    document.getElementById('f-class').innerHTML = '<option value="">Select</option>' +
      data.map(c => `<option value="${c.id}">${c.name} - ${c.section}</option>`).join('');
  } catch (e) {}
};

async function loadFees() {
  const wrap = document.getElementById('fees-table-wrap');
  try {
    const { data } = await apiFetch('/fees/structure');
    if (data.length === 0) {
      wrap.innerHTML = '<div class="empty-state"><div class="icon">💰</div><p>No fee structures defined.</p></div>';
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Class</th><th>Fee Type</th><th>Amount</th><th>Academic Year</th><th>Due Date</th></tr></thead>
          <tbody>
            ${data.map(f => `
              <tr>
                <td>${f.class_name} - ${f.section}</td>
                <td><span class="badge badge-blue">${f.fee_type}</span></td>
                <td class="fw-bold">₹${Number(f.amount).toLocaleString('en-IN')}</td>
                <td>${f.academic_year}</td>
                <td>${f.due_date ? new Date(f.due_date).toLocaleDateString() : '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    wrap.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

async function submitFeeStructure(e) {
  e.preventDefault();
  try {
    await apiFetch('/fees/structure', {
      method: 'POST',
      body: {
        class_id: document.getElementById('f-class').value,
        fee_type: document.getElementById('f-type').value,
        amount: document.getElementById('f-amount').value,
        academic_year: document.getElementById('f-year').value,
        due_date: document.getElementById('f-due').value || null
      }
    });
    toast('Fee structure saved!', 'success');
    closeModal('fee-modal');
    loadFees();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Notices
pages.notices = async () => {
  const content = document.getElementById('page-content');
  content.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>Notices & Announcements</h3>
        ${currentUser.role === 'admin' ? '<button class="btn btn-primary btn-sm" onclick="openModal(\'notice-modal\')">+ Post Notice</button>' : ''}
      </div>
      <div class="card-body" id="notices-body"><div class="empty-state"><p>Loading…</p></div></div>
    </div>
    <div class="modal-overlay" id="notice-modal">
      <div class="modal">
        <div class="modal-header"><h3>Post Notice</h3><button class="modal-close" onclick="closeModal('notice-modal')">×</button></div>
        <div class="modal-body">
          <form onsubmit="submitNotice(event)">
            <div class="form-group"><label>Title *</label><input class="form-control" id="n-title" required></div>
            <div class="form-group"><label>Content *</label><textarea class="form-control" id="n-content" rows="4" required></textarea></div>
            <div class="form-row">
              <div class="form-group"><label>Type</label>
                <select class="form-control" id="n-type">
                  ${['general','exam','event','holiday','urgent'].map(t => `<option>${t}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Target</label>
                <select class="form-control" id="n-target">
                  ${['all','student','teacher','admin'].map(t => `<option>${t}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="flex gap-2" style="justify-content:flex-end;margin-top:8px">
              <button type="button" class="btn btn-outline" onclick="closeModal('notice-modal')">Cancel</button>
              <button type="submit" class="btn btn-primary">Post</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `;
  loadNotices();
};

async function loadNotices() {
  const body = document.getElementById('notices-body');
  try {
    const { data } = await apiFetch('/notices');
    if (data.length === 0) {
      body.innerHTML = '<div class="empty-state"><div class="icon">📋</div><p>No notices.</p></div>';
      return;
    }
    const typeColors = { general: 'badge-blue', exam: 'badge-amber', event: 'badge-green', holiday: 'badge-purple', urgent: 'badge-red' };
    body.innerHTML = data.map(n => `
      <div class="notice-card">
        <div class="flex align-center justify-between">
          <h4>${n.title}</h4>
          <span class="badge ${typeColors[n.type] || 'badge-gray'}">${n.type}</span>
        </div>
        <p>${n.content}</p>
        <div class="notice-meta">
          Posted by ${n.published_by_name || 'Admin'} · ${new Date(n.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
          ${currentUser.role === 'admin' ? `<button class="btn btn-danger btn-sm" style="margin-left:12px" onclick="deleteNotice(${n.id})">Remove</button>` : ''}
        </div>
      </div>
    `).join('');
  } catch (err) {
    body.innerHTML = `<p class="text-muted">${err.message}</p>`;
  }
}

async function submitNotice(e) {
  e.preventDefault();
  try {
    await apiFetch('/notices', {
      method: 'POST',
      body: {
        title: document.getElementById('n-title').value,
        content: document.getElementById('n-content').value,
        type: document.getElementById('n-type').value,
        target_role: document.getElementById('n-target').value
      }
    });
    toast('Notice posted!', 'success');
    closeModal('notice-modal');
    loadNotices();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteNotice(id) {
  try {
    await apiFetch(`/notices/${id}`, { method: 'DELETE' });
    toast('Notice removed.', 'success');
    loadNotices();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ── Modal helpers ───────────────────────
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('open');
});

// ── Boot ────────────────────────────────
initApp();
