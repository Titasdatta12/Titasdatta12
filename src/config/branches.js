/** Simple branch tag — filter only, no RBAC */
export const BRANCH_LOCATIONS = ['Barasat', 'Dum Dum', 'Madhyamgram'];

export const DEFAULT_BRANCH = 'Barasat';

export function normalizeBranchLocation(value) {
  const v = String(value || '').trim();
  return BRANCH_LOCATIONS.includes(v) ? v : DEFAULT_BRANCH;
}

export function studentBranch(student) {
  return normalizeBranchLocation(student?.branch_location);
}

export function scheduleBranch(entry) {
  return normalizeBranchLocation(entry?.branch_location);
}

/** Full address per branch (schedule footer) */
export const BRANCH_AREA_SHORT = {
  Barasat: 'Beside Lichutala Lane, Pukur, Barasat, West Bengal 700124',
  'Dum Dum': '136, 1A, J N Tewari Rd, Gora Bazar, Rajbari, Dum Dum, Kolkata 700028',
  Madhyamgram: 'Shri Nagar, Netaji Nagar, Madhyamgram, Kolkata 700129',
};
