import {
  BOARDS,
  CLASS_BATCHES,
  EXAM_TRACKS,
  canonicalBatch,
} from '../config/offerings.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function optionHtml(value, label, selected) {
  const sel = selected && canonicalBatch(selected) === canonicalBatch(value) ? ' selected' : '';
  return `<option value="${escapeHtml(value)}"${sel}>${escapeHtml(label)}</option>`;
}

/** Grouped select: Classes + Exam tracks (schedule, materials, public filters) */
export function renderGroupedBatchOptionsHtml({
  selected = '',
  includeAll = false,
  allLabel = 'All batches',
  includeEmpty = false,
  emptyLabel = 'Select batch',
} = {}) {
  let html = '';
  if (includeAll) {
    html += `<option value="all"${selected === 'all' ? ' selected' : ''}>${escapeHtml(allLabel)}</option>`;
  }
  if (includeEmpty) {
    html += `<option value=""${!selected ? ' selected' : ''}>${escapeHtml(emptyLabel)}</option>`;
  }
  html += `<optgroup label="Classes / Batches">`;
  html += CLASS_BATCHES.map((b) => optionHtml(b, b, selected)).join('');
  html += `</optgroup><optgroup label="Target Exams / Course Tracks">`;
  html += EXAM_TRACKS.map((t) => optionHtml(t, t, selected)).join('');
  html += `</optgroup>`;
  return html;
}

export function renderClassBatchOptionsHtml({
  selected = '',
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select class',
} = {}) {
  let html = '';
  if (includeAll) {
    html += `<option value="all"${selected === 'all' ? ' selected' : ''}>All classes</option>`;
  }
  if (includeEmpty) {
    html += `<option value=""${!selected ? ' selected' : ''}>${escapeHtml(emptyLabel)}</option>`;
  }
  html += CLASS_BATCHES.map((b) => optionHtml(b, b, selected)).join('');
  return html;
}

export function renderExamTrackOptionsHtml({
  selected = '',
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select exam track',
} = {}) {
  let html = '';
  if (includeAll) {
    html += `<option value="all"${selected === 'all' ? ' selected' : ''}>All exams</option>`;
  }
  if (includeEmpty) {
    html += `<option value=""${!selected ? ' selected' : ''}>${escapeHtml(emptyLabel)}</option>`;
  }
  html += EXAM_TRACKS.map((t) => optionHtml(t, t, selected)).join('');
  return html;
}

export function renderBoardOptionsHtml({
  selected = '',
  includeAll = false,
  includeEmpty = false,
  emptyLabel = 'Select board',
} = {}) {
  let html = '';
  if (includeAll) {
    html += `<option value="all"${selected === 'all' ? ' selected' : ''}>All boards</option>`;
  }
  if (includeEmpty) {
    html += `<option value=""${!selected ? ' selected' : ''}>${escapeHtml(emptyLabel)}</option>`;
  }
  html += BOARDS.map((b) => optionHtml(b, b, selected)).join('');
  return html;
}
