import { CENTER } from '../config/center.js';
import { bindThemeToggle } from '../theme.js';

let headerEl = null;

function closeMobileNav() {
  if (!headerEl) return;
  headerEl.querySelector('.header-nav')?.classList.remove('is-open');
  headerEl.querySelector('.nav-toggle')?.setAttribute('aria-expanded', 'false');
  headerEl.querySelector('.nav-backdrop')?.classList.remove('is-open');
  document.body.classList.remove('nav-menu-open');
}

function bindMobileNav(header) {
  const toggle = header.querySelector('.nav-toggle');
  const nav = header.querySelector('.header-nav');
  const backdrop = header.querySelector('.nav-backdrop');

  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    backdrop?.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-menu-open', open);
  });

  backdrop?.addEventListener('click', closeMobileNav);

  nav.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', closeMobileNav);
  });

  header.querySelector('.nav-staff-login')?.addEventListener('click', closeMobileNav);
  header.querySelector('.nav-link-staff-mobile')?.addEventListener('click', closeMobileNav);
}

export function renderHeader() {
  const header = document.createElement('header');
  header.className = 'header';
  header.innerHTML = `
    <a href="#/" class="header-brand">
      <svg class="header-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="32" cy="32" r="28" stroke="url(#tdg)" stroke-width="2" fill="rgba(116,185,255,0.08)"/>
        <ellipse cx="32" cy="32" rx="14" ry="6" stroke="#74b9ff" stroke-width="1.5" fill="none"/>
        <circle cx="32" cy="32" r="4" fill="#74b9ff"/>
        <defs>
          <linearGradient id="tdg" x1="0" y1="0" x2="64" y2="64">
            <stop offset="0%" stop-color="#74b9ff"/>
            <stop offset="100%" stop-color="#0984e3"/>
          </linearGradient>
        </defs>
      </svg>
      <span class="header-title">${CENTER.shortName}</span>
    </a>
    <div class="header-actions">
      <nav class="header-nav" id="header-nav" aria-label="Main">
        <div class="header-nav-links">
          <a href="#/" class="nav-link" data-route="home">Home</a>
          <a href="#/schedule" class="nav-link" data-route="schedule">Schedule</a>
          <a href="#/materials" class="nav-link" data-route="materials">Materials</a>
          <a href="#/contact" class="nav-link" data-route="contact">Enquire</a>
        </div>
        <a href="#/pay" class="nav-link nav-link-pay" data-route="pay">Pay fees</a>
        <a href="#/admin" class="nav-link nav-link-staff-mobile" data-route="admin">Staff login</a>
      </nav>
      <a href="#/admin" class="nav-staff-login" data-route="admin">Staff login</a>
      <button type="button" class="theme-toggle" aria-label="Switch to light mode" aria-pressed="false" title="Light mode"></button>
      <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="header-nav" aria-label="Open menu">☰</button>
    </div>
    <div class="nav-backdrop" aria-hidden="true"></div>
  `;

  headerEl = header;
  bindThemeToggle(header.querySelector('.theme-toggle'));
  bindMobileNav(header);
  updateActiveNav();
  window.addEventListener('hashchange', () => {
    updateActiveNav();
    closeMobileNav();
  });
  return header;
}

function updateActiveNav() {
  if (!headerEl) return;

  const hash = window.location.hash || '#/';
  headerEl.querySelectorAll('.nav-link').forEach((link) => {
    const route = link.dataset.route;
    let active = false;
    if (route === 'home' && (hash === '#/' || hash === '' || hash === '#')) active = true;
    if (route === 'schedule' && hash.startsWith('#/schedule')) active = true;
    if (route === 'materials' && hash.startsWith('#/materials')) active = true;
    if (route === 'contact' && hash.startsWith('#/contact')) active = true;
    if (route === 'pay' && hash.startsWith('#/pay')) active = true;
    link.classList.toggle('active', active);
  });

  const onAdmin = hash.startsWith('#/admin');
  headerEl.querySelector('.nav-staff-login')?.classList.toggle('active', onAdmin);
  headerEl.querySelector('.nav-link-staff-mobile')?.classList.toggle('active', onAdmin);
}
