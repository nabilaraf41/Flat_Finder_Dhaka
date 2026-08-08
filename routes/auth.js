// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

function makeToken(user) {
  return jwt.sign({ id: user.id, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function setAuthCookie(res, token) {
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
}

// Hash the seed admin's password on first boot (admin123).
(function seedAdmin() {
  const admin = db.get('users').find({ email: 'admin@flatfinder.dhaka' }).value();
  if (admin && !admin.passwordHash) {
    admin.passwordHash = bcrypt.hashSync('admin123', 10);
    db.write();
  }
})();

// POST /api/auth/register  { name, email, password }
router.post('/register', (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are all required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const existing = db.get('users').find({ email: email.toLowerCase() }).value();
  if (existing) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }
  const newUser = {
    id: Date.now(),
    name,
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'user', // Registered User
    createdAt: new Date().toISOString()
  };
  db.get('users').push(newUser).write();

  const token = makeToken(newUser);
  setAuthCookie(res, token);
  res.status(201).json({ id: newUser.id, name: newUser.name, role: newUser.role });
});

// POST /api/auth/login  { email, password }
router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = db.get('users').find({ email: email.toLowerCase() }).value();
  if (!user || !bcrypt.compareSync(password, user.passwordHash || '')) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  const token = makeToken(user);
  setAuthCookie(res, token);
  res.json({ id: user.id, name: user.name, role: user.role });
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  if (!req.user) return res.json({ role: 'guest' });
  res.json(req.user);
});

module.exports = router;
