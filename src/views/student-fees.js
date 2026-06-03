import { CENTER } from '../config/center.js';
import { DEMO_STUDENTS } from '../config/demo-students.js';
import { studentBranch } from '../config/branches.js';
import { studentDisplayLabel } from '../config/offerings.js';
import { formatInr } from '../data/store.js';
import {
  fetchStudentFeeStatus,
  createRazorpayOrder,
  confirmRazorpayPayment,
  fetchDemoStudents,
} from '../data/payments.js';
import { openRazorpayCheckout } from '../lib/razorpay-checkout.js';
import { paymentErrorMessage } from '../lib/payment-errors.js';
import { getMonthOptions, getYearOptions } from '../lib/dropdown-options.js';
import { mountCustomDropdown } from '../components/custom-dropdown.js';
import { showToast } from '../components/toast.js';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function renderStudentFeesView(container) {
  const now = new Date();
  container.innerHTML = `
    <div class="student-pay-page">
      <div class="page-hero animate-in">
        <h1>💳 Pay fees</h1>
        <p>${CENTER.fullName} — secure online payment</p>
      </div>

      <div class="glass-card student-pay-card animate-in stagger-1">
        <p class="student-pay-hint">Select your name from the list — registered mobile is shown below.</p>
        <div class="form-group">
          <label class="form-label">Student</label>
          <div id="pay-student-pick" class="custom-dropdown-root"></div>
        </div>
        <input type="hidden" id="pay-phone" />
        <p id="pay-phone-label" class="student-pay-meta" hidden></p>
        <div class="form-group">
          <label class="form-label">Fee month</label>
          <div id="pay-month" class="custom-dropdown-root"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Year</label>
          <div id="pay-year" class="custom-dropdown-root"></div>
        </div>
        <button type="button" class="btn btn-primary btn-full" id="pay-check-btn">Check fee & pay</button>
      </div>

      <div id="pay-status-panel" class="glass-card student-pay-status animate-in stagger-2" hidden></div>
    </div>
  `;

  const phoneInput = container.querySelector('#pay-phone');
  const phoneLabel = container.querySelector('#pay-phone-label');
  const statusPanel = container.querySelector('#pay-status-panel');

  let students = [...DEMO_STUDENTS];

  const studentDropdown = mountCustomDropdown(container.querySelector('#pay-student-pick'), {
    options: [{ value: '', label: 'Select student…' }],
    selected: '',
    placeholder: 'Select student…',
    triggerId: 'pay-student-trigger',
    onChange: (value) => {
      const meta = studentDropdown.getMeta();
      const phone = meta?.phone || '';
      phoneInput.value = phone;
      if (phone) {
        phoneLabel.textContent = `Registered mobile: ${phone}`;
        phoneLabel.hidden = false;
      } else {
        phoneLabel.textContent = '';
        phoneLabel.hidden = true;
      }
    },
  });

  const monthDropdown = mountCustomDropdown(container.querySelector('#pay-month'), {
    options: getMonthOptions(),
    selected: String(now.getMonth() + 1),
    triggerId: 'pay-month-trigger',
  });

  const yearDropdown = mountCustomDropdown(container.querySelector('#pay-year'), {
    options: getYearOptions(now.getFullYear()),
    selected: String(now.getFullYear()),
    triggerId: 'pay-year-trigger',
  });

  function fillPicker(list) {
    const options = [
      { value: '', label: 'Select student…' },
      ...list.map((s) => ({
        value: s.id,
        label: `${s.name} · ${studentBranch(s)} · ${studentDisplayLabel(s)} · ${formatInr(s.monthlyFee)}`,
        meta: { phone: s.parentPhone },
      })),
    ];
    studentDropdown.setOptions({ options });
    studentDropdown.setValue('');
    phoneInput.value = '';
    phoneLabel.textContent = '';
    phoneLabel.hidden = true;
  }

  async function loadDemoStudents() {
    try {
      const fromApi = await fetchDemoStudents();
      if (fromApi.length) students = fromApi;
    } catch {
      /* use bundled DEMO_STUDENTS */
    }
    fillPicker(students);
    if (students.length === 0) {
      showToast('No demo students yet. Run: node scripts/seed-demo-students.mjs', 'warning');
    }
  }

  function getForm() {
    return {
      studentId: studentDropdown.getValue(),
      phone: phoneInput.value.trim(),
      month: parseInt(monthDropdown.getValue(), 10),
      year: parseInt(yearDropdown.getValue(), 10),
    };
  }

  async function showStatus() {
    const form = getForm();
    if (!form.studentId || !form.phone) {
      showToast('Select a student first', 'warning');
      return;
    }

    statusPanel.hidden = false;
    statusPanel.innerHTML = `<div class="loading-container"><div class="loading-spinner"></div></div>`;

    try {
      const data = await fetchStudentFeeStatus(
        form.studentId,
        form.phone,
        form.month,
        form.year
      );
      renderStatusPanel(data, form);
    } catch (err) {
      const msg = paymentErrorMessage(
        err,
        'Could not check fee. Run npm run demo:local (API + website).'
      );
      statusPanel.innerHTML = `<p class="empty-state-text">${msg}</p>`;
      showToast(msg, 'error');
    }
  }

  function renderStatusPanel(data, form) {
    const monthLabel = MONTHS[data.month - 1] || data.month;
    const feeText = data.monthlyFee ? formatInr(data.monthlyFee) : '—';

    statusPanel.innerHTML = `
      <h3 class="student-pay-name">${data.name}</h3>
      <p class="student-pay-meta">${data.class} · ${monthLabel} ${data.year}</p>
      <p class="student-pay-amount">Amount: <strong>${feeText}</strong></p>
      <p class="fee-status ${data.paid ? 'paid' : 'unpaid'}" style="margin:12px 0;">
        ${data.paid ? '✓ Paid' : '✕ Unpaid'}
      </p>
      ${
        data.paid
          ? '<p class="student-pay-hint">Fee already recorded for this month.</p>'
          : `<button type="button" class="btn btn-primary btn-full" id="pay-now-btn">Pay Now</button>`
      }
    `;

    if (!data.paid) {
      container.querySelector('#pay-now-btn').addEventListener('click', () => handlePayNow(form));
    }
  }

  async function handlePayNow(form) {
    const btn = container.querySelector('#pay-now-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Opening…';
    }

    try {
      const order = await createRazorpayOrder(
        form.studentId,
        form.phone,
        form.month,
        form.year
      );

      if (!order?.orderId) {
        throw new Error('Could not create Razorpay order. Is npm run dev:api running?');
      }

      const response = await openRazorpayCheckout({
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: order.studentName,
        description: order.description,
        phone: form.phone,
      });

      await confirmRazorpayPayment(response);
      showToast('Payment successful — fee marked as paid ✓', 'success');
      await showStatus();
    } catch (err) {
      if (err.message !== 'Payment cancelled') {
        const msg = paymentErrorMessage(err, 'Payment failed. See message above.');
        showToast(msg, 'error');
        statusPanel.hidden = false;
        statusPanel.innerHTML = `<p class="empty-state-text">${msg}</p>`;
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Pay Now';
      }
    }
  }

  container.querySelector('#pay-check-btn').addEventListener('click', showStatus);
  loadDemoStudents();
}
