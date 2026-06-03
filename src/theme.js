const STORAGE_KEY = 'td-physics-theme';

const THEME_COLORS = {
  dark: '#0a0e1a',
  light: '#f5f7fa',
};

/** @returns {'dark' | 'light'} */
export function getTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

/** @param {'dark' | 'light'} theme */
export function applyTheme(theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* private browsing */
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[theme]);

  syncThemeToggleButtons(theme);
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

export function toggleTheme() {
  applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getTheme());
}

const SUN_ICON = `<svg class="theme-toggle-icon theme-toggle-sun" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="4.25" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2.5v2.5"/><path d="M12 19v2.5"/><path d="M4.5 4.5l1.8 1.8"/><path d="M17.7 17.7l1.8 1.8"/><path d="M2.5 12h2.5"/><path d="M19 12h2.5"/><path d="M4.5 19.5l1.8-1.8"/><path d="M17.7 6.3l1.8-1.8"/></g></svg>`;

const MOON_ICON = `<svg class="theme-toggle-icon theme-toggle-moon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path fill="currentColor" d="M12.4 3.2a8.2 8.2 0 1 0 8.6 12.3A8.8 8.8 0 0 1 12.4 3.2z"/></svg>`;

/** @param {HTMLElement} btn */
export function bindThemeToggle(btn) {
  if (!btn || btn.dataset.themeBound === '1') return;
  btn.dataset.themeBound = '1';
  btn.innerHTML = `${SUN_ICON}${MOON_ICON}`;
  btn.addEventListener('click', () => toggleTheme());
  syncThemeToggleButtons(getTheme());
}

/** @param {'dark' | 'light'} theme */
function syncThemeToggleButtons(theme) {
  document.querySelectorAll('.theme-toggle').forEach((btn) => {
    const isLight = theme === 'light';
    btn.setAttribute('aria-pressed', String(isLight));
    btn.setAttribute(
      'aria-label',
      isLight ? 'Switch to dark mode' : 'Switch to light mode'
    );
    btn.title = isLight ? 'Dark mode' : 'Light mode';
  });
}
