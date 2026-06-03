'use strict';

/* ================================================================
   app.js — UniNotice User Panel
   Covers: GET, POST, PATCH, async/await, validation, DOM rendering
   ================================================================ */

const API = 'http://localhost:3000';

// ── Application state ─────────────────────────────────────────
let allNotices = [];   // holds every fetched notice from the server
let allEvents  = [];   // holds every fetched event from the server

// ── Boot: run after the full HTML is parsed ───────────────────
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Run both fetches at the same time (parallel) using Promise.all
  await Promise.all([fetchNotices(), fetchEvents()]);
  setupNoticeFilters();
  setupEventFilters();
  setupNoticeForm();

  // Wire the nav "Events" link to switch tabs programmatically
  document.getElementById('navEventsLink')?.addEventListener('click', (e) => {
    e.preventDefault();
    const eventsTab = document.getElementById('events-tab');
    bootstrap.Tab.getOrCreateInstance(eventsTab).show();
  });
}

/* ================================================================
   GET — FETCH NOTICES
   Retrieves all notices from JSON Server and stores in allNotices.
   Only published notices are shown to regular users.
   ================================================================ */
async function fetchNotices() {
  const container = document.getElementById('noticesContainer');
  showLoading(container);

  try {
    const res = await fetch(`${API}/notices`);

    // response.ok is true for 200–299 status codes
    if (!res.ok) throw new Error(`Server responded with status ${res.status}`);

    // res.json() returns a Promise that resolves to the parsed JS object/array
    allNotices = await res.json();

    // Filter out drafts — the admin panel shows those
    const published = allNotices.filter(n => n.status === 'published');
    renderNotices(published);
    document.getElementById('noticeCount').textContent = published.length;

  } catch (err) {
    showError(container, 'Could not load notices. Make sure JSON Server is running on port 3000.');
  }
}

/* ================================================================
   GET — FETCH EVENTS
   ================================================================ */
async function fetchEvents() {
  const container = document.getElementById('eventsContainer');
  showLoading(container);

  try {
    const res = await fetch(`${API}/events`);
    if (!res.ok) throw new Error(`Server responded with status ${res.status}`);

    allEvents = await res.json();
    renderEvents(allEvents);
    document.getElementById('eventCount').textContent = allEvents.length;

  } catch (err) {
    showError(container, 'Could not load events. Make sure JSON Server is running on port 3000.');
  }
}

/* ================================================================
   RENDER — NOTICES
   Takes an array of notice objects and injects HTML cards into
   the #noticesContainer element.
   ================================================================ */
function renderNotices(notices) {
  const container = document.getElementById('noticesContainer');

  if (notices.length === 0) {
    container.innerHTML = `
      <div class="col-12 empty-state">
        <i class="bi bi-inbox"></i>
        <p class="mb-0 fw-semibold">No notices match your filters.</p>
        <small class="text-muted">Try changing or clearing the filter options.</small>
      </div>`;
    return;
  }

  // Map each notice object to an HTML string, then join into one big string
  container.innerHTML = notices.map(createNoticeCard).join('');
}

/* createNoticeCard — builds the HTML for a single notice card */
function createNoticeCard(notice) {
  // Map priority values to Bootstrap colour names
  const priorityColorMap = { High: 'danger', Medium: 'warning', Low: 'secondary' };
  const priorityClass    = priorityColorMap[notice.priority] || 'secondary';

  // Map category to a Bootstrap Icon name
  const iconMap = {
    Academic:       'bi-book-fill',
    Administrative: 'bi-building-fill',
    Sports:         'bi-trophy-fill',
    Career:         'bi-briefcase-fill',
    Cultural:       'bi-palette-fill'
  };
  const icon = iconMap[notice.category] || 'bi-bell-fill';

  // escapeHtml prevents XSS if someone posts <script> in a field
  return `
    <div class="col-sm-6 col-xl-4">
      <article class="card h-100 border-0 notice-card">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <span class="badge priority-${notice.priority.toLowerCase()}">
              ${escapeHtml(notice.priority)} Priority
            </span>
            <span class="badge bg-primary bg-opacity-10 text-primary fw-semibold">
              <i class="bi ${icon} me-1"></i>${escapeHtml(notice.category)}
            </span>
          </div>
          <h5 class="card-title fw-bold fs-6">${escapeHtml(notice.title)}</h5>
          <p class="card-text text-muted small lh-sm">${escapeHtml(notice.description)}</p>
        </div>
        <div class="card-footer bg-transparent border-top-0 pt-0 px-3 pb-3">
          <div class="d-flex justify-content-between small text-muted">
            <span><i class="bi bi-person me-1"></i>${escapeHtml(notice.postedBy)}</span>
            <span><i class="bi bi-calendar3 me-1"></i>${formatDate(notice.date)}</span>
          </div>
          <div class="mt-1">
            <span class="badge bg-light text-dark border small">
              <i class="bi bi-people me-1"></i>${escapeHtml(notice.targetAudience)}
            </span>
          </div>
        </div>
      </article>
    </div>`;
}

