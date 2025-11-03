// Initial sample jobs (will be merged with localStorage)
const defaultJobs = [
  {
    id: 1,
    title: "Senior React Engineer",
    company: "Tech Solutions Inc.",
    location: "Remote", salary: "₹25-40 LPA",
    description: "Design and implement scalable frontend architecture using React, Redux, and TypeScript. Must have 5+ years of experience.",
    contact: "hr@techsolutions.com",
    logoColor: "2563EB"
  },
  {
    id: 2,
    title: "Digital Marketing Lead",
    company: "Growth Metrics Ltd.",
    location: "Bangalore", salary: "₹12-18 LPA",
    description: "Lead all digital marketing efforts, including SEO, SEM, and social media campaigns.",
    contact: "jobs@growthmetrics.com",
    logoColor: "F59E0B"
  }
];

const STORAGE_KEY = 'talentfindr_jobs';

function loadJobsFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) { localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultJobs)); return defaultJobs.slice(); }
  try { return JSON.parse(raw); } catch (e) { return defaultJobs.slice(); }
}

let jobsData = loadJobsFromStorage();

function saveJobsToStorage() { localStorage.setItem(STORAGE_KEY, JSON.stringify(jobsData)); }

function displayJobs(jobs) {
  const container = document.getElementById('jobs-container');
  const message = document.getElementById('no-jobs-message');
  container.innerHTML = '';
  if (jobs.length === 0) { message.style.display = 'block'; return; }
  message.style.display = 'none';
  jobs.forEach(job => {
    const firstLetter = job.company ? job.company.charAt(0).toUpperCase() : 'T';
    const el = document.createElement('div');
    el.className = 'job-card';
    el.innerHTML = `
      <div class="company-logo">${firstLetter}</div>
      <h4>${job.title}</h4>
      <div class="job-meta">${job.company} • ${job.location || '—'}</div>
      <p class="muted">${job.salary || ''}</p>
      <div style="margin-top:12px" class="job-actions">
        <button class="btn-outline" onclick="viewJobDetails(${job.id})">Details</button>
        <button class="btn-accent" onclick="openApplyModal(${job.id}, event)">Apply</button>
        <button class="btn-outline" onclick="startEditJob(${job.id}, event)"><i class="fas fa-edit"></i></button>
        <button class="btn-danger" onclick="deleteJob(${job.id}, event)"><i class="fas fa-trash"></i></button>
      </div>
    `;
    container.appendChild(el);
  });
}

// search
function searchJobs() {
  const title = document.getElementById('job-title-search').value.toLowerCase();
  const loc = document.getElementById('job-location-search').value.toLowerCase();
  const filtered = jobsData.filter(j => (j.title.toLowerCase().includes(title) || j.company.toLowerCase().includes(title)) && j.location.toLowerCase().includes(loc));
  displayJobs(filtered);
}

function viewJobDetails(id) {
  const j = jobsData.find(x => x.id === id);
  if (!j) return alert('Job not found');
  // populate modal content (reuse apply modal fields)
  document.getElementById('applicantName').value = '';
  document.getElementById('applicantEmail').value = '';
  document.getElementById('applicantMessage').value = `I am interested in the ${j.title} role at ${j.company}.`;
  currentApplyJobId = id;
  document.getElementById('applyModal').classList.remove('hidden');
}

// apply logic mailto
let currentApplyJobId = null;
function openApplyModal(id, ev) { if (ev) ev.stopPropagation(); currentApplyJobId = id; document.getElementById('applyModal').classList.remove('hidden'); }

function submitApplication() {
  const name = document.getElementById('applicantName').value || '';
  const email = document.getElementById('applicantEmail').value || '';
  const message = document.getElementById('applicantMessage').value || '';
  const job = jobsData.find(j => j.id === currentApplyJobId);
  if (!job) return alert('No job selected');
  const subject = encodeURIComponent(`Application for ${job.title} at ${job.company}`);
  const body = encodeURIComponent(`Hello ${job.company} Hiring Team,%0D%0A%0D%0AMy name is ${name}%0D%0AEmail: ${email}%0D%0A%0D%0A${message}%0D%0A%0D%0ARegards,%0D%0A${name}`);
  window.location.href = `mailto:${job.contact}?subject=${subject}&body=${body}`;
  closeModal('applyModal');
}

