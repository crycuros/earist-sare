const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const otplib = require('otplib');
const QRCode = require('qrcode');
const db = require('../db');
const { JWT_SECRET, authRequired, logActivity } = require('../middleware/auth');

// Multer storage for student profile avatars
const avatarUploadsDir = path.join(__dirname, '..', '..', 'uploads', 'avatars');
if (!fs.existsSync(avatarUploadsDir)) fs.mkdirSync(avatarUploadsDir, { recursive: true });

const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarUploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `avatar-${req.user.id}-${unique}${ext}`);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file format. Please upload a JPG, PNG, or WEBP image.'));
    }
  }
});

// Helper to split full name into first, middle, last
function parseNameTokens(firstName, middleName, surname, fullName) {
  if (firstName && surname) {
    const fn = firstName.trim();
    const mn = middleName ? middleName.trim() : null;
    const ln = surname.trim();
    const full = [fn, mn, ln].filter(Boolean).join(' ');
    return { first_name: fn, middle_name: mn, last_name: ln, full_name: full };
  }

  if (fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return { first_name: parts[0], middle_name: null, last_name: parts[0], full_name: parts[0] };
    }
    if (parts.length === 2) {
      return { first_name: parts[0], middle_name: null, last_name: parts[1], full_name: fullName.trim() };
    }
    const last = parts[parts.length - 1];
    const secondLast = parts[parts.length - 2];
    if (secondLast.length <= 2 || secondLast.endsWith('.')) {
      const first = parts.slice(0, parts.length - 2).join(' ');
      return { first_name: first, middle_name: secondLast, last_name: last, full_name: fullName.trim() };
    }
    const first = parts.slice(0, parts.length - 1).join(' ');
    return { first_name: first, middle_name: null, last_name: last, full_name: fullName.trim() };
  }

  return { first_name: '', middle_name: null, last_name: '', full_name: '' };
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const {
    student_id,
    first_name,
    middle_name,
    surname,
    last_name,
    full_name,
    email,
    password,
    course_department,
    year_level
  } = req.body;

  const resolvedLastName = surname || last_name;
  const nameData = parseNameTokens(first_name, middle_name, resolvedLastName, full_name);

  if (!nameData.first_name || !nameData.last_name) {
    return res.status(400).json({ message: 'First Name and Surname are required.' });
  }

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
  }

  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (existingEmail) {
    return res.status(400).json({ message: 'An account with this email address already exists.' });
  }

  if (student_id) {
    const existingStudentId = db.prepare('SELECT id FROM users WHERE student_id = ?').get(student_id.trim());
    if (existingStudentId) {
      return res.status(400).json({ message: 'An account with this Student ID already exists.' });
    }
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const insert = db.prepare(`
    INSERT INTO users (
      student_id, first_name, middle_name, last_name, full_name, email,
      password_hash, role, course_department, year_level, status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, 'student', ?, ?, 'active')
  `);

  try {
    const result = insert.run(
      student_id ? student_id.trim() : null,
      nameData.first_name,
      nameData.middle_name,
      nameData.last_name,
      nameData.full_name,
      email.toLowerCase().trim(),
      passwordHash,
      course_department || 'General Academic',
      year_level ? parseInt(year_level) : 1
    );

    const newUser = db.prepare(`
      SELECT id, student_id, first_name, middle_name, last_name, full_name,
             email, role, course_department, year_level, status, avatar_url, avatar_updated_at
      FROM users WHERE id = ?
    `).get(result.lastInsertRowid);

    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

    logActivity(newUser.id, 'STUDENT_REGISTER', `New student registration: ${newUser.full_name} (${newUser.first_name} ${newUser.last_name})`, req.ip);

    res.status(201).json({
      message: 'Account registered successfully.',
      token,
      user: newUser
    });
  } catch (err) {
    res.status(500).json({ message: 'Database error creating account: ' + err.message });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password, two_factor_token } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter both email and password.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const isMatch = bcrypt.compareSync(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ message: `Account is ${user.status}. Please contact an administrator.` });
  }

  // 2FA Verification check
  if (user.two_factor_enabled === 1) {
    if (!two_factor_token) {
      return res.json({
        requires2FA: true,
        message: 'Two-Factor Authentication code required.'
      });
    }

    const verification = otplib.verifySync({
      secret: user.two_factor_secret,
      token: two_factor_token.toString().trim()
    });

    if (!verification || !verification.valid) {
      return res.status(401).json({ message: 'Invalid 2FA code. Please check your authenticator app.' });
    }
  }

  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

  logActivity(user.id, 'LOGIN', `${user.role.toUpperCase()} logged in: ${user.full_name}`, req.ip);

  const safeUser = {
    id: user.id,
    student_id: user.student_id,
    first_name: user.first_name,
    middle_name: user.middle_name,
    last_name: user.last_name,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    course_department: user.course_department,
    year_level: user.year_level,
    status: user.status,
    avatar_url: user.avatar_url,
    avatar_updated_at: user.avatar_updated_at,
    two_factor_enabled: Boolean(user.two_factor_enabled)
  };

  res.json({
    message: 'Login successful.',
    token,
    user: safeUser
  });
});

