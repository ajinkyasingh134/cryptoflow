/**
 * CryptoFlow — Real-time Crypto Market Dashboard
 * Uses CoinGecko's free public API (no API key required)
 * Author: Your Name | github.com/your-username
 */

/* ── CONSTANTS ──────────────────────────────────────────────────── */
const API_BASE       = 'https://api.coingecko.com/api/v3';
const COINS_PER_PAGE = 50;
const REFRESH_SEC    = 60;
const CIRCUMFERENCE  = 94.2; // 2π × 15

/* ── STATE ──────────────────────────────────────────────────────── */
let allCoins     = [];   // Raw API data
let filtered     = [];   // After search/filter/sort
let watchlist    = new Set(JSON.parse(localStorage.getItem('cf_watchlist') || '[]'));
let filter       = 'all';
let sortKey      = 'market_cap_desc';
let searchQuery  = '';
let countdown    = REFRESH_SEC;
let timerID      = null;
let prevPrices   = {};   // For flash animation
let isLoading    = true;

/* ── DOM REFERENCES ─────────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const coinGrid    = $('coin-grid');
const emptyState  = $('empty-state');
const errorState  = $('error-state');
const searchInput = $('search-input');
const searchClear = $('search-clear');
const ringFill    = $('ring-fill');
const refreshLabel = $('refresh-label');
const modalOverlay = $('modal-overlay');
const modal        = $('modal');

/* ── API CALLS ──────────────────────────────────────────────────── */
async function fetchMarketData() {
  const url = `${API_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc` +
    `&per_page=${COINS_PER_PAGE}&page=1&sparkline=true&price_change_percentage=24h`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function fetchGlobalData() {
  const res = await fetch(`${API_BASE}/global`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.data;
}

/* ── INIT & REFRESH ─────────────────────────────────────────────── */
async function init() {
  showLoading();
  hideError();

  try {
    const [coins, global] = await Promise.all([fetchMarketData(), fetchGlobalData()]);

    // Save previous prices for flash animation
    allCoins.forEach(c => { prevPrices[c.id] = c.current_price; });

    allCoins = coins;
    renderGlobalStats(global);
    applyFilters();
    hideLoading();
    startTimer();
  } catch (err) {
    console.error('Fetch error:', err);
    hideLoading();
    showError(err.message || 'Network error');
  }
}

function startTimer() {
  clearInterval(timerID);
  countdown = REFRESH_SEC;
  updateRing();

  timerID = setInterval(() => {
    countdown--;
    updateRing();
    if (countdown <= 0) {
      countdown = REFRESH_SEC;
      init();
    }
  }, 1000);
}

function updateRing() {
  const offset = CIRCUMFERENCE * (1 - countdown / REFRESH_SEC);
  ringFill.style.strokeDashoffset = offset;
  refreshLabel.textContent = `${countdown}s`;
}

/* ── GLOBAL MARKET STATS ────────────────────────────────────────── */
function renderGlobalStats(data) {
  if (!data) return;
  $('total-mcap').textContent = formatLargeNum(data.total_market_cap?.usd);
  $('total-vol').textContent  = formatLargeNum(data.total_volume?.usd);
  $('btc-dom').textContent    = data.market_cap_percentage?.btc
    ? `${data.market_cap_percentage.btc.toFixed(1)}%`
    : '—';
  $('active-coins').textContent = data.active_cryptocurrencies?.toLocaleString() || '—';
}

/* ── FILTER / SORT / SEARCH ─────────────────────────────────────── */
function applyFilters() {
  let result = [...allCoins];

  // Search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    result = result.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.symbol.toLowerCase().includes(q)
    );
  }

  // Filter
  switch (filter) {
    case 'gainers':
      result = result.filter(c => c.price_change_percentage_24h > 0);
      break;
    case 'losers':
      result = result.filter(c => c.price_change_percentage_24h < 0);
      break;
    case 'watchlist':
      result = result.filter(c => watchlist.has(c.id));
      break;
  }

  // Sort
  const [key, dir] = sortKey.split('_');
  const last = sortKey.split('_').pop();
  const asc = last === 'asc';

  result.sort((a, b) => {
    let va, vb;
    if (sortKey.startsWith('market_cap')) {
      va = a.market_cap || 0;
      vb = b.market_cap || 0;
    } else if (sortKey.startsWith('price')) {
      va = a.current_price || 0;
      vb = b.current_price || 0;
    } else if (sortKey.startsWith('change')) {
      va = a.price_change_percentage_24h || 0;
      vb = b.price_change_percentage_24h || 0;
    } else if (sortKey.startsWith('volume')) {
      va = a.total_volume || 0;
      vb = b.total_volume || 0;
    } else if (sortKey === 'name_asc') {
      return a.name.localeCompare(b.name);
    }
    return asc ? va - vb : vb - va;
  });

  filtered = result;
  renderGrid();
}

