const express = require('express');
const router = express.Router();
const db = require('../db');
const { authRequired, logActivity } = require('../middleware/auth');

// Helper to compute live rank title and reputation points for shout author
function getAuthorRank(userId, role) {
  if (role === 'admin') return { rank_title: 'Administrator', points: 0 };
  
  const uploadStats = db.prepare(`
    SELECT COUNT(*) as posts, COALESCE(SUM(download_count), 0) as downloads
    FROM academic_resources WHERE uploader_id = ? AND status = 'approved'
  `).get(userId);

  const reviewStats = db.prepare(`
    SELECT COUNT(rev.id) as reviews, COALESCE(ROUND(AVG(rev.rating), 1), 0.0) as rating
    FROM ratings_reviews rev
    JOIN academic_resources ar ON rev.resource_id = ar.id
    WHERE ar.uploader_id = ? AND ar.status = 'approved'
  `).get(userId);

  const posts = uploadStats?.posts || 0;
  const dl = uploadStats?.downloads || 0;
  const rev = reviewStats?.reviews || 0;
  const rating = reviewStats?.rating || 0;
  const points = Math.round((posts * 20) + (dl * 3) + (rev * 10) + (rating * 15));

  function calculateRank(pts) {
    if (pts >= 300) return 'Red Fox Master Scholar';
    if (pts >= 150) return 'Campus Academic Leader';
    if (pts >= 75) return "Dean's Lister Contributor";
    if (pts >= 25) return 'Active Scholar';
    return 'Freshman Contributor';
  }

  return {
    rank_title: calculateRank(points),
    points
  };
}

// GET /api/shoutbox - Fetch recent community shouts
router.get('/', (req, res) => {
  try {
    const { category, limit = 50 } = req.query;
    const maxLimit = Math.min(100, Math.max(1, parseInt(limit) || 50));

    let query = `
      SELECT 
        s.id,
        s.user_id,
        s.message,
        s.category,
        s.created_at,
        u.full_name as author_name,
        u.first_name as author_first_name,
        u.last_name as author_last_name,
        u.avatar_url as author_avatar,
        u.role as author_role,
        u.course_department as author_course,
        u.year_level as author_year,
        u.student_id as author_student_id
      FROM shoutbox s
      JOIN users u ON s.user_id = u.id
    `;
    const params = [];

    if (category && ['general', 'request', 'study_group', 'exam_prep'].includes(category)) {
      query += ' WHERE s.category = ?';
      params.push(category);
    }

    query += ' ORDER BY s.created_at DESC LIMIT ?';
    params.push(maxLimit);

    const shouts = db.prepare(query).all(...params);

    // Attach accurate live rank title and reputation points
    const enrichedShouts = shouts.map(s => {
      const rankInfo = getAuthorRank(s.user_id, s.author_role);
      return {
        ...s,
        author_rank_title: rankInfo.rank_title,
        author_points: rankInfo.points
      };
    });

    // Calculate total count
    const totalCount = db.prepare('SELECT COUNT(*) as count FROM shoutbox').get().count;

    res.json({ shouts: enrichedShouts, total: totalCount });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch shoutbox messages: ' + err.message });
  }
});

// POST /api/shoutbox - Post a new shout
router.post('/', authRequired, (req, res) => {
  try {
    const { message, category = 'general' } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Message content cannot be blank.' });
    }

    const cleanMessage = message.trim();
    if (cleanMessage.length < 3) {
      return res.status(400).json({ message: 'Shout must be at least 3 characters long.' });
    }
    if (cleanMessage.length > 280) {
      return res.status(400).json({ message: 'Shout exceeds maximum allowed length of 280 characters.' });
    }

    const validCategories = ['general', 'request', 'study_group', 'exam_prep'];
    const cleanCategory = validCategories.includes(category) ? category : 'general';

    const insert = db.prepare(`
      INSERT INTO shoutbox (user_id, message, category, created_at)
      VALUES (?, ?, ?, datetime('now'))
    `);
    const result = insert.run(req.user.id, cleanMessage, cleanCategory);

    // Retrieve inserted record with author metadata
    const newShout = db.prepare(`
      SELECT 
        s.id,
        s.user_id,
        s.message,
        s.category,
        s.created_at,
        u.full_name as author_name,
        u.first_name as author_first_name,
        u.last_name as author_last_name,
        u.avatar_url as author_avatar,
        u.role as author_role,
        u.course_department as author_course,
        u.year_level as author_year,
        u.student_id as author_student_id
      FROM shoutbox s
      JOIN users u ON s.user_id = u.id
      WHERE s.id = ?
    `).get(result.lastInsertRowid);

    const rankInfo = getAuthorRank(newShout.user_id, newShout.author_role);
    const enrichedNewShout = {
      ...newShout,
      author_rank_title: rankInfo.rank_title,
      author_points: rankInfo.points
    };

    logActivity(req.user.id, 'SHOUTBOX_POST', `Posted shout #${result.lastInsertRowid} in [${cleanCategory}]`, req.ip);

    res.status(201).json({
      message: 'Shout posted successfully.',
      shout: enrichedNewShout
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to post shout: ' + err.message });
  }
});

// DELETE /api/shoutbox/:id - Delete a shout (Author or Admin)
router.delete('/:id', authRequired, (req, res) => {
  try {
    const shoutId = parseInt(req.params.id);
    const shout = db.prepare('SELECT id, user_id, message FROM shoutbox WHERE id = ?').get(shoutId);

    if (!shout) {
      return res.status(404).json({ message: 'Shout not found.' });
    }

    // Permission check: only admin or the original author can delete
    const isOwner = shout.user_id === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You do not have permission to delete this shout.' });
    }

    db.prepare('DELETE FROM shoutbox WHERE id = ?').run(shoutId);

    logActivity(req.user.id, 'SHOUTBOX_DELETE', `Deleted shout #${shoutId} by user #${shout.user_id}`, req.ip);

    res.json({ message: 'Shout removed successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete shout: ' + err.message });
  }
});

module.exports = router;
