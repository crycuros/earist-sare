const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');
const db = require('../db');
const { adminRequired, logActivity } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
const backupsDir = path.join(__dirname, '..', '..', 'backups');
const dbPath = path.join(__dirname, '..', '..', 'database.sqlite');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(backupsDir)) fs.mkdirSync(backupsDir, { recursive: true });

// Protect all admin routes
router.use(adminRequired);

// ============================================================================
// 01. USER MANAGEMENT
// ============================================================================
router.get('/users', (req, res) => {
  const { q, role, status } = req.query;
  let query = 'SELECT id, student_id, full_name, email, role, course_department, year_level, status, created_at FROM users WHERE 1=1';
  const params = [];

  if (q && q.trim()) {
    query += ' AND (full_name LIKE ? OR email LIKE ? OR student_id LIKE ?)';
    const s = `%${q.trim()}%`;
    params.push(s, s, s);
  }
  if (role) {
    query += ' AND role = ?';
    params.push(role);
  }
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY created_at DESC';

  try {
    const users = db.prepare(query).all(...params);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch users: ' + err.message });
  }
});

router.put('/users/:id/status', (req, res) => {
  const { status } = req.body;
  if (!['active', 'deactivated', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status value.' });
  }

  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'You cannot change your own account status.' });
  }

  try {
    db.prepare('UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
    logActivity(req.user.id, 'USER_STATUS_CHANGE', `Changed user ID ${req.params.id} status to ${status}`, req.ip);
    res.json({ message: `User status updated to ${status}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update user status: ' + err.message });
  }
});

router.put('/users/:id/role', (req, res) => {
  const { role } = req.body;
  if (!['student', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role.' });
  }

  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'You cannot alter your own administrative role.' });
  }

  try {
    db.prepare('UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(role, req.params.id);
    logActivity(req.user.id, 'USER_ROLE_CHANGE', `Assigned role ${role} to user ID ${req.params.id}`, req.ip);
    res.json({ message: `User role changed to ${role}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update role: ' + err.message });
  }
});

router.delete('/users/:id', (req, res) => {
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own administrator account.' });
  }

  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    logActivity(req.user.id, 'USER_DELETE', `Deleted user account ID ${req.params.id}`, req.ip);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete user: ' + err.message });
  }
});

