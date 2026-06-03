import { onMaterialsChange } from '../data/store.js';
import { CENTER } from '../config/center.js';
import { matchesBatchFilter } from '../config/offerings.js';
import { mountBatchFilterDropdown } from '../components/batch-filter-dropdown.js';
import { renderBranchCardsHtml } from '../lib/branch-cards.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

let unsubscribe = null;
let materialsToolbarCleanup = null;

export function disposeMaterialsView() {
  if (materialsToolbarCleanup) {
    materialsToolbarCleanup();
    materialsToolbarCleanup = null;
  }
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
}

const DEMO_WATERMARK_PHONE = '9876543210';
const DEMO_WATERMARK_LABEL = `Downloaded by: ${DEMO_WATERMARK_PHONE} (Demo Student)`;

const DEMO_PDF_MATERIAL = {
  id: 'demo-electrostatics',
  title: 'Electrostatics - Assignment 1',
  batch: 'Class 12',
  type: 'assignment',
  description:
    'Coulomb law, electric field and numericals for board + NEET pattern. Complete before next class.',
  postedDate: '15 May 2026',
  isDemoWatermark: true,
};

const TYPE_LABELS = {
  notes: { label: 'Class notes', icon: '📝' },
  assignment: { label: 'Assignment', icon: '📋' },
  test: { label: 'Test paper', icon: '📑' },
};

function formatMaterialDate(m) {
  if (m.postedDate) return m.postedDate;
  if (m.createdAt) {
    try {
      return new Date(m.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  }
  return 'Recently posted';
}

function triggerDemoPdfDownload(title) {
  const body = `TD PHYSICS CLASSES — ${title}\n\n${DEMO_WATERMARK_LABEL}\n\n(Sample demo file for preview.)`;
  const blob = new Blob([body], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'assignment'}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Demo PDF download started', 'success');
}

function openAssignmentModal(material) {
  const isDemo = isDemoWatermarkMaterial(material);
  const dateLabel = formatMaterialDate(material);
  const type = TYPE_LABELS[material.type] || { label: 'Material', icon: '📎' };
  const hasUrl = material.url && material.url.startsWith('http');

  const downloadBlock = isDemo
    ? `<button type="button" class="btn btn-download-pdf btn-full" id="modal-pdf-download">Download Assignment PDF</button>`
    : hasUrl
      ? `<a href="${material.url}" target="_blank" rel="noopener" class="btn btn-download-pdf btn-full" download>Download Assignment PDF</a>`
      : `<p class="material-pending">PDF link coming soon — ask ${CENTER.teacher} in class.</p>`;

  showModal({
    title: material.title,
    body: `
      <div class="assignment-modal">
        <p class="assignment-modal-meta">
          <span class="badge badge-accent">${material.batch || 'All batches'}</span>
          <span>${type.icon} ${type.label}</span>
          <span>· Posted ${dateLabel}</span>
        </p>
        ${material.description ? `<p class="assignment-modal-desc">${material.description}</p>` : ''}
        <div class="assignment-modal-actions">
          ${downloadBlock}
        </div>
        ${
          isDemo
            ? `
        <div class="pdf-viewer-demo" role="document" aria-label="PDF preview demo">
          <div class="pdf-viewer-page">
            <div class="pdf-watermark" aria-hidden="true">${DEMO_WATERMARK_LABEL}</div>
            <div class="pdf-mock-content">
              <p class="pdf-mock-heading">TD Physics — Sample assignment page</p>
              <p>Preview with watermark. Use the download button above for the full file.</p>
              <ol>
                <li>State Coulomb's law in vector form.</li>
                <li>Two charges +4μC and −2μC are 30 cm apart. Find force on −2μC.</li>
                <li>Define electric field intensity at a point.</li>
              </ol>
            </div>
          </div>
        </div>
        `
            : ''
        }
      </div>
    `,
  });

  if (isDemo) {
    document.querySelector('#modal-pdf-download')?.addEventListener('click', () => {
      triggerDemoPdfDownload(material.title);
    });
  }
}

export function renderMaterialsView(container) {
  if (materialsToolbarCleanup) {
    materialsToolbarCleanup();
    materialsToolbarCleanup = null;
  }
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }

  container.innerHTML = `
    <div class="materials-page">
      <div class="page-hero animate-in">
        <h1>📄 Study Materials</h1>
        <p>Assignments, notes & test papers — hosted for ${CENTER.shortName} students</p>
      </div>

      <div class="materials-toolbar animate-in stagger-1">
        <div class="materials-toolbar-field materials-toolbar-batch">
          <label class="materials-toolbar-label" for="material-batch-dropdown-trigger">Batch</label>
          <div id="material-batch-filter-root"></div>
        </div>
        <div class="materials-toolbar-field materials-toolbar-search">
          <label class="materials-toolbar-label" for="material-search">Search</label>
          <div class="search-field-wrap">
            <svg class="search-field-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
              <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15zM16.5 16.5 21 21"/>
            </svg>
            <input
              type="search"
              class="search-field-input"
              id="material-search"
              placeholder="Search assignments..."
              autocomplete="off"
              enterkeyhint="search"
            />
          </div>
        </div>
      </div>
      <div id="materials-list">
        <div class="loading-container">
          <div class="loading-spinner"></div>
          <p class="loading-text">Loading materials...</p>
        </div>
      </div>
      <div class="materials-trust-banner animate-in" role="note">
        <svg class="materials-trust-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
          <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
        <p>${CENTER.teacher} uploads links here — students download without Scribd or third-party pop-ups.</p>
      </div>

      <section class="materials-locations section animate-in stagger-2" aria-labelledby="materials-locations-title">
        <h2 class="section-title" id="materials-locations-title">Center locations</h2>
        <p class="section-note">Pick up assignments or visit for doubts at any branch.</p>
        <div class="centers-grid centers-grid--stack">
          ${renderBranchCardsHtml()}
        </div>
      </section>
    </div>
  `;

  const batchRoot = container.querySelector('#material-batch-filter-root');
  const searchInput = container.querySelector('#material-search');
  let currentData = [];
  let batchFilter = 'all';
  let searchQuery = '';

  const batchDropdown = mountBatchFilterDropdown(batchRoot, {
    selected: batchFilter,
    triggerId: 'material-batch-dropdown-trigger',
    onChange: (value) => {
      batchFilter = value;
      applyFilters();
    },
  });

  function applyFilters() {
    renderList(container, currentData, { batchFilter, searchQuery });
  }

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    applyFilters();
  });

  materialsToolbarCleanup = () => batchDropdown.destroy();

  unsubscribe = onMaterialsChange((data) => {
    currentData = data;
    applyFilters();
  });
}

