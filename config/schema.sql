-- ============================================
-- School Management System - Database Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS school_management;
USE school_management;

-- Users table (admin, teacher, student roles)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'teacher', 'student') DEFAULT 'student',
  phone VARCHAR(20),
  address TEXT,
  profile_image VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Classes table
CREATE TABLE IF NOT EXISTS classes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  section VARCHAR(10) NOT NULL,
  academic_year VARCHAR(10) NOT NULL,
  room_number VARCHAR(20),
  capacity INT DEFAULT 40,
  class_teacher_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (class_teacher_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_class_section_year (name, section, academic_year)
);

-- Students table (extends users)
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  roll_number VARCHAR(20) UNIQUE NOT NULL,
  class_id INT,
  date_of_birth DATE,
  gender ENUM('male', 'female', 'other'),
  blood_group VARCHAR(5),
  admission_date DATE DEFAULT (CURRENT_DATE),
  guardian_name VARCHAR(100),
  guardian_phone VARCHAR(20),
  guardian_email VARCHAR(150),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
);

-- Teachers table (extends users)
CREATE TABLE IF NOT EXISTS teachers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  employee_id VARCHAR(20) UNIQUE NOT NULL,
  department VARCHAR(100),
  qualification VARCHAR(200),
  experience_years INT DEFAULT 0,
  date_of_joining DATE DEFAULT (CURRENT_DATE),
  salary DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  description TEXT,
  credits INT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Class Subjects (which subjects are taught in which class by which teacher)
CREATE TABLE IF NOT EXISTS class_subjects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  subject_id INT NOT NULL,
  teacher_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_class_subject (class_id, subject_id)
);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  class_id INT NOT NULL,
  date DATE NOT NULL,
  status ENUM('present', 'absent', 'late', 'excused') DEFAULT 'present',
  remarks VARCHAR(255),
  marked_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_attendance (student_id, date)
);

-- Exams table
CREATE TABLE IF NOT EXISTS exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type ENUM('unit_test', 'midterm', 'final', 'quiz', 'assignment') DEFAULT 'unit_test',
  class_id INT NOT NULL,
  subject_id INT NOT NULL,
  exam_date DATE,
  total_marks INT NOT NULL,
  passing_marks INT,
  duration_minutes INT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Exam Results table
CREATE TABLE IF NOT EXISTS exam_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  student_id INT NOT NULL,
  marks_obtained DECIMAL(5, 2),
  grade VARCHAR(5),
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE KEY unique_exam_result (exam_id, student_id)
);

-- Fee Structure table
CREATE TABLE IF NOT EXISTS fee_structure (
  id INT AUTO_INCREMENT PRIMARY KEY,
  class_id INT NOT NULL,
  fee_type ENUM('tuition', 'transport', 'library', 'sports', 'lab', 'miscellaneous') NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  academic_year VARCHAR(10) NOT NULL,
  due_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
);

-- Fee Payments table
CREATE TABLE IF NOT EXISTS fee_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  fee_structure_id INT NOT NULL,
  amount_paid DECIMAL(10, 2) NOT NULL,
  payment_date DATE DEFAULT (CURRENT_DATE),
  payment_method ENUM('cash', 'online', 'cheque', 'dd') DEFAULT 'cash',
  transaction_id VARCHAR(100),
  status ENUM('pending', 'paid', 'partial', 'overdue') DEFAULT 'paid',
  remarks VARCHAR(255),
  received_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (fee_structure_id) REFERENCES fee_structure(id) ON DELETE CASCADE,
  FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Notices/Announcements table
CREATE TABLE IF NOT EXISTS notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  content TEXT NOT NULL,
  type ENUM('general', 'exam', 'event', 'holiday', 'urgent') DEFAULT 'general',
  target_role ENUM('all', 'student', 'teacher', 'admin') DEFAULT 'all',
  is_active BOOLEAN DEFAULT TRUE,
  published_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (published_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- Seed Data
-- ============================================

-- Admin user (password: Admin@123)
INSERT IGNORE INTO users (name, email, password, role, phone) VALUES
('Admin User', 'admin@school.com', '$2a$10$XKjkOlRSMBsBFZ.k4nqUY.Zf0FfEEpiHqcP2MdceSRLSvPYfcjTOC', 'admin', '9999999999');

-- Sample subjects
INSERT IGNORE INTO subjects (name, code, description, credits) VALUES
('Mathematics', 'MATH101', 'Core mathematics curriculum', 4),
('English', 'ENG101', 'English language and literature', 4),
('Science', 'SCI101', 'General science', 4),
('Social Studies', 'SST101', 'History, geography and civics', 3),
('Computer Science', 'CS101', 'Introduction to computing', 3),
('Physical Education', 'PE101', 'Sports and physical education', 2);

-- Sample classes
INSERT IGNORE INTO classes (name, section, academic_year, room_number, capacity) VALUES
('Grade 1', 'A', '2024-25', 'R101', 35),
('Grade 1', 'B', '2024-25', 'R102', 35),
('Grade 5', 'A', '2024-25', 'R501', 40),
('Grade 8', 'A', '2024-25', 'R801', 40),
('Grade 10', 'A', '2024-25', 'R1001', 45),
('Grade 12', 'A', '2024-25', 'R1201', 45);

-- Sample notice
INSERT IGNORE INTO notices (title, content, type, target_role, published_by) VALUES
('Welcome to School Management System', 'Welcome to the new academic year 2024-25! We wish all students and staff a productive year ahead.', 'general', 'all', 1),
('Annual Sports Day', 'Annual Sports Day will be held on December 15, 2024. All students are encouraged to participate.', 'event', 'all', 1);
