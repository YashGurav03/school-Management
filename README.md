# 🏫 School Management System

A full-stack web application for managing day-to-day school operations including students, teachers, classes, attendance, exams, fees, and notices — all from a single admin dashboard.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML, CSS, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Auth | JWT (JSON Web Tokens) + bcryptjs |

---

## ✨ Features

- 🔐 **Authentication** — Secure login with JWT and role-based access control (`admin`, `teacher`, `student`)
- 👨‍🎓 **Student Management** — Add, view, update, and delete student records with guardian details
- 👨‍🏫 **Teacher Management** — Manage teacher profiles, departments, and salary info
- 🏛️ **Class Management** — Create classes with sections, academic years, and room numbers
- 📚 **Subject Management** — Assign subjects to classes and link them to teachers
- 🗓️ **Attendance Tracking** — Mark and view attendance with status (Present / Absent / Late / Excused)
- 📝 **Exam & Results** — Create exams, record marks, assign grades
- 💰 **Fee Management** — Define fee structures and track payments with multiple payment methods
- 📢 **Notice Board** — Publish announcements targeted to specific roles (All / Students / Teachers)
- 📊 **Dashboard** — Overview of key stats across the school

---

## 📁 Project Structure

```
school-management/
├── backend/
│   ├── config/
│   │   ├── db.js              # MySQL connection pool
│   │   └── schema.sql         # Database schema + seed data
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── teacherController.js
│   │   ├── classController.js
│   │   ├── examController.js
│   │   ├── feeController.js
│   │   ├── attendanceController.js
│   │   ├── noticeController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   └── auth.js            # JWT authenticate & authorize middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── students.js
│   │   ├── teachers.js
│   │   ├── classes.js
│   │   ├── subjects.js
│   │   ├── attendance.js
│   │   ├── exams.js
│   │   ├── fees.js
│   │   └── notices.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    └── public/
        ├── index.html
        ├── css/
        │   └── style.css
        └── js/
            └── app.js
```

---

## ⚙️ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v16+
- [MySQL](https://www.mysql.com/) v8+
- npm

---

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/school-management.git
cd school-management
```

---

### 2. Set Up the Database

Open **MySQL Workbench** (or any MySQL client) and run the schema file:

```sql
SOURCE backend/config/schema.sql;
```

This will:
- Create the `school_management` database
- Create all required tables
- Seed sample data including an **admin user**, subjects, classes, and notices

---

### 3. Configure Environment Variables

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=school_management

JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
```

---

### 4. Install Dependencies & Start the Server

```bash
cd backend
npm install
npm run dev      # development (nodemon)
# or
npm start        # production
```

The server starts at **http://localhost:5000**

The frontend is served statically from the same server — just open your browser at `http://localhost:5000`.

---

## 🔑 Default Admin Credentials

```
Email:    admin@school.com
Password: Admin@123
```

> ⚠️ Change these credentials immediately in a production environment.

---

## 🌐 API Endpoints

All API routes are prefixed with `/api`. Protected routes require a `Bearer <token>` header.

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | ❌ | Login |
| POST | `/api/auth/register` | ✅ | Register user |
| GET | `/api/auth/profile` | ✅ | Get current user profile |
| PUT | `/api/auth/change-password` | ✅ | Change password |
| GET | `/api/dashboard` | ✅ | Dashboard stats |
| GET/POST | `/api/students` | ✅ | List / Create students |
| GET/PUT/DELETE | `/api/students/:id` | ✅ | Get / Update / Delete student |
| GET/POST | `/api/teachers` | ✅ | List / Create teachers |
| GET/PUT/DELETE | `/api/teachers/:id` | ✅ | Get / Update / Delete teacher |
| GET/POST | `/api/classes` | ✅ | List / Create classes |
| GET/POST | `/api/subjects` | ✅ | List / Create subjects |
| GET/POST | `/api/attendance` | ✅ | Get / Mark attendance |
| GET/POST | `/api/exams` | ✅ | List / Create exams |
| GET/POST | `/api/fees` | ✅ | Fee structure / payments |
| GET/POST | `/api/notices` | ✅ | List / Create notices |
| GET | `/api/health` | ❌ | Health check |

> **Role-based access:** Create, Update, and Delete operations are restricted to users with the `admin` role.

---

## 🗄️ Database Schema

Key tables and their relationships:

```
users ──────────────────────────────────────┐
  ↓ (user_id)                               │
students ──→ classes ──→ class_subjects ←── subjects
  ↓                          ↑
attendance             teachers (user_id → users)
  ↓
exam_results ←── exams ──→ classes
  ↓
fee_payments ←── fee_structure ──→ classes

notices (published_by → users)
```

---

## 🛡️ Security

- Passwords are hashed using **bcryptjs** (salt rounds: 10)
- Authentication via **JWT** tokens (default expiry: 7 days)
- Role-based route authorization (`admin` / `teacher` / `student`)
- Environment variables used for all sensitive config — never hardcoded

---

## 📦 Dependencies

```json
{
  "bcryptjs": "^2.4.3",
  "cors": "^2.8.5",
  "dotenv": "^16.0.3",
  "express": "^4.18.2",
  "express-validator": "^7.0.1",
  "jsonwebtoken": "^9.0.0",
  "mysql2": "^3.3.3"
}
```

---

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

> Built with ❤️ as part of a full-stack web development internship project.
