// ═══════════════════════════════════════════════════════════════════
// PUBLIC SCHEDULE VIEW
// Weekly timetable for parents - real-time updates via Firestore
// ═══════════════════════════════════════════════════════════════════

import { onScheduleChange, formatTime, getSubjectColor, DAY_ORDER } from '../data/store.js';
import { CENTER } from '../config/center.js';
import { BRANCH_LOCATIONS, BRANCH_AREA_SHORT, scheduleBranch } from '../config/branches.js';
import { matchesBatchFilter, canonicalBatch } from '../config/offerings.js';
import { mountBatchFilterDropdown } from '../components/batch-filter-dropdown.js';

let unsubscribe = null;
let scheduleFilterCleanup = null;

/** Stop Firestore listener when leaving Schedule route */
export function disposeScheduleView() {
  if (scheduleFilterCleanup) {
    scheduleFilterCleanup();
    scheduleFilterCleanup = null;
  }
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}

export function renderScheduleView(container) {
  if (scheduleFilterCleanup) {
    scheduleFilterCleanup();
    scheduleFilterCleanup = null;
  }
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }

  let branchFilter = 'Barasat';
  let classFilter = 'all';

  container.innerHTML = `
    <div class="schedule-container">
      <div class="schedule-hero animate-in">
        <h1>📅 Batch Schedule</h1>
        <p>${CENTER.fullName} — ${CENTER.teacher}</p>
      </div>

      <div class="filter-bar filter-bar--has-dropdown animate-in stagger-1">
        <div class="filter-bar-dropdown-wrap">
          <div id="schedule-batch-filter-root"></div>
        </div>
      </div>

      <div class="pill-group schedule-branch-filter animate-in stagger-1" id="branch-filter">
        ${BRANCH_LOCATIONS.map(
          (b) => `<button type="button" class="pill${b === branchFilter ? ' active' : ''}" data-branch="${b}">${b}</button>`
        ).join('')}
      </div>

      <div id="schedule-content">
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <p class="loading-text">Loading schedule...</p>
        </div>
      </div>

      <div class="schedule-footer animate-in" id="schedule-footer">
        <p><span class="center-name">${CENTER.fullName}</span></p>
        <p class="schedule-footer-location" style="margin-top:4px;"></p>
      </div>
    </div>
  `;

  const branchFilterEl = container.querySelector('#branch-filter');
  const footerLocation = container.querySelector('.schedule-footer-location');
  const batchRoot = container.querySelector('#schedule-batch-filter-root');
  let currentData = [];

  const batchDropdown = mountBatchFilterDropdown(batchRoot, {
    selected: classFilter,
    triggerId: 'schedule-batch-dropdown-trigger',
    onChange: (value) => {
      classFilter = value;
      refresh();
    },
  });

  scheduleFilterCleanup = () => batchDropdown.destroy();

  function updateFooter() {
    const area = BRANCH_AREA_SHORT[branchFilter] || BRANCH_AREA_SHORT.Barasat;
    footerLocation.textContent = `📍 ${branchFilter} — ${area} · Live updates`;
  }

  function refresh() {
    renderEntries(container, currentData, classFilter, branchFilter);
    updateFooter();
  }

  branchFilterEl.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    branchFilter = pill.dataset.branch;
    branchFilterEl.querySelectorAll('.pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    refresh();
  });

  unsubscribe = onScheduleChange((data) => {
    currentData = data;
    refresh();
  });

  updateFooter();
}

function renderEntries(container, data, classFilter, branchFilter) {
  const content = container.querySelector('#schedule-content');
  if (!content) return;

  let filtered = data.filter((e) => scheduleBranch(e) === branchFilter);
  if (classFilter !== 'all') {
    filtered = filtered.filter((e) => matchesBatchFilter(e.className, classFilter));
  }

  if (filtered.length === 0) {
    content.innerHTML = `
      <div class="empty-state animate-fade">
        <div class="empty-state-icon">📭</div>
        <p class="empty-state-text">No classes scheduled for ${branchFilter}${classFilter !== 'all' ? ` · ${classFilter}` : ''}.</p>
      </div>
    `;
    return;
  }

  const grouped = {};
  DAY_ORDER.forEach(day => {
    const dayEntries = filtered.filter(e => e.day === day);
    if (dayEntries.length > 0) {
      grouped[day] = dayEntries;
    }
  });

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  let html = '';
  let stagger = 1;

  for (const [day, entries] of Object.entries(grouped)) {
    const isToday = day === today;
    const isExpanded = isToday;

    html += `
      <div class="day-group animate-in stagger-${Math.min(stagger++, 10)}">
        <div class="day-header ${isToday ? 'today' : ''} ${isExpanded ? 'expanded' : ''}" data-day="${day}">
          <div class="day-header-main">
            <span class="day-name">${day}</span>
            ${isToday ? '<span class="badge badge-accent day-today-badge">TODAY</span>' : ''}
          </div>
          <div class="day-header-meta">
            <span class="day-count">${entries.length} class${entries.length > 1 ? 'es' : ''}</span>
            <span class="chevron" aria-hidden="true">▼</span>
          </div>
        </div>
        <div class="day-entries ${isExpanded ? 'open' : ''}" data-entries="${day}">
          ${entries.map((entry, i) => {
            const color = getSubjectColor(entry.subject);
            return `
              <div class="schedule-card" style="border-left-color: ${color.text}; animation-delay: ${i * 0.05}s;">
                <div class="time-block">
                  ${formatTime(entry.startTime)}<br/>
                  <span style="color:var(--text-muted);font-weight:400;font-size:0.72rem;">to ${formatTime(entry.endTime)}</span>
                </div>
                <div class="class-info">
                  <div class="class-name">${canonicalBatch(entry.className) || entry.className}</div>
                  <span class="subject-pill" style="background:${color.bg};color:${color.text};">
                    ${entry.subject}
                  </span>
                  ${entry.teacher ? `<div class="teacher-name">👤 ${entry.teacher}</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  content.innerHTML = html;

  content.querySelectorAll('.day-header').forEach(header => {
    header.addEventListener('click', () => {
      const day = header.dataset.day;
      const entries = content.querySelector(`[data-entries="${day}"]`);
      entries.classList.toggle('open');
      header.classList.toggle('expanded');
    });
  });
}
