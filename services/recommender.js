// services/recommender.js
//
// Content-based property recommender.
// Matches the "AI/ML Component" section of the project proposal:
//   1. Log User Interaction        -> routes/listings.js records views/saves/searches
//   2. Update User Preference Profile -> buildUserProfile() below
//   3. Compute Content-Based Similarity -> cosineSimilarity() below
//   4. Generate Ranked Recommendation List -> getRecommendations() below
//
// This is a plain-JS implementation so the whole stack stays Node-only for
// your course submission. If your course specifically requires Python/
// scikit-learn, the same algorithm (normalize features -> cosine similarity)
// translates directly — see README "Swapping in a Python model".

const db = require('../db');

const CATEGORIES = ['flat', 'plot', 'commercial'];

// Turn a listing into a numeric feature vector:
// [ normalizedPrice, normalizedSize, isFlat, isPlot, isCommercial ]
function listingVector(listing, ranges) {
  const priceNorm = normalize(listing.priceTaka, ranges.minPrice, ranges.maxPrice);
  const sizeNorm = normalize(listing.sqftEquivalent, ranges.minSize, ranges.maxSize);
  const oneHot = CATEGORIES.map(c => (listing.category === c ? 1 : 0));
  return [priceNorm, sizeNorm, ...oneHot];
}

function normalize(value, min, max) {
  if (max === min) return 0.5;
  return (value - min) / (max - min);
}

function getFeatureRanges(listings) {
  const prices = listings.map(l => l.priceTaka);
  const sizes = listings.map(l => l.sqftEquivalent);
  return {
    minPrice: Math.min(...prices), maxPrice: Math.max(...prices),
    minSize: Math.min(...sizes), maxSize: Math.max(...sizes)
  };
}

function cosineSimilarity(a, b) {
  const dot = a.reduce((sum, v, i) => sum + v * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, v) => sum + v * v, 0));
  const magB = Math.sqrt(b.reduce((sum, v) => sum + v * v, 0));
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}

// Build a user's preference vector by averaging the vectors of listings
// they've interacted with — saves count more than plain views.
function buildUserProfile(userId, approvedListings, ranges) {
  const activity = db.get('activity')
    .filter(a => a.userId === userId && ['view', 'save'].includes(a.type))
    .value();

  if (activity.length === 0) return null; // cold start — no profile yet

  const weighted = [];
  activity.forEach(a => {
    const listing = approvedListings.find(l => l.id === a.listingId);
    if (!listing) return;
    const weight = a.type === 'save' ? 3 : 1;
    for (let i = 0; i < weight; i++) weighted.push(listingVector(listing, ranges));
  });

  if (weighted.length === 0) return null;

  const dims = weighted[0].length;
  const avg = new Array(dims).fill(0);
  weighted.forEach(vec => vec.forEach((v, i) => { avg[i] += v / weighted.length; }));
  return avg;
}

// Public entry point: GET /api/recommendations uses this.
function getRecommendations(userId, topN = 4) {
  const approved = db.get('listings').filter({ status: 'approved' }).value();
  if (approved.length === 0) return { recommendations: [], coldStart: true };

  const ranges = getFeatureRanges(approved);
  const profile = buildUserProfile(userId, approved, ranges);

  const alreadySeen = new Set(
    db.get('activity').filter({ userId }).map('listingId').value()
  );

  if (!profile) {
    // Cold start: no interaction history yet — surface newest approved listings.
    const fallback = [...approved]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, topN);
    return { recommendations: fallback, coldStart: true };
  }

  const ranked = approved
    .filter(l => !alreadySeen.has(l.id))
    .map(l => ({ listing: l, score: cosineSimilarity(profile, listingVector(l, ranges)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map(r => ({ ...r.listing, matchScore: Math.round(r.score * 100) }));

  return { recommendations: ranked, coldStart: false };
}

module.exports = { getRecommendations, cosineSimilarity, listingVector, getFeatureRanges };
