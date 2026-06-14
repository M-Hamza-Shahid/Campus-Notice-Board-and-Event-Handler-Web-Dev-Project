// admin.js – Full CRUD with numeric ID handling
const API_BASE = 'http://localhost:3000';
let editingId = null, deletingId = null;

const adminList = document.getElementById('admin-notice-list');
const editForm = document.getElementById('edit-form');
const confirmDeleteBtn = document.getElementById('confirm-delete');
const editModal = new bootstrap.Modal(document.getElementById('editModal'));
const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));
const createForm = document.getElementById('create-form');
const createMsg = document.getElementById('create-msg');

const statTotal = document.getElementById('stat-total');
const statPublished = document.getElementById('stat-published');
const statDraft = document.getElementById('stat-draft');
const statHigh = document.getElementById('stat-high');
const catBreakdown = document.getElementById('cat-breakdown');

// ========== FETCH & RENDER ==========
async function fetchAll() {
  try {
    const res = await fetch(`${API_BASE}/notices`);
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const notices = await res.json();
    renderAdminList(notices);
    renderStats(notices);
  } catch (err) {
    adminList.innerHTML = `<tr><td colspan="7" class="text-center text-danger">⚠️ JSON Server not running.</td></tr>`;
  }
}

function renderAdminList(notices) {
  if (notices.length === 0) {
    adminList.innerHTML = `<tr><td colspan="7" class="text-center">No notices</td></tr>`;
    return;
  }
  adminList.innerHTML = notices.map(notice => `
    <tr>
      <td class="small">${notice.id}</td>
      <td class="fw-semibold">${escapeHtml(notice.title)}</td>
      <td><span class="badge bg-secondary">${notice.category}</span></td>
      <td class="small">${escapeHtml(notice.postedBy)}</td>
      <td class="small">${notice.date}</td>
      <td><span class="badge ${notice.status === 'published' ? 'bg-success' : 'bg-warning'}">${notice.status}</span></td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="openEditModal(${notice.id})">✏️ Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="openDeleteModal(${notice.id})">🗑 Delete</button>
      </td>
    </tr>
  `).join('');
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m] || m));
}

function renderStats(notices) {
  const total = notices.length;
  const published = notices.filter(n => n.status === 'published').length;
  const draft = notices.filter(n => n.status === 'draft').length;
  const high = notices.filter(n => n.priority === 'High').length;
  statTotal.textContent = total;
  statPublished.textContent = published;
  statDraft.textContent = draft;
  statHigh.textContent = high;

  const categories = ['Academic', 'Events', 'Sports', 'Admin'];
  catBreakdown.innerHTML = categories.map(cat => {
    const count = notices.filter(n => n.category === cat).length;
    const percent = total ? (count / total * 100).toFixed(0) : 0;
    return `<div class="mb-3"><div class="d-flex justify-content-between small"><span>${categoryIcon(cat)} ${cat}</span><span>${count}</span></div><div class="progress" style="height:6px"><div class="progress-bar" style="width:${percent}%"></div></div></div>`;
  }).join('');
}
function categoryIcon(cat) {
  const icons = { Academic:'🎓', Events:'📅', Sports:'🏆', Admin:'📋' };
  return icons[cat] || '📌';
}

// ========== CREATE (POST) ==========
function validateCreate(data) {
  const errors = {};
  if (!data.title?.trim()) errors.title = 'Title is required.';
  else if (data.title.trim().length < 5) errors.title = 'Title min 5 characters.';
  if (!data.category) errors.category = 'Select a category.';
  if (!data.description?.trim()) errors.description = 'Description required.';
  else if (data.description.trim().length < 10) errors.description = 'Description min 10 characters.';
  if (!data.postedBy?.trim()) errors.postedBy = 'Posted by is required.';
  if (!data.date) errors.date = 'Select a date.';
  return errors;
}

function showCreateErrors(errors) {
  Object.entries(errors).forEach(([field, msg]) => {
    const input = document.getElementById(`c-${field}`);
    const fb = document.getElementById(`c-err-${field}`);
    if (input) input.classList.add('is-invalid');
    if (fb) fb.textContent = msg;
  });
}

