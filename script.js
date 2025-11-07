// app.js - Refactored TalentFindr job board logic

// ---------- Config & Default Data ----------
const STORAGE_KEY = 'talentfindr_jobs';

const defaultJobs = [
  {
    id: 1,
    title: "Senior React Engineer",
    company: "Tech Solutions Inc.",
    location: "Remote",
    salary: "₹25-40 LPA",
    description: "Design and implement scalable frontend architecture using React, Redux, and TypeScript. Must have 5+ years of experience.",
    contact: "hr@techsolutions.com",
    logoColor: "2563EB"
  },
  {
    id: 2,
    title: "Digital Marketing Lead",
    company: "Growth Metrics Ltd.",
    location: "Bangalore",
    salary: "₹12-18 LPA",
    description: "Lead all digital marketing efforts, including SEO, SEM, and social media campaigns.",
    contact: "jobs@growthmetrics.com",
    logoColor: "F59E0B"
  }
];

// ---------- Storage helpers ----------
function loadJobsFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultJobs));
    return defaultJobs.slice();
  }
  try {
    return JSON.parse(raw) || [];
  } catch (e) {
    console.warn('Failed parsing jobs from storage, using defaults', e);
    return defaultJobs.slice();
  }
}

function saveJobsToStorage(jobs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
}

// ---------- App state ----------
let jobsData = loadJobsFromStorage();
let editingJobId = null;
let currentApplyJobId = null;
let toastTimer = null;

// ---------- UI helpers ----------
function $(id) { return document.getElementById(id); }

function showToast(msg, duration = 2800) {
  const t = $('toast');
  if (!t) return console.log('Toast:', msg);
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), duration);
}

function openModal(id) {
  const el = $(id);
  if (el) el.classList.remove('hidden');
}

function closeModal(id) {
  const el = $(id);
  if (el) el.classList.add('hidden');
}

// ---------- Job card creation ----------
function createJobCard(job) {
  const container = document.createElement('div');
  container.className = 'job-card';
  const firstLetter = job.company ? job.company.charAt(0).toUpperCase() : 'T';
  container.innerHTML = `
    <div class="company-logo" aria-hidden="true" style="background:#${job.logoColor || '2563EB'}">${firstLetter}</div>
    <h4>${escapeHtml(job.title)}</h4>
    <div class="job-meta">${escapeHtml(job.company)} • ${escapeHtml(job.location || '—')}</div>
    <p class="muted">${escapeHtml(job.salary || '')}</p>
    <div style="margin-top:12px" class="job-actions">
      <button class="btn-outline" data-action="details" data-id="${job.id}">Details</button>
      <button class="btn-accent" data-action="apply" data-id="${job.id}">Apply</button>
      <button class="btn-outline" data-action="edit" data-id="${job.id}" title="Edit"><i class="fas fa-edit"></i></button>
      <button class="btn-danger" data-action="delete" data-id="${job.id}" title="Delete"><i class="fas fa-trash"></i></button>
    </div>
  `;
  // attach delegation-ready container (no inline onclicks)
  return container;
}

// simple html escape to avoid injection when rendering strings
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ---------- Render / Display ----------
function renderJobs(list = jobsData) {
  const container = $('jobs-container');
  const message = $('no-jobs-message');
  if (!container) return;
  container.innerHTML = '';
  if (!list || list.length === 0) {
    if (message) message.style.display = 'block';
    return;
  }
  if (message) message.style.display = 'none';
  list.forEach(job => {
    const card = createJobCard(job);
    container.appendChild(card);
  });
}

// ---------- CRUD operations ----------
function addJob(jobObj) {
  jobsData.unshift(jobObj);
  saveJobsToStorage(jobsData);
  renderJobs(jobsData);
  showToast('✅ Job posted successfully!');
}

function updateJob(id, updatedFields) {
  const job = jobsData.find(j => j.id === id);
  if (!job) return;
  Object.assign(job, updatedFields);
  saveJobsToStorage(jobsData);
  renderJobs(jobsData);
  showToast('✅ Job updated.');
}

function deleteJobById(id) {
  jobsData = jobsData.filter(j => j.id !== id);
  saveJobsToStorage(jobsData);
  renderJobs(jobsData);
  showToast('✅ Job deleted.');
}

function findJobById(id) {
  return jobsData.find(j => j.id === id);
}

// ---------- Search / Filter ----------
function searchJobs() {
  const title = ($('job-title-search')?.value || '').toLowerCase();
  const loc = ($('job-location-search')?.value || '').toLowerCase();
  const filtered = jobsData.filter(j => {
    const inTitle = (j.title || '').toLowerCase().includes(title) || (j.company || '').toLowerCase().includes(title);
    const inLoc = (j.location || '').toLowerCase().includes(loc);
    return inTitle && inLoc;
  });
  renderJobs(filtered);
}

// ---------- Apply (mailto) ----------
function openApplyModal(id) {
  currentApplyJobId = id;
  const job = findJobById(id);
  if (!job) return showToast('Job not found.');
  $('applicantName').value = '';
  $('applicantEmail').value = '';
  $('applicantMessage').value = `I am interested in the ${job.title} role at ${job.company}.`;
  openModal('applyModal');
}