// GET /api/auth/me
router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
// Student security: cannot change Name (First, Middle, Last) or Student ID! Only editable details like Email.
router.put('/profile', authRequired, (req, res) => {
  const { email, full_name, student_id, course_department, year_level } = req.body;

  try {
    const isStudent = req.user.role === 'student';

    if (isStudent) {
      // Students can ONLY update their email address and cannot alter Name or Student Number
      if (!email) {
        return res.status(400).json({ message: 'Email address is required.' });
      }

      const cleanEmail = email.toLowerCase().trim();
      if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(cleanEmail, req.user.id);
      if (existing) {
        return res.status(400).json({ message: 'This email is already associated with another student account.' });
      }

      db.prepare(`
        UPDATE users
        SET email = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(cleanEmail, req.user.id);

      logActivity(req.user.id, 'PROFILE_UPDATE', `Student updated contact email to: ${cleanEmail}`, req.ip);
    } else {
      // Admin update
      db.prepare(`
        UPDATE users
        SET full_name = COALESCE(?, full_name),
            student_id = COALESCE(?, student_id),
            course_department = COALESCE(?, course_department),
            year_level = COALESCE(?, year_level),
            email = COALESCE(?, email),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        full_name ? full_name.trim() : null,
        student_id ? student_id.trim() : null,
        course_department ? course_department.trim() : null,
        year_level ? parseInt(year_level) : null,
        email ? email.toLowerCase().trim() : null,
        req.user.id
      );
    }

    const updatedUser = db.prepare(`
      SELECT id, student_id, first_name, middle_name, last_name, full_name,
             email, role, course_department, year_level, status, avatar_url, avatar_updated_at, two_factor_enabled
      FROM users WHERE id = ?
    `).get(req.user.id);

    res.json({ message: 'Profile updated successfully.', user: updatedUser });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update profile: ' + err.message });
  }
});

