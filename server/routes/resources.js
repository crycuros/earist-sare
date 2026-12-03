const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { authRequired, logActivity } = require('../middleware/auth');

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}${ext}`;
    cb(null, safeName);
  }
});

const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.txt', '.zip'];
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file format (${ext}). Allowed formats: PDF, DOC, DOCX, PPT, PPTX, TXT, ZIP`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 } // 25 MB max limit
});

// GET /api/resources - Browse approved catalog with search, filters & sorting
router.get('/', (req, res) => {
  const { q, subject, category, course, file_type, sort, limit = 50, offset = 0 } = req.query;

  let query = `
    SELECT 
      r.id, r.title, r.description, r.course, r.file_type, r.file_size_bytes, r.academic_year, r.semester,
      r.status, r.download_count, r.created_at, r.original_filename,
      s.id as subject_id, s.code as subject_code, s.title as subject_title,
      c.id as category_id, c.name as category_name,
      u.id as uploader_id, u.full_name as uploader_name,
      ROUND(AVG(rev.rating), 1) as avg_rating,
      COUNT(rev.id) as review_count
    FROM academic_resources r
    JOIN subjects s ON r.subject_id = s.id
    JOIN categories c ON r.category_id = c.id
    JOIN users u ON r.uploader_id = u.id
    LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
    WHERE r.status = 'approved'
  `;

  const params = [];

  if (q && q.trim()) {
    query += ` AND (r.title LIKE ? OR r.description LIKE ? OR s.title LIKE ? OR s.code LIKE ? OR r.course LIKE ?)`;
    const searchVal = `%${q.trim()}%`;
    params.push(searchVal, searchVal, searchVal, searchVal, searchVal);
  }

  if (course && course !== 'All' && course !== 'all') {
    query += ` AND (r.course = ? OR r.course = 'All Courses' OR r.course = 'General Education')`;
    params.push(course);
  }

  if (subject) {
    query += ` AND r.subject_id = ?`;
    params.push(subject);
  }

  if (category) {
    query += ` AND r.category_id = ?`;
    params.push(category);
  }

  if (file_type) {
    query += ` AND LOWER(r.file_type) = ?`;
    params.push(file_type.toLowerCase());
  }

  query += ` GROUP BY r.id`;

  // Sorting
  if (sort === 'downloads') {
    query += ` ORDER BY r.download_count DESC, r.created_at DESC`;
  } else if (sort === 'rating') {
    query += ` ORDER BY avg_rating DESC, r.download_count DESC`;
  } else {
    // Default newest
    query += ` ORDER BY r.created_at DESC`;
  }

  query += ` LIMIT ? OFFSET ?`;
  params.push(parseInt(limit), parseInt(offset));

  try {
    const resources = db.prepare(query).all(...params);
    res.json({ resources });
  } catch (err) {
    res.status(500).json({ message: 'Error retrieving resources: ' + err.message });
  }
});

