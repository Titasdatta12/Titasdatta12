import { CENTER, whatsappUrl } from '../config/center.js';
import { submitInquiry } from '../data/store.js';
import { getClassBatchOptions, getExamTrackOptions } from '../lib/dropdown-options.js';
import { mountFormDropdowns } from '../components/custom-dropdown.js';
import { showModal, closeModal } from './modal.js';
import { showToast } from './toast.js';

const DEMO_MESSAGE = 'I would like to book a free demo class. Please share available slots.';

export function openDemoBookingModal() {
  const wa = whatsappUrl(
    `Hi ${CENTER.teacher}, ${DEMO_MESSAGE}`
  );

  const body = `
    <p class="student-pay-hint" style="margin-bottom:16px;">
      Fill in your details — ${CENTER.teacher} will confirm your demo slot.
    </p>
    <div class="form-group">
      <label class="form-label">Your name</label>
      <input type="text" class="form-input" id="demo-name" placeholder="Parent or student name" maxlength="120" />
    </div>
    <div class="form-group">
      <label class="form-label">Phone (WhatsApp)</label>
      <input type="tel" class="form-input" id="demo-phone" placeholder="10-digit mobile" maxlength="15" />
    </div>
    <div class="form-group">
      <label class="form-label">Class / batch</label>
      <div id="demo-class-batch" class="custom-dropdown-root"></div>
    </div>
    <div class="form-group">
      <label class="form-label">Target exam / course track</label>
      <div id="demo-exam-track" class="custom-dropdown-root"></div>
    </div>
    ${
      wa
        ? `<p class="student-pay-hint" style="margin-top:8px;">Prefer chat? <a href="${wa}" target="_blank" rel="noopener">Message on WhatsApp</a></p>`
        : ''
    }
  `;

  let dropdowns;

  const overlay = showModal({
    title: 'Book a Free Demo Class',
    body,
    submitText: 'Request demo',
    onSubmit: async (modal) => {
      const name = modal.querySelector('#demo-name').value.trim();
      const phone = modal.querySelector('#demo-phone').value.trim().replace(/\D/g, '');
      const classBatch = dropdowns['demo-class-batch'].getValue();
      const examTrack = dropdowns['demo-exam-track'].getValue();

      if (!name) {
        showToast('Please enter your name', 'warning');
        return;
      }
      if (phone.length < 10) {
        showToast('Please enter a valid 10-digit phone number', 'warning');
        return;
      }

      const interest = [classBatch, examTrack].filter(Boolean).join(' · ');
      const message = interest
        ? `${DEMO_MESSAGE} — Interested in: ${interest}.`
        : DEMO_MESSAGE;

      try {
        await submitInquiry({ name, phone, message, classBatch, examTrack, batch: interest });
        closeModal();
        showToast('Demo request sent! We will contact you soon.', 'success');
        if (wa && confirm('Open WhatsApp to confirm your demo slot faster?')) {
          window.open(wa, '_blank', 'noopener');
        }
      } catch {
        showToast('Could not send request. Try WhatsApp instead.', 'error');
      }
    },
  });

  dropdowns = mountFormDropdowns(overlay, {
    'demo-class-batch': {
      options: getClassBatchOptions({ includeEmpty: true, emptyLabel: 'Select class (optional)' }),
      selected: '',
      placeholder: 'Select class (optional)',
    },
    'demo-exam-track': {
      options: getExamTrackOptions({ includeEmpty: true, emptyLabel: 'Select program (optional)' }),
      selected: '',
      placeholder: 'Select program (optional)',
    },
  });
}
