// ═══════════════════════════════════════════════════════════════════
// TOAST NOTIFICATION COMPONENT
// Auto-dismiss toast with progress bar
// ═══════════════════════════════════════════════════════════════════

const ICONS = {
  success: '✓',
  error: '✕',
  info: 'ℹ',
  warning: '⚠'
};

let container = null;

function ensureContainer() {
  if (container) return container;
  const root = document.getElementById('toast-root');
  container = document.createElement('div');
  container.className = 'toast-container';
  root.appendChild(container);
  return container;
}

export function showToast(message, type = 'success') {
  const cont = ensureContainer();
  const text = message && String(message).trim() ? String(message).trim() : 'Something went wrong';

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${ICONS[type] || ICONS.info}</span>
    <span class="toast-message">${text}</span>
    <div class="toast-progress"></div>
  `;

  cont.appendChild(toast);

  // Trigger slide-in
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  // Auto dismiss after 3s
  const timer = setTimeout(() => {
    dismissToast(toast);
  }, 3000);

  // Click to dismiss early
  toast.addEventListener('click', () => {
    clearTimeout(timer);
    dismissToast(toast);
  });
}

function dismissToast(toast) {
  toast.classList.remove('show');
  setTimeout(() => {
    toast.remove();
  }, 350);
}
