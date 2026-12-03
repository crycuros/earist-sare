const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/meta/subjects
router.get('/subjects', (req, res) => {
  try {
    const subjects = db.prepare('SELECT id, code, title, department FROM subjects ORDER BY code ASC').all();
    res.json({ subjects });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching subjects: ' + err.message });
  }
});

// GET /api/meta/categories
router.get('/categories', (req, res) => {
  try {
    const categories = db.prepare('SELECT id, name, description FROM categories ORDER BY name ASC').all();
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching categories: ' + err.message });
  }
});

// GET /api/meta/announcements
router.get('/announcements', (req, res) => {
  try {
    const announcements = db.prepare(`
      SELECT a.*, u.full_name as posted_by_name
      FROM system_announcements a
      JOIN users u ON a.posted_by = u.id
      WHERE a.is_active = 1
      ORDER BY 
        CASE a.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 ELSE 3 END,
        a.created_at DESC
    `).all();
    res.json({ announcements });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching announcements: ' + err.message });
  }
});

module.exports = router;