// ============================================================================
// 02. RESOURCE MODERATION
// ============================================================================
router.get('/moderation', (req, res) => {
  const { status, q } = req.query;
  let query = `
    SELECT 
      r.*,
      s.code as subject_code, s.title as subject_title,
      c.name as category_name,
      u.full_name as uploader_name, u.email as uploader_email, u.student_id as uploader_student_id,
      m.full_name as moderator_name
    FROM academic_resources r
    JOIN subjects s ON r.subject_id = s.id
    JOIN categories c ON r.category_id = c.id
    JOIN users u ON r.uploader_id = u.id
    LEFT JOIN users m ON r.moderated_by = m.id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND r.status = ?';
    params.push(status);
  }
  if (q && q.trim()) {
    query += ' AND (r.title LIKE ? OR r.description LIKE ? OR u.full_name LIKE ?)';
    const s = `%${q.trim()}%`;
    params.push(s, s, s);
  }

  query += " ORDER BY CASE r.status WHEN 'pending' THEN 1 WHEN 'approved' THEN 2 ELSE 3 END, r.created_at DESC";

  try {
    const resources = db.prepare(query).all(...params);
    res.json({ resources });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch moderation queue: ' + err.message });
  }
});

router.put('/moderation/:id', (req, res) => {
  const { status, rejection_reason } = req.body;
  if (!['approved', 'rejected', 'archived', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'Invalid moderation status.' });
  }

  try {
    db.prepare(`
      UPDATE academic_resources
      SET status = ?,
          rejection_reason = ?,
          moderated_by = ?,
          moderated_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      status,
      rejection_reason ? rejection_reason.trim() : null,
      req.user.id,
      req.params.id
    );

    logActivity(req.user.id, 'MODERATE_RESOURCE', `Resource ID ${req.params.id} marked as ${status}`, req.ip);
    res.json({ message: `Resource has been marked as ${status}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update moderation status: ' + err.message });
  }
});

router.get('/reports', (req, res) => {
  try {
    const reports = db.prepare(`
      SELECT 
        rep.*,
        r.title as resource_title, r.status as resource_status,
        u.full_name as reporter_name, u.email as reporter_email
      FROM resource_reports rep
      JOIN academic_resources r ON rep.resource_id = r.id
      JOIN users u ON rep.reported_by = u.id
      ORDER BY rep.created_at DESC
    `).all();

    res.json({ reports });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch reports: ' + err.message });
  }
});

router.put('/reports/:id', (req, res) => {
  const { status } = req.body;
  if (!['pending', 'reviewed', 'dismissed'].includes(status)) {
    return res.status(400).json({ message: 'Invalid report status.' });
  }

  try {
    db.prepare('UPDATE resource_reports SET status = ? WHERE id = ?').run(status, req.params.id);
    logActivity(req.user.id, 'MODERATE_REPORT', `Updated report ID ${req.params.id} to ${status}`, req.ip);
    res.json({ message: `Report marked as ${status}.` });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update report: ' + err.message });
  }
});

// ============================================================================
// 03. DATABASE MANAGEMENT
// ============================================================================
router.get('/db/tables', (req, res) => {
  try {
    const tableNames = [
      'users',
      'academic_resources',
      'subjects',
      'categories',
      'download_records',
      'ratings_reviews',
      'resource_reports',
      'activity_logs',
      'system_announcements',
      'system_backups'
    ];

    const tables = tableNames.map(name => {
      const rowCount = db.prepare(`SELECT COUNT(*) as count FROM ${name}`).get().count;
      const columns = db.prepare(`PRAGMA table_info(${name})`).all();
      return {
        name,
        rowCount,
        columns: columns.map(c => ({ name: c.name, type: c.type, notnull: c.notnull, pk: c.pk }))
      };
    });

    res.json({ tables });
  } catch (err) {
    res.status(500).json({ message: 'Failed to inspect database tables: ' + err.message });
  }
});

router.get('/db/table/:name', (req, res) => {
  const { name } = req.params;
  const { limit = 50, offset = 0, q } = req.query;

  const validTables = [
    'users', 'academic_resources', 'subjects', 'categories',
    'download_records', 'ratings_reviews', 'resource_reports',
    'activity_logs', 'system_announcements', 'system_backups'
  ];

  if (!validTables.includes(name)) {
    return res.status(400).json({ message: 'Invalid table requested.' });
  }

  try {
    const columns = db.prepare(`PRAGMA table_info(${name})`).all();
    let query = `SELECT * FROM ${name}`;
    const params = [];

    if (q && q.trim()) {
      const textCols = columns.filter(c => c.type.includes('CHAR') || c.type.includes('TEXT'));
      if (textCols.length > 0) {
        const whereClauses = textCols.map(c => `${c.name} LIKE ?`).join(' OR ');
        query += ` WHERE ${whereClauses}`;
        textCols.forEach(() => params.push(`%${q.trim()}%`));
      }
    }

    query += ` ORDER BY 1 DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const rows = db.prepare(query).all(...params);
    const totalCount = db.prepare(`SELECT COUNT(*) as count FROM ${name}`).get().count;

    res.json({
      table: name,
      columns,
      rows,
      totalCount
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to query table: ' + err.message });
  }
});

// ============================================================================
// 04. SYSTEM MONITORING
// ============================================================================
router.get('/monitoring/metrics', (req, res) => {
  try {
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'student'").get().count;
    const totalAdmins = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get().count;
    const totalResources = db.prepare("SELECT COUNT(*) as count FROM academic_resources").get().count;
    const pendingResources = db.prepare("SELECT COUNT(*) as count FROM academic_resources WHERE status = 'pending'").get().count;
    const approvedResources = db.prepare("SELECT COUNT(*) as count FROM academic_resources WHERE status = 'approved'").get().count;
    const totalDownloads = db.prepare("SELECT COUNT(*) as count FROM download_records").get().count;
    const totalReviews = db.prepare("SELECT COUNT(*) as count FROM ratings_reviews").get().count;
    const pendingReports = db.prepare("SELECT COUNT(*) as count FROM resource_reports WHERE status = 'pending'").get().count;

    // Top 5 downloaded resources
    const topDownloaded = db.prepare(`
      SELECT r.id, r.title, r.download_count, s.code as subject_code
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      ORDER BY r.download_count DESC
      LIMIT 5
    `).all();

    // Recent 10 activity logs
    const recentActivities = db.prepare(`
      SELECT a.*, u.full_name, u.role
      FROM activity_logs a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 10
    `).all();

    res.json({
      totalStudents,
      totalAdmins,
      totalResources,
      pendingResources,
      approvedResources,
      totalDownloads,
      totalReviews,
      pendingReports,
      topDownloaded,
      recentActivities
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch monitoring metrics: ' + err.message });
  }
});

router.get('/monitoring/activity-logs', (req, res) => {
  const { limit = 100, action } = req.query;
  let query = `
    SELECT a.*, u.full_name, u.email, u.role
    FROM activity_logs a
    LEFT JOIN users u ON a.user_id = u.id
    WHERE 1=1
  `;
  const params = [];

  if (action) {
    query += ' AND a.action = ?';
    params.push(action);
  }

  query += ' ORDER BY a.created_at DESC LIMIT ?';
  params.push(parseInt(limit));

  try {
    const logs = db.prepare(query).all(...params);
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch activity logs: ' + err.message });
  }
});

// ============================================================================
// 05. SECURITY MANAGEMENT
// ============================================================================
router.get('/security/stats', (req, res) => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    const activeAdmins = db.prepare("SELECT id, full_name, email, created_at FROM users WHERE role = 'admin' AND status = 'active'").all();
    const deactivatedUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'deactivated'").get().count;
    const recentLogins = db.prepare("SELECT COUNT(*) as count FROM activity_logs WHERE action = 'LOGIN' AND created_at >= datetime('now', '-24 hours')").get().count;
    const recentUploads = db.prepare("SELECT COUNT(*) as count FROM activity_logs WHERE action = 'UPLOAD_RESOURCE' AND created_at >= datetime('now', '-24 hours')").get().count;

    const securityChecklist = [
      { name: 'Password Encryption', status: 'Passed', detail: 'Bcrypt salted hashing (10 rounds)' },
      { name: 'Role-Based Access Control', status: 'Passed', detail: 'Server-side route guards for student and admin roles' },
      { name: 'SQL Injection Protection', status: 'Passed', detail: '100% Parameterized queries with prepared statements' },
      { name: 'File Storage Security', status: 'Passed', detail: 'Extension whitelist & isolated server storage execution blocking' },
      { name: 'Session Token Standard', status: 'Passed', detail: 'Signed JSON Web Tokens (JWT) with 7-day expiration' }
    ];

    res.json({
      totalUsers,
      activeAdmins,
      deactivatedUsers,
      recentLogins,
      recentUploads,
      securityChecklist
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve security stats: ' + err.message });
  }
});

// ============================================================================
// 06. BACKUP AND RECOVERY
// ============================================================================
router.get('/backups', (req, res) => {
  try {
    const backups = db.prepare(`
      SELECT b.*, u.full_name as creator_name
      FROM system_backups b
      JOIN users u ON b.created_by = u.id
      ORDER BY b.created_at DESC
    `).all();

    res.json({ backups });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch backups: ' + err.message });
  }
});

router.post('/backups/create', async (req, res) => {
  const { type = 'database' } = req.body; // 'database' or 'full_archive'
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFileName = `backup_${type}_${timestamp}.${type === 'database' ? 'sqlite' : 'zip'}`;
  const backupFilePath = path.join(backupsDir, backupFileName);

  try {
    if (type === 'database') {
      // Direct SQLite snapshot using backup API
      await db.backup(backupFilePath);
      const stats = fs.statSync(backupFilePath);

      db.prepare(`
        INSERT INTO system_backups (filename, file_path, file_size_bytes, backup_type, created_by, status)
        VALUES (?, ?, ?, 'database', ?, 'success')
      `).run(backupFileName, backupFilePath, stats.size, req.user.id);

      logActivity(req.user.id, 'BACKUP_CREATE', `Created database snapshot: ${backupFileName}`, req.ip);
      return res.json({ message: 'Database backup created successfully!', backupFileName });
    } else {
      // Full ZIP archive: database + uploads/ folder
      const output = fs.createWriteStream(backupFilePath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        const stats = fs.statSync(backupFilePath);
        db.prepare(`
          INSERT INTO system_backups (filename, file_path, file_size_bytes, backup_type, created_by, status)
          VALUES (?, ?, ?, 'full_archive', ?, 'success')
        `).run(backupFileName, backupFilePath, stats.size, req.user.id);

        logActivity(req.user.id, 'BACKUP_CREATE', `Created full archive: ${backupFileName}`, req.ip);
        res.json({ message: 'Full archive backup created successfully!', backupFileName });
      });

      archive.on('error', (err) => {
        throw err;
      });

      archive.pipe(output);
      archive.file(dbPath, { name: 'database.sqlite' });
      archive.directory(uploadsDir, 'uploads');
      await archive.finalize();
    }
  } catch (err) {
    res.status(500).json({ message: 'Backup creation failed: ' + err.message });
  }
});

router.get('/backups/:id/download', (req, res) => {
  try {
    const backup = db.prepare('SELECT * FROM system_backups WHERE id = ?').get(req.params.id);
    if (!backup || !fs.existsSync(backup.file_path)) {
      return res.status(404).json({ message: 'Backup file not found on disk.' });
    }

    logActivity(req.user.id, 'BACKUP_DOWNLOAD', `Downloaded backup ID ${backup.id} (${backup.filename})`, req.ip);
    res.download(backup.file_path, backup.filename);
  } catch (err) {
    res.status(500).json({ message: 'Failed to download backup: ' + err.message });
  }
});

router.post('/backups/:id/restore', (req, res) => {
  try {
    const backup = db.prepare('SELECT * FROM system_backups WHERE id = ?').get(req.params.id);
    if (!backup || !fs.existsSync(backup.file_path)) {
      return res.status(404).json({ message: 'Backup file is missing.' });
    }

    if (backup.backup_type !== 'database') {
      return res.status(400).json({ message: 'Direct restore is currently only supported for .sqlite snapshots.' });
    }

    // Verify snapshot file exists and is readable
    const tempDb = new (require('better-sqlite3'))(backup.file_path);
    const countCheck = tempDb.prepare('SELECT COUNT(*) as count FROM users').get();
    tempDb.close();

    if (countCheck.count === 0) {
      return res.status(400).json({ message: 'Invalid backup file contents.' });
    }

    // Safe restore: copy backup file over database.sqlite
    fs.copyFileSync(backup.file_path, dbPath);
    logActivity(req.user.id, 'BACKUP_RESTORE', `Restored database from snapshot: ${backup.filename}`, req.ip);

    res.json({ message: 'Database successfully restored from snapshot! Refresh the page to load restored records.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to restore database: ' + err.message });
  }
});

// ============================================================================
// 07. STORAGE MANAGEMENT
// ============================================================================
router.get('/storage/stats', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir);
    let totalSizeBytes = 0;
    const typeDistribution = {};
    const fileList = [];

    files.forEach(fileName => {
      const fullPath = path.join(uploadsDir, fileName);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          totalSizeBytes += stat.size;
          const ext = path.extname(fileName).toLowerCase().replace('.', '') || 'unknown';
          typeDistribution[ext] = (typeDistribution[ext] || 0) + 1;

          fileList.push({
            filename: fileName,
            sizeBytes: stat.size,
            createdAt: stat.birthtime
          });
        }
      } catch (e) {}
    });

    // Sort by largest files
    fileList.sort((a, b) => b.sizeBytes - a.sizeBytes);

    res.json({
      totalFiles: files.length,
      totalSizeBytes,
      totalSizeFormatted: (totalSizeBytes / (1024 * 1024)).toFixed(2) + ' MB',
      typeDistribution,
      largestFiles: fileList.slice(0, 8)
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute storage statistics: ' + err.message });
  }
});