/* ================================================================
   RENDER — EVENTS
   ================================================================ */
function renderEvents(events) {
  const container = document.getElementById('eventsContainer');

  if (events.length === 0) {
    container.innerHTML = `
      <div class="col-12 empty-state">
        <i class="bi bi-calendar-x"></i>
        <p class="mb-0 fw-semibold">No events found.</p>
      </div>`;
    return;
  }

  container.innerHTML = events.map(createEventCard).join('');
}

function createEventCard(event) {
  const seatsLeft   = event.seats - event.registrations;
  const isFull      = seatsLeft <= 0;
  const seatColor   = isFull ? 'danger' : seatsLeft <= 10 ? 'warning' : 'success';
  const seatLabel   = isFull ? 'Fully Booked' : `${seatsLeft} seats left`;
  const fillPercent = Math.round((event.registrations / event.seats) * 100);

  return `
    <div class="col-sm-6 col-xl-4">
      <article class="card h-100 border-0 event-card">
        <div class="card-header bg-primary text-white border-0 py-2 px-3"
             style="border-radius:14px 14px 0 0;">
          <div class="d-flex justify-content-between align-items-center">
            <span class="fw-semibold small">${escapeHtml(event.category)}</span>
            <span class="badge bg-white text-primary small">${escapeHtml(event.status)}</span>
          </div>
        </div>
        <div class="card-body">
          <h5 class="card-title fw-bold fs-6">${escapeHtml(event.title)}</h5>
          <p class="card-text text-muted small lh-sm mb-3">${escapeHtml(event.description)}</p>
          <ul class="list-unstyled small text-muted mb-2">
            <li class="mb-1"><i class="bi bi-geo-alt-fill me-2 text-primary"></i>${escapeHtml(event.venue)}</li>
            <li class="mb-1"><i class="bi bi-calendar3 me-2 text-primary"></i>${formatDate(event.date)} &bull; ${escapeHtml(event.time)}</li>
            <li class="mb-1"><i class="bi bi-person-badge-fill me-2 text-primary"></i>${escapeHtml(event.organizer)}</li>
          </ul>
          <div class="mb-1">
            <div class="d-flex justify-content-between small mb-1">
              <span class="text-muted">Seats filled</span>
              <span class="badge seat-badge bg-${seatColor} bg-opacity-15 text-${seatColor}">
                ${seatLabel}
              </span>
            </div>
            <div class="progress" style="height:5px;">
              <div class="progress-bar bg-${seatColor}"
                   style="width:${fillPercent}%;"
                   role="progressbar"
                   aria-valuenow="${fillPercent}" aria-valuemin="0" aria-valuemax="100">
              </div>
            </div>
          </div>
        </div>
        <div class="card-footer bg-transparent border-top-0 pb-3 px-3">
          <button class="btn btn-primary btn-sm w-100 ${isFull ? 'disabled' : ''}"
                  id="regBtn-${event.id}"
                  onclick="registerForEvent(${event.id})"
                  ${isFull ? 'disabled aria-disabled="true"' : ''}>
            <i class="bi bi-${isFull ? 'lock-fill' : 'check-circle-fill'} me-1"></i>
            ${isFull ? 'Fully Booked' : 'Register Now'}
          </button>
        </div>
      </article>
    </div>`;
}

/* ================================================================
   PATCH — REGISTER FOR EVENT
   Updates the registrations count for an event using PATCH.
   Only sends the specific field that changed (not the full object).
   ================================================================ */
