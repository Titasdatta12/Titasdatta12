function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

const CHEVRON = `<svg class="filter-dropdown-chevron" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M6 9l6 6 6-6"/></svg>`;

function flattenOptions(options = [], groups = []) {
  const flat = [...options];
  groups.forEach((g) => flat.push(...g.options));
  return flat;
}

function resolveLabel(value, options, groups, placeholder, resolveLabelFn) {
  if (resolveLabelFn) return resolveLabelFn(value, { options, groups, placeholder });
  if (value === '' && placeholder) return placeholder;
  const match = flattenOptions(options, groups).find((o) => o.value === value);
  return match?.label ?? (value || placeholder || 'Select…');
}

function optionButton(opt, selected) {
  const active = opt.value === selected;
  return `<li><button type="button" class="filter-dropdown-option${active ? ' is-selected' : ''}" data-value="${escapeHtml(opt.value)}" role="option" aria-selected="${active}">${escapeHtml(opt.label)}</button></li>`;
}

function buildListHtml(options = [], groups = [], selected = '') {
  let html = options.map((opt) => optionButton(opt, selected)).join('');
  groups.forEach((g) => {
    html += `<li class="filter-dropdown-group-label" aria-hidden="true">${escapeHtml(g.label)}</li>`;
    html += g.options.map((opt) => optionButton(opt, selected)).join('');
  });
  return html;
}

/**
 * Reusable animated custom dropdown (replaces native <select>).
 * @returns {{
 *   getValue: () => string,
 *   setValue: (v: string) => void,
 *   getMeta: () => unknown,
 *   setOptions: (config: { options?: object[], groups?: object[] }) => void,
 *   destroy: () => void,
 * }}
 */