function matchesSearchQuery(material, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  const title = String(material.title || '').toLowerCase();
  const desc = String(material.description || '').toLowerCase();
  return title.includes(q) || desc.includes(q);
}

function isDemoWatermarkMaterial(m) {
  return m.isDemoWatermark === true || /electrostatics\s*-\s*assignment\s*1/i.test(m.title || '');
}

function renderList(container, data, { batchFilter, searchQuery }) {
  const listEl = container.querySelector('#materials-list');
  if (!listEl) return;

  const filter = batchFilter || 'all';
  const query = searchQuery || '';

  let filtered =
    filter === 'all' ? data : data.filter((m) => matchesBatchFilter(m.batch, filter));
  filtered = filtered.filter((m) => matchesSearchQuery(m, query));

  const showDemo =
    matchesSearchQuery(DEMO_PDF_MATERIAL, query) &&
    (filter === 'all' || matchesBatchFilter(DEMO_PDF_MATERIAL.batch, filter));

  const withDemo = showDemo
    ? [DEMO_PDF_MATERIAL, ...filtered.filter((m) => m.id !== DEMO_PDF_MATERIAL.id)]
    : filtered;

  if (withDemo.length === 0) {
    const filterHint = filter !== 'all' ? ` for ${filter}` : '';
    const searchHint = query.trim() ? ` matching “${query.trim()}”` : '';
    listEl.innerHTML = `
      <div class="empty-state animate-fade">
        <div class="empty-state-icon">📭</div>
        <p class="empty-state-text">No materials found${filterHint}${searchHint}.<br>Try another batch or search term.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = withDemo
    .map((m, i) => {
      const type = TYPE_LABELS[m.type] || { label: 'Material', icon: '📎' };
      const isDemo = isDemoWatermarkMaterial(m);
      const dateLabel = formatMaterialDate(m);
      const canOpen = isDemo || (m.url && m.url.startsWith('http'));

      const action = canOpen
        ? `<button type="button" class="btn btn-primary btn-sm material-open" data-material-id="${m.id || 'demo'}">View assignment</button>`
        : `<span class="material-pending">Link coming soon — ask in class</span>`;

      return `
      <div class="material-card glass-card animate-in stagger-${Math.min(i + 1, 10)}" data-id="${m.id || 'demo'}">
        <div class="material-card-head">
          <span class="material-type">${type.icon} ${type.label}</span>
          <span class="badge badge-accent">${m.batch || 'All batches'}</span>
        </div>
        <h3 class="material-title">${m.title}</h3>
        <p class="material-meta">Posted ${dateLabel}</p>
        ${m.description ? `<p class="material-desc">${m.description}</p>` : ''}
        ${action}
      </div>
    `;
    })
    .join('');

  listEl.querySelectorAll('.material-open').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.material-card');
      const id = card?.dataset.id;
      let material = withDemo.find((m) => (m.id || 'demo') === id);
      if (!material) material = DEMO_PDF_MATERIAL;
      openAssignmentModal(material);
    });
  });
}