async function registerForEvent(eventId) {
  // Find the event object in our local state
  const event = allEvents.find(e => e.id === eventId);
  if (!event || event.registrations >= event.seats) return;

  const btn = document.getElementById(`regBtn-${eventId}`);
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Registering...';

  try {
    const newCount = event.registrations + 1;

    const res = await fetch(`${API}/events/${eventId}`, {
      method:  'PATCH',                            // PATCH = partial update
      headers: { 'Content-Type': 'application/json' }, // tells server we're sending JSON
      body:    JSON.stringify({ registrations: newCount }) // only send what changed
    });

    if (!res.ok) throw new Error(`PATCH failed: ${res.status}`);

    // Update our local state so the UI stays consistent
    event.registrations = newCount;

    btn.innerHTML = '<i class="bi bi-check-circle-fill me-1"></i>Registered!';
    btn.classList.replace('btn-primary', 'btn-success');

  } catch (err) {
    btn.disabled  = false;
    btn.innerHTML = '<i class="bi bi-exclamation-circle me-1"></i>Failed — Try Again';
    btn.classList.replace('btn-primary', 'btn-outline-danger');
  }
}

/* ================================================================
   FILTER — NOTICES
   Filters the in-memory allNotices array based on selected dropdowns.
   No new fetch needed — we already have all the data locally.
   ================================================================ */
function setupNoticeFilters() {
  const ids = ['filterCategory', 'filterAudience', 'filterPriority'];
  ids.forEach(id => {
    document.getElementById(id).addEventListener('change', applyNoticeFilters);
  });
  document.getElementById('btnClearFilters').addEventListener('click', clearNoticeFilters);
}

function applyNoticeFilters() {
  const category = document.getElementById('filterCategory').value;
  const audience  = document.getElementById('filterAudience').value;
  const priority  = document.getElementById('filterPriority').value;

  // Filter the in-memory array — no fetch required
  const filtered = allNotices.filter(notice => {
    if (notice.status !== 'published') return false; // always hide drafts
    if (category && notice.category       !== category) return false;
    if (audience  && notice.targetAudience !== audience)  return false;
    if (priority  && notice.priority       !== priority)  return false;
    return true;
  });

  renderNotices(filtered);
}

function clearNoticeFilters() {
  document.getElementById('filterCategory').value = '';
  document.getElementById('filterAudience').value  = '';
  document.getElementById('filterPriority').value  = '';
  renderNotices(allNotices.filter(n => n.status === 'published'));
}

/* ── Event filters ───────────────────────────────────────────── */
function setupEventFilters() {
  ['filterEventCategory', 'filterEventStatus'].forEach(id => {
    document.getElementById(id).addEventListener('change', applyEventFilters);
  });
  document.getElementById('btnClearEventFilters').addEventListener('click', () => {
    document.getElementById('filterEventCategory').value = '';
    document.getElementById('filterEventStatus').value   = '';
    renderEvents(allEvents);
  });
}

function applyEventFilters() {
  const category = document.getElementById('filterEventCategory').value;
  const status   = document.getElementById('filterEventStatus').value;

  const filtered = allEvents.filter(event => {
    if (category && event.category !== category) return false;
    if (status   && event.status   !== status)   return false;
    return true;
  });

  renderEvents(filtered);
}

/* ================================================================
   POST — SUBMIT NOTICE FORM
   ================================================================ */
function setupNoticeForm() {
  document.getElementById('btnSubmitNotice').addEventListener('click', submitNotice);
}

async function submitNotice() {
  clearFormErrors();

  // Gather all form values into one object first, then validate
  const formData = {
    title:          document.getElementById('inputTitle').value.trim(),
    category:       document.getElementById('inputCategory').value,
    priority:       document.getElementById('inputPriority').value,
    postedBy:       document.getElementById('inputPostedBy').value.trim(),
    targetAudience: document.getElementById('inputAudience').value,
    description:    document.getElementById('inputDescription').value.trim(),
    date:           new Date().toISOString().split('T')[0], // today's date as YYYY-MM-DD
    status:         'published'
  };

  // Stop here if validation fails — do not proceed to fetch
  if (!validateNoticeForm(formData)) return;

  const btn     = document.getElementById('btnSubmitNotice');
  const spinner = document.getElementById('submitSpinner');
  btn.disabled  = true;
  spinner.classList.remove('d-none');

  try {
    const res = await fetch(`${API}/notices`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' }, // mandatory for JSON body
      body:    JSON.stringify(formData)                  // convert JS object → JSON string
    });

    if (!res.ok) throw new Error(`POST failed: ${res.status}`);

    // Server returns the newly created object (with its generated id)
    const created = await res.json();

    // Add to the front of our local state
    allNotices.unshift(created);

    // Re-render so the new notice appears without a full page reload
    applyNoticeFilters();
    document.getElementById('noticeCount').textContent =
      allNotices.filter(n => n.status === 'published').length;

    showFormSuccess('Notice posted successfully!');
    resetNoticeForm();

    // Auto-close the modal after 1.5 seconds
    setTimeout(() => {
      const modal = bootstrap.Modal.getInstance(document.getElementById('noticeModal'));
      modal?.hide();
    }, 1500);

  } catch (err) {
    document.getElementById('formErrorMsg').textContent =
      'Failed to post notice. Is JSON Server running on port 3000?';
    document.getElementById('formError').classList.remove('d-none');
  } finally {
    // Always re-enable the button, even if it failed
    btn.disabled = false;
    spinner.classList.add('d-none');
  }
}

