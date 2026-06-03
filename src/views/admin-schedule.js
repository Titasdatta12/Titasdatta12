// ═══════════════════════════════════════════════════════════════════
// ADMIN SCHEDULE MANAGEMENT
// CRUD operations for weekly class schedule
// ═══════════════════════════════════════════════════════════════════

import {
  getSchedule, addScheduleEntry, updateScheduleEntry,
  deleteScheduleEntry, formatTime, getSubjectColor, DAY_ORDER
} from '../data/store.js';
import { CENTER } from '../config/center.js';
import { DEFAULT_BRANCH, scheduleBranch } from '../config/branches.js';
import {
  getBranchOptions,
  getDayOptions,
  getGroupedBatchDropdownConfig,
  getSubjectOptions,
  resolveBatchSelected,
} from '../lib/dropdown-options.js';
import { mountFormDropdowns } from '../components/custom-dropdown.js';
import { mountAdminFab } from '../lib/admin-fab.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

const SUBJECTS = CENTER.scheduleSubjects;
const DEFAULT_TEACHER = CENTER.teacher;

export async function renderAdminSchedule(container) {
  container.innerHTML = `
    <div class="loading-container">
      <div class="loading-spinner"></div>
    </div>
  `;

  try {
    const schedule = await getSchedule();
    renderScheduleList(container, schedule);
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">Failed to load schedule</p>
      </div>
    `;
    showToast('Error loading schedule', 'error');
  }
}

function renderScheduleList(container, schedule) {
  // Group by day
  const grouped = {};
  DAY_ORDER.forEach(day => {
    const entries = schedule.filter(e => e.day === day);
    if (entries.length > 0) grouped[day] = entries;
  });

  const totalClasses = schedule.length;

  let html = `
    <div class="admin-list-with-fab">
    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-value accent">${totalClasses}</div>
        <div class="stat-label">Total Classes</div>
      </div>
      <div class="stat-item">
        <div class="stat-value" style="color:var(--teal);">${Object.keys(grouped).length}</div>
        <div class="stat-label">Active Days</div>
      </div>
    </div>
  `;

  if (totalClasses === 0) {
    html += `
      <div class="empty-state">
        <div class="empty-state-icon">📅</div>
        <p class="empty-state-text">No classes scheduled yet.<br>Tap + to add your first class.</p>
      </div>
    `;
  } else {
    for (const [day, entries] of Object.entries(grouped)) {
      html += `<h3 style="margin:20px 0 10px;color:var(--text-secondary);font-size:0.85rem;text-transform:uppercase;letter-spacing:1px;">${day}</h3>`;
      entries.forEach((entry, i) => {
        const color = getSubjectColor(entry.subject);
        html += `
          <div class="admin-entry animate-in stagger-${Math.min(i + 1, 10)}">
            <div class="admin-entry-info">
              <div class="admin-entry-time">${formatTime(entry.startTime)} - ${formatTime(entry.endTime)}</div>
              <div class="admin-entry-class">${entry.className} · <span class="badge badge-teal" style="font-size:0.65rem;margin-right:4px;">${scheduleBranch(entry)}</span><span class="subject-pill" style="background:${color.bg};color:${color.text};font-size:0.68rem;">${entry.subject}</span></div>
              ${entry.teacher ? `<div class="admin-entry-details">👤 ${entry.teacher}</div>` : ''}
            </div>
            <div class="student-actions">
              <button class="btn-icon" data-action="edit" data-id="${entry.id}" title="Edit">✏️</button>
              <button class="btn-icon danger" data-action="delete" data-id="${entry.id}" title="Delete">🗑️</button>
            </div>
          </div>
        `;
      });
    }
  }

  html += `</div>`;

  container.innerHTML = html;

  mountAdminFab(container.closest('.admin-container'), {
    id: 'add-schedule-btn',
    title: 'Add Class',
    onClick: () => {
      const tab = document.getElementById('tab-content');
      showScheduleForm(tab || container, null);
    },
  });

  container.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const entry = schedule.find(e => e.id === id);
      if (entry) showScheduleForm(container, entry);
    });
  });

  container.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      confirmDelete(container, id);
    });
  });
}

function showScheduleForm(container, entry) {
  const isEdit = !!entry;
  const title = isEdit ? 'Edit Class' : 'Add New Class';

  const body = `
    <div class="form-group">
      <label class="form-label">Day</label>
      <div id="modal-day" class="custom-dropdown-root"></div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Start Time</label>
        <input type="time" class="form-input" id="modal-start" value="${entry?.startTime || '16:00'}" />
      </div>
      <div class="form-group">
        <label class="form-label">End Time</label>
        <input type="time" class="form-input" id="modal-end" value="${entry?.endTime || '17:00'}" />
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">Batch / course</label>
      <div id="modal-class" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Session type</label>
      <div id="modal-subject" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Branch</label>
      <div id="modal-branch" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Teacher (optional)</label>
      <input type="text" class="form-input" id="modal-teacher" value="${entry?.teacher || DEFAULT_TEACHER}" placeholder="${DEFAULT_TEACHER}" />
    </div>
  `;

  let dropdowns;

  const overlay = showModal({
    title,
    body,
    submitText: isEdit ? 'Save Changes' : 'Add Class',
    onSubmit: async (modal) => {
      const data = {
        day: dropdowns['modal-day'].getValue(),
        startTime: modal.querySelector('#modal-start').value,
        endTime: modal.querySelector('#modal-end').value,
        className: dropdowns['modal-class'].getValue(),
        subject: dropdowns['modal-subject'].getValue(),
        teacher: modal.querySelector('#modal-teacher').value.trim(),
        branch_location: dropdowns['modal-branch'].getValue(),
      };

      if (!data.startTime || !data.endTime) {
        showToast('Please set start and end times', 'warning');
        return;
      }

      if (!data.className) {
        showToast('Please select a batch or exam track', 'warning');
        return;
      }

      try {
        if (isEdit) {
          await updateScheduleEntry(entry.id, data);
          showToast('Class updated!', 'success');
        } else {
          await addScheduleEntry(data);
          showToast('Class added!', 'success');
        }
        closeModal();
        await renderAdminSchedule(container);
      } catch (error) {
        showToast('Error saving class', 'error');
      }
    }
  });

  const batchConfig = getGroupedBatchDropdownConfig({
    includeEmpty: true,
    emptyLabel: 'Select batch or exam track',
  });

  dropdowns = mountFormDropdowns(overlay, {
    'modal-day': {
      options: getDayOptions(),
      selected: entry?.day || DAY_ORDER[0],
    },
    'modal-class': {
      ...batchConfig,
      selected: resolveBatchSelected(entry?.className || ''),
      placeholder: 'Select batch or exam track',
    },
    'modal-subject': {
      options: getSubjectOptions(SUBJECTS),
      selected: entry?.subject || SUBJECTS[0],
    },
    'modal-branch': {
      options: getBranchOptions({ includeAll: false }),
      selected: entry ? scheduleBranch(entry) : DEFAULT_BRANCH,
    },
  });
}

function confirmDelete(container, id) {
  showModal({
    title: 'Delete Class',
    body: `<p style="color:var(--text-secondary);text-align:center;padding:8px 0;">Are you sure you want to remove this class from the schedule?</p>`,
    submitText: 'Delete',
    onSubmit: async () => {
      try {
        await deleteScheduleEntry(id);
        showToast('Class removed', 'info');
        closeModal();
        await renderAdminSchedule(container);
      } catch (error) {
        showToast('Error deleting class', 'error');
      }
    }
  });
}
