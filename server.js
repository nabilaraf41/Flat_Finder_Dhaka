// server.js
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const { attachUser } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const listingsRoutes = require('./routes/listings');
const adminRoutes = require('./routes/admin');
const recommendRoutes = require('./routes/recommend');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());
app.use(attachUser); // every request gets req.user (or null for guests)

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/recommendations', recommendRoutes);

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Flat Finder Dhaka running at http://localhost:${PORT}`);
  console.log(`Seeded admin login -> email: admin@flatfinder.dhaka | password: admin123`);
});
