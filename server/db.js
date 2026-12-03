const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'database.sqlite');
const uploadsDir = path.join(__dirname, '..', 'uploads');
const avatarsDir = path.join(uploadsDir, 'avatars');
const backupsDir = path.join(__dirname, '..', 'backups');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(avatarsDir)) fs.mkdirSync(avatarsDir, { recursive: true });
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id VARCHAR(50) UNIQUE,
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role TEXT CHECK(role IN ('student', 'admin')) NOT NULL DEFAULT 'student',
      course_department VARCHAR(100),
      year_level INTEGER DEFAULT 1,
      status TEXT CHECK(status IN ('active', 'deactivated', 'pending')) NOT NULL DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code VARCHAR(30) NOT NULL UNIQUE,
      title VARCHAR(150) NOT NULL,
      department VARCHAR(100) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(100) NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS academic_resources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      subject_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      uploader_id INTEGER NOT NULL,
      file_path VARCHAR(255) NOT NULL,
      original_filename VARCHAR(255) NOT NULL,
      file_type VARCHAR(50) NOT NULL,
      file_size_bytes INTEGER NOT NULL,
      course VARCHAR(100) DEFAULT 'BS Information Technology',
      academic_year VARCHAR(20),
      semester VARCHAR(20),
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected', 'archived')) NOT NULL DEFAULT 'pending',
      rejection_reason TEXT,
      moderated_by INTEGER,
      moderated_at DATETIME,
      download_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE RESTRICT,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
      FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (moderated_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS download_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resource_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      ip_address VARCHAR(45),
      downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resource_id) REFERENCES academic_resources(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ratings_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resource_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      rating INTEGER CHECK(rating BETWEEN 1 AND 5) NOT NULL,
      review_text TEXT,
      is_flagged INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(resource_id, user_id),
      FOREIGN KEY (resource_id) REFERENCES academic_resources(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS resource_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resource_id INTEGER NOT NULL,
      reported_by INTEGER NOT NULL,
      reason TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'reviewed', 'dismissed')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (resource_id) REFERENCES academic_resources(id) ON DELETE CASCADE,
      FOREIGN KEY (reported_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action VARCHAR(100) NOT NULL,
      details TEXT,
      ip_address VARCHAR(45),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS system_announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title VARCHAR(200) NOT NULL,
      content TEXT NOT NULL,
      priority TEXT CHECK(priority IN ('normal', 'high', 'urgent')) DEFAULT 'normal',
      posted_by INTEGER NOT NULL,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (posted_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS system_backups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename VARCHAR(255) NOT NULL,
      file_path VARCHAR(255) NOT NULL,
      file_size_bytes INTEGER NOT NULL,
      backup_type TEXT CHECK(backup_type IN ('database', 'full_archive')) NOT NULL,
      created_by INTEGER NOT NULL,
      status TEXT CHECK(status IN ('success', 'failed')) DEFAULT 'success',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS shoutbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      category TEXT CHECK(category IN ('general', 'request', 'study_group', 'exam_prep')) DEFAULT 'general',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_cors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      student_no VARCHAR(50),
      academic_term VARCHAR(100),
      year_level INTEGER,
      program VARCHAR(150),
      section VARCHAR(50),
      file_path VARCHAR(255),
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS student_enrolled_subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      cor_id INTEGER,
      academic_term VARCHAR(100),
      subject_code VARCHAR(50) NOT NULL,
      subject_title VARCHAR(200) NOT NULL,
      section VARCHAR(50),
      schedule VARCHAR(100),
      faculty VARCHAR(150),
      is_current INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (cor_id) REFERENCES student_cors(id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_resources_status ON academic_resources(status);
    CREATE INDEX IF NOT EXISTS idx_resources_subject ON academic_resources(subject_id);
    CREATE INDEX IF NOT EXISTS idx_resources_category ON academic_resources(category_id);
    CREATE INDEX IF NOT EXISTS idx_resources_uploader ON academic_resources(uploader_id);
    CREATE INDEX IF NOT EXISTS idx_downloads_resource ON download_records(resource_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_resource ON ratings_reviews(resource_id);
    CREATE INDEX IF NOT EXISTS idx_shoutbox_created ON shoutbox(created_at);
    CREATE INDEX IF NOT EXISTS idx_enrolled_user ON student_enrolled_subjects(user_id);
    CREATE INDEX IF NOT EXISTS idx_enrolled_current ON student_enrolled_subjects(is_current);
  `);

  // Migration check for course column
  const cols = db.prepare('PRAGMA table_info(academic_resources)').all();
  if (!cols.some(c => c.name === 'course')) {
    db.exec("ALTER TABLE academic_resources ADD COLUMN course VARCHAR(100) DEFAULT 'BS Information Technology'");
    try {
      db.prepare("UPDATE academic_resources SET course = 'BS Information Technology' WHERE id IN (1, 2, 4)").run();
      db.prepare("UPDATE academic_resources SET course = 'BS Computer Science' WHERE id = 3").run();
      db.prepare("UPDATE academic_resources SET course = 'BS Computer Engineering' WHERE id = 5").run();
      db.prepare("UPDATE academic_resources SET course = 'General Education' WHERE id = 6").run();
    } catch (e) {}
  }

  // Migration check for users table (first_name, middle_name, last_name, avatar_url, avatar_updated_at)
  const userCols = db.prepare('PRAGMA table_info(users)').all();
  if (!userCols.some(c => c.name === 'first_name')) {
    db.exec("ALTER TABLE users ADD COLUMN first_name VARCHAR(100)");
  }
  if (!userCols.some(c => c.name === 'middle_name')) {
    db.exec("ALTER TABLE users ADD COLUMN middle_name VARCHAR(100)");
  }
  if (!userCols.some(c => c.name === 'last_name')) {
    db.exec("ALTER TABLE users ADD COLUMN last_name VARCHAR(100)");
  }
  if (!userCols.some(c => c.name === 'avatar_url')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(255)");
  }
  if (!userCols.some(c => c.name === 'avatar_updated_at')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_updated_at DATETIME");
  }
  if (!userCols.some(c => c.name === 'two_factor_enabled')) {
    db.exec("ALTER TABLE users ADD COLUMN two_factor_enabled INTEGER DEFAULT 0");
  }
  if (!userCols.some(c => c.name === 'two_factor_secret')) {
    db.exec("ALTER TABLE users ADD COLUMN two_factor_secret VARCHAR(100)");
  }
  if (!userCols.some(c => c.name === 'two_factor_temp_secret')) {
    db.exec("ALTER TABLE users ADD COLUMN two_factor_temp_secret VARCHAR(100)");
  }

  // Backfill first_name, middle_name, last_name if any are empty
  const usersToBackfill = db.prepare('SELECT id, full_name FROM users WHERE first_name IS NULL').all();
  for (const u of usersToBackfill) {
    const { firstName, middleName, lastName } = splitFullName(u.full_name);
    db.prepare('UPDATE users SET first_name = ?, middle_name = ?, last_name = ? WHERE id = ?')
      .run(firstName, middleName || null, lastName, u.id);
  }

  // Ensure initial shoutbox entries exist
  seedShoutboxData();

  seedInitialData();
}

function splitFullName(fullName) {
  if (!fullName) return { firstName: '', middleName: '', lastName: '' };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], middleName: '', lastName: parts[0] === 'Admin' ? 'Admin' : '' };
  }
  if (parts.length === 2) {
    return { firstName: parts[0], middleName: '', lastName: parts[1] };
  }
  const last = parts[parts.length - 1];
  const secondLast = parts[parts.length - 2];
  if (secondLast.length <= 2 || secondLast.endsWith('.')) {
    const first = parts.slice(0, parts.length - 2).join(' ');
    return { firstName: first, middleName: secondLast, lastName: last };
  }
  const first = parts.slice(0, parts.length - 1).join(' ');
  return { firstName: first, middleName: '', lastName: last };
}

function seedShoutboxData() {
  const shoutCount = db.prepare('SELECT COUNT(*) as count FROM shoutbox').get().count;
  if (shoutCount > 0) return;

  const users = db.prepare('SELECT id, full_name, role FROM users').all();
  if (users.length === 0) return;

  const admin = users.find(u => u.role === 'admin') || users[0];
  const students = users.filter(u => u.role === 'student');

  const insertShout = db.prepare(`
    INSERT INTO shoutbox (user_id, message, category, created_at)
    VALUES (?, ?, ?, datetime('now', ?))
  `);

  if (students.length >= 1) {
    insertShout.run(students[0].id, "Good luck sa lahat ng 3rd Year BSIT para sa SYSAD Proposal Defense this week! Kaya natin to Red Foxes!", 'exam_prep', '-180 minutes');
  }
  if (students.length >= 2) {
    insertShout.run(students[1].id, "LF: Sino may reviewer for ITEC 311 (Systems Analysis & Design) Chapter 3 DFD Diagrams? Paki-upload po sa catalog salamat!", 'request', '-120 minutes');
  }
  if (students.length >= 3) {
    insertShout.run(students[2].id, "Uploaded na po yung complete reviewer for Data Structures & Algorithms (Trees and Graphs)! Check niyo nalang sa catalog under BSCS.", 'general', '-75 minutes');
  }
  if (students.length >= 4) {
    insertShout.run(students[3].id, "Study group for Database Management Systems (ITEC 222) mamayang 4:00 PM sa CCS Study Lounge room 304. Sino gusto sumabay?", 'study_group', '-30 minutes');
  }
  if (admin) {
    insertShout.run(admin.id, "Announcement: Please ensure all uploaded materials adhere to academic integrity standards. Prohibited content will be automatically rejected by moderation.", 'general', '-15 minutes');
  }
}

function seedInitialData() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  if (userCount > 0) return; // already seeded

  console.log('Seeding initial system data...');

  const passwordHash = bcrypt.hashSync('Password123!', 10);
  const adminPasswordHash = bcrypt.hashSync('Admin123!', 10);

  // Insert Users
  const insertUser = db.prepare(`
    INSERT INTO users (student_id, full_name, email, password_hash, role, course_department, year_level, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const adminId = insertUser.run(
    null,
    'System Administrator',
    'admin@earist.edu.ph',
    adminPasswordHash,
    'admin',
    'College of Computer Studies',
    null,
    'active'
  ).lastInsertRowid;

  const student1Id = insertUser.run(
    '2023-01452',
    'Mary Ann D. Baron',
    'maryann.baron@earist.edu.ph',
    passwordHash,
    'student',
    'BS Information Technology',
    3,
    'active'
  ).lastInsertRowid;

  const student2Id = insertUser.run(
    '2023-01488',
    'Richard John S. Miranda',
    'richard.miranda@earist.edu.ph',
    passwordHash,
    'student',
    'BS Information Technology',
    3,
    'active'
  ).lastInsertRowid;

  const student3Id = insertUser.run(
    '2023-01502',
    'Allissa Grace V. Bernardo',
    'allissa.bernardo@earist.edu.ph',
    passwordHash,
    'student',
    'BS Computer Science',
    2,
    'active'
  ).lastInsertRowid;

  const student4Id = insertUser.run(
    '2023-01511',
    'Giane Carla G. Pinlac',
    'giane.pinlac@earist.edu.ph',
    passwordHash,
    'student',
    'BS Information Technology',
    3,
    'active'
  ).lastInsertRowid;

  // Insert Categories
  const insertCategory = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
  const catReviewer = insertCategory.run('Reviewers', 'Exam and quiz reviewers, summary pointers and flashcards').lastInsertRowid;
  const catNotes = insertCategory.run('Lecture Notes', 'Handwritten or typed lecture summaries and presentation slides').lastInsertRowid;
  const catStudyGuides = insertCategory.run('Study Guides', 'Topic roadmaps, reference guides, formulas and cheat sheets').lastInsertRowid;
  const catLabManuals = insertCategory.run('Laboratory Manuals', 'Lab activities, sample code solutions, and hands-on exercises').lastInsertRowid;
  const catPresentations = insertCategory.run('Presentations', 'Class reports, slide decks, and seminar notes').lastInsertRowid;
  const catResearch = insertCategory.run('Research Materials', 'Academic papers, methodology templates, and capstone documentation').lastInsertRowid;

  // Insert Subjects
  const insertSubject = db.prepare('INSERT INTO subjects (code, title, department) VALUES (?, ?, ?)');
  const subSysad = insertSubject.run('ITEC311', 'Systems Analysis and Design', 'College of Computer Studies').lastInsertRowid;
  const subDbms = insertSubject.run('ITEC222', 'Database Management Systems', 'College of Computer Studies').lastInsertRowid;
  const subDsa = insertSubject.run('COEN301', 'Data Structures and Algorithms', 'College of Engineering').lastInsertRowid;
  const subWeb = insertSubject.run('ITEC214', 'Web Systems and Technologies', 'College of Computer Studies').lastInsertRowid;
  const subNetwork = insertSubject.run('ITEC315', 'Networking and Security Administration', 'College of Computer Studies').lastInsertRowid;
  const subMath = insertSubject.run('MATH101', 'Calculus with Analytic Geometry', 'College of Arts and Sciences').lastInsertRowid;

  // Helper to create sample file in uploads/
  function createSampleFile(fileName, content) {
    const fullPath = path.join(uploadsDir, fileName);
    fs.writeFileSync(fullPath, content, 'utf8');
    return fileName;
  }

  const file1 = createSampleFile('sysad_midterm_comprehensive_reviewer.pdf', 'EARIST Systems Analysis and Design Comprehensive Midterm Reviewer\nTopics: SDLC, DFD Level 0, Level 1, ERD, Use Case Diagrams, Architectural Patterns.');
  const file2 = createSampleFile('dbms_normalization_cheatsheet.pdf', 'Database Management Systems - 1NF, 2NF, 3NF, BCNF Normalization Cheatsheet with sample schemas and SQL queries.');
  const file3 = createSampleFile('dsa_binary_trees_graphs_notes.docx', 'Data Structures & Algorithms: Binary Search Trees, Graph Traversals (DFS/BFS), Dijkstra algorithm notes.');
  const file4 = createSampleFile('webtech_react_rest_api_guide.pdf', 'Web Systems & Technologies: Full-Stack React + Express RESTful API implementation and authentication guide.');
  const file5 = createSampleFile('network_ip_subnetting_practice.pdf', 'Networking Administration: IPv4 and IPv6 VLSM Subnetting Practice Guide with Step-by-Step Solutions.');
  const file6 = createSampleFile('pending_unmoderated_cheatsheet.pdf', 'Sample submission awaiting moderation by Admin.');

  // Insert Academic Resources
  const insertResource = db.prepare(`
    INSERT INTO academic_resources (
      title, description, subject_id, category_id, uploader_id, file_path, original_filename,
      file_type, file_size_bytes, academic_year, semester, status, download_count, moderated_by, moderated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const res1 = insertResource.run(
    'Systems Analysis and Design (SYSAD) Midterm Reviewer',
    'Comprehensive study notes covering SDLC methodologies, Data Flow Diagrams (Context, Level 0, Level 1), and ERD design rules.',
    subSysad,
    catReviewer,
    student1Id,
    file1,
    'SYSAD_Midterm_Reviewer_2026.pdf',
    'pdf',
    1024 * 340,
    '2025-2026',
    '2nd Semester',
    'approved',
    42,
    adminId,
    new Date().toISOString()
  ).lastInsertRowid;

  const res2 = insertResource.run(
    'Database Normalization & SQL Queries Cheatsheet',
    'Step-by-step walk-through of 1NF, 2NF, and 3NF normalization, with primary/foreign key constraint rules and join optimization.',
    subDbms,
    catStudyGuides,
    student2Id,
    file2,
    'DBMS_Normalization_Guide.pdf',
    'pdf',
    1024 * 180,
    '2025-2026',
    '1st Semester',
    'approved',
    35,
    adminId,
    new Date().toISOString()
  ).lastInsertRowid;

  const res3 = insertResource.run(
    'DSA Binary Search Trees & Graph Algorithms Notes',
    'Detailed explanations of BST insertions, tree rotations, BFS, DFS, and topological sort with diagrams and complexity analysis.',
    subDsa,
    catNotes,
    student3Id,
    file3,
    'DSA_Lecture_Notes_Trees_Graphs.docx',
    'docx',
    1024 * 520,
    '2025-2026',
    '1st Semester',
    'approved',
    19,
    adminId,
    new Date().toISOString()
  ).lastInsertRowid;

  const res4 = insertResource.run(
    'Modern Web Dev: React & REST API Architecture',
    'Practical handbook for building decoupled web architectures, JWT session tokens, and responsive UI interfaces.',
    subWeb,
    catLabManuals,
    student4Id,
    file4,
    'WebTech_React_Node_Guide.pdf',
    'pdf',
    1024 * 410,
    '2025-2026',
    '2nd Semester',
    'approved',
    28,
    adminId,
    new Date().toISOString()
  ).lastInsertRowid;

  const res5 = insertResource.run(
    'Network VLSM Subnetting Cheat Sheet & Practice Sets',
    'CIDR notations, subnet masks, wildcard masks, and host capacity calculations for Cisco CCNA and networking midterms.',
    subNetwork,
    catReviewer,
    student1Id,
    file5,
    'Networking_Subnetting_Practice.pdf',
    'pdf',
    1024 * 150,
    '2025-2026',
    '2nd Semester',
    'approved',
    51,
    adminId,
    new Date().toISOString()
  ).lastInsertRowid;

  // Insert a pending resource for testing admin moderation
  insertResource.run(
    'Advanced Calculus Practice Problem Set with Solutions',
    'Uploaded student compilation of integration by parts and differential equation sample problems for peer review.',
    subMath,
    catReviewer,
    student3Id,
    file6,
    'Calculus_Sample_Problems.pdf',
    'pdf',
    1024 * 220,
    '2025-2026',
    '2nd Semester',
    'pending',
    0,
    null,
    null
  );

  // Insert Ratings & Reviews
  const insertReview = db.prepare(`
    INSERT INTO ratings_reviews (resource_id, user_id, rating, review_text)
    VALUES (?, ?, ?, ?)
  `);

  insertReview.run(res1, student2Id, 5, 'Sobrang laking tulong para sa midterm defense at exam! Clear ang explanations ng DFD.');
  insertReview.run(res1, student3Id, 5, 'Clean formatting and accurate diagrams. Highly recommended for CCS students.');
  insertReview.run(res2, student1Id, 4, 'Very straightforward guide for 3NF normalization. Saved our team in DBMS laboratory.');
  insertReview.run(res5, student4Id, 5, 'The subnetting table made everything click! 5 stars.');

  // Insert Download Records
  const insertDownload = db.prepare(`
    INSERT INTO download_records (resource_id, user_id, ip_address)
    VALUES (?, ?, ?)
  `);
  insertDownload.run(res1, student2Id, '127.0.0.1');
  insertDownload.run(res1, student3Id, '127.0.0.1');
  insertDownload.run(res2, student1Id, '127.0.0.1');
  insertDownload.run(res5, student4Id, '127.0.0.1');

  // Insert System Announcements
  const insertAnnouncement = db.prepare(`
    INSERT INTO system_announcements (title, content, priority, posted_by)
    VALUES (?, ?, ?, ?)
  `);
  insertAnnouncement.run(
    'Welcome to EARIST Student Academic Resource Exchange',
    'Students can now upload and share reviewers, lecture notes, and study guides for the current academic semester. Please ensure all uploads are verified and adhere to academic integrity standards.',
    'high',
    adminId
  );
  insertAnnouncement.run(
    'Scheduled System Maintenance & Cloud Backup Notice',
    'Routine database optimization and archival will take place every Sunday at 11:00 PM. No downtime expected.',
    'normal',
    adminId
  );

  // Insert Activity Logs
  const insertLog = db.prepare(`
    INSERT INTO activity_logs (user_id, action, details, ip_address)
    VALUES (?, ?, ?, ?)
  `);
  insertLog.run(adminId, 'SYSTEM_INIT', 'Initial database schema and seeds generated successfully.', '127.0.0.1');
  insertLog.run(student1Id, 'UPLOAD_RESOURCE', 'Uploaded SYSAD Midterm Reviewer.', '127.0.0.1');
  insertLog.run(adminId, 'MODERATE_APPROVE', 'Approved resource ID 1 (SYSAD Reviewer).', '127.0.0.1');

  console.log('Database initialized and seeded successfully.');
}

initDatabase();

module.exports = db;