function submitApplication() {
  const name = ($('applicantName').value || '').trim();
  const email = ($('applicantEmail').value || '').trim();
  const message = ($('applicantMessage').value || '').trim();
  const job = findJobById(currentApplyJobId);
  if (!job) return alert('No job selected');
  // Basic validation (optional)
  if (!name || !email) return alert('Please enter your name and email');
  const subject = encodeURIComponent(`Application for ${job.title} at ${job.company}`);
  const body = encodeURIComponent(`Hello ${job.company} Hiring Team,%0D%0A%0D%0AMy name is ${name}%0D%0AEmail: ${email}%0D%0A%0D%0A${message}%0D%0A%0D%0ARegards,%0D%0A${name}`);
  window.location.href = `mailto:${job.contact}?subject=${subject}&body=${body}`;
  closeModal('applyModal');
}

// ---------- Edit flow ----------
function startEditJob(id) {
  const job = findJobById(id);
  if (!job) return showToast('Job not found');
  editingJobId = id;
  $('edit_title').value = job.title;
  $('edit_company').value = job.company;
  $('edit_location').value = job.location;
  $('edit_salary').value = job.salary;
  $('edit_description').value = job.description;
  $('edit_contact').value = job.contact;
  openModal('editJobModal');
}

// ---------- Admin / misc (demo) ----------
function adminLogin() {
  const u = $('adminUser').value;
  const p = $('adminPass').value;
  if (u === 'admin' && p === '1234') {
    closeModal('adminLoginModal');
    $('adminDashboard').classList.remove('hidden');
    showAllJobs();
  } else {
    alert('Invalid credentials');
  }
}

function showAllJobs() {
  const out = jobsData.map(j => `<div style="padding:10px;border-bottom:1px solid #eee"><strong>${escapeHtml(j.title)}</strong> — ${escapeHtml(j.company)} <span style="float:right;color:#666">${escapeHtml(j.location || '')}</span></div>`).join('');
  $('adminJobList').innerHTML = out;
}

// ---------- Event Delegation for job card buttons ----------
function onJobCardClick(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = Number(btn.dataset.id);
  if (!action) return;
  e.stopPropagation();
  switch (action) {
    case 'details':
      openJobDetails(id);
      break;
    case 'apply':
      openApplyModal(id);
      break;
    case 'edit':
      startEditJob(id);
      break;
    case 'delete':
      if (confirm('Delete this job?')) deleteJobById(id);
      break;
  }
}

function openJobDetails(id) {
  const j = findJobById(id);
  if (!j) return showToast('Job not found');
  // populate apply modal message with details (reusing apply modal)
  $('applicantName').value = '';
  $('applicantEmail').value = '';
  $('applicantMessage').value = `I am interested in the ${j.title} role at ${j.company}.`;
  currentApplyJobId = id;
  openModal('applyModal');
}

// ---------- Utility: close modals on Esc ----------
function setupGlobalKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // close any open modal (simple approach)
      document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
    }
  });
}

// ---------- Basic HTML form wiring ----------
document.addEventListener('DOMContentLoaded', () => {
  // initial render
  renderJobs(jobsData);

  // search wiring
  $('searchBtn')?.addEventListener('click', searchJobs);
  $('job-title-search')?.addEventListener('input', searchJobs);
  $('job-location-search')?.addEventListener('input', searchJobs);

  // open modals
  $('postJobBtn')?.addEventListener('click', () => openModal('postJobModal'));
  $('employerLoginBtn')?.addEventListener('click', () => openModal('employerLoginModal'));
  $('candidateLoginBtn')?.addEventListener('click', () => openModal('candidateSignupModal'));

  // posting jobs
  $('postJobForm')?.addEventListener('submit', function (e) {
    e.preventDefault();
    const title = $('post_title').value.trim();
    const company = $('post_company').value.trim();
    const location = $('post_location').value.trim();
    const salary = $('post_salary').value.trim();
    const description = $('post_description').value.trim();
    const contact = $('post_contact').value.trim();
    if (!title || !company || !contact) return alert('Please fill title, company and contact');
    const newJob = { id: Date.now(), title, company, location, salary, description, contact, logoColor: '2563EB' };
    addJob(newJob);
    closeModal('postJobModal');
    this.reset();
  });

  // edit job submit
  $('editJobForm')?.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!editingJobId) return;
    const updated = {
      title: $('edit_title').value.trim(),
      company: $('edit_company').value.trim(),
      location: $('edit_location').value.trim(),
      salary: $('edit_salary').value.trim(),
      description: $('edit_description').value.trim(),
      contact: $('edit_contact').value.trim()
    };
    updateJob(editingJobId, updated);
    editingJobId = null;
    closeModal('editJobModal');
  });

  // apply submit
  $('applyForm')?.addEventListener('submit', function (e) {
    e.preventDefault();
    submitApplication();
  });

  // admin/demo
  $('adminLoginForm')?.addEventListener('submit', function (e) { e.preventDefault(); adminLogin(); });

  // job card delegation
  $('jobs-container')?.addEventListener('click', onJobCardClick);

  // global keys
  setupGlobalKeys();
});

//  navbar toggle
const hamburger = document.getElementById("hamburger");
const navLinks = document.querySelector(".nav-links");

hamburger.addEventListener("click", () => {
  navLinks.classList.toggle("show");
  // Toggle hamburger icon between bars and close (×)
  const icon = hamburger.querySelector("i");
  icon.classList.toggle("fa-bars");
  icon.classList.toggle("fa-times");
});