// GET /api/resources/metrics/stats - Student dashboard metrics
router.get('/metrics/stats', authRequired, (req, res) => {
  try {
    const totalAvailable = db.prepare("SELECT COUNT(*) as count FROM academic_resources WHERE status = 'approved'").get().count;
    const myUploadsCount = db.prepare("SELECT COUNT(*) as count FROM academic_resources WHERE uploader_id = ?").get(req.user.id).count;
    const totalDownloadsAll = db.prepare("SELECT COUNT(*) as count FROM download_records").get().count;
    const myDownloadsCount = db.prepare("SELECT COUNT(*) as count FROM download_records WHERE user_id = ?").get(req.user.id).count;

    // Popular resources (top 4)
    const popular = db.prepare(`
      SELECT r.id, r.title, r.course, r.download_count, s.code as subject_code, c.name as category_name,
             ROUND(AVG(rev.rating), 1) as avg_rating
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
      WHERE r.status = 'approved'
      GROUP BY r.id
      ORDER BY r.download_count DESC
      LIMIT 4
    `).all();

    // Recently uploaded (top 4)
    const recent = db.prepare(`
      SELECT r.id, r.title, r.course, r.created_at, r.file_type, s.code as subject_code, c.name as category_name
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      WHERE r.status = 'approved'
      ORDER BY r.created_at DESC
      LIMIT 4
    `).all();

    // Resources curated for student's specific course
    const studentCourse = req.user.course_department || 'BS Information Technology';
    const courseRecommended = db.prepare(`
      SELECT r.id, r.title, r.course, r.file_type, r.download_count, s.code as subject_code, c.name as category_name,
             ROUND(AVG(rev.rating), 1) as avg_rating
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
      WHERE r.status = 'approved' AND (r.course = ? OR r.course = 'General Education' OR r.course = 'All Courses')
      GROUP BY r.id
      ORDER BY r.download_count DESC, r.created_at DESC
      LIMIT 6
    `).all(studentCourse);

    // Student personal stats & rank points (isolated queries to prevent JOIN Cartesian multiplication)
    const myUploadStats = db.prepare(`
      SELECT 
        COUNT(*) as total_posts,
        COALESCE(SUM(download_count), 0) as total_downloads_received
      FROM academic_resources
      WHERE uploader_id = ? AND status = 'approved'
    `).get(req.user.id);

    const myReviewStats = db.prepare(`
      SELECT 
        COUNT(rev.id) as total_reviews_received,
        COALESCE(ROUND(AVG(rev.rating), 1), 0.0) as avg_rating
      FROM ratings_reviews rev
      JOIN academic_resources r ON rev.resource_id = r.id
      WHERE r.uploader_id = ? AND r.status = 'approved'
    `).get(req.user.id);

    const totalPosts = myUploadStats.total_posts || 0;
    const totalDownloadsReceived = myUploadStats.total_downloads_received || 0;
    const totalReviewsReceived = myReviewStats.total_reviews_received || 0;
    const avgRating = myReviewStats.avg_rating || 0.0;

    const myPoints = Math.round(
      (totalPosts * 20) +
      (totalDownloadsReceived * 3) +
      (totalReviewsReceived * 10) +
      (avgRating * 15)
    );

    function calculateRank(points) {
      if (points >= 300) return 'Red Fox Master Scholar';
      if (points >= 150) return 'Campus Academic Leader';
      if (points >= 75) return "Dean's Lister Contributor";
      if (points >= 25) return 'Active Scholar';
      return 'Freshman Contributor';
    }

    const myRankTitle = calculateRank(myPoints);

    res.json({
      totalAvailable,
      myUploadsCount,
      totalDownloadsAll,
      myDownloadsCount,
      myReviewsCount: totalReviewsReceived,
      myDownloadsReceived: totalDownloadsReceived,
      myRatingAvg: avgRating,
      myPoints,
      myRankTitle,
      studentCourse,
      courseRecommended,
      popular,
      recent
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch dashboard metrics: ' + err.message });
  }
});

// GET /api/resources/leaderboard - Campus leaderboard & top contributors based on real data
router.get('/leaderboard', authRequired, (req, res) => {
  try {
    const students = db.prepare(`
      SELECT 
        u.id, u.first_name, u.last_name, u.full_name, u.avatar_url,
        u.course_department, u.year_level,
        (SELECT COUNT(*) FROM academic_resources WHERE uploader_id = u.id AND status = 'approved') as total_posts,
        (SELECT COALESCE(SUM(download_count), 0) FROM academic_resources WHERE uploader_id = u.id AND status = 'approved') as total_downloads,
        (SELECT COUNT(*) FROM ratings_reviews rr JOIN academic_resources ar ON rr.resource_id = ar.id WHERE ar.uploader_id = u.id AND ar.status = 'approved') as total_ratings_count,
        (SELECT COALESCE(ROUND(AVG(rr.rating), 1), 0.0) FROM ratings_reviews rr JOIN academic_resources ar ON rr.resource_id = ar.id WHERE ar.uploader_id = u.id AND ar.status = 'approved') as avg_rating
      FROM users u
      WHERE u.role = 'student'
    `).all();

    function getRankTitle(points) {
      if (points >= 300) return 'Red Fox Master Scholar';
      if (points >= 150) return 'Campus Academic Leader';
      if (points >= 75) return "Dean's Lister Contributor";
      if (points >= 25) return 'Active Scholar';
      return 'Freshman Contributor';
    }

    const mapped = students.map(s => {
      const points = Math.round(
        (s.total_posts * 20) +
        (s.total_downloads * 3) +
        (s.total_ratings_count * 10) +
        (s.avg_rating * 15)
      );
      return {
        ...s,
        displayName: s.first_name && s.last_name ? `${s.first_name} ${s.last_name}` : s.full_name,
        points,
        rank_title: getRankTitle(points)
      };
    });

    // Top rated (ordered by rating & reviews)
    const topRated = [...mapped]
      .filter(s => s.total_ratings_count > 0 || s.total_posts > 0)
      .sort((a, b) => b.avg_rating - a.avg_rating || b.total_ratings_count - a.total_ratings_count || b.points - a.points)
      .slice(0, 5);

    // Most posts / uploads
    const mostPosts = [...mapped]
      .sort((a, b) => b.total_posts - a.total_posts || b.total_downloads - a.total_downloads)
      .slice(0, 5);

    // Most impact (downloads)
    const mostImpact = [...mapped]
      .sort((a, b) => b.total_downloads - a.total_downloads || b.points - a.points)
      .slice(0, 5);

    // Current user's standing
    const overallRanking = [...mapped].sort((a, b) => b.points - a.points);
    const myRankIndex = overallRanking.findIndex(s => s.id === req.user.id);
    const myStanding = {
      rankNumber: myRankIndex >= 0 ? myRankIndex + 1 : overallRanking.length,
      totalStudents: overallRanking.length,
      data: overallRanking[myRankIndex] || null
    };

    res.json({
      topRated,
      mostPosts,
      mostImpact,
      myStanding
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch leaderboard: ' + err.message });
  }
});

// GET /api/resources/my-uploads - Resources uploaded by logged-in student
router.get('/my-uploads', authRequired, (req, res) => {
  try {
    const uploads = db.prepare(`
      SELECT 
        r.*,
        s.code as subject_code, s.title as subject_title,
        c.name as category_name,
        ROUND(AVG(rev.rating), 1) as avg_rating,
        COUNT(rev.id) as review_count
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
      WHERE r.uploader_id = ?
      GROUP BY r.id
      ORDER BY r.created_at DESC
    `).all(req.user.id);

    res.json({ uploads });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch your uploads: ' + err.message });
  }
});

// GET /api/resources/my-downloads - Download history of logged-in student
router.get('/my-downloads', authRequired, (req, res) => {
  try {
    const downloads = db.prepare(`
      SELECT 
        d.id as download_record_id, d.downloaded_at,
        r.id as resource_id, r.title, r.file_type, r.file_size_bytes, r.original_filename,
        s.code as subject_code, s.title as subject_title,
        c.name as category_name,
        u.full_name as uploader_name
      FROM download_records d
      JOIN academic_resources r ON d.resource_id = r.id
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      JOIN users u ON r.uploader_id = u.id
      WHERE d.user_id = ?
      ORDER BY d.downloaded_at DESC
    `).all(req.user.id);

    res.json({ downloads });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch download history: ' + err.message });
  }
});

// GET /api/resources/:id - Resource details view
router.get('/:id', (req, res) => {
  try {
    const resource = db.prepare(`
      SELECT 
        r.*,
        s.code as subject_code, s.title as subject_title, s.department as subject_department,
        c.name as category_name, c.description as category_description,
        u.full_name as uploader_name, u.course_department as uploader_course, u.student_id as uploader_student_id,
        ROUND(AVG(rev.rating), 1) as avg_rating,
        COUNT(rev.id) as review_count
      FROM academic_resources r
      JOIN subjects s ON r.subject_id = s.id
      JOIN categories c ON r.category_id = c.id
      JOIN users u ON r.uploader_id = u.id
      LEFT JOIN ratings_reviews rev ON r.id = rev.resource_id
      WHERE r.id = ?
      GROUP BY r.id
    `).get(req.params.id);

    if (!resource) {
      return res.status(404).json({ message: 'Academic resource not found.' });
    }

    // Fetch reviews list
    const reviews = db.prepare(`
      SELECT 
        rev.id, rev.rating, rev.review_text, rev.created_at, rev.updated_at,
        u.id as user_id, u.full_name as reviewer_name, u.course_department
      FROM ratings_reviews rev
      JOIN users u ON rev.user_id = u.id
      WHERE rev.resource_id = ?
      ORDER BY rev.created_at DESC
    `).all(req.params.id);

    res.json({ resource, reviews });
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve resource: ' + err.message });
  }
});

// POST /api/resources/upload - Upload new academic file
router.post('/upload', authRequired, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an academic document to upload.' });
  }

  const { title, description, subject_id, category_id, course, academic_year, semester } = req.body;

  if (!title || !description || !subject_id || !category_id) {
    // Delete uploaded temp file if validation fails
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ message: 'Title, description, subject, and category are required.' });
  }

  const fileExt = path.extname(req.file.originalname).replace('.', '').toLowerCase();

  try {
    const insert = db.prepare(`
      INSERT INTO academic_resources (
        title, description, subject_id, category_id, course, uploader_id, file_path,
        original_filename, file_type, file_size_bytes, academic_year, semester, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `);

    const result = insert.run(
      title.trim(),
      description.trim(),
      parseInt(subject_id),
      parseInt(category_id),
      course || req.user.course_department || 'General Education',
      req.user.id,
      req.file.filename,
      req.file.originalname,
      fileExt,
      req.file.size,
      academic_year || '2025-2026',
      semester || '2nd Semester'
    );

    logActivity(req.user.id, 'UPLOAD_RESOURCE', `Uploaded resource "${title}" (ID: ${result.lastInsertRowid})`, req.ip);

    res.status(201).json({
      message: 'Resource uploaded successfully! It is now pending administrative moderation before appearing in the public catalog.',
      resourceId: result.lastInsertRowid
    });
  } catch (err) {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Failed to save resource record: ' + err.message });
  }
});