export function mountCustomDropdown(
  root,
  {
    options = [],
    groups = [],
    selected = '',
    placeholder = '',
    onChange,
    triggerId = 'custom-dropdown-trigger',
    inModal = false,
    portal = true,
    resolveLabel: resolveLabelFn,
    compact = false,
  } = {}
) {
  const usePortal = portal !== false;
  let currentOptions = options;
  let currentGroups = groups;
  let currentValue = selected;
  let metaByValue = new Map();
  let isOpen = false;

  function indexMeta(opts = [], grps = []) {
    metaByValue = new Map();
    flattenOptions(opts, grps).forEach((o) => {
      if (o.meta !== undefined) metaByValue.set(o.value, o.meta);
    });
  }

  indexMeta(currentOptions, currentGroups);

  root.innerHTML = `
    <div class="filter-dropdown${inModal ? ' filter-dropdown--in-modal' : ''}${compact ? ' filter-dropdown--compact' : ''}">
      <button type="button" class="filter-dropdown-trigger" aria-haspopup="listbox" aria-expanded="false" id="${escapeHtml(triggerId)}">
        <span class="filter-dropdown-label">${escapeHtml(resolveLabel(currentValue, currentOptions, currentGroups, placeholder, resolveLabelFn))}</span>
        ${CHEVRON}
      </button>
      <div class="filter-dropdown-menu filter-dropdown-menu--closed" role="listbox" aria-labelledby="${escapeHtml(triggerId)}">
        <ul class="filter-dropdown-list custom-scrollbar overscroll-contain">
          ${buildListHtml(currentOptions, currentGroups, currentValue)}
        </ul>
      </div>
    </div>
  `;

  const dropdown = root.querySelector('.filter-dropdown');
  const trigger = root.querySelector('.filter-dropdown-trigger');
  const menu = root.querySelector('.filter-dropdown-menu');
  const labelEl = root.querySelector('.filter-dropdown-label');
  const listEl = root.querySelector('.filter-dropdown-list');
  let menuAnchor = null;

  function attachMenuToPortal() {
    if (!usePortal || menu.parentElement === document.body) return;
    menuAnchor = dropdown;
    menu.classList.add('filter-dropdown-menu--portaled');
    document.body.appendChild(menu);
  }

  function detachMenuFromPortal() {
    if (!usePortal || !menuAnchor) return;
    menu.classList.remove('filter-dropdown-menu--portaled');
    if (menu.parentElement === document.body) {
      menuAnchor.appendChild(menu);
    }
    menuAnchor = null;
  }

  function setMenuOpen(open) {
    isOpen = open;
    menu.classList.toggle('filter-dropdown-menu--open', open);
    menu.classList.toggle('filter-dropdown-menu--closed', !open);
    dropdown.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && usePortal) {
      attachMenuToPortal();
      positionMenu();
      attachRepositionListeners();
    } else if (!open && usePortal) {
      detachRepositionListeners();
      resetMenuPosition();
      detachMenuFromPortal();
    }
  }

  function positionMenu() {
    const rect = trigger.getBoundingClientRect();
    menu.style.position = 'fixed';
    menu.style.top = `${rect.bottom + 4}px`;
    menu.style.left = `${rect.left}px`;
    menu.style.width = `${rect.width}px`;
    menu.style.right = 'auto';
    menu.style.zIndex = '9999';
  }

  function resetMenuPosition() {
    menu.style.position = '';
    menu.style.top = '';
    menu.style.left = '';
    menu.style.width = '';
    menu.style.right = '';
    menu.style.zIndex = '';
  }

  function refreshSelectionUi() {
    labelEl.textContent = resolveLabel(currentValue, currentOptions, currentGroups, placeholder, resolveLabelFn);
    listEl.querySelectorAll('.filter-dropdown-option').forEach((btn) => {
      const active = btn.dataset.value === currentValue;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function bindOptionHandlers() {
    listEl.querySelectorAll('.filter-dropdown-option').forEach((btn) => {
      btn.addEventListener('click', onOptionClick);
    });
  }

  function onOptionClick(e) {
    e.stopPropagation();
    const value = e.currentTarget.dataset.value;
    currentValue = value;
    refreshSelectionUi();
    closeMenu();
    onChange?.(value);
  }

  function setSelected(value) {
    currentValue = value;
    refreshSelectionUi();
  }

  function openMenu() {
    if (isOpen) return;
    setMenuOpen(true);
  }

  function closeMenu() {
    if (!isOpen) return;
    setMenuOpen(false);
  }

  function onDocClick(e) {
    const target = e.target;
    if (root.contains(target) || menu.contains(target)) return;
    closeMenu();
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && isOpen) {
      closeMenu();
      trigger.focus();
    }
  }

  function onReposition() {
    if (isOpen && usePortal) positionMenu();
  }

  function attachRepositionListeners() {
    if (!usePortal) return;
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    trigger.closest('.modal')?.addEventListener('scroll', onReposition, { passive: true });
  }

  function detachRepositionListeners() {
    if (!usePortal) return;
    window.removeEventListener('scroll', onReposition, true);
    window.removeEventListener('resize', onReposition);
    trigger.closest('.modal')?.removeEventListener('scroll', onReposition);
  }

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) closeMenu();
    else openMenu();
  });

  bindOptionHandlers();
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKeydown);

  return {
    getValue: () => currentValue,
    getMeta: () => metaByValue.get(currentValue),
    setValue: (v) => setSelected(v),
    setOptions({ options: nextOptions = [], groups: nextGroups = [] } = {}) {
      currentOptions = nextOptions;
      currentGroups = nextGroups;
      indexMeta(currentOptions, currentGroups);
      const flat = flattenOptions(currentOptions, currentGroups);
      if (!flat.some((o) => o.value === currentValue)) {
        currentValue = flat[0]?.value ?? '';
      }
      listEl.innerHTML = buildListHtml(currentOptions, currentGroups, currentValue);
      bindOptionHandlers();
      refreshSelectionUi();
    },
    destroy: () => {
      if (isOpen) closeMenu();
      detachRepositionListeners();
      detachMenuFromPortal();
      resetMenuPosition();
      if (menu.parentElement === document.body) menu.remove();
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeydown);
      root.innerHTML = '';
    },
  };
}

/** Mount multiple dropdowns inside a container (e.g. modal overlay). */
export function mountFormDropdowns(parent, specs) {
  const instances = {};
  for (const [id, config] of Object.entries(specs)) {
    const mountRoot = parent.querySelector(`#${id}`);
    if (mountRoot) {
      instances[id] = mountCustomDropdown(mountRoot, {
        ...config,
        inModal: config.inModal !== false,
        triggerId: config.triggerId || `${id}-trigger`,
      });
    }
  }
  return instances;
}
