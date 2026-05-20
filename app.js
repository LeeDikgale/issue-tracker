/* ─────────────────────────────────────────────
   app.js — Unified Issue Tracker Logic
   ───────────────────────────────────────────── */

// ── STORAGE ──────────────────────────────────
function getIssues() {
  return JSON.parse(localStorage.getItem('issues')) || [];
}
function saveIssues(issues) {
  localStorage.setItem('issues', JSON.stringify(issues));
}

function getPeople() {
  return JSON.parse(localStorage.getItem('people')) || ['Alice', 'Bob', 'Charlie'];
}
function savePeople(people) {
  localStorage.setItem('people', JSON.stringify(people));
}

function getProjects() {
  return JSON.parse(localStorage.getItem('projects')) || ['Project A', 'Project B', 'Project C'];
}
function saveProjects(projects) {
  localStorage.setItem('projects', JSON.stringify(projects));
}

// ── AUTH ──────────────────────────────────────
function login(event) {
  event.preventDefault();
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (email === 'admin@gmail.com' && password === 'admin123') {
    sessionStorage.setItem('loggedIn', 'true');
    window.location.href = 'dashboard.html';
  } else {
    showToast('Incorrect email or password', 'error');
  }
  return false;
}

function guardAuth() {
  if (!sessionStorage.getItem('loggedIn')) {
    window.location.href = 'index.html';
  }
}

function logout() {
  sessionStorage.removeItem('loggedIn');
  window.location.href = 'index.html';
}

// ── VALIDATION ────────────────────────────────
function validateIssue(issue) {
  const required = ['summary', 'reporter', 'project', 'priority', 'targetDate'];
  for (const key of required) {
    if (!issue[key] || issue[key].toString().trim() === '') {
      showToast(`Please fill in: ${key}`, 'error');
      return false;
    }
  }
  return true;
}

// ── CREATE ISSUE (modal form on dashboard) ────
function handleCreateIssue() {
  const issue = {
    id:          Date.now(),
    summary:     document.getElementById('form-summary').value.trim(),
    description: document.getElementById('form-description').value.trim(),
    reporter:    document.getElementById('form-reporter').value.trim(),
    project:     document.getElementById('form-project').value.trim(),
    assignedTo: document.getElementById('form-assignee').value.trim(),
    priority:    document.getElementById('form-priority').value,
    status:      document.getElementById('form-status').value,
    targetDate:  document.getElementById('form-date').value,
    dateCreated: new Date().toISOString().split('T')[0],
    resolvedDate: '',
    resolution:   ''
  };

  if (!validateIssue(issue)) return;

  const issues = getIssues();
  issues.push(issue);
  saveIssues(issues);

  closeModal('createModal');
  clearCreateForm();
  renderTable();
  updateStats();
  showToast('Issue created successfully');
}

