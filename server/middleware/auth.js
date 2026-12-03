const jwt = require('jsonwebtoken');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'earist_sysad_secret_key_2026';

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, student_id, first_name, middle_name, last_name, full_name, email, role, course_department, year_level, status, avatar_url, avatar_updated_at, two_factor_enabled FROM users WHERE id = ?').get(decoded.id);

    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists.' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'This account has been deactivated or is pending approval.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token.' });
  }
}

function adminRequired(req, res, next) {
  authRequired(req, res, () => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
    }
    next();
  });
}

function logActivity(userId, action, details, ipAddress) {
  try {
    db.prepare(`
      INSERT INTO activity_logs (user_id, action, details, ip_address)
      VALUES (?, ?, ?, ?)
    `).run(userId || null, action, details || '', ipAddress || '127.0.0.1');
  } catch (e) {
    console.error('Failed to write activity log:', e.message);
  }
}

module.exports = {
  JWT_SECRET,
  authRequired,
  adminRequired,
  logActivity
};
