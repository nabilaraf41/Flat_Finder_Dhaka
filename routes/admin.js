// routes/admin.js
const express = require('express');
const db = require('../db');
const { requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireRole('admin'));

// GET /api/admin/users
router.get('/users', (req, res) => {
  const users = db.get('users')
    .map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt }))
    .value();
  res.json(users);
});

// POST /api/admin/users/:id/suspend  (toggles role between 'user' and 'suspended')
router.post('/users/:id/suspend', (req, res) => {
  const user = db.get('users').find({ id: Number(req.params.id) }).value();
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.role === 'admin') return res.status(400).json({ error: "Can't suspend an admin." });

  user.role = user.role === 'suspended' ? 'user' : 'suspended';
  db.write();
  res.json({ id: user.id, role: user.role });
});

// GET /api/admin/listings?status=pending|approved|rejected|all
router.get('/listings', (req, res) => {
  const { status = 'pending' } = req.query;
  let listings = db.get('listings').value();
  if (status !== 'all') listings = listings.filter(l => l.status === status);
  res.json(listings);
});

// POST /api/admin/listings/:id/approve
router.post('/listings/:id/approve', (req, res) => {
  const listing = db.get('listings').find({ id: Number(req.params.id) }).value();
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  listing.status = 'approved';
  db.write();
  res.json(listing);
});

// POST /api/admin/listings/:id/reject
router.post('/listings/:id/reject', (req, res) => {
  const listing = db.get('listings').find({ id: Number(req.params.id) }).value();
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  listing.status = 'rejected';
  db.write();
  res.json(listing);
});

// DELETE /api/admin/listings/:id
router.delete('/listings/:id', (req, res) => {
  db.get('listings').remove({ id: Number(req.params.id) }).write();
  res.json({ ok: true });
});

// GET /api/admin/analytics -> site + recommendation-model monitoring
router.get('/analytics', (req, res) => {
  const listings = db.get('listings').value();
  const users = db.get('users').value();
  const activity = db.get('activity').value();
  const feedback = db.get('feedback').value();

  const views = activity.filter(a => a.type === 'view').length;
  const saves = activity.filter(a => a.type === 'save').length;
  const searches = activity.filter(a => a.type === 'search').length;

  const relevantCount = feedback.filter(f => f.relevant).length;
  const feedbackRate = feedback.length
    ? Math.round((relevantCount / feedback.length) * 100)
    : null; // null = not enough data yet

  res.json({
    totalUsers: users.length,
    totalListings: listings.length,
    pendingListings: listings.filter(l => l.status === 'pending').length,
    approvedListings: listings.filter(l => l.status === 'approved').length,
    activity: { views, saves, searches },
    recommendationModel: {
      feedbackCount: feedback.length,
      positiveFeedbackRatePct: feedbackRate
    }
  });
});

module.exports = router;