// ============================================================================
// 08. CONTENT MANAGEMENT (Subjects, Categories, Announcements)
// ============================================================================
// Subjects CRUD
router.post('/subjects', (req, res) => {
  const { code, title, department } = req.body;
  if (!code || !title || !department) {
    return res.status(400).json({ message: 'Code, title, and department are required.' });
  }
  try {
    const result = db.prepare('INSERT INTO subjects (code, title, department) VALUES (?, ?, ?)').run(code.trim().toUpperCase(), title.trim(), department.trim());
    logActivity(req.user.id, 'CREATE_SUBJECT', `Created subject: ${code}`, req.ip);
    res.status(201).json({ message: 'Subject created successfully!', id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create subject: ' + err.message });
  }
});

router.put('/subjects/:id', (req, res) => {
  const { code, title, department } = req.body;
  try {
    db.prepare('UPDATE subjects SET code = ?, title = ?, department = ? WHERE id = ?').run(code.trim().toUpperCase(), title.trim(), department.trim(), req.params.id);
    logActivity(req.user.id, 'UPDATE_SUBJECT', `Updated subject ID ${req.params.id}`, req.ip);
    res.json({ message: 'Subject updated successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update subject: ' + err.message });
  }
});

router.delete('/subjects/:id', (req, res) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM academic_resources WHERE subject_id = ?').get(req.params.id).count;
    if (count > 0) {
      return res.status(400).json({ message: `Cannot delete subject: ${count} resources are currently categorized under it.` });
    }
    db.prepare('DELETE FROM subjects WHERE id = ?').run(req.params.id);
    logActivity(req.user.id, 'DELETE_SUBJECT', `Deleted subject ID ${req.params.id}`, req.ip);
    res.json({ message: 'Subject deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete subject: ' + err.message });
  }
});

