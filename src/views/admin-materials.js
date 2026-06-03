import {
  getMaterials, addMaterial, updateMaterial, deleteMaterial
} from '../data/store.js';
import { CENTER } from '../config/center.js';
import {
  getGroupedBatchDropdownConfig,
  getMaterialTypeOptions,
  resolveBatchSelected,
} from '../lib/dropdown-options.js';
import { mountFormDropdowns } from '../components/custom-dropdown.js';
import { mountAdminFab } from '../lib/admin-fab.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const TYPES = [
  { value: 'assignment', label: 'Assignment' },
  { value: 'notes', label: 'Class notes' },
  { value: 'test', label: 'Test paper' },
];

export async function renderAdminMaterials(container) {
  container.innerHTML = `<div class="loading-container"><div class="loading-spinner"></div></div>`;

  try {
    const materials = await getMaterials();
    renderList(container, materials);
  } catch {
    container.innerHTML = `<div class="empty-state"><p class="empty-state-text">Failed to load materials</p></div>`;
    showToast('Error loading materials', 'error');
  }
}

function renderList(container, materials) {
  container.innerHTML = `
    <p class="admin-hint">Paste a Google Drive / direct PDF link so students skip Scribd.</p>
    <div id="admin-materials-list" class="admin-list-with-fab"></div>
  `;

  const listEl = container.querySelector('#admin-materials-list');

  if (materials.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p class="empty-state-text">No materials yet. Tap + to add.</p></div>`;
  } else {
    listEl.innerHTML = materials.map((m, i) => `
      <div class="admin-entry animate-in stagger-${Math.min(i + 1, 10)}">
        <div class="admin-entry-info">
          <div class="admin-entry-class">${m.title}</div>
          <div class="admin-entry-details">${m.batch || '—'} · ${m.type || 'notes'}${m.url ? ' · 🔗 link set' : ' · ⚠ no link'}</div>
        </div>
        <div class="student-actions">
          <button class="btn-icon" data-action="edit" data-id="${m.id}">✏️</button>
          <button class="btn-icon danger" data-action="delete" data-id="${m.id}">🗑️</button>
        </div>
      </div>
    `).join('');
  }

  mountAdminFab(container.closest('.admin-container'), {
    id: 'add-material-btn',
    title: 'Add material',
    onClick: () => {
      const tab = document.getElementById('tab-content');
      showForm(tab || container, null);
    },
  });

  listEl.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = materials.find(m => m.id === btn.dataset.id);
      if (item) showForm(container, item);
    });
  });

  listEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = materials.find(m => m.id === btn.dataset.id);
      if (item) confirmDelete(container, item);
    });
  });
}

function showForm(container, item) {
  const isEdit = !!item;
  const body = `
    <div class="form-group">
      <label class="form-label">Title</label>
      <input type="text" class="form-input" id="mat-title" value="${item?.title || ''}" placeholder="e.g. Electrostatics Assignment 1" />
    </div>
    <div class="form-group">
      <label class="form-label">Batch / course</label>
      <div id="mat-batch" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Type</label>
      <div id="mat-type" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">PDF / file URL</label>
      <input type="url" class="form-input" id="mat-url" value="${item?.url || ''}" placeholder="https://drive.google.com/..." />
    </div>
    <div class="form-group">
      <label class="form-label">Short description</label>
      <input type="text" class="form-input" id="mat-desc" value="${item?.description || ''}" />
    </div>
  `;

  let dropdowns;

  const overlay = showModal({
    title: isEdit ? 'Edit material' : 'Add study material',
    body,
    submitText: isEdit ? 'Save' : 'Add',
    onSubmit: async (modal) => {
      const data = {
        title: modal.querySelector('#mat-title').value.trim(),
        batch: dropdowns['mat-batch'].getValue(),
        type: dropdowns['mat-type'].getValue(),
        url: modal.querySelector('#mat-url').value.trim(),
        description: modal.querySelector('#mat-desc').value.trim(),
        sortOrder: item?.sortOrder ?? Date.now(),
      };
      if (!data.title) {
        showToast('Enter a title', 'warning');
        return;
      }
      if (!data.batch) {
        showToast('Select a batch or exam track', 'warning');
        return;
      }
      try {
        if (isEdit) {
          await updateMaterial(item.id, data);
          showToast('Material updated', 'success');
        } else {
          await addMaterial(data);
          showToast('Material added', 'success');
        }
        closeModal();
        await renderAdminMaterials(container);
      } catch {
        showToast('Error saving material', 'error');
      }
    },
  });

  const batchConfig = getGroupedBatchDropdownConfig({
    includeEmpty: true,
    emptyLabel: 'Select batch or exam track',
  });

  dropdowns = mountFormDropdowns(overlay, {
    'mat-batch': {
      ...batchConfig,
      selected: resolveBatchSelected(item?.batch || ''),
      placeholder: 'Select batch or exam track',
    },
    'mat-type': {
      options: getMaterialTypeOptions(TYPES),
      selected: item?.type || TYPES[0].value,
    },
  });
}

function confirmDelete(container, item) {
  showModal({
    title: 'Delete material',
    body: `<p style="text-align:center;color:var(--text-secondary);">Remove <strong>${item.title}</strong>?</p>`,
    submitText: 'Delete',
    onSubmit: async () => {
      try {
        await deleteMaterial(item.id);
        showToast('Removed', 'info');
        closeModal();
        await renderAdminMaterials(container);
      } catch {
        showToast('Error deleting', 'error');
      }
    },
  });
}