/* ================================================================
   VALIDATION — inline, no alert() boxes
   Returns true if all rules pass, false if any fail.
   Adds Bootstrap's is-invalid class to failing fields.
   ================================================================ */
function validateNoticeForm(data) {
  let isValid = true;

  if (!data.title || data.title.length < 5) {
    markInvalid('inputTitle', 'errTitle', 'Title is required and must be at least 5 characters.');
    isValid = false;
  }
  if (!data.category) {
    markInvalid('inputCategory', 'errCategory', 'Please select a category.');
    isValid = false;
  }
  if (!data.priority) {
    markInvalid('inputPriority', 'errPriority', 'Please select a priority level.');
    isValid = false;
  }
  if (!data.postedBy || data.postedBy.length < 2) {
    markInvalid('inputPostedBy', 'errPostedBy', 'Please enter a valid department or name (min 2 chars).');
    isValid = false;
  }
  if (!data.targetAudience) {
    markInvalid('inputAudience', 'errAudience', 'Please select the target audience.');
    isValid = false;
  }
  if (!data.description || data.description.length < 10) {
    markInvalid('inputDescription', 'errDescription', 'Description must be at least 10 characters.');
    isValid = false;
  }

  return isValid;
}

/* markInvalid — adds Bootstrap .is-invalid class and sets the error message */
function markInvalid(inputId, errId, message) {
  const inputEl = document.getElementById(inputId);
  const errEl   = document.getElementById(errId);
  inputEl.classList.add('is-invalid');   // Bootstrap shows the red border
  errEl.textContent = message;           // Sets the helper text below the field
}

/* clearFormErrors — called before every validation attempt */
function clearFormErrors() {
  const fieldIds = ['inputTitle','inputCategory','inputPriority','inputPostedBy','inputAudience','inputDescription'];
  fieldIds.forEach(id => {
    document.getElementById(id)?.classList.remove('is-invalid');
  });
  document.getElementById('formSuccess').classList.add('d-none');
  document.getElementById('formError').classList.add('d-none');
}

function showFormSuccess(msg) {
  const el = document.getElementById('formSuccess');
  document.getElementById('formSuccessMsg').textContent = msg;
  el.classList.remove('d-none');
}

function resetNoticeForm() {
  const fieldIds = ['inputTitle','inputPostedBy','inputDescription'];
  fieldIds.forEach(id => { document.getElementById(id).value = ''; });
  ['inputCategory','inputPriority','inputAudience'].forEach(id => {
    document.getElementById(id).value = '';
  });
}

/* ================================================================
   UI HELPERS
   ================================================================ */

/* showLoading — replaces a container with a spinner while fetching */
function showLoading(container) {
  container.innerHTML = `
    <div class="col-12 loading-state">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="text-muted mt-2 small">Loading data from server…</p>
    </div>`;
}

/* showError — replaces a container with a friendly error message */
function showError(container, message) {
  container.innerHTML = `
    <div class="col-12">
      <div class="alert alert-danger d-flex align-items-center gap-2" role="alert">
        <i class="bi bi-exclamation-triangle-fill fs-5 flex-shrink-0"></i>
        <span>${message}</span>
      </div>
    </div>`;
}

/* escapeHtml — prevents XSS by treating user input as plain text.
   Creates a temporary div, sets its textContent (safe), then reads
   innerHTML which is the escaped version. */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = String(str ?? '');
  return div.innerHTML;
}

/* formatDate — turns "2026-06-04" into "04 Jun 2026" */
function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}
