// app.js – User Panel (displays "events" from /notices, filter by category)
const API_BASE = 'http://localhost:3000';

const eventList = document.getElementById('event-list');
const filterSelect = document.getElementById('filter-category');
const loadingSpinner = document.getElementById('loading-spinner');
const errorBanner = document.getElementById('error-banner');

let allEvents = [];

function showLoading(show) {
  if (loadingSpinner) {
    loadingSpinner.classList.toggle('d-none', !show);
    if (eventList) eventList.classList.toggle('d-none', show);
  }
}

function showError(msg) {
  if (errorBanner) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('d-none');
  }
}
function hideError() { if (errorBanner) errorBanner.classList.add('d-none'); }

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m] || m));
}
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
}
function priorityBadgeClass(p) {
  if (p === 'High') return 'bg-danger';
  if (p === 'Medium') return 'bg-warning text-dark';
  return 'bg-secondary';
}
function categoryIcon(cat) {
  const icons = { Academic: '🎓', Events: '📅', Sports: '🏆', Admin: '📋' };
  return icons[cat] || '📌';
}

function renderList(events) {
  if (!eventList) return;
  const visible = events.filter(ev => ev.status === 'published');
  if (visible.length === 0) {
    eventList.innerHTML = `<div class="col-12 text-center py-5 text-muted"><div>📭</div><p>No published events found.</p></div>`;
    return;
  }
  eventList.innerHTML = visible.map(ev => `
    <div class="col-md-6 col-lg-4">
      <div class="card h-100 shadow-sm border-0">
        <div class="card-body">
          <div class="d-flex justify-content-between mb-2">
            <span class="badge ${priorityBadgeClass(ev.priority)}">${ev.priority}</span>
            <small>${categoryIcon(ev.category)} ${ev.category}</small>
          </div>
          <h3 class="h6 fw-semibold">${escapeHtml(ev.title)}</h3>
          <p class="small text-muted">${escapeHtml(ev.description)}</p>
        </div>
        <div class="card-footer bg-transparent d-flex justify-content-between small text-muted">
          <span>👤 ${escapeHtml(ev.postedBy)}</span>
          <span>🗓 ${formatDate(ev.date)}</span>
          <span>🎯 ${escapeHtml(ev.targetAudience)}</span>
        </div>
      </div>
    </div>
  `).join('');
}

async function fetchEvents() {
  showLoading(true);
  hideError();
  try {
    const res = await fetch(`${API_BASE}/notices`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allEvents = await res.json();
    console.log('Fetched events (notices):', allEvents);
    applyFilter();
  } catch (err) {
    console.error(err);
    showError('⚠️ Cannot reach JSON Server. Run: npx json-server --watch db.json');
  } finally {
    showLoading(false);
  }
}

function applyFilter() {
  if (!filterSelect) return;
  const selected = filterSelect.value;
  const filtered = selected === 'All' ? allEvents : allEvents.filter(ev => ev.category === selected);
  renderList(filtered);
}
if (filterSelect) filterSelect.addEventListener('change', applyFilter);

fetchEvents();