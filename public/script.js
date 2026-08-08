// script.js

let currentSession = { role: 'guest' };
let savedIds = new Set();

// ---------- Calculators (unchanged) ----------
function calcEMI() {
  let loan = +document.getElementById("loan").value;
  let rate = +document.getElementById("rate").value / 12 / 100;
  let time = +document.getElementById("time").value * 12;
  if (loan && rate && time) {
    let emi = (loan * rate * Math.pow(1 + rate, time)) / (Math.pow(1 + rate, time) - 1);
    document.getElementById("emiResult").innerText = "EMI: " + emi.toFixed(2);
  }
}

function calcPSF() {
  let price = +document.getElementById("price").value;
  let area = +document.getElementById("area").value;
  if (price && area) {
    document.getElementById("psfResult").innerText = "Price per sq.ft: " + (price / area).toFixed(2);
  }
}

// ---------- Listings ----------
function cardHTML(listing, { showMatch = false } = {}) {
  const saved = savedIds.has(listing.id);
  const sizeLabel = listing.sizeUnit === 'katha' ? `${listing.size} Katha` : `${listing.size} sq.ft`;
  const saveBtn = currentSession.role === 'user' || currentSession.role === 'admin'
    ? `<button class="save-btn ${saved ? 'saved' : ''}" onclick="toggleSave(${listing.id}, this)">
         <i class="fa-solid fa-heart"></i>
       </button>`
    : '';
  return `
    <div class="card ${listing.category}" data-id="${listing.id}">
      ${showMatch && listing.matchScore != null ? `<span class="match-badge">${listing.matchScore}% match</span>` : ''}
      <img src="${listing.image}" alt="${listing.title}">
      <h3>${listing.title}</h3>
      <p>Price: ${listing.priceDisplay} | Size: ${sizeLabel} | Area: ${listing.area}</p>
      <div class="card-actions">
        <a class="cta-btn small" href="listing.html?id=${listing.id}">View Details</a>
        ${saveBtn}
      </div>
    </div>`;
}

async function loadFavorites() {
  if (currentSession.role !== 'user' && currentSession.role !== 'admin') return;
  try {
    const res = await fetch('/api/listings/me/favorites');
    const favs = await res.json();
    savedIds = new Set(favs.map(f => f.id));
  } catch (e) { /* ignore */ }
}

async function loadListings() {
  currentSession = await getSession();
  await loadFavorites();

  const grid = document.getElementById('propertyGrid');
  try {
    const res = await fetch('/api/listings');
    const listings = await res.json();
    renderGrid(grid, listings);
  } catch (e) {
    grid.innerHTML = '<p class="empty-state">Could not load listings. Is the server running?</p>';
  }
}

function renderGrid(grid, listings) {
  if (!listings.length) {
    grid.innerHTML = '<p class="empty-state">No listings match your search.</p>';
    return;
  }
  grid.innerHTML = listings.map(l => cardHTML(l)).join('');
}

async function filterProperties() {
  const search = document.getElementById("searchInput").value;
  const category = document.getElementById("categoryFilter").value;
  const grid = document.getElementById('propertyGrid');

  const params = new URLSearchParams({ search, category });
  const res = await fetch(`/api/listings?${params.toString()}`);
  const listings = await res.json();
  renderGrid(grid, listings);
}

async function toggleSave(id, btnEl) {
  const res = await fetch(`/api/listings/${id}/save`, { method: 'POST' });
  if (!res.ok) return;
  const data = await res.json();
  if (data.saved) { savedIds.add(id); btnEl.classList.add('saved'); }
  else { savedIds.delete(id); btnEl.classList.remove('saved'); }
}

// ---------- Recommendations ----------
async function loadRecommendations() {
  const section = document.getElementById('recSection');
  const grid = document.getElementById('recGrid');
  if (!section || !grid) return;

  try {
    const res = await fetch('/api/recommendations');
    if (!res.ok) return;
    const { recommendations, coldStart } = await res.json();
    if (!recommendations.length) return;

    section.style.display = 'block';
    document.getElementById('recTitle').textContent = coldStart
      ? 'New & Popular (browse a few listings to get personalised picks)'
      : 'Recommended for You';
    grid.innerHTML = recommendations.map(l => cardHTML(l, { showMatch: !coldStart })).join('');
  } catch (e) { /* recommendations are a nice-to-have, fail silently */ }
}
