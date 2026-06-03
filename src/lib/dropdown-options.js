import { DAY_ORDER } from '../data/store.js';
import { BRANCH_LOCATIONS } from '../config/branches.js';
import {
  BOARDS,
  CLASS_BATCHES,
  EXAM_TRACKS,
  canonicalBatch,
} from '../config/offerings.js';

function mapValues(items) {
  return items.map((item) => (typeof item === 'string' ? { value: item, label: item } : item));
}

function withAll(options, allLabel = 'All') {
  return [{ value: 'all', label: allLabel }, ...options];
}

function withEmpty(options, emptyLabel = 'Select…') {
  return [{ value: '', label: emptyLabel }, ...options];
}

/** Grouped batch filter (Materials, Schedule, admin modals) */
export function getGroupedBatchDropdownConfig({
  includeAll = false,
  includeEmpty = false,
  allLabel = 'All batches',
  emptyLabel = 'Select batch or exam track',
} = {}) {
  const options = [];
  if (includeAll) options.push({ value: 'all', label: allLabel });
  if (includeEmpty) options.push({ value: '', label: emptyLabel });

  return {
    options,
    groups: [
      {
        label: 'Classes / Batches',
        options: mapValues(CLASS_BATCHES),
      },
      {
        label: 'Target Exams / Course Tracks',
        options: mapValues(EXAM_TRACKS),
      },
    ],
  };
}

/** Flat batch filter toolbar (Schedule + Materials) */
export function getBatchFilterDropdownConfig() {
  return getGroupedBatchDropdownConfig({ includeAll: true, allLabel: 'All batches' });
}

export function getClassBatchOptions({
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select class',
} = {}) {
  let options = mapValues(CLASS_BATCHES);
  if (includeAll) options = withAll(options, 'All classes');
  if (includeEmpty) options = withEmpty(options, emptyLabel);
  return options;
}

export function getExamTrackOptions({
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select exam track',
} = {}) {
  let options = mapValues(EXAM_TRACKS);
  if (includeAll) options = withAll(options, 'All exams');
  if (includeEmpty) options = withEmpty(options, emptyLabel);
  return options;
}

export function getBoardOptions({
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select board',
} = {}) {
  let options = mapValues(BOARDS);
  if (includeAll) options = withAll(options, 'All boards');
  if (includeEmpty) options = withEmpty(options, emptyLabel);
  return options;
}

export function getBranchOptions({ includeAll = true, allLabel = 'All Branches' } = {}) {
  const options = mapValues(BRANCH_LOCATIONS);
  return includeAll ? withAll(options, allLabel) : options;
}

export function getMonthOptions() {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return months.map((label, i) => ({ value: String(i + 1), label }));
}

export function getYearOptions(centerYear = new Date().getFullYear()) {
  return [centerYear - 1, centerYear, centerYear + 1].map((y) => ({
    value: String(y),
    label: String(y),
  }));
}

export function getDayOptions() {
  return mapValues(DAY_ORDER);
}

export function getSubjectOptions(subjects) {
  return mapValues(subjects);
}

export function getMaterialTypeOptions(types) {
  return types.map((t) => ({ value: t.value, label: t.label }));
}

/** Resolve selected value against canonical batch names */
export function resolveBatchSelected(selected = '') {
  if (!selected || selected === 'all') return selected;
  const canon = canonicalBatch(selected);
  if (CLASS_BATCHES.includes(canon) || EXAM_TRACKS.includes(canon)) return canon;
  return selected;
}
