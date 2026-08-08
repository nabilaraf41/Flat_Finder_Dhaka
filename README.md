# Flat Finder Dhaka — Full Upgrade

This implements everything described in the project proposal (roles, real backend,
content-based AI recommendation engine) on top of your original HTML/CSS/JS design.

## Run it
```bash
npm install
node server.js
```
Open **http://localhost:3000**

**Seeded admin login:** `admin@flatfinder.dhaka` / `admin123`

## What's implemented

### Roles (Use Case Diagram 1)
- **Guest** — browse/search/filter, calculators, view details.
- **Registered User** (sign up on `signup.html`) — everything a Guest can do, plus:
  save favorites (♥ on cards), post a listing (`post-listing.html`, goes to
  "pending" until approved), get AI recommendations, give feedback on them.
- **Admin** (seeded account) — `admin.html`: approve/reject pending listings,
  suspend users, view analytics + recommendation-model monitoring.

### AI Recommendation Engine (Use Case Diagram 2)
`services/recommender.js` implements the full pipeline from the proposal, in plain
JS so the whole stack stays Node-only:
1. **Log User Interaction** — `routes/listings.js` logs a `view` on every
   `GET /api/listings/:id`, a `save` on favoriting, and a `search` on filtering.
2. **Update User Preference Profile** — `buildUserProfile()` averages the feature
   vectors (normalized price, normalized size, one-hot category) of everything
   the user viewed/saved (saves weighted 3x).
3. **Compute Content-Based Similarity** — `cosineSimilarity()` between the user's
   profile vector and every approved listing.
4. **Generate Ranked Recommendations** — top 4 by similarity score, shown on the
   homepage with a "% match" badge. New users with no activity yet get a
   cold-start fallback (newest listings) instead.
5. **Feedback loop** — 👍/👎 buttons on `listing.html` hit
   `POST /api/recommendations/:id/feedback`, stored for the Admin's "positive
   feedback rate" stat on the dashboard.
6. **Retrain / monitor** — there's no scheduled retrain job here (the model is
   just a similarity calculation run fresh on every request, so there's nothing
   to "retrain" yet) — the Admin analytics endpoint gives you the hook
   (`recommendationModel.feedbackCount`) to build a real retrain step against
   later if your course wants a persisted/trained model.

### Swapping in a Python model
If your course specifically wants scikit-learn: keep everything except
`services/recommender.js`. Export the same listings/activity data as CSV/JSON
from `data/db.json`, build the vectors + `cosine_similarity` in Python
(pandas + scikit-learn, exact same math already implemented here), and either
(a) call out to a small Flask/FastAPI service from `routes/recommend.js`, or
(b) run it as a batch job that writes scores back into `data/db.json`.

## File map
```
server.js              - Express entrypoint, mounts all routes
db.js                  - lowdb store, seeds admin + your 10 original listings
middleware/auth.js      - JWT cookie auth, requireRole() guard
routes/
  auth.js               - register / login / logout / me
  listings.js           - browse/search/filter, view/save (+activity logging),
                          post listing, my favorites, my listings
  recommend.js          - GET recommendations, POST feedback
  admin.js              - approve/reject listings, suspend users, analytics
services/
  recommender.js        - the content-based filtering engine (see above)
public/
  index.html            - home page: dynamic listings + recommendations section
  login.html, signup.html - your dark auth-container design, wired to the API
  listing.html           - property detail page (view logging, save, feedback)
  post-listing.html      - Registered User submits a new listing
  admin.html              - dashboard: pending queue, users, analytics
  auth.js                 - shared session check + dynamic nav
  script.js                - calculators + listing rendering/search/save
  style.css                 - merged: your original site theme + your auth theme
```

## Known simplification
`data/db.json` (an embedded JSON database via `lowdb`) stands in for a real SQL
database — this avoids native module compilation issues in some sandboxed
environments. Every route only touches the collections exported from `db.js`,
so swapping to MySQL/Postgres later is isolated to that one file.

## Continuing with GitHub Copilot
Good next steps to prompt Copilot for once this is in VS Code:
- Add pagination to `GET /api/listings` once you have more than ~20 listings.
- Add image upload (multer) instead of an image URL field on `post-listing.html`.
- Replace `lowdb` with a real MySQL/Postgres connection (see `db.js` comments).
- Add a `precision@k` / `recall@k` offline evaluation script for the recommender,
  matching the "Evaluation" section of your proposal doc.
- Add email verification on signup (the proposal's `<<include>> Verify Email`
  use case isn't wired up yet — signup currently activates the account instantly).
