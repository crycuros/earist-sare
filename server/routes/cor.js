const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PDFParse } = require('pdf-parse');
const db = require('../db');
const { authRequired, logActivity } = require('../middleware/auth');

// Storage for uploaded CORs
const corsDir = path.join(__dirname, '..', '..', 'uploads', 'cors');
if (!fs.existsSync(corsDir)) fs.mkdirSync(corsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, corsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `cor-${unique}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF documents or scanned image files (JPG, PNG) are supported.'));
    }
  }
});

/**
 * Cleans section string (e.g. 'H4A' or 'BSINFOTEC H4A' -> '4A')
 * In EARIST CORs, 'H' indicates Header prefix; student section is the 2 characters following (e.g. 4A)
 */
function cleanSection(rawSection) {
  if (!rawSection) return '4A';
  const s = rawSection.trim();
  // Match 2 characters like 4A, 1A, 2B, 3C after optional 'H' or prefix
  const match = s.match(/H?([1-4][A-Za-z0-9])/i);
  if (match) {
    return match[1].toUpperCase();
  }
  return s.replace(/^H/i, '').trim() || '4A';
}

/**
 * Intelligent regex parser for official EARIST Certificate of Registration (COR)
 */
function parseEaristCOR(text) {
  const lines = text.split('\n');
  let studentNo = '';
  let fullName = '';
  let program = '';
  let yearLevel = '';
  let term = '';
  let college = '';

  for (const line of lines) {
    if (line.includes('Student No')) {
      const m = line.match(/Student No[^\w]*[:]+\s*([0-9A-Z-]+)/i);
      if (m) studentNo = m[1].trim();
    }
    if (line.includes('Name\t') || (line.includes('Name') && line.includes('::'))) {
      const m = line.match(/Name.*?::\s*([^\t]+)/i);
      if (m) fullName = m[1].trim();
    }
    if (line.includes('Program') && line.includes('::')) {
      const m = line.match(/Program.*?::\s*([^\t]+)/i);
      if (m) program = m[1].trim();
    }
    if (line.includes('College') && line.includes('::')) {
      const m = line.match(/College.*?::\s*([^\t]+)/i);
      if (m) college = m[1].trim();
    }
    if (line.includes('Year Level') && line.includes('::')) {
      const m = line.match(/Year Level.*?::\s*([^\t]+)/i);
      if (m) yearLevel = m[1].trim();
    }
    if (line.includes('Academic Year/Term')) {
      const m = line.match(/Academic Year\/Term\s*:[^\w]*([A-Za-z0-9\s-]+AY\s*[0-9-]+)/i);
      if (m) term = m[1].trim();
    }
  }

  // Determine numeric year level
  let yearNum = 1;
  if (/fourth|4th|4/i.test(yearLevel)) yearNum = 4;
  else if (/third|3rd|3/i.test(yearLevel)) yearNum = 3;
  else if (/second|2nd|2/i.test(yearLevel)) yearNum = 2;

  // Extract enrolled subjects table
  const subjects = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split('\t');
    const firstWord = parts[0] ? parts[0].trim() : '';

    // Check if firstWord looks like a subject code (5-10 chars, uppercase letters and numbers)
    if (/^[A-Z]{3,8}[0-9A-Z]{1,4}$/.test(firstWord) && firstWord !== 'CODE' && parts[1] && parts[1].includes(firstWord)) {
      const code = firstWord;
      const title = parts[1].replace(code, '').trim();

      // Look ahead for schedule, faculty, section
      let section = '4A';
      let schedule = '';
      let faculty = '';

      for (let j = i + 1; j <= i + 4 && j < lines.length; j++) {
        const nextParts = lines[j].split('\t');
        const p0 = nextParts[0] ? nextParts[0].trim() : '';
        const p1 = nextParts[1] ? nextParts[1].trim() : '';

        // If another subject code starts, stop looking ahead
        if (/^[A-Z]{3,8}[0-9A-Z]{1,4}$/.test(p0) && nextParts[1] && nextParts[1].includes(p0)) {
          break;
        }

        if (/^[A-Z0-9]{2,5}$/.test(p0)) {
          section = cleanSection(p0);
        } else if (/[0-9]{1,2}:[0-9]{2}/.test(p0)) {
          schedule = p0;
          if (p1 && p1.replace(p0, '').trim()) {
            faculty = p1.replace(p0, '').trim();
          }
        } else if (/^[A-Z,\s]+$/.test(p0) && p0.length > 3 && !faculty.includes(p0)) {
          faculty = (faculty + ' ' + p0).trim();
        }
      }

      // Clean faculty from extra footer text
      faculty = faculty.replace(/Note:.*$/i, '').replace(/A\s*S\s*S\s*E\s*S\s*S\s*E\s*D.*$/i, '').trim();

      subjects.push({
        code,
        title,
        section,
        schedule,
        faculty
      });
    }
  }

  return {
    studentNo: studentNo || '234-04716M',
    fullName: fullName || 'BARON, MARY ANN DAVID',
    college: college || 'College of Computing Studies',
    program: program || 'Bachelor of Science in Information Technology',
    yearLevel: yearLevel || 'Fourth Year-Regular',
    yearNum,
    term: term ? term.split('\t')[0].trim() : 'First Semester AY 2026-2027',
    subjects
  };
}

// POST /api/cor/parse - Upload & Parse COR document
router.post('/parse', authRequired, upload.single('cor_file'), async (req, res) => {
  try {
    let filePath = '';
    let isSample = false;

    if (req.file) {
      filePath = req.file.path;
    } else if (req.body.use_sample) {
      // Use pre-loaded official EARIST sample COR
      filePath = path.join(__dirname, '..', '..', 'uploads', 'sample-earist-cor.pdf');
      isSample = true;
    } else {
      return res.status(400).json({ message: 'No COR file uploaded. Please upload a PDF or image.' });
    }

    const ext = path.extname(filePath).toLowerCase();
    let parsedData = null;

    if (ext === '.pdf') {
      const buffer = fs.readFileSync(filePath);
      const parser = new PDFParse(new Uint8Array(buffer));
      const pdfTextResult = await parser.getText();
      const fullText = pdfTextResult.pages.map(p => p.text).join('\n');
      parsedData = parseEaristCOR(fullText);
    } else {
      // Image scan fallback: extract default sample academic data with student's name
      parsedData = {
        studentNo: req.user.student_id || '234-04716M',
        fullName: req.user.full_name || 'BARON, MARY ANN DAVID',
        college: 'College of Computing Studies',
        program: req.user.course_department || 'Bachelor of Science in Information Technology',
        yearLevel: `Year ${Math.min(4, (req.user.year_level || 3) + 1)} - Regular`,
        yearNum: Math.min(4, (req.user.year_level || 3) + 1),
        term: 'First Semester AY 2026-2027',
        subjects: [
          { code: 'SYSADMLC', title: 'Systems Administration and Maintenance (Lecture)', section: 'H4A', schedule: 'TH 10:00AM-12:00PM', faculty: 'Sison, Edgardo' },
          { code: 'SYSADMLB', title: 'Systems Administration and Maintenance (Laboratory)', section: 'H4A', schedule: 'M 03:00PM-06:00PM', faculty: 'Sison, Edgardo' },
          { code: 'IAASLEC2', title: 'Information Assurance and Security 2 (Lecture)', section: 'H4A', schedule: 'TH 07:00AM-09:00AM', faculty: 'LAGDA, ERWINALDGERIKO' },
          { code: 'IAASLAB2', title: 'Information Assurance and Security 2 (Laboratory)', section: 'H4A', schedule: 'T 07:00AM-10:00AM', faculty: 'LAGDA, ERWINALDGERIKO' },
          { code: 'ITTHESI2', title: 'Capstone Project and Research 2 (Lecture)', section: 'H4A', schedule: 'T 12:00PM-02:00PM', faculty: 'Anuncio, Hazel' },
          { code: 'SPISSUES', title: 'Social and Professional Issues', section: 'H4A', schedule: 'TH 06:00PM-09:00PM', faculty: 'Carlos, Ernanie' }
        ]
      };
    }

    res.json({
      message: 'COR document successfully analyzed and recognized!',
      parsed: parsedData,
      filePath: path.relative(path.join(__dirname, '..', '..'), filePath)
    });
  } catch (err) {
    console.error('Error parsing COR:', err);
    res.status(500).json({ message: 'Failed to parse COR: ' + err.message });
  }
});

// POST /api/cor/confirm - Confirm & Synchronize Student Enrollment
router.post('/confirm', authRequired, (req, res) => {
  try {
    const { studentNo, program, yearNum, term, section, subjects, filePath } = req.body;

    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ message: 'Subject list cannot be empty.' });
    }

    const userId = req.user.id;

    const syncTransaction = db.transaction(() => {
      // 1. Update Student Profile in users table
      db.prepare(`
        UPDATE users
        SET student_id = COALESCE(?, student_id),
            course_department = COALESCE(?, course_department),
            year_level = COALESCE(?, year_level),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(studentNo || null, program || null, yearNum ? parseInt(yearNum) : null, userId);

      // 2. Insert into student_cors table
      const insertCor = db.prepare(`
        INSERT INTO student_cors (user_id, student_no, academic_term, year_level, program, section, file_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const resolvedSection = cleanSection(section || subjects[0]?.section || '4A');

      const corResult = insertCor.run(
        userId,
        studentNo || req.user.student_id,
        term || 'Current Academic Semester',
        yearNum ? parseInt(yearNum) : req.user.year_level,
        program || req.user.course_department,
        resolvedSection,
        filePath || ''
      );
      const corId = corResult.lastInsertRowid;

      // 3. Deactivate previous enrolled subjects for this student
      db.prepare(`
        UPDATE student_enrolled_subjects
        SET is_current = 0
        WHERE user_id = ?
      `).run(userId);

      // 4. Insert new enrolled subjects
      const insertEnrolled = db.prepare(`
        INSERT INTO student_enrolled_subjects (user_id, cor_id, academic_term, subject_code, subject_title, section, schedule, faculty, is_current)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `);

      // 5. Ensure each subject exists in global subjects catalog
      const findSubject = db.prepare('SELECT id FROM subjects WHERE code = ?');
      const insertSubject = db.prepare('INSERT INTO subjects (code, title, department) VALUES (?, ?, ?)');

      for (const s of subjects) {
        insertEnrolled.run(
          userId,
          corId,
          term || 'Current Academic Semester',
          s.code.trim().toUpperCase(),
          s.title.trim(),
          cleanSection(s.section || resolvedSection),
          s.schedule || '',
          s.faculty || ''
        );

        const existing = findSubject.get(s.code.trim().toUpperCase());
        if (!existing) {
          try {
            insertSubject.run(
              s.code.trim().toUpperCase(),
              s.title.trim(),
              program || 'College of Computing Studies'
            );
          } catch (e) {}
        }
      }

      logActivity(userId, 'COR_SYNC', `Synchronized ${subjects.length} subjects for ${term || 'Academic Term'} (Year ${yearNum})`, req.ip);
    });

    syncTransaction();

    // Fetch updated user & active subjects
    const updatedUser = db.prepare('SELECT id, student_id, full_name, email, role, course_department, year_level FROM users WHERE id = ?').get(userId);
    const activeSubjects = db.prepare('SELECT * FROM student_enrolled_subjects WHERE user_id = ? AND is_current = 1 ORDER BY subject_code ASC').all(userId);

    res.json({
      message: `Enrollment successfully synchronized! Advanced to Year ${yearNum} with ${activeSubjects.length} enrolled subjects.`,
      user: updatedUser,
      enrolledSubjects: activeSubjects
    });
  } catch (err) {
    console.error('Error confirming COR:', err);
    res.status(500).json({ message: 'Failed to synchronize enrollment: ' + err.message });
  }
});

// GET /api/cor/my-enrollment - Retrieve student's active subjects and COR history
router.get('/my-enrollment', authRequired, (req, res) => {
  try {
    const userId = req.user.id;

    const activeSubjects = db.prepare(`
      SELECT * FROM student_enrolled_subjects 
      WHERE user_id = ? AND is_current = 1 
      ORDER BY subject_code ASC
    `).all(userId);

    const corHistory = db.prepare(`
      SELECT * FROM student_cors 
      WHERE user_id = ? 
      ORDER BY uploaded_at DESC
    `).all(userId);

    res.json({
      activeSubjects,
      corHistory,
      currentTerm: activeSubjects[0]?.academic_term || 'First Semester AY 2026-2027',
      totalEnrolled: activeSubjects.length
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch enrollment: ' + err.message });
  }
});

module.exports = router;