/* ── RENDER GRID ────────────────────────────────────────────────── */
function renderGrid() {
  if (filtered.length === 0) {
    coinGrid.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  // Build all cards HTML at once for performance
  const html = filtered.map((coin, idx) => buildCardHTML(coin, idx)).join('');
  coinGrid.innerHTML = html;

  // Draw sparklines & attach events
  filtered.forEach((coin, idx) => {
    const canvas = document.querySelector(`[data-sparkline="${coin.id}"]`);
    if (canvas && coin.sparkline_in_7d?.price) {
      drawSparkline(canvas, coin.sparkline_in_7d.price, coin.price_change_percentage_24h >= 0);
    }

    // Flash animation for price changes
    if (prevPrices[coin.id] !== undefined && prevPrices[coin.id] !== coin.current_price) {
      const priceEl = document.querySelector(`[data-price="${coin.id}"]`);
      if (priceEl) {
        const cls = coin.current_price > prevPrices[coin.id] ? 'flash-green' : 'flash-red';
        priceEl.classList.add(cls);
        setTimeout(() => priceEl.classList.remove(cls), 800);
      }
    }
  });
}

function buildCardHTML(coin, idx) {
  const change = coin.price_change_percentage_24h || 0;
  const isPos  = change >= 0;
  const watchClass = watchlist.has(coin.id) ? 'active' : '';
  const watchIcon  = watchlist.has(coin.id) ? '★' : '☆';

  return `
    <div class="coin-card ${isPos ? 'positive' : 'negative'}"
         onclick="openModal('${coin.id}')"
         style="animation-delay: ${Math.min(idx * 0.03, 0.6)}s">

      <div class="card-header">
        <div class="coin-meta-left">
          <img class="coin-img" src="${coin.image}" alt="${coin.name}"
               onerror="this.src='https://via.placeholder.com/36?text=${coin.symbol[0].toUpperCase()}'" />
          <div class="coin-name-wrap">
            <div class="coin-name">${escHtml(coin.name)}</div>
            <span class="coin-symbol">${escHtml(coin.symbol)}</span>
            <span class="coin-rank">#${coin.market_cap_rank}</span>
          </div>
        </div>
        <button class="watchlist-btn ${watchClass}"
                onclick="toggleWatch(event, '${coin.id}')"
                title="${watchlist.has(coin.id) ? 'Remove from watchlist' : 'Add to watchlist'}">
          ${watchIcon}
        </button>
      </div>

      <div class="card-price" data-price="${coin.id}">
        ${formatPrice(coin.current_price)}
      </div>

      <div class="card-change ${isPos ? 'positive' : 'negative'}">
        ${isPos ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%
      </div>

      <canvas class="sparkline" data-sparkline="${coin.id}"
              width="240" height="52"></canvas>

      <div class="card-meta">
        <div class="meta-item">
          <span class="meta-label">Mkt Cap</span>
          <span class="meta-value">${formatLargeNum(coin.market_cap)}</span>
        </div>
        <div class="meta-item" style="text-align:right">
          <span class="meta-label">24h Vol</span>
          <span class="meta-value">${formatLargeNum(coin.total_volume)}</span>
        </div>
      </div>
    </div>
  `;
}

/* ── SPARKLINE DRAWING ──────────────────────────────────────────── */
function drawSparkline(canvas, prices, isPositive) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.offsetWidth  || canvas.width;
  const h = canvas.offsetHeight || canvas.height;

  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Sample down to ~80 points for performance
  const sample = prices.length > 80
    ? prices.filter((_, i) => i % Math.ceil(prices.length / 80) === 0)
    : prices;

  if (sample.length < 2) return;

  const min = Math.min(...sample);
  const max = Math.max(...sample);
  const range = max - min || 1;
  const pad = 4;

  const px = i => (i / (sample.length - 1)) * w;
  const py = v => pad + (1 - (v - min) / range) * (h - pad * 2);

  const color = isPositive ? '#00e5b0' : '#ff5370';

  // Fill area
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, color + '50');
  grad.addColorStop(1, color + '00');

  ctx.beginPath();
  ctx.moveTo(px(0), h);
  sample.forEach((v, i) => ctx.lineTo(px(i), py(v)));
  ctx.lineTo(px(sample.length - 1), h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineJoin  = 'round';
  ctx.lineCap   = 'round';
  sample.forEach((v, i) => {
    i === 0 ? ctx.moveTo(px(i), py(v)) : ctx.lineTo(px(i), py(v));
  });
  ctx.stroke();

  // End dot
  const lastX = px(sample.length - 1);
  const lastY = py(sample[sample.length - 1]);
  ctx.beginPath();
  ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

/* ── MODAL ──────────────────────────────────────────────────────── */
function openModal(id) {
  const coin = allCoins.find(c => c.id === id);
  if (!coin) return;

  $('modal-icon').src  = coin.image;
  $('modal-icon').alt  = coin.name;
  $('modal-name').textContent   = coin.name;
  $('modal-symbol').textContent = coin.symbol.toUpperCase();
  $('modal-rank').textContent   = `#${coin.market_cap_rank}`;
  $('modal-price').textContent  = formatPrice(coin.current_price);

  const change = coin.price_change_percentage_24h || 0;
  const chEl = $('modal-change');
  chEl.textContent = `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%`;
  chEl.className = `modal-change ${change >= 0 ? 'positive' : 'negative'}`;

  $('ms-mcap').textContent   = formatLargeNum(coin.market_cap);
  $('ms-vol').textContent    = formatLargeNum(coin.total_volume);
  $('ms-supply').textContent = coin.circulating_supply
    ? `${formatLargeNum(coin.circulating_supply)} ${coin.symbol.toUpperCase()}`
    : '—';
  $('ms-ath').textContent  = formatPrice(coin.ath);
  $('ms-high').textContent = formatPrice(coin.high_24h);
  $('ms-low').textContent  = formatPrice(coin.low_24h);

  // Watchlist button
  const watchBtn = $('modal-watch-btn');
  watchBtn.dataset.id = id;
  watchBtn.textContent = watchlist.has(id) ? '★' : '☆';
  watchBtn.classList.toggle('active', watchlist.has(id));
  watchBtn.onclick = e => { e.stopPropagation(); toggleWatch(e, id); };

  // Draw large sparkline
  const mc = $('modal-chart');
  if (coin.sparkline_in_7d?.price) {
    mc.style.display = 'block';
    drawSparkline(mc, coin.sparkline_in_7d.price, change >= 0);
  } else {
    mc.style.display = 'none';
  }

  modalOverlay.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalOverlay.hidden = true;
  document.body.style.overflow = '';
}

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

$('modal-close').addEventListener('click', closeModal);

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});