// POST /api/auth/avatar - Upload profile avatar with 1-Week Cooldown Rate Limit
router.post('/avatar', authRequired, (req, res) => {
  uploadAvatar.single('avatar')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'Error uploading avatar image.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please select an image file to upload.' });
    }

    try {
      const user = db.prepare('SELECT id, avatar_url, avatar_updated_at, role FROM users WHERE id = ?').get(req.user.id);

      // Check 1-Week (7 Days) Cooldown
      const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
      if (user.avatar_updated_at) {
        const lastUpdated = new Date(user.avatar_updated_at).getTime();
        const now = Date.now();
        const elapsed = now - lastUpdated;

        if (elapsed < ONE_WEEK_MS) {
          // Cooldown is active! Clean up uploaded file
          try {
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
          } catch (cleanupErr) {}

          const remainingMs = ONE_WEEK_MS - elapsed;
          const remainingDays = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
          const remainingHours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          const nextDate = new Date(lastUpdated + ONE_WEEK_MS);

          const formattedDate = nextDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          });
          const formattedTime = nextDate.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
          });

          return res.status(429).json({
            message: `Avatar changes are limited to once every 7 days. You can update your photo again on ${formattedDate} at ${formattedTime} (in ${remainingDays}d ${remainingHours}h).`,
            remainingDays,
            remainingHours,
            nextEligibleDate: nextDate.toISOString()
          });
        }
      }

      // Eligible for update!
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;

      // Clean up previous uploaded avatar file if existing
      if (user.avatar_url && user.avatar_url.startsWith('/uploads/avatars/')) {
        const oldFile = path.join(__dirname, '..', '..', user.avatar_url);
        try {
          if (fs.existsSync(oldFile) && oldFile !== req.file.path) {
            fs.unlinkSync(oldFile);
          }
        } catch (delErr) {}
      }

      // Update database with new avatar and timestamp
      db.prepare(`
        UPDATE users
        SET avatar_url = ?,
            avatar_updated_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(avatarUrl, req.user.id);

      const updatedUser = db.prepare(`
        SELECT id, student_id, first_name, middle_name, last_name, full_name,
               email, role, course_department, year_level, status, avatar_url, avatar_updated_at
        FROM users WHERE id = ?
      `).get(req.user.id);

      logActivity(req.user.id, 'AVATAR_UPDATE', 'Updated personal profile picture', req.ip);

      res.json({
        message: 'Profile picture updated successfully! A 7-day security cooldown is now in effect.',
        avatar_url: avatarUrl,
        avatar_updated_at: updatedUser.avatar_updated_at,
        user: updatedUser
      });
    } catch (dbErr) {
      try {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      } catch (e) {}
      res.status(500).json({ message: 'Failed to save avatar: ' + dbErr.message });
    }
  });
});

// DELETE /api/auth/avatar - Remove avatar (revert to initials)
router.delete('/avatar', authRequired, (req, res) => {
  try {
    const user = db.prepare('SELECT id, avatar_url FROM users WHERE id = ?').get(req.user.id);
    if (user.avatar_url && user.avatar_url.startsWith('/uploads/avatars/')) {
      const oldFile = path.join(__dirname, '..', '..', user.avatar_url);
      try {
        if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
      } catch (e) {}
    }

    db.prepare('UPDATE users SET avatar_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.user.id);

    const updatedUser = db.prepare(`
      SELECT id, student_id, first_name, middle_name, last_name, full_name,
             email, role, course_department, year_level, status, avatar_url, avatar_updated_at, two_factor_enabled
      FROM users WHERE id = ?
    `).get(req.user.id);

    res.json({ message: 'Profile avatar removed.', user: updatedUser });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove avatar: ' + err.message });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authRequired, (req, res) => {
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    return res.status(400).json({ message: 'Current and new password are required.' });
  }

  if (new_password.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  const isMatch = bcrypt.compareSync(current_password, user.password_hash);

  if (!isMatch) {
    return res.status(400).json({ message: 'Current password is incorrect.' });
  }

  const newHash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, req.user.id);

  logActivity(req.user.id, 'PASSWORD_CHANGE', 'Password successfully changed', req.ip);
  res.json({ message: 'Password changed successfully.' });
});

// POST /api/auth/2fa/setup - Initialize 2FA and generate QR code
router.post('/2fa/setup', authRequired, async (req, res) => {
  try {
    const user = db.prepare('SELECT id, email, full_name, two_factor_enabled FROM users WHERE id = ?').get(req.user.id);
    
    // Generate new base32 secret
    const secret = otplib.generateSecret();
    const uri = otplib.generateURI({
      secret,
      label: user.email,
      issuer: 'EARIST SARE'
    });

    const qrCode = await QRCode.toDataURL(uri);

    // Store temp secret until user verifies code
    db.prepare('UPDATE users SET two_factor_temp_secret = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(secret, req.user.id);

    res.json({
      secret,
      qrCode,
      uri,
      message: 'Scan the QR code with your authenticator app (Google Authenticator, Authy, Microsoft Authenticator).'
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to initialize 2FA setup: ' + err.message });
  }
});

// POST /api/auth/2fa/verify-and-enable - Verify token and activate 2FA
router.post('/2fa/verify-and-enable', authRequired, (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: '6-digit verification code is required.' });
  }

  try {
    const user = db.prepare('SELECT id, two_factor_temp_secret FROM users WHERE id = ?').get(req.user.id);

    if (!user || !user.two_factor_temp_secret) {
      return res.status(400).json({ message: '2FA setup was not initiated. Please click Set Up 2FA first.' });
    }

    const verification = otplib.verifySync({
      secret: user.two_factor_temp_secret,
      token: token.toString().trim()
    });

    if (!verification || !verification.valid) {
      return res.status(400).json({ message: 'Invalid 6-digit code. Please enter the current code from your authenticator app.' });
    }

    // Activate 2FA
    db.prepare(`
      UPDATE users
      SET two_factor_enabled = 1,
          two_factor_secret = two_factor_temp_secret,
          two_factor_temp_secret = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.user.id);

    logActivity(req.user.id, '2FA_ENABLED', 'Activated Two-Factor Authentication', req.ip);

    const updatedUser = db.prepare(`
      SELECT id, student_id, first_name, middle_name, last_name, full_name,
             email, role, course_department, year_level, status, avatar_url, avatar_updated_at, two_factor_enabled
      FROM users WHERE id = ?
    `).get(req.user.id);

    res.json({
      message: 'Two-Factor Authentication is now active! Your account is protected.',
      enabled: true,
      user: updatedUser
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to verify and activate 2FA: ' + err.message });
  }
});

