const express = require('express');
const router = express.Router();
const db = require('../db');
const { authRequired, logActivity } = require('../middleware/auth');

// POST /api/reviews - Submit or update rating & review (Upsert)
router.post('/', authRequired, (req, res) => {
  const { resource_id, rating, review_text } = req.body;

  if (!resource_id || !rating) {
    return res.status(400).json({ message: 'Resource ID and rating (1-5) are required.' });
  }

  const ratingNum = parseInt(rating);
  if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ message: 'Rating must be an integer between 1 and 5.' });
  }

  const resource = db.prepare('SELECT id FROM academic_resources WHERE id = ?').get(resource_id);
  if (!resource) {
    return res.status(404).json({ message: 'Academic resource does not exist.' });
  }

  try {
    const existing = db.prepare('SELECT id FROM ratings_reviews WHERE resource_id = ? AND user_id = ?').get(resource_id, req.user.id);

    if (existing) {
      // Update existing rating/review
      db.prepare(`
        UPDATE ratings_reviews
        SET rating = ?, review_text = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(ratingNum, review_text ? review_text.trim() : null, existing.id);

      logActivity(req.user.id, 'UPDATE_REVIEW', `Updated review on resource ID ${resource_id}`, req.ip);
      return res.json({ message: 'Your rating and review have been updated!' });
    } else {
      // Insert new rating/review
      db.prepare(`
        INSERT INTO ratings_reviews (resource_id, user_id, rating, review_text)
        VALUES (?, ?, ?, ?)
      `).run(resource_id, req.user.id, ratingNum, review_text ? review_text.trim() : null);

      logActivity(req.user.id, 'SUBMIT_REVIEW', `Submitted ${ratingNum}-star review on resource ID ${resource_id}`, req.ip);
      return res.status(201).json({ message: 'Rating and review submitted successfully!' });
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to save review: ' + err.message });
  }
});

// DELETE /api/reviews/:id - Delete own review or admin moderation
router.delete('/:id', authRequired, (req, res) => {
  const review = db.prepare('SELECT * FROM ratings_reviews WHERE id = ?').get(req.params.id);

  if (!review) {
    return res.status(404).json({ message: 'Review not found.' });
  }

  if (review.user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Unauthorized to delete this review.' });
  }

  try {
    db.prepare('DELETE FROM ratings_reviews WHERE id = ?').run(req.params.id);
    logActivity(req.user.id, 'DELETE_REVIEW', `Deleted review ID ${req.params.id}`, req.ip);
    res.json({ message: 'Review deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete review: ' + err.message });
  }
});

module.exports = router;
