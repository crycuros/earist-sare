const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'database.sqlite');
const uploadsDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = OFF'); // temporarily for clean re-seeding

console.log('Resetting and seeding real EARIST academic dataset...');

// Wipe existing data cleanly
db.exec(`
  DELETE FROM ratings_reviews;
  DELETE FROM download_records;
  DELETE FROM resource_reports;
  DELETE FROM activity_logs;
  DELETE FROM academic_resources;
  DELETE FROM system_announcements;
  DELETE FROM subjects;
  DELETE FROM categories;
  DELETE FROM users;
  DELETE FROM sqlite_sequence;
`);

db.pragma('foreign_keys = ON');

// 1. SEED USERS (Real EARIST Project Team + Students across Departments)
const passHash = bcrypt.hashSync('Password123!', 10);
const adminPassHash = bcrypt.hashSync('Admin123!', 10);

const insertUser = db.prepare(`
  INSERT INTO users (student_id, full_name, email, password_hash, role, course_department, year_level, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const uAdmin = insertUser.run(
  null,
  'Admin',
  'admin@earist.edu.ph',
  adminPassHash,
  'admin',
  'College of Computer Studies',
  null,
  'active'
).lastInsertRowid;

const uBaron = insertUser.run(
  '2023-01452',
  'Mary Ann D. Baron',
  'maryann.baron@earist.edu.ph',
  passHash,
  'student',
  'BS Information Technology',
  3,
  'active'
).lastInsertRowid;

const uMiranda = insertUser.run(
  '2023-01488',
  'Richard John S. Miranda',
  'richard.miranda@earist.edu.ph',
  passHash,
  'student',
  'BS Information Technology',
  3,
  'active'
).lastInsertRowid;

const uBernardo = insertUser.run(
  '2023-01502',
  'Allissa Grace V. Bernardo',
  'allissa.bernardo@earist.edu.ph',
  passHash,
  'student',
  'BS Computer Science',
  3,
  'active'
).lastInsertRowid;

const uPinlac = insertUser.run(
  '2023-01511',
  'Giane Carla G. Pinlac',
  'giane.pinlac@earist.edu.ph',
  passHash,
  'student',
  'BS Information Technology',
  3,
  'active'
).lastInsertRowid;

const uCpE = insertUser.run(
  '2023-02104',
  'Christian Dave Mendoza',
  'christian.mendoza@earist.edu.ph',
  passHash,
  'student',
  'BS Computer Engineering',
  3,
  'active'
).lastInsertRowid;

const uBA = insertUser.run(
  '2024-03291',
  'Kimberly Joy Santos',
  'kimberly.santos@earist.edu.ph',
  passHash,
  'student',
  'BS Business Administration',
  2,
  'active'
).lastInsertRowid;

// 2. SEED CATEGORIES
const insertCat = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
const cRev = insertCat.run('Reviewers', 'Midterm & Final exam reviewers, summary pointers, mock questions, and flashcards.').lastInsertRowid;
const cNotes = insertCat.run('Lecture Notes', 'Professor lecture summaries, slide deck transcriptions, and formula sheets.').lastInsertRowid;
const cGuide = insertCat.run('Study Guides', 'Topic roadmaps, step-by-step tutorials, algorithm explanations, and cheat sheets.').lastInsertRowid;
const cLab = insertCat.run('Laboratory Manuals', 'Hands-on programming laboratory activities, wiring schematics, and SQL exercises.').lastInsertRowid;
const cResearch = insertCat.run('Research & Capstone', 'Methodology templates, system architecture documentation, and capstone chapters.').lastInsertRowid;

// 3. SEED SUBJECTS
const insertSub = db.prepare('INSERT INTO subjects (code, title, department) VALUES (?, ?, ?)');
const sSysad = insertSub.run('ITEC 311', 'Systems Analysis and Design', 'College of Computer Studies').lastInsertRowid;
const sDbms = insertSub.run('ITEC 222', 'Database Management Systems', 'College of Computer Studies').lastInsertRowid;
const sWeb = insertSub.run('ITEC 214', 'Web Systems and Technologies', 'College of Computer Studies').lastInsertRowid;
const sNet = insertSub.run('ITEC 315', 'Networking and Security Administration', 'College of Computer Studies').lastInsertRowid;
const sSec = insertSub.run('ITEC 323', 'Information Assurance and Security', 'College of Computer Studies').lastInsertRowid;
const sDsa = insertSub.run('COEN 301', 'Data Structures and Algorithms', 'College of Engineering').lastInsertRowid;
const sMath = insertSub.run('MATH 101', 'Calculus 1 with Analytic Geometry', 'College of Arts and Sciences').lastInsertRowid;
const sRizal = insertSub.run('GE 009', 'The Life and Works of Jose Rizal', 'College of Arts and Sciences').lastInsertRowid;
const sMktg = insertSub.run('BSBA 201', 'Principles of Marketing and Consumer Behavior', 'College of Business and Public Administration').lastInsertRowid;

// Helper to write realistic file content to uploads/
function writeRealDocument(filename, title, content) {
  const filepath = path.join(uploadsDir, filename);
  const fullContent = `================================================================================
EULOGIO "AMANG" RODRIGUEZ INSTITUTE OF SCIENCE AND TECHNOLOGY
COLLEGE OF COMPUTER STUDIES / COLLEGE OF ENGINEERING
ACADEMIC RESOURCE EXCHANGE (SARE) — STUDY MATERIAL REPOSITORY
================================================================================
DOCUMENT TITLE: ${title}
INSTITUTION: EARIST Manila (Nagtahan, Sampaloc, Manila)
ACADEMIC YEAR: 2025-2026 (2nd Semester)
VERIFICATION: Vetted & Approved by EARIST SARE Academic Moderation Team
================================================================================

${content}

================================================================================
END OF STUDY DOCUMENT — EARIST ACADEMIC RESOURCE EXCHANGE (SARE 2026)
Preserve academic integrity. Use for personal study and peer learning only.
================================================================================
`;
  fs.writeFileSync(filepath, fullContent, 'utf8');
  const stat = fs.statSync(filepath);
  return { filename, size: stat.size };
}

// Write real study documents
const doc1 = writeRealDocument(
  'ITEC311_SYSAD_Comprehensive_Midterm_Reviewer.pdf',
  'Systems Analysis and Design (ITEC 311) — Complete Midterm Reviewer & DFD Guide',
  `MODULE 1: SYSTEMS DEVELOPMENT LIFE CYCLE (SDLC)
- Planning: Project initiation, feasibility analysis (technical, economic, operational, schedule, legal).
- Analysis: Requirements determination, gathering techniques (interviews, questionnaires, observation, JAD).
- Design: Architectural design, database schema, user interface design, DFD Level 0 & Level 1.
- Implementation: Coding, unit testing, integration testing, direct cutover vs parallel conversion.
- Maintenance: Corrective, adaptive, perfective, and preventive maintenance.

MODULE 2: DATA FLOW DIAGRAMS (DFD) RULES
- Context Diagram (Level 0): Shows system boundary, single central process 0.0, external entities (Student, Admin), and primary external data flows. No data stores appear at Level 0.
- Level 0 DFD (Explosion): Decomposes Process 0.0 into 1.0 (Manage User Accounts), 2.0 (Search & Manage Resources), 3.0 (Manage Downloads), 4.0 (Manage Ratings & Reviews), 5.0 (System Administration). Data stores D1 to D4 are explicitly depicted.
- Rules:
  1. A process must have at least one input and at least one output (no Black Holes or Miracles).
  2. Data cannot flow directly between two external entities or two data stores without passing through a process.
  3. Every data flow label must be a noun phrase describing the information transmitted.`
);

const doc2 = writeRealDocument(
  'ITEC222_Database_Normalization_3NF_SQL_Guide.pdf',
  'Database Management Systems (ITEC 222) — 1NF, 2NF, 3NF Normalization & SQL Queries',
  `PART 1: DATABASE NORMALIZATION RULES
1. First Normal Form (1NF):
   - Eliminate repeating groups and arrays.
   - Each column must contain atomic (indivisible) values.
   - Establish a Primary Key (PK).

2. Second Normal Form (2NF):
   - Must be in 1NF.
   - Eliminate Partial Functional Dependencies: No non-prime attribute may depend on only a part of a composite primary key.

3. Third Normal Form (3NF):
   - Must be in 2NF.
   - Eliminate Transitive Dependencies: No non-key attribute can depend on another non-key attribute (X -> Y where Y -> Z).

PART 2: PRODUCTION SQL QUERIES & OPTIMIZATION
-- Sample Inner Join with Aggregation:
SELECT s.code, s.title, COUNT(r.id) AS total_resources, ROUND(AVG(rev.rating), 2) AS average_rating
FROM subjects s
JOIN academic_resources r ON s.id = r.subject_id
LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
WHERE r.status = 'approved'
GROUP BY s.id
ORDER BY total_resources DESC;`
);

const doc3 = writeRealDocument(
  'COEN301_Data_Structures_Trees_Graphs_Algorithms.docx',
  'Data Structures and Algorithms (COEN 301) — Binary Search Trees, DFS/BFS, & Dijkstra',
  `TOPIC 1: BINARY SEARCH TREES (BST)
- Properties: For every node N, all values in N.left < N.val, and all values in N.right > N.val.
- Time Complexities:
  - Average Search/Insert/Delete: O(log n)
  - Worst Case (Unbalanced/Degenerate): O(n)
  - In-order traversal of a BST yields sorted ascending order.

TOPIC 2: GRAPH TRAVERSAL ALGORITHMS
1. Breadth-First Search (BFS):
   - Uses Queue (FIFO).
   - Explores neighbors level by level.
   - Shortest path in unweighted graphs: O(V + E).

2. Depth-First Search (DFS):
   - Uses Stack (LIFO) or Recursion.
   - Explores path until dead end, then backtracks.
   - Applications: Cycle detection, Topological Sort in DAGs: O(V + E).

TOPIC 3: DIJKSTRA'S SHORTEST PATH ALGORITHM
- Solves single-source shortest path with non-negative edge weights using Min-Priority Queue.
- Complexity: O((V + E) log V).`
);

const doc4 = writeRealDocument(
  'ITEC315_Cisco_VLSM_Subnetting_Practice_CheatSheet.pdf',
  'Networking Administration (ITEC 315) — Variable Length Subnet Masking (VLSM) Guide',
  `VLSM & CIDR CALCULATION REFERENCE TABLE
Prefix | Subnet Mask       | Total IPs | Usable Hosts | Block Size
/24    | 255.255.255.0     | 256       | 254          | 1
/25    | 255.255.255.128   | 128       | 126          | 128
/26    | 255.255.255.192   | 64        | 62           | 64
/27    | 255.255.255.224   | 32        | 30           | 32
/28    | 255.255.255.240   | 16        | 14           | 16
/29    | 255.255.255.248   | 8         | 6            | 8
/30    | 255.255.255.252   | 4         | 2 (Point-to-Point WAN)

FORMULAS:
- Number of Subnets = 2^s (where s is borrowed bits)
- Usable Hosts per Subnet = 2^h - 2 (where h is remaining host bits)`
);

const doc5 = writeRealDocument(
  'ITEC214_Modern_FullStack_React_Node_REST_Architecture.pdf',
  'Web Systems and Technologies (ITEC 214) — React 18, Express REST API, & JWT Authentication',
  `CHAPTER 1: RESTFUL API DESIGN PRINCIPLES
- Statelessness: Each HTTP request contains all necessary context (Authorization Bearer Token).
- Resource URIs: Plural nouns (e.g., /api/resources, /api/users, /api/reviews).
- HTTP Verbs:
  - GET: Idempotent read.
  - POST: Create new resource.
  - PUT: Replace or update existing resource.
  - DELETE: Remove resource.

CHAPTER 2: JSON WEB TOKEN (JWT) SECURITY
- Header (Algorithm & Token Type) . Payload (Claims: id, role, exp) . Signature
- Stored client-side in localStorage or httpOnly cookie.
- Passwords MUST be hashed with Bcrypt (cost factor >= 10) before persisting to database.`
);

const doc6 = writeRealDocument(
  'GE009_Life_and_Works_of_Rizal_Finals_Reviewer.docx',
  'The Life and Works of Jose Rizal (GE 009) — Noli, El Fili, & Historical Essays',
  `KEY THEMES & HISTORICAL CONTEXT:
1. Noli Me Tangere (1887, Berlin):
   - "Touch Me Not" (Social Cancer)
   - Romantic-realist diagnosis of Philippine colonial society under Spanish friarocracy.
   - Key characters: Crisostomo Ibarra, Maria Clara, Elias, Padre Damaso, Sisa, Filosofo Tasio.

2. El Filibusterismo (1891, Ghent):
   - The Reign of Greed.
   - Darker, revolutionary, political sequel.
   - Simoun (wealthy jeweler / disguised Ibarra) plots armed rebellion to rescue Maria Clara and destroy Spanish hegemony.

3. Significant Essays:
   - "Sobre la Indolencia de los Filipinos" (On the Indolence of the Filipinos)
   - "Filipinas Dentro de Cien Años" (The Philippines a Century Hence)`
);

const doc7 = writeRealDocument(
  'MATH101_Calculus_Differential_Integral_CheatSheet.pdf',
  'Calculus 1 with Analytic Geometry (MATH 101) — Differentiation & Integration Formulas',
  `ESSENTIAL DIFFERENTIATION RULES:
- Power Rule: d/dx [x^n] = n * x^(n-1)
- Product Rule: d/dx [u * v] = u'v + uv'
- Quotient Rule: d/dx [u / v] = (u'v - uv') / v^2
- Chain Rule: d/dx [f(g(x))] = f'(g(x)) * g'(x)

ESSENTIAL INTEGRATION FORMULAS:
- Integral of x^n dx = (x^(n+1))/(n+1) + C  (for n != -1)
- Integral of 1/x dx = ln|x| + C
- Integral of e^(kx) dx = (1/k) * e^(kx) + C
- Integration by Parts: Integral u dv = u*v - Integral v du`
);

// 4. INSERT ACADEMIC RESOURCES (Real data with courses)
const insertRes = db.prepare(`
  INSERT INTO academic_resources (
    title, description, subject_id, category_id, course, uploader_id, file_path, original_filename,
    file_type, file_size_bytes, academic_year, semester, status, download_count, moderated_by, moderated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const r1 = insertRes.run(
  'ITEC 311: Systems Analysis and Design (SYSAD) Midterm Reviewer & DFD Master Guide',
  'Comprehensive 2026 midterm examination reviewer for EARIST BSIT students. Features in-depth coverage of SDLC models, Context Diagram (Level 0), Level 0 DFD process decomposition (1.0 - 5.0), Data Dictionary standards, and Entity Relationship Diagram (ERD) cardinality rules.',
  sSysad,
  cRev,
  'BS Information Technology',
  uBaron,
  doc1.filename,
  'ITEC311_SYSAD_Comprehensive_Midterm_Reviewer.pdf',
  'pdf',
  doc1.size,
  '2025-2026',
  '2nd Semester',
  'approved',
  74,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

const r2 = insertRes.run(
  'ITEC 222: Database Normalization (1NF, 2NF, 3NF) & Complex SQL Query Guide',
  'Practical step-by-step walkthrough of relational database normalization, resolving partial and transitive functional dependencies, primary/foreign key cascading, and production SQL queries with aggregate joins.',
  sDbms,
  cGuide,
  'BS Information Technology',
  uMiranda,
  doc2.filename,
  'ITEC222_Database_Normalization_3NF_SQL_Guide.pdf',
  'pdf',
  doc2.size,
  '2025-2026',
  '1st Semester',
  'approved',
  58,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

const r3 = insertRes.run(
  'COEN 301: Data Structures and Algorithms — BST, Graphs, BFS/DFS, and Shortest Path',
  'Detailed lecture and lab companion for BSCS and BSCpE students. Covers Binary Search Trees (insertion, deletion, in-order traversal), Graph representations (Adjacency Matrix vs List), Breadth-First Search, Depth-First Search, and Dijkstra shortest path algorithm with Big-O analysis.',
  sDsa,
  cNotes,
  'BS Computer Science',
  uBernardo,
  doc3.filename,
  'COEN301_Data_Structures_Trees_Graphs_Algorithms.docx',
  'docx',
  doc3.size,
  '2025-2026',
  '2nd Semester',
  'approved',
  46,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

const r4 = insertRes.run(
  'ITEC 315: Cisco CCNA VLSM Subnetting Cheat Sheet & Practice Problem Solutions',
  'Essential networking cheat sheet for CCNA and Network Administration. Explains CIDR prefixes (/24 to /30), subnet mask derivation, broadcast/network IP calculation, and variable length subnet design for campus local area networks.',
  sNet,
  cRev,
  'BS Computer Engineering',
  uCpE,
  doc4.filename,
  'ITEC315_Cisco_VLSM_Subnetting_Practice_CheatSheet.pdf',
  'pdf',
  doc4.size,
  '2025-2026',
  '2nd Semester',
  'approved',
  63,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

const r5 = insertRes.run(
  'ITEC 214: Modern Full-Stack Web Development with React 18, Node.js & JWT Security',
  'Official laboratory handbook for building responsive web applications with React, Tailwind CSS, Express REST APIs, JWT authentication, and secure multipart file uploading.',
  sWeb,
  cLab,
  'BS Information Technology',
  uPinlac,
  doc5.filename,
  'ITEC214_Modern_FullStack_React_Node_REST_Architecture.pdf',
  'pdf',
  doc5.size,
  '2025-2026',
  '2nd Semester',
  'approved',
  39,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

const r6 = insertRes.run(
  'GE 009: The Life and Works of Jose Rizal — Novels, Essays, and Nationalism Finals Reviewer',
  'General Education reviewer summarizing the social background of 19th-century Philippines, character symbolism in Noli Me Tangere and El Filibusterismo, and Rizal historical essays.',
  sRizal,
  cRev,
  'General Education',
  uBA,
  doc6.filename,
  'GE009_Life_and_Works_of_Rizal_Finals_Reviewer.docx',
  'docx',
  doc6.size,
  '2025-2026',
  '1st Semester',
  'approved',
  82,
  uAdmin,
  new Date().toISOString()
).lastInsertRowid;

// Pending submission for Admin Moderation
insertRes.run(
  'MATH 101: Differential & Integral Calculus Formulas with Sample Solved Problems',
  'Student-submitted compilation of derivatives, chain rule applications, integration by substitution, and definite integrals for engineering and science students.',
  sMath,
  cRev,
  'General Education',
  uCpE,
  doc7.filename,
  'MATH101_Calculus_Differential_Integral_CheatSheet.pdf',
  'pdf',
  doc7.size,
  '2025-2026',
  '2nd Semester',
  'pending',
  0,
  null,
  null
);

// 5. SEED RATINGS & REVIEWS (Realistic student peer feedback)
const insertRev = db.prepare(`
  INSERT INTO ratings_reviews (resource_id, user_id, rating, review_text)
  VALUES (?, ?, ?, ?)
`);

insertRev.run(r1, uMiranda, 5, 'Sobrang laking tulong para sa SYSAD midterm exam! Napakalinaw ng explanation ng DFD Level 0 at Level 1 decomposition rules.');
insertRev.run(r1, uBernardo, 5, 'Accurate diagrams and clear process notation rules. Highly recommended review material for all 3rd year CCS students.');
insertRev.run(r1, uPinlac, 5, 'Napaka-kumpleto ng SDLC comparison table. 10/10 reviewer.');
insertRev.run(r2, uBaron, 5, 'Sobrang linaw ng step-by-step example sa 3NF normalization. Nawala yung kalituhan namin sa transitive dependencies!');
insertRev.run(r2, uCpE, 4, 'Solid SQL cheat sheet. Very useful for our DBMS laboratory exercises.');
insertRev.run(r3, uMiranda, 5, 'The BFS/DFS graph traversal walkthrough is very clear and easy to follow. Helped me ace our coding quiz.');
insertRev.run(r4, uPinlac, 5, 'The subnetting table made VLSM calculation so fast and effortless. Must-download for Cisco exams.');
insertRev.run(r6, uBaron, 5, 'Comprehensive summary of Noli and El Fili character symbolism. Saved a lot of time reviewing for Rizal finals!');

// 6. SEED DOWNLOAD RECORDS
const insertDl = db.prepare(`
  INSERT INTO download_records (resource_id, user_id, ip_address, downloaded_at)
  VALUES (?, ?, ?, datetime('now', ?))
`);

insertDl.run(r1, uMiranda, '192.168.1.15', '-3 hours');
insertDl.run(r1, uBernardo, '192.168.1.22', '-5 hours');
insertDl.run(r1, uPinlac, '192.168.1.41', '-1 day');
insertDl.run(r2, uBaron, '192.168.1.10', '-2 days');
insertDl.run(r2, uCpE, '192.168.1.88', '-1 day');
insertDl.run(r3, uMiranda, '192.168.1.15', '-2 hours');
insertDl.run(r4, uPinlac, '192.168.1.41', '-4 hours');
insertDl.run(r6, uBaron, '192.168.1.10', '-6 hours');
insertDl.run(r6, uMiranda, '192.168.1.15', '-1 day');

// 7. SEED REALISTIC ANNOUNCEMENTS
const insertAnn = db.prepare(`
  INSERT INTO system_announcements (title, content, priority, posted_by)
  VALUES (?, ?, ?, ?)
`);

insertAnn.run(
  'Midterm Examination Schedule — 2nd Semester A.Y. 2025-2026',
  'All students of the College of Computer Studies (CCS) and College of Engineering (CEN) are advised that midterm examinations will commence next week. Reviewers and lecture summaries for ITEC 311, ITEC 222, and COEN 301 are now available for download in this repository.',
  'urgent',
  uAdmin
);

insertAnn.run(
  'Academic Resource Sharing Guidelines & Content Moderation Policy',
  'Students are reminded to upload study materials that promote academic integrity. Ensure all notes, flashcards, and reviewers are accurate and appropriately categorized under your designated degree program.',
  'normal',
  uAdmin
);

// 8. SEED ACTIVITY AUDIT LOGS
const insertLog = db.prepare(`
  INSERT INTO activity_logs (user_id, action, details, ip_address, created_at)
  VALUES (?, ?, ?, ?, datetime('now', ?))
`);

insertLog.run(uAdmin, 'SYSTEM_INIT', 'EARIST Academic Resource Exchange database re-indexed with official college curriculum datasets.', '127.0.0.1', '-1 day');
insertLog.run(uBaron, 'UPLOAD_RESOURCE', 'Uploaded "ITEC 311: SYSAD Midterm Reviewer & DFD Master Guide"', '192.168.1.10', '-18 hours');
insertLog.run(uAdmin, 'MODERATE_APPROVE', 'Approved resource ID 1 (SYSAD Midterm Reviewer) to public catalog.', '127.0.0.1', '-16 hours');
insertLog.run(uMiranda, 'DOWNLOAD_RESOURCE', 'Downloaded: ITEC 311 SYSAD Midterm Reviewer', '192.168.1.15', '-3 hours');
insertLog.run(uMiranda, 'SUBMIT_REVIEW', 'Submitted 5-star rating on resource ID 1', '192.168.1.15', '-2 hours');

console.log('Real EARIST academic data seeded successfully into database.sqlite!');
db.close();
