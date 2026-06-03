import { getInquiries, markInquiryRead, deleteInquiry } from '../data/store.js';
import { showModal, closeModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { whatsappUrl } from '../config/center.js';
import { buildEnrollmentLabel } from '../config/offerings.js';

export async function renderAdminInquiries(container) {
  container.innerHTML = `<div class="loading-container"><div class="loading-spinner"></div></div>`;

  try {
    const list = await getInquiries();
    renderList(container, list);
  } catch {
    container.innerHTML = `<div class="empty-state"><p class="empty-state-text">Failed to load enquiries</p></div>`;
  }
}

function renderList(container, list) {
  const unread = list.filter(i => !i.read).length;

  container.innerHTML = `
    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-value accent">${list.length}</div>
        <div class="stat-label">Total</div>
      </div>
      <div class="stat-item">
        <div class="stat-value danger">${unread}</div>
        <div class="stat-label">New</div>
      </div>
    </div>
    <div id="inquiry-list"></div>
  `;

  const listEl = container.querySelector('#inquiry-list');

  if (list.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p class="empty-state-text">No enquiries yet.</p></div>`;
    return;
  }

  listEl.innerHTML = list.map((inq, i) => {
    const date = inq.createdAt
      ? new Date(inq.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : '';
    const wa = whatsappUrl(`Hi, I'm replying to your enquiry on TD Physics website.`);
    const interest = buildEnrollmentLabel({
      classBatch: inq.classBatch,
      examTrack: inq.examTrack,
      board: inq.board,
    }) || inq.batch;
    return `
      <div class="inquiry-card glass-card ${inq.read ? '' : 'inquiry-unread'} animate-in stagger-${Math.min(i + 1, 10)}">
        <div class="inquiry-head">
          <strong>${inq.name}</strong>
          ${!inq.read ? '<span class="badge badge-accent">New</span>' : ''}
        </div>
        <p class="inquiry-meta">📱 ${inq.phone}${interest ? ` · ${interest}` : ''}</p>
        <p class="inquiry-message">${inq.message}</p>
        <small class="inquiry-date">${date}</small>
        <div class="inquiry-actions">
          <a href="https://wa.me/91${inq.phone.replace(/\D/g, '').slice(-10)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">WhatsApp</a>
          <button class="btn btn-secondary btn-sm" data-mark="${inq.id}" ${inq.read ? 'disabled' : ''}>Mark read</button>
          <button class="btn-icon danger" data-del="${inq.id}" title="Delete">🗑️</button>
        </div>
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('[data-mark]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await markInquiryRead(btn.dataset.mark);
        showToast('Marked as read', 'success');
        await renderAdminInquiries(container);
      } catch {
        showToast('Error updating', 'error');
      }
    });
  });

  listEl.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => {
      showModal({
        title: 'Delete enquiry',
        body: '<p style="text-align:center;color:var(--text-secondary);">Remove this enquiry?</p>',
        submitText: 'Delete',
        onSubmit: async () => {
          await deleteInquiry(btn.dataset.del);
          closeModal();
          await renderAdminInquiries(container);
        },
      });
    });
  });
}
