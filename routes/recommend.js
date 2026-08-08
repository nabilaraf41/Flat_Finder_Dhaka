// routes/recommend.js
const express = require('express');
const db = require('../db');
const { requireRole } = require('../middleware/auth');
const { getRecommendations } = require('../services/recommender');

const router = express.Router();

// GET /api/recommendations -> Registered User's personalised Top-N list
router.get('/', requireRole('user', 'admin'), (req, res) => {
  const result = getRecommendations(req.user.id, 4);
  res.json(result);
});

// POST /api/recommendations/:id/feedback  { relevant: true|false }
router.post('/:id/feedback', requireRole('user', 'admin'), (req, res) => {
  const { relevant } = req.body || {};
  if (typeof relevant !== 'boolean') {
    return res.status(400).json({ error: 'relevant (boolean) is required.' });
  }
  db.get('feedback').push({
    id: Date.now(),
    userId: req.user.id,
    listingId: Number(req.params.id),
    relevant,
    createdAt: new Date().toISOString()
  }).write();
  res.json({ ok: true });
});

module.exports = router;
