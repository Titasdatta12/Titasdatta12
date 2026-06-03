import {
  isAuthenticated,
  loginAdmin,
  logout,
  watchAuth,
  getAdminEmailHint,
  seedDemoDataIfNeeded,
} from '../data/store.js';
import { CENTER } from '../config/center.js';
import { showToast } from '../components/toast.js';
import { renderAdminSchedule } from './admin-schedule.js';
import { renderAdminStudents } from './admin-students.js';
import { renderAdminFees } from './admin-fees.js';
import { renderAdminMaterials } from './admin-materials.js';
import { renderAdminInquiries } from './admin-inquiries.js';
import { clearAdminFab } from '../lib/admin-fab.js';

let activeTab = 'fees';
let authUnsub = null;

/** Stop auth listener when leaving Staff admin route */
export function disposeAdminView() {
  clearAdminFab();
  if (authUnsub) {
    authUnsub();
    authUnsub = null;
  }
}

export function renderAdminView(container) {
  if (authUnsub) {
    authUnsub();
    authUnsub = null;
  }

  authUnsub = watchAuth(async () => {
    if (isAuthenticated()) {
      await seedDemoDataIfNeeded();
      renderDashboard(container);
    } else {
      renderLogin(container);
    }
  });

  if (isAuthenticated()) {
    seedDemoDataIfNeeded().then(() => renderDashboard(container));
  } else {
    renderLogin(container);
  }
}

function renderLogin(container) {
  const hint = getAdminEmailHint();

  container.innerHTML = `
    <div class="login-container">
      <div class="login-stack">
        <div class="login-card animate-scale">
          <div class="login-icon">🔐</div>
          <h2 class="login-title">${CENTER.shortName} Staff</h2>
          <p class="login-subtitle">Sign in with your admin email (${hint})</p>
          <form class="login-form" id="login-form">
            <input type="email" class="login-input login-input-email" id="admin-email" placeholder="Admin email" autocomplete="username" required />
            <input type="password" class="login-input" id="admin-password" placeholder="Password" autocomplete="current-password" required />
            <button type="submit" class="btn btn-primary btn-full">Sign In →</button>
          </form>
        </div>
        <p class="login-footer"><a href="#/">← Back to website</a></p>
      </div>
    </div>
  `;

  const form = container.querySelector('#login-form');
  const emailInput = container.querySelector('#admin-email');
  const passInput = container.querySelector('#admin-password');

  emailInput.value = CENTER.adminEmail;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    const password = passInput.value;

    if (!email || !password) {
      showToast('Enter email and password', 'warning');
      return;
    }

    try {
      await loginAdmin(email, password);
      await seedDemoDataIfNeeded();
      showToast(`Welcome, ${CENTER.teacher}!`, 'success');
      renderDashboard(container);
    } catch (err) {
      passInput.value = '';
      const msg = err.code === 'auth/invalid-credential'
        ? 'Incorrect email or password'
        : err.message || 'Login failed';
      showToast(msg, 'error');
    }
  });
}

function renderDashboard(container) {
  container.innerHTML = `
    <div class="admin-container">
      <div class="admin-header animate-in">
        <h2>${CENTER.shortName} Dashboard</h2>
        <div class="admin-header-actions">
          <img
            src="${CENTER.mentorProfile}"
            alt="${CENTER.teacher}"
            class="admin-avatar"
            width="40"
            height="40"
            loading="lazy"
            decoding="async"
          />
          <button class="logout-btn" id="logout-btn">Logout ↗</button>
        </div>
      </div>

      <div class="tab-bar tab-bar-scroll animate-in stagger-1" id="tab-bar">
        <button class="tab-btn ${activeTab === 'fees' ? 'active' : ''}" data-tab="fees">💰 Fees</button>
        <button class="tab-btn ${activeTab === 'students' ? 'active' : ''}" data-tab="students">👥 Students</button>
        <button class="tab-btn ${activeTab === 'inquiries' ? 'active' : ''}" data-tab="inquiries">📬 Enquiries</button>
        <button class="tab-btn ${activeTab === 'materials' ? 'active' : ''}" data-tab="materials">📄 Materials</button>
        <button class="tab-btn ${activeTab === 'schedule' ? 'active' : ''}" data-tab="schedule">📅 Schedule</button>
      </div>

      <div id="tab-content" class="admin-tab-content"></div>
    </div>
  `;

  container.querySelector('#logout-btn').addEventListener('click', async () => {
    await logout();
    showToast('Logged out', 'info');
    renderLogin(container);
  });

  const tabBar = container.querySelector('#tab-bar');
  const tabContent = container.querySelector('#tab-content');

  tabBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    const tab = btn.dataset.tab;
    if (tab === activeTab) return;
    activeTab = tab;
    tabBar.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tabContent.style.opacity = '0';
    setTimeout(() => {
      renderTabContent(tabContent);
      tabContent.style.transition = 'opacity 0.25s ease';
      tabContent.style.opacity = '1';
    }, 150);
  });

  renderTabContent(tabContent);
}

function renderTabContent(container) {
  clearAdminFab();
  container.innerHTML = '';
  switch (activeTab) {
    case 'schedule':
      renderAdminSchedule(container);
      break;
    case 'students':
      renderAdminStudents(container);
      break;
    case 'fees':
      renderAdminFees(container);
      break;
    case 'materials':
      renderAdminMaterials(container);
      break;
    case 'inquiries':
      renderAdminInquiries(container);
      break;
  }
}
