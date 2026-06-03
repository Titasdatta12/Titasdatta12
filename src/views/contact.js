import { CENTER, telUrl } from '../config/center.js';
import { submitInquiry } from '../data/store.js';
import {
  getBoardOptions,
  getClassBatchOptions,
  getExamTrackOptions,
} from '../lib/dropdown-options.js';
import { mountCustomDropdown } from '../components/custom-dropdown.js';
import { showToast } from '../components/toast.js';

const WHATSAPP_ENQUIRE_URL =
  'https://wa.me/917686823387?text=' +
  encodeURIComponent(
    `Hi ${CENTER.teacher}, I would like to enquire about admission at ${CENTER.fullName}.`
  );

const WHATSAPP_ICON = `<svg class="btn-icon-svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>`;

export function renderContactView(container) {
  const tel = telUrl();

  container.innerHTML = `
    <div class="contact-page">
      <div class="page-hero animate-in">
        <h1>📬 Enquire</h1>
        <p>Admission, batch timing, or fees — message goes straight to ${CENTER.fullName}</p>
      </div>

      <div class="contact-quick glass-card animate-in stagger-1">
        <p>Prefer instant chat?</p>
        <div class="contact-quick-btns">
          <a href="${WHATSAPP_ENQUIRE_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp">${WHATSAPP_ICON} Chat on WhatsApp</a>
          ${tel ? `<a href="${tel}" class="btn btn-ghost btn-sm">Call</a>` : ''}
        </div>
      </div>

      <form class="contact-form glass-card animate-in stagger-2" id="inquiry-form">
        <div class="form-group">
          <label class="form-label">Your name</label>
          <input type="text" class="form-input" id="inq-name" required placeholder="Parent or student name" maxlength="120" />
        </div>
        <div class="form-group">
          <label class="form-label">Phone (WhatsApp)</label>
          <input type="tel" class="form-input" id="inq-phone" required placeholder="10-digit mobile" maxlength="15" />
        </div>
        <div class="form-group">
          <label class="form-label">Class / batch</label>
          <div id="inq-class-batch" class="custom-dropdown-root"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Target exam / course track</label>
          <div id="inq-exam-track" class="custom-dropdown-root"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Board</label>
          <div id="inq-board" class="custom-dropdown-root"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Message</label>
          <textarea class="form-input form-textarea" id="inq-message" required rows="4" placeholder="e.g. Class 11 NEET 2027, preferred timing, branch..."></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-full" id="inq-submit">Send enquiry</button>
      </form>
    </div>
  `;

  const classDropdown = mountCustomDropdown(container.querySelector('#inq-class-batch'), {
    options: getClassBatchOptions({ includeEmpty: true, emptyLabel: 'Select class (optional)' }),
    selected: '',
    placeholder: 'Select class (optional)',
    triggerId: 'inq-class-trigger',
  });

  const examDropdown = mountCustomDropdown(container.querySelector('#inq-exam-track'), {
    options: getExamTrackOptions({ includeEmpty: true, emptyLabel: 'Select exam track (optional)' }),
    selected: '',
    placeholder: 'Select exam track (optional)',
    triggerId: 'inq-exam-trigger',
  });

  const boardDropdown = mountCustomDropdown(container.querySelector('#inq-board'), {
    options: getBoardOptions({ includeEmpty: true, emptyLabel: 'Select board (optional)' }),
    selected: '',
    placeholder: 'Select board (optional)',
    triggerId: 'inq-board-trigger',
  });

  const form = container.querySelector('#inquiry-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#inq-submit');
    const name = container.querySelector('#inq-name').value.trim();
    const phone = container.querySelector('#inq-phone').value.trim().replace(/\D/g, '');
    const classBatch = classDropdown.getValue();
    const examTrack = examDropdown.getValue();
    const board = boardDropdown.getValue();
    const message = container.querySelector('#inq-message').value.trim();

    if (phone.length < 10) {
      showToast('Please enter a valid 10-digit phone number', 'warning');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Sending...';

    try {
      await submitInquiry({ name, phone, message, classBatch, examTrack, board });
      showToast('Enquiry sent! Tanmoy Sir will contact you soon.', 'success');
      form.reset();
      classDropdown.setValue('');
      examDropdown.setValue('');
      boardDropdown.setValue('');
      setTimeout(() => {
        if (confirm('Open WhatsApp to follow up instantly?')) {
          window.open(WHATSAPP_ENQUIRE_URL, '_blank', 'noopener');
        }
      }, 400);
    } catch (err) {
      console.error(err);
      showToast('Could not send enquiry. Try WhatsApp or call.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Send enquiry';
    }
  });
}
