/**
 * TD Physics — classes, exam tracks, and boards (single source of truth).
 */

export const CLASS_BATCHES = [
  'Class 8 (Foundation)',
  'Class 9 (Foundation)',
  'Class 10 (Foundation)',
  'Class 11',
  'Class 12',
];

export const EXAM_TRACKS = [
  'Boards Only (WBCHSE / CBSE / ICSE / ISC)',
  'NEET',
  'JEE (Main & Advanced)',
  'WBJEE',
  'JENPAS (Nursing & Paramedical Entrance)',
];

export const BOARDS = ['WBCHSE', 'CBSE', 'ICSE / ISC'];

/** Schedule slots & study-material tags — grade batches + exam batches */
export const SCHEDULE_BATCHES = [...CLASS_BATCHES, ...EXAM_TRACKS];

/** @deprecated Use SCHEDULE_BATCHES — kept for CENTER.batches alias */
export const ALL_BATCHES = SCHEDULE_BATCHES;

/** Old Firestore / demo values → canonical label */
export const LEGACY_BATCH_ALIASES = {
  JEE: 'JEE (Main & Advanced)',
  'Class 8': 'Class 8 (Foundation)',
  'Class 9': 'Class 9 (Foundation)',
  'Class 10': 'Class 10 (Foundation)',
};

export function canonicalBatch(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  return LEGACY_BATCH_ALIASES[v] || v;
}

export function matchesBatchFilter(storedValue, filterValue) {
  if (!filterValue || filterValue === 'all') return true;
  const stored = canonicalBatch(storedValue);
  const filter = canonicalBatch(filterValue);
  return stored === filter || String(storedValue || '').trim() === filterValue;
}

export function resolveStudentEnrollment(student = {}) {
  const s = student || {};
  const rawClass = String(s.class || '').trim();
  let classBatch = String(s.classBatch || '').trim();
  let examTrack = String(s.examTrack || '').trim();
  const board = String(s.board || '').trim();

  if (!classBatch && CLASS_BATCHES.includes(rawClass)) {
    classBatch = rawClass;
  }
  if (!examTrack && EXAM_TRACKS.includes(rawClass)) {
    examTrack = rawClass;
  }
  if (!examTrack && LEGACY_BATCH_ALIASES[rawClass]) {
    examTrack = LEGACY_BATCH_ALIASES[rawClass];
  }
  if (!examTrack && rawClass === 'NEET') {
    examTrack = 'NEET';
  }

  if (!classBatch && !examTrack && rawClass.includes(' · ')) {
    const [a, b] = rawClass.split(' · ').map((s) => s.trim());
    if (CLASS_BATCHES.includes(a)) classBatch = a;
    if (EXAM_TRACKS.includes(b) || LEGACY_BATCH_ALIASES[b]) {
      examTrack = canonicalBatch(b);
    }
  }

  return { classBatch, examTrack, board };
}

export function buildEnrollmentLabel({ classBatch = '', examTrack = '', board = '' } = {}) {
  const parts = [classBatch, examTrack, board].filter(Boolean);
  return parts.join(' · ');
}

export function studentMatchesEnrollmentFilters(
  student,
  { classBatch = 'all', examTrack = 'all', board = 'all' } = {}
) {
  const e = resolveStudentEnrollment(student);
  if (classBatch !== 'all' && e.classBatch !== classBatch) return false;
  if (examTrack !== 'all' && canonicalBatch(e.examTrack) !== canonicalBatch(examTrack)) {
    return false;
  }
  if (board !== 'all' && e.board !== board) return false;
  return true;
}

export function studentDisplayLabel(student) {
  const label = buildEnrollmentLabel(resolveStudentEnrollment(student));
  return label || student?.class || '—';
}
