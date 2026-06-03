// ═══════════════════════════════════════════════════════════════════
// ADMIN STUDENT MANAGEMENT
// Add, edit, delete, search students
// ═══════════════════════════════════════════════════════════════════

import { getStudents, addStudent, updateStudent, deleteStudent, formatInr } from '../data/store.js';
import { CENTER } from '../config/center.js';
import { DEFAULT_BRANCH, studentBranch } from '../config/branches.js';
import {
  buildEnrollmentLabel,
  resolveStudentEnrollment,
  studentDisplayLabel,
  studentMatchesEnrollmentFilters,
} from '../config/offerings.js';
import {
  getBoardOptions,
  getBranchOptions,
  getClassBatchOptions,
  getExamTrackOptions,
} from '../lib/dropdown-options.js';
import { mountCustomDropdown, mountFormDropdowns } from '../components/custom-dropdown.js';
import { mountAdminFab } from '../lib/admin-fab.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';

export async function renderAdminStudents(container) {
  container.innerHTML = `
    <div class="loading-container">
      <div class="loading-spinner"></div>
    </div>
  `;

  try {
    const students = await getStudents();
    renderStudentList(container, students);
  } catch (error) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠️</div>
        <p class="empty-state-text">Failed to load students</p>
      </div>
    `;
    showToast('Error loading students', 'error');
  }
}

function renderStudentList(container, students) {
  const enrollmentSet = new Set(students.map((s) => studentDisplayLabel(s)));

  let html = `
    <div class="filter-bar filter-bar-enrollment">
      <input type="text" class="search-input" id="student-search" placeholder="🔍 Search students..." />
      <div id="student-branch-filter" class="custom-dropdown-root filter-dropdown-root"></div>
      <div id="student-class-filter" class="custom-dropdown-root filter-dropdown-root"></div>
      <div id="student-exam-filter" class="custom-dropdown-root filter-dropdown-root"></div>
      <div id="student-board-filter" class="custom-dropdown-root filter-dropdown-root"></div>
    </div>

    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-value accent">${students.length}</div>
        <div class="stat-label">Total Students</div>
      </div>
      <div class="stat-item">
        <div class="stat-value" style="color:var(--teal);">${enrollmentSet.size}</div>
        <div class="stat-label">Programs</div>
      </div>
    </div>

    <div id="student-list" class="admin-list-with-fab"></div>
  `;

  container.innerHTML = html;

  const listEl = container.querySelector('#student-list');
  const searchInput = container.querySelector('#student-search');

  const branchFilter = mountCustomDropdown(container.querySelector('#student-branch-filter'), {
    options: getBranchOptions(),
    selected: 'all',
    triggerId: 'student-branch-filter-trigger',
    compact: true,
    onChange: () => filterAndRender(),
  });

  const classFilter = mountCustomDropdown(container.querySelector('#student-class-filter'), {
    options: getClassBatchOptions({ includeAll: true }),
    selected: 'all',
    triggerId: 'student-class-filter-trigger',
    compact: true,
    onChange: () => filterAndRender(),
  });

  const examFilter = mountCustomDropdown(container.querySelector('#student-exam-filter'), {
    options: getExamTrackOptions({ includeAll: true }),
    selected: 'all',
    triggerId: 'student-exam-filter-trigger',
    compact: true,
    onChange: () => filterAndRender(),
  });

  const boardFilter = mountCustomDropdown(container.querySelector('#student-board-filter'), {
    options: getBoardOptions({ includeAll: true }),
    selected: 'all',
    triggerId: 'student-board-filter-trigger',
    compact: true,
    onChange: () => filterAndRender(),
  });

  function filterAndRender() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const branchValue = branchFilter.getValue();

    let filtered = students.filter((s) =>
      studentMatchesEnrollmentFilters(s, {
        classBatch: classFilter.getValue(),
        examTrack: examFilter.getValue(),
        board: boardFilter.getValue(),
      })
    );

    if (branchValue !== 'all') {
      filtered = filtered.filter(s => studentBranch(s) === branchValue);
    }

    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(searchTerm) ||
        s.parentPhone.includes(searchTerm) ||
        studentDisplayLabel(s).toLowerCase().includes(searchTerm)
      );
    }

    renderCards(listEl, filtered, students, container);
  }

  searchInput.addEventListener('input', filterAndRender);

  filterAndRender();

  mountAdminFab(container.closest('.admin-container'), {
    id: 'add-student-btn',
    title: 'Add Student',
    onClick: () => {
      const tab = document.getElementById('tab-content');
      try {
        showStudentForm(tab || container, null);
      } catch (err) {
        console.error(err);
        showToast('Could not open add student form', 'error');
      }
    },
  });
}

function renderCards(listEl, filtered, allStudents, container) {
  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">👥</div>
        <p class="empty-state-text">No students found.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map((student, i) => {
    const enrollment = resolveStudentEnrollment(student);
    const label = studentDisplayLabel(student);
    return `
    <div class="student-card animate-in stagger-${Math.min(i + 1, 10)}">
      <div class="student-info">
        <div class="student-name">${student.name}</div>
        <div class="student-meta">
          <span class="badge badge-teal">${studentBranch(student)}</span>
          <span class="badge badge-accent">${label}</span>
          ${enrollment.board ? `<span class="badge badge-teal">${enrollment.board}</span>` : ''}
          <span>📱 ${student.parentPhone}</span>
          <span>💰 ${formatInr(student.monthlyFee)}</span>
          <span>📅 ${formatDate(student.enrolledDate)}</span>
        </div>
      </div>
      <div class="student-actions">
        <button class="btn-icon" data-action="edit" data-id="${student.id}" title="Edit">✏️</button>
        <button class="btn-icon danger" data-action="delete" data-id="${student.id}" title="Delete">🗑️</button>
      </div>
    </div>
  `;
  }).join('');

  // Edit handlers
  listEl.querySelectorAll('[data-action="edit"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const student = allStudents.find(s => s.id === btn.dataset.id);
      if (student) showStudentForm(container, student);
    });
  });

  // Delete handlers
  listEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const student = allStudents.find(s => s.id === btn.dataset.id);
      if (student) confirmDeleteStudent(container, student);
    });
  });
}

function showStudentForm(container, student) {
  const isEdit = !!student;
  const title = isEdit ? 'Edit Student' : 'Add New Student';
  const enrollment = resolveStudentEnrollment(student || {});

  const body = `
    <div class="form-group">
      <label class="form-label">Student Name</label>
      <input type="text" class="form-input" id="modal-name" value="${student?.name || ''}" placeholder="e.g., Aarav Patel" />
    </div>
    <div class="form-group">
      <label class="form-label">Branch</label>
      <div id="modal-branch" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Class / batch</label>
      <div id="modal-class-batch" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Target exam / course track</label>
      <div id="modal-exam-track" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Board</label>
      <div id="modal-board" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Parent's Phone</label>
      <input type="tel" class="form-input" id="modal-phone" value="${student?.parentPhone || ''}" placeholder="e.g., 9876543210" />
    </div>
    <div class="form-group">
      <label class="form-label">Monthly fee (₹)</label>
      <input type="number" class="form-input" id="modal-fee" value="${student?.monthlyFee ?? CENTER.defaultMonthlyFee ?? ''}" placeholder="e.g., 3000" min="0" step="100" />
    </div>
  `;

  let dropdowns;

  const overlay = showModal({
    title,
    body,
    submitText: isEdit ? 'Save Changes' : 'Add Student',
    onSubmit: async (modal) => {
      const classBatch = dropdowns['modal-class-batch'].getValue();
      const examTrack = dropdowns['modal-exam-track'].getValue();
      const board = dropdowns['modal-board'].getValue();
      const data = {
        name: modal.querySelector('#modal-name').value.trim(),
        branch_location: dropdowns['modal-branch'].getValue(),
        classBatch,
        examTrack,
        board,
        class: buildEnrollmentLabel({ classBatch, examTrack, board }),
        parentPhone: modal.querySelector('#modal-phone').value.trim(),
        monthlyFee: Number(modal.querySelector('#modal-fee').value) || 0,
      };

      if (!data.name) {
        showToast('Please enter student name', 'warning');
        return;
      }

      if (!data.classBatch && !data.examTrack) {
        showToast('Select at least a class or an exam track', 'warning');
        return;
      }

      if (!data.parentPhone) {
        showToast('Please enter parent phone number', 'warning');
        return;
      }

      try {
        if (isEdit) {
          await updateStudent(student.id, data);
          showToast('Student updated!', 'success');
        } else {
          await addStudent(data);
          showToast('Student added!', 'success');
        }
        closeModal();
        await renderAdminStudents(container);
      } catch (error) {
        showToast('Error saving student', 'error');
      }
    }
  });

  dropdowns = mountFormDropdowns(overlay, {
    'modal-branch': {
      options: getBranchOptions({ includeAll: false }),
      selected: student ? studentBranch(student) : DEFAULT_BRANCH,
    },
    'modal-class-batch': {
      options: getClassBatchOptions({ includeEmpty: true, emptyLabel: 'Select class (optional)' }),
      selected: enrollment.classBatch || '',
      placeholder: 'Select class (optional)',
    },
    'modal-exam-track': {
      options: getExamTrackOptions({ includeEmpty: true, emptyLabel: 'Select exam track (optional)' }),
      selected: enrollment.examTrack || '',
      placeholder: 'Select exam track (optional)',
    },
    'modal-board': {
      options: getBoardOptions({ includeEmpty: true, emptyLabel: 'Select board (optional)' }),
      selected: enrollment.board || '',
      placeholder: 'Select board (optional)',
    },
  });
}

function confirmDeleteStudent(container, student) {
  showModal({
    title: 'Delete Student',
    body: `
      <p style="color:var(--text-secondary);text-align:center;padding:8px 0;">
        Remove <strong style="color:var(--text-primary);">${student.name}</strong> from the coaching center?
        <br><small style="color:var(--text-muted);">This will also delete their fee records.</small>
      </p>
    `,
    submitText: 'Delete',
    onSubmit: async () => {
      try {
        await deleteStudent(student.id);
        showToast(`${student.name} removed`, 'info');
        closeModal();
        await renderAdminStudents(container);
      } catch (error) {
        showToast('Error deleting student', 'error');
      }
    }
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}
