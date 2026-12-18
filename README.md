# Flat Finder Dhaka

![Node.js](https://img.shields.io/badge/Node.js-Express-339933)
![Auth](https://img.shields.io/badge/auth-JWT-blue)
![Recommender](https://img.shields.io/badge/recommender-content--based-orange)

A rental and property finder for Dhaka. Search flats, plots and commercial spaces by area and type, save the ones you like, post your own listing, and get recommendations based on what you've looked at.

![Latest listings with search](docs/listings.jpg)

| Listing page | Built-in tools |
|---|---|
| ![A listing in Shantinagar](docs/detail.jpg) | ![EMI and price per square foot calculators](docs/tools.jpg) |

## Features

**Three roles**
- **Guest:** browse, search and filter, use the calculators, view details.
- **Registered user:** everything a guest can do, plus save favourites (♥ on a card), post a listing (it waits as "pending" until an admin approves it), get recommendations and rate them.
- **Admin:** approve or reject listings, suspend users, see analytics and how the recommender is doing (`admin.html`).

**Tools:** EMI calculator, price per square foot, and a "flats around me" map.

## How the recommendations work

`services/recommender.js` is a content-based recommender in plain JavaScript, so the whole stack stays Node-only.

1. **Log what users do:** every listing view, save and search is logged (`routes/listings.js`).
2. **Build a profile:** `buildUserProfile()` averages the feature vectors of everything a user viewed or saved (normalised price, normalised size, one-hot category). Saves count 3x.
3. **Score every listing:** `cosineSimilarity()` between the profile and each approved listing.
4. **Show the top 4** on the home page with a "% match" badge. New users with no activity get the newest listings instead (cold start).
5. **Feedback:** 👍 / 👎 on a listing page (`POST /api/recommendations/:id/feedback`) feeds the admin's "positive feedback rate".

The score is computed fresh on every request, so there's no separate training step. The admin analytics endpoint exposes `recommendationModel.feedbackCount` as the hook for one later.

## Run it

```bash
npm install
node server.js
```

Open http://localhost:3000. A local admin account is seeded for testing: `admin@flatfinder.dhaka` / `admin123` (change it before putting this anywhere public).

## Project layout

```
server.js              Express entry point, mounts all routes
db.js                  lowdb store, seeds the admin and 10 sample listings
middleware/auth.js     JWT cookie auth, requireRole() guard
routes/
  auth.js              register / login / logout / me
  listings.js          browse, search, filter, view, save (+ activity logging), post, favourites
  recommend.js         recommendations and feedback
  admin.js             approve / reject listings, suspend users, analytics
services/
  recommender.js       the content-based recommender
public/
  index.html           home: listings, search, recommendations
  login.html, signup.html
  listing.html         listing page (view logging, save, feedback)
  post-listing.html    post a new listing
  admin.html           admin dashboard
  auth.js              session check + nav
  script.js            calculators, listing rendering, search, save
  style.css
```

## Design notes

- **Database:** `data/db.json` (lowdb) stands in for a SQL database to avoid native build steps. Every route only touches the collections exported from `db.js`, so moving to MySQL or Postgres means changing that one file.
- **Python option:** the same vectors and cosine similarity can be done with pandas and scikit-learn. Export the data from `data/db.json`, then either call a small Flask/FastAPI service from `routes/recommend.js` or run a batch job that writes scores back.

## Roadmap

- [ ] Pagination on `GET /api/listings` once there are more than ~20 listings
- [ ] Image upload (multer) instead of an image URL field
- [ ] MySQL / Postgres instead of lowdb
- [ ] Offline evaluation of the recommender (precision@k, recall@k)
- [ ] Email verification on signup (accounts are active right away for now)

## Built with

Node.js · Express · lowdb · JWT · HTML, CSS, JavaScript

Hero photo: "Dhaka skyline at golden hour 02" by Wasiul Bahar, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Dhaka_skyline_at_golden_hour_02.jpg).
