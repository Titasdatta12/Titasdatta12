function escapeAttr(str) {
  return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/** Remove floating admin action button from the page. */
export function clearAdminFab() {
  document.getElementById('admin-fab-root')?.remove();
}

/**
 * Pin admin FAB on document.body so nothing (transform/overflow) blocks clicks or position.
 */
export function mountAdminFab(_adminContainer, { id, title, onClick }) {
  clearAdminFab();

  const root = document.createElement('div');
  root.id = 'admin-fab-root';
  root.className = 'admin-fab-root';

  const safeTitle = escapeAttr(title);
  root.innerHTML = `
    <button type="button" class="fab" id="${id}" title="${safeTitle}" aria-label="${safeTitle}">
      <span class="fab-icon" aria-hidden="true">+</span>
    </button>
  `;

  document.body.appendChild(root);

  const btn = root.querySelector(`#${id}`);
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  });

  return btn;
}
