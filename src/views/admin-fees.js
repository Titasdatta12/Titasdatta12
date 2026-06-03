// ═══════════════════════════════════════════════════════════════════
// ADMIN FEE TRACKING
// Monthly fee payment status for all students
// ═══════════════════════════════════════════════════════════════════

import { getStudents, getFeeRecords, setFeePaid, formatInr } from '../data/store.js';
import { BRANCH_LOCATIONS, studentBranch } from '../config/branches.js';
import { studentDisplayLabel } from '../config/offerings.js';
import { getMonthOptions, getYearOptions } from '../lib/dropdown-options.js';
import { mountCustomDropdown } from '../components/custom-dropdown.js';
import { showToast } from '../components/toast.js';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export async function renderAdminFees(container) {
  const now = new Date();
  let selectedMonth = now.getMonth() + 1; // 1-12
  let selectedYear = now.getFullYear();
  let filterStatus = 'all'; // all | paid | unpaid
  let filterBranch = 'all';

  container.innerHTML = `
    <div class="month-picker">
      <div id="fee-month" class="custom-dropdown-root"></div>
      <div id="fee-year" class="custom-dropdown-root" style="min-width:90px;"></div>
    </div>

    <div id="fee-stats"></div>

    <div class="pill-group" id="fee-branch-filter" style="margin-bottom:12px;">
      <button class="pill active" data-branch="all">All Branches</button>
      ${BRANCH_LOCATIONS.map(b => `<button class="pill" data-branch="${b}">${b}</button>`).join('')}
    </div>

    <div class="pill-group" id="fee-filter" style="margin-bottom:16px;">
      <button class="pill active" data-filter="all">All</button>
      <button class="pill" data-filter="paid">✓ Paid</button>
      <button class="pill" data-filter="unpaid">✕ Unpaid</button>
    </div>

    <div id="fee-list">
      <div class="loading-container">
        <div class="loading-spinner"></div>
      </div>
    </div>
  `;

  mountCustomDropdown(container.querySelector('#fee-month'), {
    options: getMonthOptions(),
    selected: String(selectedMonth),
    triggerId: 'fee-month-trigger',
    onChange: (value) => {
      selectedMonth = parseInt(value, 10);
      loadFees();
    },
  });

  mountCustomDropdown(container.querySelector('#fee-year'), {
    options: getYearOptions(selectedYear),
    selected: String(selectedYear),
    triggerId: 'fee-year-trigger',
    onChange: (value) => {
      selectedYear = parseInt(value, 10);
      loadFees();
    },
  });

  const filterGroup = container.querySelector('#fee-filter');
  const branchFilterGroup = container.querySelector('#fee-branch-filter');

  async function loadFees() {
    const statsEl = container.querySelector('#fee-stats');
    const listEl = container.querySelector('#fee-list');

    listEl.innerHTML = `<div class="loading-container"><div class="loading-spinner"></div></div>`;

    try {
      const [students, feeRecords] = await Promise.all([
        getStudents(),
        getFeeRecords(selectedMonth, selectedYear)
      ]);

      // Build fee map: studentId → feeRecord
      const feeMap = {};
      feeRecords.forEach(r => { feeMap[r.studentId] = r; });

      // Merge students with fee status
      const merged = students.map(s => ({
        ...s,
        paid: feeMap[s.id]?.paid || false,
        paidDate: feeMap[s.id]?.paidDate || null
      }));

      const scoped =
        filterBranch === 'all'
          ? merged
          : merged.filter(s => studentBranch(s) === filterBranch);
      const paidCount = scoped.filter(s => s.paid).length;
      const unpaidCount = scoped.length - paidCount;
      const percentage = scoped.length > 0 ? Math.round((paidCount / scoped.length) * 100) : 0;

      // Render stats
      statsEl.innerHTML = `
        <div class="stats-bar">
          <div class="stat-item">
            <div class="stat-value accent">${scoped.length}</div>
            <div class="stat-label">Total</div>
          </div>
          <div class="stat-item">
            <div class="stat-value success">${paidCount}</div>
            <div class="stat-label">Paid</div>
          </div>
          <div class="stat-item">
            <div class="stat-value danger">${unpaidCount}</div>
            <div class="stat-label">Unpaid</div>
          </div>
        </div>
        <div class="progress-bar" style="margin-bottom:20px;">
          <div class="progress-fill" style="width:${percentage}%;"></div>
        </div>
      `;

      // Filter and render
      renderFeeList(listEl, merged, container);
    } catch (error) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <p class="empty-state-text">Failed to load fee data</p>
        </div>
      `;
      showToast('Error loading fees', 'error');
    }
  }

  function renderFeeList(listEl, merged, container) {
    let filtered = merged;
    if (filterBranch !== 'all') {
      filtered = filtered.filter(s => studentBranch(s) === filterBranch);
    }
    if (filterStatus === 'paid') {
      filtered = filtered.filter(s => s.paid);
    } else if (filterStatus === 'unpaid') {
      filtered = filtered.filter(s => !s.paid);
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💰</div>
          <p class="empty-state-text">${filterStatus === 'all' ? 'No students enrolled yet.' : `No ${filterStatus} students for this month.`}</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = filtered.map((student, i) => `
      <div class="fee-row ${student.paid ? 'paid' : 'unpaid'} animate-in stagger-${Math.min(i + 1, 10)}"
           data-student-id="${student.id}">
        <input type="checkbox"
               class="checkbox-custom"
               ${student.paid ? 'checked' : ''}
               data-student-id="${student.id}"
        />
        <div class="fee-student-name">
          ${student.name}
          <span class="badge badge-teal" style="margin-left:6px;">${studentBranch(student)}</span>
          <span class="badge badge-accent" style="margin-left:6px;">${studentDisplayLabel(student)}</span>
          ${student.monthlyFee ? `<span class="fee-amount">${formatInr(student.monthlyFee)}</span>` : ''}
        </div>
        <span class="fee-status ${student.paid ? 'paid' : 'unpaid'}">
          ${student.paid ? '✓ Paid' : '✕ Unpaid'}
        </span>
      </div>
    `).join('');

    // Toggle payment handlers
    listEl.querySelectorAll('.fee-row').forEach(row => {
      row.addEventListener('click', async (e) => {
        // Prevent double-trigger from checkbox
        if (e.target.classList.contains('checkbox-custom')) return;

        const studentId = row.dataset.studentId;
        const student = merged.find(s => s.id === studentId);
        if (!student) return;

        await togglePayment(student, merged, listEl, container);
      });
    });

    listEl.querySelectorAll('.checkbox-custom').forEach(cb => {
      cb.addEventListener('change', async (e) => {
        e.stopPropagation();
        const studentId = cb.dataset.studentId;
        const student = merged.find(s => s.id === studentId);
        if (!student) return;

        await togglePayment(student, merged, listEl, container);
      });
    });

  }

  async function togglePayment(student, merged, listEl, container) {
    const newPaid = !student.paid;
    try {
      await setFeePaid(student.id, selectedMonth, selectedYear, newPaid, {
        paymentMethod: newPaid ? 'cash' : null,
      });
      student.paid = newPaid;
      student.paidDate = newPaid ? new Date().toISOString().split('T')[0] : null;

      showToast(
        newPaid ? `${student.name} marked as paid ✓` : `${student.name} marked as unpaid`,
        newPaid ? 'success' : 'warning'
      );

      await loadFees();
    } catch (error) {
      showToast('Error updating payment', 'error');
    }
  }

  // Month/Year handled via dropdown onChange above

  branchFilterGroup.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    filterBranch = pill.dataset.branch;
    branchFilterGroup.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    loadFees();
  });

  // Filter pill handlers
  filterGroup.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;

    filterStatus = pill.dataset.filter;
    filterGroup.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    loadFees();
  });

  loadFees();
}