/* ── WATCHLIST ──────────────────────────────────────────────────── */
function toggleWatch(e, id) {
  e.stopPropagation();

  const coin = allCoins.find(c => c.id === id);
  const name = coin?.name || id;

  if (watchlist.has(id)) {
    watchlist.delete(id);
    showToast(`⭐ Removed ${name} from watchlist`);
  } else {
    watchlist.add(id);
    showToast(`⭐ Added ${name} to watchlist`);
  }

  localStorage.setItem('cf_watchlist', JSON.stringify([...watchlist]));

  // Update all watchlist buttons for this coin
  document.querySelectorAll(`.watchlist-btn`).forEach(btn => {
    const card = btn.closest('[onclick]');
    if (card && card.getAttribute('onclick').includes(`'${id}'`)) {
      btn.textContent = watchlist.has(id) ? '★' : '☆';
      btn.classList.toggle('active', watchlist.has(id));
    }
  });

  // Update modal btn if open
  const mwBtn = $('modal-watch-btn');
  if (mwBtn.dataset.id === id) {
    mwBtn.textContent = watchlist.has(id) ? '★' : '☆';
    mwBtn.classList.toggle('active', watchlist.has(id));
  }

  // Re-render if in watchlist filter
  if (filter === 'watchlist') applyFilters();
}

/* ── LOADING / ERROR STATES ─────────────────────────────────────── */
function showLoading() {
  isLoading = true;
  emptyState.hidden  = true;
  errorState.hidden  = true;

  // Generate skeleton cards
  coinGrid.innerHTML = Array(12).fill(0).map(() => `
    <div class="coin-card">
      <div class="sk sk-header"></div>
      <div class="sk sk-price"></div>
      <div class="sk sk-chart"></div>
      <div class="sk sk-meta"></div>
    </div>
  `).join('');
}

function hideLoading() { isLoading = false; }

function showError(msg) {
  coinGrid.innerHTML = '';
  errorState.hidden = false;
  $('error-msg').textContent = msg || 'Failed to fetch data.';
}

function hideError() { errorState.hidden = true; }

/* ── TOAST ──────────────────────────────────────────────────────── */
function showToast(msg) {
  const container = $('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2800);
}

/* ── FORMATTERS ─────────────────────────────────────────────────── */
function formatPrice(n) {
  if (n === null || n === undefined) return '—';
  if (n >= 1)    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (n >= 0.01) return '$' + n.toFixed(4);
  if (n >= 0.0001) return '$' + n.toFixed(6);
  return '$' + n.toExponential(3);
}

function formatLargeNum(n) {
  if (!n) return '—';
  if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6)  return '$' + (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3)  return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── EVENT LISTENERS ────────────────────────────────────────────── */

// Search
searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.trim();
  searchClear.classList.toggle('visible', searchQuery.length > 0);
  applyFilters();
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  searchClear.classList.remove('visible');
  searchInput.focus();
  applyFilters();
});

// Filter tabs
document.getElementById('filter-tabs').addEventListener('click', e => {
  const tab = e.target.closest('.filter-tab');
  if (!tab) return;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  filter = tab.dataset.filter;
  applyFilters();
});

// Sort
document.getElementById('sort-select').addEventListener('change', e => {
  sortKey = e.target.value;
  applyFilters();
});

// Keyboard shortcut: Ctrl/Cmd + K to focus search
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

// Visibility: refresh immediately when tab becomes active after being hidden
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && countdown <= 5) init();
});

/* ── START ──────────────────────────────────────────────────────── */
init();