function clearCreateErrors() {
  document.querySelectorAll('#create-form .is-invalid').forEach(el => el.classList.remove('is-invalid'));
  document.querySelectorAll('#create-form .invalid-feedback').forEach(el => el.textContent = '');
}

async function createNotice(e) {
  e.preventDefault();
  clearCreateErrors();
  createMsg.classList.add('d-none');

  const data = {
    title: document.getElementById('c-title').value,
    category: document.getElementById('c-category').value,
    description: document.getElementById('c-description').value,
    postedBy: document.getElementById('c-postedBy').value,
    date: document.getElementById('c-date').value,
    priority: document.getElementById('c-priority').value,
    targetAudience: document.getElementById('c-targetAudience').value,
    status: document.getElementById('c-status').value
  };

  const errors = validateCreate(data);
  if (Object.keys(errors).length > 0) {
    showCreateErrors(errors);
    return;
  }

  const btn = createForm.querySelector('[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Creating...';
  try {
    const res = await fetch(`${API_BASE}/notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`POST ${res.status}`);
    const newNotice = await res.json(); // contains the generated numeric id
    console.log('Created notice:', newNotice);
    createForm.reset();
    createMsg.textContent = '✅ Notice created successfully!';
    createMsg.className = 'alert alert-success mt-3';
    createMsg.classList.remove('d-none');
    setTimeout(() => createMsg.classList.add('d-none'), 3000);
    fetchAll(); // refresh table and stats
  } catch (err) {
    createMsg.textContent = '❌ Server error. Is JSON Server running?';
    createMsg.className = 'alert alert-danger mt-3';
    createMsg.classList.remove('d-none');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create Notice';
  }
}
createForm.addEventListener('submit', createNotice);

// ========== EDIT (PATCH) ==========
async function openEditModal(id) {
  editingId = id; // id is numeric
  const errDiv = document.getElementById('edit-error');
  errDiv.classList.add('d-none');
  try {
    const res = await fetch(`${API_BASE}/notices/${id}`);
    if (!res.ok) throw new Error();
    const notice = await res.json();
    document.getElementById('e-title').value = notice.title;
    document.getElementById('e-category').value = notice.category;
    document.getElementById('e-description').value = notice.description;
    document.getElementById('e-postedBy').value = notice.postedBy;
    document.getElementById('e-date').value = notice.date;
    document.getElementById('e-priority').value = notice.priority;
    document.getElementById('e-targetAudience').value = notice.targetAudience;
    document.getElementById('e-status').value = notice.status;
    editModal.show();
  } catch (err) {
    errDiv.textContent = 'Could not load notice.';
    errDiv.classList.remove('d-none');
  }
}

async function saveEdit(e) {
  e.preventDefault();
  const updatedData = {
    title: document.getElementById('e-title').value,
    category: document.getElementById('e-category').value,
    description: document.getElementById('e-description').value,
    postedBy: document.getElementById('e-postedBy').value,
    date: document.getElementById('e-date').value,
    priority: document.getElementById('e-priority').value,
    targetAudience: document.getElementById('e-targetAudience').value,
    status: document.getElementById('e-status').value
  };
  const errDiv = document.getElementById('edit-error');
  try {
    const res = await fetch(`${API_BASE}/notices/${editingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData)
    });
    if (!res.ok) throw new Error();
    editModal.hide();
    fetchAll();
  } catch (err) {
    errDiv.textContent = 'Save failed. Is JSON Server running?';
    errDiv.classList.remove('d-none');
  }
}
editForm.addEventListener('submit', saveEdit);

// ========== DELETE ==========
function openDeleteModal(id) {
  deletingId = id;
  document.getElementById('delete-error').classList.add('d-none');
  deleteModal.show();
}

async function deleteNotice() {
  try {
    const res = await fetch(`${API_BASE}/notices/${deletingId}`, { method: 'DELETE' });
    if (!res.ok) throw new Error();
    deleteModal.hide();
    fetchAll();
  } catch (err) {
    const delErr = document.getElementById('delete-error');
    delErr.textContent = 'Delete failed. Check server.';
    delErr.classList.remove('d-none');
  }
}
confirmDeleteBtn.addEventListener('click', deleteNotice);

fetchAll();