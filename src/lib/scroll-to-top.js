/** Snap to top when the hash route changes (skip theme-only re-renders). */
let lastRouteHash = null;

export function scrollToTopOnRouteChange() {
  const hash = window.location.hash || '#/';
  if (hash === lastRouteHash) return;
  lastRouteHash = hash;

  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch {
    window.scrollTo(0, 0);
  }
}