// post job
function openPostJob() { document.getElementById('postJobModal').classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

document.addEventListener('DOMContentLoaded', () => {
  displayJobs(jobsData);
  document.getElementById('searchBtn').addEventListener('click', searchJobs);
  document.getElementById('job-title-search').addEventListener('input', searchJobs);
  document.getElementById('job-location-search').addEventListener('input', searchJobs);
  document.getElementById('postJobBtn').addEventListener('click', openPostJob);
  document.getElementById('employerLoginBtn').addEventListener('click', () => document.getElementById('employerLoginModal').classList.remove('hidden'));
  document.getElementById('candidateLoginBtn').addEventListener('click', () => document.getElementById('candidateSignupModal').classList.remove('hidden'));

  // post job form submit
  document.getElementById('postJobForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const title = document.getElementById('post_title').value.trim();
    const company = document.getElementById('post_company').value.trim();
    const location = document.getElementById('post_location').value.trim();
    const salary = document.getElementById('post_salary').value.trim();
    const description = document.getElementById('post_description').value.trim();
    const contact = document.getElementById('post_contact').value.trim();
    const newJob = { id: Date.now(), title, company, location, salary, description, contact, logoColor: '2563EB' };
    jobsData.unshift(newJob);
    saveJobsToStorage();
    displayJobs(jobsData);
    closeModal('postJobModal');
    showToast('✅ Job posted successfully!');
    this.reset();
  });

  // edit job form submit
  document.getElementById('editJobForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!editingJobId) return;
    const job = jobsData.find(j => j.id === editingJobId);
    job.title = document.getElementById('edit_title').value.trim();
    job.company = document.getElementById('edit_company').value.trim();
    job.location = document.getElementById('edit_location').value.trim();
    job.salary = document.getElementById('edit_salary').value.trim();
    job.description = document.getElementById('edit_description').value.trim();
    job.contact = document.getElementById('edit_contact').value.trim();
    saveJobsToStorage();
    displayJobs(jobsData);
    closeModal('editJobModal');
    showToast('✅ Job updated.');
  });
});

// edit/delete functions
let editingJobId = null;
function startEditJob(id, ev) { if (ev) ev.stopPropagation(); editingJobId = id; const job = jobsData.find(j => j.id === id); if (!job) return; document.getElementById('edit_title').value = job.title; document.getElementById('edit_company').value = job.company; document.getElementById('edit_location').value = job.location; document.getElementById('edit_salary').value = job.salary; document.getElementById('edit_description').value = job.description; document.getElementById('edit_contact').value = job.contact; document.getElementById('editJobModal').classList.remove('hidden'); }

function deleteJob(id, ev) { if (ev) ev.stopPropagation(); if (!confirm('Delete this job?')) return; jobsData = jobsData.filter(j => j.id !== id); saveJobsToStorage(); displayJobs(jobsData); showToast('✅ Job deleted.'); }

// employer/candidate demo
function employerLogin() { alert('Employer login (demo)'); closeModal('employerLoginModal'); }
function candidateRegister() { alert('Candidate registered (demo)'); closeModal('candidateSignupModal'); }

// admin
function adminLogin() { const u = document.getElementById('adminUser').value; const p = document.getElementById('adminPass').value; if (u === 'admin' && p === '1234') { closeModal('adminLoginModal'); document.getElementById('adminDashboard').classList.remove('hidden'); showAllJobs(); } else alert('Invalid credentials'); }
function showAllJobs() { const out = jobsData.map(j => `<div style="padding:10px;border-bottom:1px solid #eee"><strong>${j.title}</strong> — ${j.company} <span style="float:right;color:#666">${j.location || ''}</span></div>`).join(''); document.getElementById('adminJobList').innerHTML = out; }
function removeSpam() { showToast('🔎 Remove Spam clicked — demo'); }

// toast
let toastTimer = null;
function showToast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2800); }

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
