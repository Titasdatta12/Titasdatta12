import { mountCustomDropdown } from './custom-dropdown.js';
import { getBatchFilterDropdownConfig } from '../lib/dropdown-options.js';

/**
 * Custom animated batch filter dropdown (no native <select>).
 * @returns {{ getValue: () => string, setValue: (v: string) => void, destroy: () => void }}
 */
export function mountBatchFilterDropdown(root, { selected = 'all', onChange, triggerId = 'batch-dropdown-trigger' } = {}) {
  const { options, groups } = getBatchFilterDropdownConfig();

  return mountCustomDropdown(root, {
    options,
    groups,
    selected,
    placeholder: 'All batches',
    onChange,
    triggerId,
    resolveLabel: (value) => (value === 'all' ? 'All batches' : value),
  });
}
