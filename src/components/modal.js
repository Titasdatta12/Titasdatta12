// ═══════════════════════════════════════════════════════════════════
// MODAL COMPONENT
// Reusable slide-up modal with glassmorphism
// ═══════════════════════════════════════════════════════════════════

let activeModal = null;

export function showModal({ title, body, onSubmit, submitText = 'Save', onClose, footerClose = false }) {
  // Close existing modal
  if (activeModal) closeModal();

  const root = document.getElementById('modal-root');

  // Create overlay
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-handle"></div>
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close" aria-label="Close">✕</button>
      </div>
      <div class="modal-body"></div>
      ${
        onSubmit
          ? `
        <div class="modal-footer">
          <button class="btn btn-ghost btn-sm modal-cancel">Cancel</button>
          <button class="btn btn-primary btn-sm modal-submit">${submitText}</button>
        </div>
      `
          : footerClose
            ? `
        <div class="modal-footer modal-footer-single">
          <button type="button" class="btn btn-ghost btn-sm modal-close-text">Close</button>
        </div>
      `
            : ''
      }
    </div>
  `;

  // Insert body content
  const modalBody = overlay.querySelector('.modal-body');
  if (typeof body === 'string') {
    modalBody.innerHTML = body;
  } else if (body instanceof HTMLElement) {
    modalBody.appendChild(body);
  }

  // Prevent body scroll
  document.body.style.overflow = 'hidden';

  // Event handlers
  const close = () => {
    closeModal();
    if (onClose) onClose();
  };

  overlay.querySelector('.modal-close').addEventListener('click', close);

  const cancelBtn = overlay.querySelector('.modal-cancel');
  if (cancelBtn) cancelBtn.addEventListener('click', close);

  overlay.querySelector('.modal-close-text')?.addEventListener('click', close);

  // Close on overlay click (not modal itself)
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  // Submit handler
  if (onSubmit) {
    const submitBtn = overlay.querySelector('.modal-submit');
    submitBtn.addEventListener('click', () => {
      onSubmit(overlay);
    });

    // Enter key submits form
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        onSubmit(overlay);
      }
    });
  }

  // Escape key closes
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      close();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  root.appendChild(overlay);
  activeModal = { overlay, escHandler };

  // Trigger animation
  requestAnimationFrame(() => {
    overlay.classList.add('show');
  });

  // Focus first input
  setTimeout(() => {
    const firstInput = overlay.querySelector('input, textarea, .filter-dropdown-trigger');
    if (firstInput) firstInput.focus();
  }, 100);

  return overlay;
}

export function closeModal() {
  if (!activeModal) return;

  const { overlay, escHandler } = activeModal;
  overlay.classList.remove('show');
  document.removeEventListener('keydown', escHandler);
  document.body.style.overflow = '';

  setTimeout(() => {
    overlay.remove();
    activeModal = null;
  }, 300);
}