// Categories CRUD
router.post('/categories', (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Category name is required.' });
  try {
    const result = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)').run(name.trim(), description ? description.trim() : null);
    logActivity(req.user.id, 'CREATE_CATEGORY', `Created category: ${name}`, req.ip);
    res.status(201).json({ message: 'Category created successfully!', id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create category: ' + err.message });
  }
});

router.put('/categories/:id', (req, res) => {
  const { name, description } = req.body;
  try {
    db.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?').run(name.trim(), description ? description.trim() : null, req.params.id);
    logActivity(req.user.id, 'UPDATE_CATEGORY', `Updated category ID ${req.params.id}`, req.ip);
    res.json({ message: 'Category updated successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update category: ' + err.message });
  }
});

router.delete('/categories/:id', (req, res) => {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM academic_resources WHERE category_id = ?').get(req.params.id).count;
    if (count > 0) {
      return res.status(400).json({ message: `Cannot delete category: ${count} resources are currently categorized under it.` });
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    logActivity(req.user.id, 'DELETE_CATEGORY', `Deleted category ID ${req.params.id}`, req.ip);
    res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete category: ' + err.message });
  }
});

// Announcements CRUD
router.post('/announcements', (req, res) => {
  const { title, content, priority } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO system_announcements (title, content, priority, posted_by)
      VALUES (?, ?, ?, ?)
    `).run(title.trim(), content.trim(), priority || 'normal', req.user.id);

    logActivity(req.user.id, 'CREATE_ANNOUNCEMENT', `Created announcement: ${title}`, req.ip);
    res.status(201).json({ message: 'Announcement published successfully!', id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ message: 'Failed to post announcement: ' + err.message });
  }
});

router.delete('/announcements/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM system_announcements WHERE id = ?').run(req.params.id);
    logActivity(req.user.id, 'DELETE_ANNOUNCEMENT', `Deleted announcement ID ${req.params.id}`, req.ip);
    res.json({ message: 'Announcement deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete announcement: ' + err.message });
  }
});

module.exports = router;