function clearCreateForm() {
  ['form-summary','form-description','form-reporter','form-project'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('form-priority').value = 'medium';
  document.getElementById('form-status').value   = 'open';
  document.getElementById('form-date').value     = '';
}

// ── DASHBOARD ─────────────────────────────────
let currentFilter = { status: 'all', priority: 'all' };

function initDashboard() {
  seedDemoData();
  guardAuth();
  renderTable();
  updateStats();

  // filter listeners
  document.getElementById('filter-status').addEventListener('change', e => {
    currentFilter.status = e.target.value;
    renderTable();
  });
  document.getElementById('filter-priority').addEventListener('change', e => {
    currentFilter.priority = e.target.value;
    renderTable();
  });
}

function updateStats() {
  const issues = getIssues();
  document.getElementById('stat-open').textContent     = issues.filter(i => i.status === 'open').length;
  document.getElementById('stat-progress').textContent = issues.filter(i => i.status === 'in-progress').length;
  document.getElementById('stat-resolved').textContent = issues.filter(i => i.status === 'resolved').length;
}

function renderTable() {
  let issues = getIssues();
  issues.forEach(updateOverdueStatus);
  saveIssues(issues);
  const tbody  = document.getElementById('issues-tbody');

  let filtered = issues.filter(i => {
    const s = currentFilter.status   === 'all' || i.status   === currentFilter.status;
    const p = currentFilter.priority === 'all' || i.priority === currentFilter.priority;
    return s && p;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state">
      <div class="empty-icon">📭</div>
      <p>No issues found. Create one to get started.</p>
    </div></td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(issue => `
    <tr onclick="viewIssue(${issue.id})">
      <td><span style="font-family:var(--mono);font-size:0.75rem;color:var(--text-muted)">#${String(issue.id).slice(-5)}</span></td>
      <td>${escHtml(issue.summary)}</td>
      <td>${escHtml(issue.reporter)}</td>
      <td>${escHtml(issue.project)}</td>
      <td>${escHtml(issue.assignedTo || 'Unassigned')}</td>
      <td><span class="badge badge-${issue.priority}">${capitalize(issue.priority)}</span></td>
      <td><span class="badge badge-${issue.status.replace(' ','-')}">${statusLabel(issue.status)}</span></td>
    </tr>
  `).join('');
}

// ── VIEW ISSUE PAGE ───────────────────────────
function initViewPage() {
  guardAuth();
  const id    = localStorage.getItem('selectedIssue');
  const issue = getIssues().find(i => i.id == id);

  if (!issue) {
    window.location.href = 'dashboard.html';
    return;
  }

  document.title = `#${String(issue.id).slice(-5)} — ${issue.summary}`;
  document.getElementById('view-summary').textContent  = issue.summary;
  document.getElementById('view-reporter').textContent = issue.reporter;
  document.getElementById('view-project').textContent  = issue.project;
  document.getElementById('view-assignee').textContent = issue.assignedTo || 'Unassigned';
  document.getElementById('view-created').textContent  = issue.dateCreated;
  document.getElementById('view-target').textContent   = issue.targetDate || '—';
  document.getElementById('view-desc').textContent     = issue.description || '(no description)';
  document.getElementById('view-priority-badge').innerHTML = `<span class="badge badge-${issue.priority}">${capitalize(issue.priority)}</span>`;
  document.getElementById('view-status-badge').innerHTML   = `<span class="badge badge-${issue.status}">${statusLabel(issue.status)}</span>`;

  if (issue.status === 'resolved') {
    document.getElementById('resolve-section').style.display = 'none';
    const box = document.getElementById('resolved-info');
    box.style.display = 'block';
    document.getElementById('res-date').textContent = issue.resolvedDate;
    document.getElementById('res-text').textContent = issue.resolution || '(none)';
  }
}

function resolveIssue() {
  const id         = localStorage.getItem('selectedIssue');
  const resolution = document.getElementById('resolutionText').value.trim();
  const issues     = getIssues().map(issue => {
    if (issue.id == id) {
      issue.status       = 'resolved';
      issue.resolvedDate = new Date().toISOString().split('T')[0];
      issue.resolution   = resolution;
    }
    return issue;
  });
  saveIssues(issues);
  showToast('Issue marked as resolved');
  setTimeout(() => window.location.href = 'dashboard.html', 800);
}

function deleteIssue() {
  const id     = localStorage.getItem('selectedIssue');
  const issues = getIssues().filter(i => i.id != id);
  saveIssues(issues);
  showToast('Issue deleted');
  setTimeout(() => window.location.href = 'dashboard.html', 800);
}

function viewIssue(id) {
  localStorage.setItem('selectedIssue', id);
  window.location.href = 'view.html';
}

// ── MODAL HELPERS ─────────────────────────────
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close modal on overlay click
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// ── TOAST ─────────────────────────────────────
function showToast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast${type === 'error' ? ' error' : ''}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── UTILS ─────────────────────────────────────
function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}
function statusLabel(s) {
  return s === 'in-progress' ? 'In Progress' : capitalize(s);
}
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function updateOverdueStatus(issue) {
  const today = new Date();
  const target = new Date(issue.targetDate);

  if (issue.status !== 'resolved' && issue.targetDate && target < today) {
    issue.isOverdue = true;
  } else {
    issue.isOverdue = false;
  }
}

function updateAssigned() {
  const id = localStorage.getItem('selectedIssue');
  const newPerson = document.getElementById('edit-assigned').value;

  const issues = getIssues().map(issue => {
    if (issue.id == id) {
      issue.assignedTo = newPerson;
    }
    return issue;
  });

  saveIssues(issues);
  showToast('Assignment updated');
  location.reload();
}

// ── DEMO DATA ────────────────────────────────
function seedDemoData() {
  if (getIssues().length === 0) {
    const demo = [
      {
        id: 1,
        summary: "Login error",
        description: "User cannot login",
        reporter: "John",
        project: "Website",
        assignedTo: "Sarah",
        priority: "high",
        status: "open",
        targetDate: "2026-04-10",
        dateCreated: "2026-04-01"
      },
      {
        id: 2,
        summary: "Navbar broken",
        description: "Not responsive",
        reporter: "Mike",
        project: "App",
        assignedTo: "John",
        priority: "medium",
        status: "resolved",
        targetDate: "2026-04-05",
        dateCreated: "2026-04-01",
        resolvedDate: "2026-04-04",
        resolution: "Fixed CSS"
      },
      {
        id: 3,
        summary: "Crash on submit",
        description: "",
        reporter: "Sarah",
        project: "System",
        assignedTo: "",
        priority: "high",
        status: "open",
        targetDate: "2026-04-01",
        dateCreated: "2026-03-28"
      },
      {
        id: 4,
        summary: "Button not clickable",
        description: "",
        reporter: "John",
        project: "Website",
        assignedTo: "Mike",
        priority: "low",
        status: "open",
        targetDate: "2026-05-01",
        dateCreated: "2026-04-20"
      },
      {
        id: 5,
        summary: "Image not loading",
        description: "",
        reporter: "Sarah",
        project: "App",
        assignedTo: "",
        priority: "medium",
        status: "open",
        targetDate: "2026-04-15",
        dateCreated: "2026-04-10"
      },
      {
        id: 6,
        summary: "Form validation missing",
        description: "",
        reporter: "Mike",
        project: "System",
        assignedTo: "John",
        priority: "high",
        status: "resolved",
        targetDate: "2026-04-02",
        dateCreated: "2026-03-30",
        resolvedDate: "2026-04-01",
        resolution: "Added validation"
      },
      {
        id: 7,
        summary: "Slow loading page",
        description: "",
        reporter: "John",
        project: "Website",
        assignedTo: "Sarah",
        priority: "medium",
        status: "open",
        targetDate: "2026-04-05",
        dateCreated: "2026-04-01"
      },
      {
        id: 8,
        summary: "Search not working",
        description: "",
        reporter: "Sarah",
        project: "App",
        assignedTo: "Mike",
        priority: "high",
        status: "open",
        targetDate: "2026-04-03",
        dateCreated: "2026-04-01"
      },
      {
        id: 9,
        summary: "Dropdown glitch",
        description: "",
        reporter: "Mike",
        project: "System",
        assignedTo: "",
        priority: "low",
        status: "open",
        targetDate: "2026-05-10",
        dateCreated: "2026-04-20"
      },
      {
        id: 10,
        summary: "API not responding",
        description: "",
        reporter: "John",
        project: "Website",
        assignedTo: "Sarah",
        priority: "high",
        status: "open",
        targetDate: "2026-04-01",
        dateCreated: "2026-03-28"
      }
    ];

    saveIssues(demo);
  }
}