// GET /api/resources/:id/download - Stream file to authenticated student & log download
router.get('/:id/download', authRequired, (req, res) => {
  try {
    const resource = db.prepare('SELECT * FROM academic_resources WHERE id = ?').get(req.params.id);

    if (!resource) {
      return res.status(404).json({ message: 'Resource not found.' });
    }

    // Only allow download if approved, or if the requester is the uploader, or an admin
    if (resource.status !== 'approved' && resource.uploader_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'This resource is pending approval and cannot be downloaded.' });
    }

    const fullFilePath = path.join(uploadsDir, resource.file_path);
    if (!fs.existsSync(fullFilePath)) {
      return res.status(404).json({ message: 'File is missing from server storage.' });
    }

    // Increment download count
    db.prepare('UPDATE academic_resources SET download_count = download_count + 1 WHERE id = ?').run(resource.id);

    // Record download transaction
    db.prepare(`
      INSERT INTO download_records (resource_id, user_id, ip_address)
      VALUES (?, ?, ?)
    `).run(resource.id, req.user.id, req.ip);

    logActivity(req.user.id, 'DOWNLOAD_RESOURCE', `Downloaded: ${resource.title}`, req.ip);

    // Stream download with original filename
    res.download(fullFilePath, resource.original_filename);
  } catch (err) {
    res.status(500).json({ message: 'Failed to process download: ' + err.message });
  }
});

// POST /api/resources/:id/report - Report inappropriate resource
router.post('/:id/report', authRequired, (req, res) => {
  const { reason } = req.body;
  if (!reason || !reason.trim()) {
    return res.status(400).json({ message: 'Please provide a reason for reporting this resource.' });
  }

  try {
    db.prepare(`
      INSERT INTO resource_reports (resource_id, reported_by, reason)
      VALUES (?, ?, ?)
    `).run(req.params.id, req.user.id, reason.trim());

    logActivity(req.user.id, 'REPORT_RESOURCE', `Reported resource ID ${req.params.id}: ${reason}`, req.ip);
    res.json({ message: 'Report submitted. Administrators will review this material.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit report: ' + err.message });
  }
});

module.exports = router;
