// routes/listings.js
const express = require('express');
const db = require('../db');
const { KATHA_TO_SQFT } = db;
const { requireRole } = require('../middleware/auth');

const router = express.Router();

function logActivity(userId, listingId, type, meta) {
  if (!userId) return; // only Registered Users build a preference profile
  db.get('activity').push({
    id: Date.now() + Math.random(),
    userId, listingId, type, meta: meta || null,
    createdAt: new Date().toISOString()
  }).write();
}

// GET /api/listings?search=&category=  -> approved listings only (Guest + User)
router.get('/', (req, res) => {
  const { search = '', category = 'all' } = req.query;
  const term = search.toLowerCase();

  let results = db.get('listings').filter({ status: 'approved' }).value();
  if (category !== 'all') results = results.filter(l => l.category === category);
  if (term) {
    results = results.filter(l =>
      l.title.toLowerCase().includes(term) || l.area.toLowerCase().includes(term)
    );
  }

  if (req.user && term) logActivity(req.user.id, null, 'search', { term, category });

  res.json(results);
});

// GET /api/listings/:id -> details + logs a "view" for Registered Users
router.get('/:id', (req, res) => {
  const listing = db.get('listings').find({ id: Number(req.params.id) }).value();
  if (!listing || listing.status !== 'approved') {
    return res.status(404).json({ error: 'Listing not found.' });
  }
  if (req.user) logActivity(req.user.id, listing.id, 'view');
  res.json(listing);
});

// POST /api/listings/:id/save -> Registered User saves/unsaves a favorite
router.post('/:id/save', requireRole('user', 'admin'), (req, res) => {
  const listing = db.get('listings').find({ id: Number(req.params.id) }).value();
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });

  const existing = db.get('activity')
    .find({ userId: req.user.id, listingId: listing.id, type: 'save' }).value();

  if (existing) {
    db.get('activity').remove({ id: existing.id }).write();
    return res.json({ saved: false });
  }
  logActivity(req.user.id, listing.id, 'save');
  res.json({ saved: true });
});

// GET /api/listings/me/favorites -> Registered User's saved listings
router.get('/me/favorites', requireRole('user', 'admin'), (req, res) => {
  const savedIds = db.get('activity')
    .filter({ userId: req.user.id, type: 'save' }).map('listingId').value();
  const listings = db.get('listings').filter(l => savedIds.includes(l.id)).value();
  res.json(listings);
});

// POST /api/listings -> Registered User submits a new listing (goes to "pending")
router.post('/', requireRole('user', 'admin'), (req, res) => {
  const { title, category, priceTaka, priceDisplay, size, sizeUnit, area, image, description } = req.body || {};
  if (!title || !category || !priceTaka || !size || !sizeUnit || !area) {
    return res.status(400).json({ error: 'title, category, priceTaka, size, sizeUnit, and area are required.' });
  }
  if (!['flat', 'plot', 'commercial'].includes(category)) {
    return res.status(400).json({ error: 'category must be flat, plot, or commercial.' });
  }

  const id = db.get('nextListingId').value();
  const listing = {
    id,
    title,
    category,
    priceTaka: Number(priceTaka),
    priceDisplay: priceDisplay || String(priceTaka),
    size: Number(size),
    sizeUnit,
    sqftEquivalent: sizeUnit === 'katha' ? Number(size) * KATHA_TO_SQFT : Number(size),
    area,
    image: image || 'https://i.ibb.co.com/SXB393xf/676fd327bae45.jpg',
    description: description || `${title} — a ${category} listed in ${area}.`,
    status: 'pending', // requires Admin approval before it appears publicly
    ownerId: req.user.id,
    createdAt: new Date().toISOString()
  };
  db.get('listings').push(listing).write();
  db.set('nextListingId', id + 1).write();

  res.status(201).json(listing);
});

// GET /api/listings/me/mine -> listings the current Registered User has posted
router.get('/me/mine', requireRole('user', 'admin'), (req, res) => {
  const mine = db.get('listings').filter({ ownerId: req.user.id }).value();
  res.json(mine);
});

module.exports = router;