// POST /api/auth/2fa/disable - Disable 2FA with password confirmation
router.post('/2fa/disable', authRequired, (req, res) => {
  const { password, token } = req.body;

  if (!password && !token) {
    return res.status(400).json({ message: 'Please enter your password or 6-digit authenticator code to disable 2FA.' });
  }

  try {
    const user = db.prepare('SELECT id, password_hash, two_factor_secret, two_factor_enabled FROM users WHERE id = ?').get(req.user.id);

    if (!user.two_factor_enabled) {
      return res.status(400).json({ message: 'Two-Factor Authentication is not enabled.' });
    }

    let isAuthorized = false;

    if (password) {
      isAuthorized = bcrypt.compareSync(password, user.password_hash);
    } else if (token && user.two_factor_secret) {
      const verification = otplib.verifySync({
        secret: user.two_factor_secret,
        token: token.toString().trim()
      });
      isAuthorized = Boolean(verification && verification.valid);
    }

    if (!isAuthorized) {
      return res.status(400).json({ message: 'Incorrect password or 2FA verification code.' });
    }

    db.prepare(`
      UPDATE users
      SET two_factor_enabled = 0,
          two_factor_secret = NULL,
          two_factor_temp_secret = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.user.id);

    logActivity(req.user.id, '2FA_DISABLED', 'Disabled Two-Factor Authentication', req.ip);

    const updatedUser = db.prepare(`
      SELECT id, student_id, first_name, middle_name, last_name, full_name,
             email, role, course_department, year_level, status, avatar_url, avatar_updated_at, two_factor_enabled
      FROM users WHERE id = ?
    `).get(req.user.id);

    res.json({
      message: 'Two-Factor Authentication has been disabled.',
      enabled: false,
      user: updatedUser
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to disable 2FA: ' + err.message });
  }
});

module.exports = router;
