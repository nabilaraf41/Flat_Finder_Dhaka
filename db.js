// db.js
// Embedded JSON database (lowdb). Swap for MySQL/Postgres later if your course
// requires a named SQL engine — every route only calls the functions/collections
// exported here, so the rest of the app doesn't need to change.

const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');

const adapter = new FileSync(path.join(__dirname, 'data', 'db.json'));
const db = low(adapter);

// ---- Seed data: your original 10 listings, now real DB rows ----
// sqftEquivalent is only used internally by the recommender to compare
// flats/commercial (sqft) against plots (katha) on the same numeric scale.
// Assumption: 1 Katha ≈ 720 sqft (documented here since it feeds the ML feature).
const KATHA_TO_SQFT = 720;

const seedListings = [
  { title: 'Flat in Shantinagar', category: 'flat', priceDisplay: '75L', priceTaka: 7500000,
    size: 1200, sizeUnit: 'sqft', area: 'Shantinagar',
    image: 'https://i.ibb.co.com/SXB393xf/676fd327bae45.jpg' },
  { title: 'Flat in Bashabo', category: 'flat', priceDisplay: '55L', priceTaka: 5500000,
    size: 950, sizeUnit: 'sqft', area: 'Bashabo',
    image: 'https://i.ibb.co.com/Q31623V6/images.jpg' },
  { title: 'Luxury Flat in Gulshan', category: 'flat', priceDisplay: '2.5Cr', priceTaka: 25000000,
    size: 2200, sizeUnit: 'sqft', area: 'Gulshan',
    image: 'https://i.ibb.co.com/sJVmctX9/three-990886.jpg' },
  { title: 'Flat in Dhanmondi', category: 'flat', priceDisplay: '1.2Cr', priceTaka: 12000000,
    size: 1800, sizeUnit: 'sqft', area: 'Dhanmondi',
    image: 'https://i.ibb.co.com/Q31623V6/images.jpg' },
  { title: 'Flat in Mirpur', category: 'flat', priceDisplay: '65L', priceTaka: 6500000,
    size: 1000, sizeUnit: 'sqft', area: 'Mirpur',
    image: 'https://i.ibb.co.com/SXB393xf/676fd327bae45.jpg' },
  { title: 'Flat in Banani', category: 'flat', priceDisplay: '1.8Cr', priceTaka: 18000000,
    size: 2000, sizeUnit: 'sqft', area: 'Banani',
    image: 'https://i.ibb.co.com/sJVmctX9/three-990886.jpg' },
  { title: 'Plot in Purbachal', category: 'plot', priceDisplay: '3Cr', priceTaka: 30000000,
    size: 5, sizeUnit: 'katha', area: 'Purbachal',
    image: 'https://i.ibb.co.com/HpxY9nfq/Plot-1.jpg' },
  { title: 'Plot in Aftabnagar', category: 'plot', priceDisplay: '1.5Cr', priceTaka: 15000000,
    size: 3, sizeUnit: 'katha', area: 'Aftabnagar',
    image: 'https://i.ibb.co.com/qLrRDhNJ/Plot-2.jpg' },
  { title: 'Commercial Space Motijheel', category: 'commercial', priceDisplay: '1Cr', priceTaka: 10000000,
    size: 1500, sizeUnit: 'sqft', area: 'Motijheel',
    image: 'https://i.ibb.co.com/VYdL2ZNr/Com-space-1.jpg' },
  { title: 'Commercial Space Gulshan', category: 'commercial', priceDisplay: '3Cr', priceTaka: 30000000,
    size: 2500, sizeUnit: 'sqft', area: 'Gulshan',
    image: 'https://i.ibb.co.com/WrhqQ9w/Com-space-2.webp' },
].map((l, i) => ({
  id: 100 + i,
  ...l,
  sqftEquivalent: l.sizeUnit === 'katha' ? l.size * KATHA_TO_SQFT : l.size,
  description: `${l.title} — a ${l.category} listed in ${l.area}.`,
  status: 'approved',
  ownerId: null, // seed data, not posted by any user
  createdAt: new Date().toISOString()
}));

db.defaults({
  users: [
    {
      id: 1,
      name: 'Site Admin',
      email: 'admin@flatfinder.dhaka',
      passwordHash: null, // hashed on first boot in routes/auth.js
      role: 'admin',
      createdAt: new Date().toISOString()
    }
  ],
  listings: seedListings,
  activity: [],      // { id, userId, listingId, type: 'view'|'save'|'search', meta, createdAt }
  feedback: [],       // { id, userId, listingId, relevant: true|false, createdAt }
  nextListingId: 200
}).write();

module.exports = db;
module.exports.KATHA_TO_SQFT = KATHA_TO_SQFT;
