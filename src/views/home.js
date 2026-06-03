import { CENTER, telUrl } from '../config/center.js';
import { BRANCH_LOCATIONS } from '../config/branches.js';
import { renderBranchCardsHtml } from '../lib/branch-cards.js';
import { openDemoBookingModal } from '../components/demo-booking.js';

const YOUTUBE_ICON = `<svg class="btn-icon-svg btn-icon-svg-youtube" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path fill="#FF0000" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .6 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.75 15.02V8.98L15.5 12l-5.75 3.02z"/></svg>`;

const PROGRAMS = [
  {
    icon: '📚',
    title: 'Foundation (Classes 8–10)',
    desc: 'Strong basics for younger students — physics fundamentals before board years.',
  },
  {
    icon: '🎓',
    title: 'Boards (Classes 11–12)',
    desc: 'WBCHSE, CBSE, ICSE / ISC — board exam prep with clear concepts and numericals.',
  },
  {
    icon: '🎯',
    title: 'JEE (Main & Advanced)',
    desc: 'Problem-solving, DPPs, and mocks aligned with the JEE pattern.',
  },
  {
    icon: '🩺',
    title: 'NEET',
    desc: 'Medical entrance focus — NCERT depth, numerical practice, and test series.',
  },
  {
    icon: '🏛️',
    title: 'WBJEE',
    desc: 'West Bengal joint entrance — physics prep tuned to the WBJEE syllabus.',
  },
  {
    icon: '⚕️',
    title: 'JENPAS',
    desc: 'Nursing & paramedical entrance — focused physics for JENPAS aspirants.',
  },
];

const TEACHING_FEATURES = [
  { icon: '📖', title: 'NCERT Based Lectures', desc: 'Concept-first teaching rooted in NCERT, then extended for competitive exams.' },
  { icon: '✏️', title: 'Daily Practice Problems (DPP)', desc: 'Structured daily sheets so students build speed and accuracy every week.' },
  { icon: '📝', title: 'Special Short Notes', desc: 'Exam-ready revision notes — crisp formulas and must-know points.' },
  { icon: '📊', title: 'Regular Mock Tests', desc: 'Timed mocks with analysis to track progress before the real exam.' },
  {
    icon: '⚡',
    title: 'Special Emphasis in Physics Numericals',
    desc: 'Step-by-step numerical drills — the core strength of TD Physics coaching.',
    highlight: true,
  },
];

export function renderHomeView(container) {
  const tel = telUrl();
  const yt = CENTER.youtube;
  const branchLabel = BRANCH_LOCATIONS.join(' · ');

  container.innerHTML = `
    <div class="home-page">
      <section class="hero animate-in">
        <div class="hero-badge">${branchLabel}</div>
        <h1 class="hero-title">
          <span class="hero-title-text">TD PHYSICS CLASSES</span>
        </h1>
        <p class="hero-subtitle">JEE · NEET · WBJEE · JENPAS · BOARDS</p>
        <div class="hero-trust-chips">
          <span class="batch-chip">20+ Years</span>
          <span class="batch-chip">${CENTER.mentorName} · M.Sc. Physics</span>
        </div>
        <div class="hero-rating glass-card" aria-label="${CENTER.rating} star rating, ${CENTER.ratingSource}">
          <span class="hero-rating-value">★ ${CENTER.rating}</span>
          <span class="hero-rating-label">${CENTER.ratingSource}</span>
        </div>
        <div class="hero-cta">
          <div class="hero-cta-primary">
            <button type="button" class="btn btn-primary btn-cta-primary" id="book-demo-btn">Book a Free Demo Class</button>
            <a href="#/pay" class="btn btn-outline-primary">Pay Fees</a>
          </div>
          <div class="hero-cta-secondary">
            <a href="#/schedule" class="hero-text-link">View Batch Schedule <span aria-hidden="true">→</span></a>
            ${yt ? `<a href="${yt}" target="_blank" rel="noopener noreferrer" class="btn btn-youtube-ghost">${YOUTUBE_ICON} YouTube</a>` : ''}
          </div>
        </div>
        ${tel ? `<p class="hero-phone"><a href="${tel}">📞 Call directly</a> — no middleman listing</p>` : ''}
      </section>

      <section class="section mentor-section animate-in stagger-1" aria-labelledby="mentor-title">
        <div class="mentor-section-grid">
          <div class="mentor-photo-wrap">
            <div class="mentor-photo-frame">
              <img
                src="${CENTER.mentorProfile}"
                alt="${CENTER.teacher} — ${CENTER.fullName}"
                class="mentor-photo"
                width="200"
                height="250"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          <div class="mentor-about">
            <p class="mentor-eyebrow">About the Mentor</p>
            <h2 class="mentor-about-title" id="mentor-title">${CENTER.teacher}</h2>
            <p class="mentor-credentials">${CENTER.mentorName} · ${CENTER.mentorCredentials}</p>
            <p class="mentor-bio">${CENTER.mentorBio}</p>
            <div class="mentor-stats" aria-hidden="true">
              <span class="batch-chip">★ ${CENTER.rating} rated</span>
              <span class="batch-chip">${branchLabel}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="section animate-in stagger-2">
        <h2 class="section-title">Programs Offered</h2>
        <p class="section-note section-swipe-hint">Swipe to see all programs</p>
        <div class="value-grid home-programs-scroll" role="list">
          ${PROGRAMS.map(
            (p) => `
            <div class="value-card glass-card">
              <span class="value-icon">${p.icon}</span>
              <h3>${p.title}</h3>
              <p>${p.desc}</p>
            </div>
          `
          ).join('')}
        </div>
      </section>

      <section class="section animate-in stagger-3">
        <h2 class="section-title">Why Choose TD Physics?</h2>
        <div class="value-grid value-grid--why">
          ${TEACHING_FEATURES.map(
            (f) => `
            <div class="value-card glass-card${f.highlight ? ' value-card-highlight' : ''}">
              <span class="value-icon">${f.icon}</span>
              <h3>${f.title}${f.highlight ? ' <span class="badge badge-amber">Core focus</span>' : ''}</h3>
              <p>${f.desc}</p>
            </div>
          `
          ).join('')}
        </div>
      </section>

      <section class="section animate-in stagger-4" aria-labelledby="our-centers-title">
        <h2 class="section-title" id="our-centers-title">Our Centers</h2>
        <p class="section-note">Three locations across North 24 Parganas.</p>
        <div class="centers-grid centers-grid--stack">
          ${renderBranchCardsHtml()}
        </div>
      </section>

      <footer class="site-footer animate-in">
        <p>© ${new Date().getFullYear()} ${CENTER.fullName}</p>
        <p class="footer-links">
          <a href="#/pay">Pay fees</a>
          <a href="#/materials">Study materials</a>
          <a href="#/contact">Contact</a>
          ${yt ? `<a href="${yt}" target="_blank" rel="noopener noreferrer" class="footer-youtube">${YOUTUBE_ICON} YouTube</a>` : ''}
          <a href="#/admin" class="footer-admin">Staff login</a>
        </p>
      </footer>
    </div>
  `;

  container.querySelector('#book-demo-btn')?.addEventListener('click', openDemoBookingModal);
}
