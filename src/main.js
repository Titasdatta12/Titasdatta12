import { initSentry, testSentryInDev } from './lib/sentry.js';

initSentry();

if (import.meta.env.DEV) {
  window.__testSentry = testSentryInDev;
}

import './style.css';
import './mobile.css';
import { initTheme } from './theme.js';
import { initStore } from './data/store.js';
import { isFirebaseConfigured } from './data/firebase-config.js';
import { CENTER } from './config/center.js';
import { renderHeader } from './components/header.js';
import { showToast } from './components/toast.js';
import { renderHomeView } from './views/home.js';
import { renderScheduleView } from './views/schedule.js';
import { renderMaterialsView } from './views/materials.js';
import { renderContactView } from './views/contact.js';
import { renderStudentFeesView } from './views/student-fees.js';
import { renderAdminView, disposeAdminView } from './views/admin.js';
import { disposeMaterialsView } from './views/materials.js';
import { disposeScheduleView } from './views/schedule.js';
import { scrollToTopOnRouteChange } from './lib/scroll-to-top.js';

const app = document.getElementById('app');
let mainContent = null;

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  document.title = CENTER.seo.title;

  if (!isFirebaseConfigured()) {
    showSetupGuide();
    return;
  }

  app.innerHTML = `
    <div class="loading-container" style="min-height:100vh;">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading ${CENTER.shortName}...</p>
    </div>
  `;

  try {
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Connection timed out. Check Firebase config and internet.')), 10000)
    );
    await Promise.race([initStore(), timeout]);
  } catch (error) {
    console.error('Store initialization failed:', error);
    app.innerHTML = `
      <div class="loading-container" style="min-height:100vh;">
        <div class="empty-state-icon">⚠️</div>
        <h2 style="margin-bottom:8px;">Connection Error</h2>
        <p class="loading-text">Could not connect to Firebase.</p>
        <p class="loading-text" style="margin-top:12px;font-size:0.85rem;color:var(--text-muted);">${error.message}</p>
        <p class="loading-text" style="margin-top:12px;font-size:0.78rem;color:var(--text-muted);">If this says &quot;permissions&quot;, Firestore rules may need deploying: <code>firebase deploy --only firestore:rules</code></p>
        <button onclick="location.reload()" class="btn btn-primary" style="margin-top:24px;">Retry</button>
      </div>
    `;
    return;
  }

  app.innerHTML = '';
  app.appendChild(renderHeader());

  mainContent = document.createElement('main');
  mainContent.className = 'main-content';
  mainContent.id = 'main-content';
  app.appendChild(mainContent);

  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('themechange', handleRoute);
  handleRoute();
});

function showSetupGuide() {
  app.innerHTML = `
    <div class="loading-container" style="min-height:100vh;max-width:520px;margin:0 auto;text-align:left;padding:24px;">
      <div style="text-align:center;margin-bottom:24px;">
        <div class="empty-state-icon">🔧</div>
        <h1 style="font-size:1.4rem;margin-bottom:4px;">${CENTER.fullName} — Setup</h1>
        <p style="color:var(--text-secondary);font-size:0.85rem;">Configure Firebase to launch the site</p>
      </div>
      <div class="glass-card" style="padding:24px;">
        <ol style="color:var(--text-secondary);font-size:0.88rem;line-height:2;padding-left:20px;">
          <li><a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase Console</a> → your project</li>
          <li>Enable <strong>Authentication → Email/Password</strong> and create Tanmoy Sir's admin user</li>
          <li>Deploy <code>firestore.rules</code>: <code>firebase deploy --only firestore:rules</code></li>
          <li>Fill <code>.env</code> with Firebase keys + <code>VITE_ADMIN_EMAIL</code></li>
          <li><code>npm run build</code> then <code>firebase deploy</code></li>
        </ol>
      </div>
    </div>
  `;
}

function handleRoute() {
  scrollToTopOnRouteChange();

  const hash = window.location.hash || '#/';

  if (!mainContent) return;

  mainContent.style.opacity = '0';
  mainContent.style.transform = 'translateY(8px)';

  setTimeout(() => {
    disposeMaterialsView();
    disposeScheduleView();
    disposeAdminView();
    mainContent.innerHTML = '';

    if (hash.startsWith('#/admin')) {
      renderAdminView(mainContent);
    } else if (hash.startsWith('#/schedule')) {
      renderScheduleView(mainContent);
    } else if (hash.startsWith('#/materials')) {
      renderMaterialsView(mainContent);
    } else if (hash.startsWith('#/contact')) {
      renderContactView(mainContent);
    } else if (hash.startsWith('#/pay')) {
      renderStudentFeesView(mainContent);
    } else {
      renderHomeView(mainContent);
    }

    requestAnimationFrame(() => {
      mainContent.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      mainContent.style.opacity = '1';
      mainContent.style.transform = 'translateY(0)';
    });
  }, 150);
}
