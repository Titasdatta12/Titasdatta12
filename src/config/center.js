/**
 * TD PHYSICS CLASSES — Barasat (Tanmoy Sir)
 * Edit here when customizing for this center or future clients.
 */

import { CLASS_BATCHES, EXAM_TRACKS, SCHEDULE_BATCHES } from './offerings.js';

export const CENTER = {
  shortName: 'TD Physics',
  fullName: 'TD PHYSICS CLASSES',
  teacher: 'Tanmoy Sir',
  mentorName: 'Tanmoy Das',
  mentorProfile: '/mentor-profile.png',
  mentorCredentials: 'M.Sc. Physics · RKMVCC Alumni · 20+ years teaching',
  mentorBio:
    'Tanmoy Sir leads TD Physics with a concept-first approach — NCERT depth, rigorous numericals, and mentoring for NEET, JEE, WBJEE, boards, and foundation batches across Barasat, Dum Dum, and Madhyamgram.',
  tagline: 'Physics for NEET, JEE, WBJEE, JENPAS & Boards',
  location: 'Near Pioneer Park, Barasat, Kolkata, West Bengal - 700124',
  locationShort: 'Pioneer Park, Barasat',
  rating: '4.9',
  ratingSource: 'Local parent & student reviews',
  subjectsFocus: 'NEET · JEE · WBJEE · JENPAS · WBCHSE / CBSE / ICSE Boards',

  phone: import.meta.env.VITE_PHONE_NUMBER || '',
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || '',
  youtube: import.meta.env.VITE_YOUTUBE_URL || 'https://www.youtube.com/@tdphysicsclasses',
  email: import.meta.env.VITE_CONTACT_EMAIL || '',
  /** Staff login pre-fill + Firebase admin allowlist (override via VITE_ADMIN_EMAIL in .env) */
  adminEmail: (import.meta.env.VITE_ADMIN_EMAIL || 'tnmyds.inc@gmail.com').trim().toLowerCase(),

  /** @deprecated Prefer CLASS_BATCHES / EXAM_TRACKS from offerings.js */
  batches: SCHEDULE_BATCHES,
  classBatches: CLASS_BATCHES,
  examTracks: EXAM_TRACKS,

  scheduleSubjects: [
    'Electrostatics',
    'Current Electricity',
    'Magnetism',
    'Optics',
    'Thermodynamics',
    'Modern Physics',
    'Mechanics',
    'Waves',
  ],

  defaultMonthlyFee: Number(import.meta.env.VITE_DEFAULT_MONTHLY_FEE) || 0,

  seo: {
    title: 'TD Physics Classes Barasat | Tanmoy Sir — NEET, JEE, Boards',
    description:
      'Official website of TD Physics Classes by Tanmoy Sir near Pioneer Park, Barasat. NEET, JEE & board physics coaching, weekly batch schedule, study materials, and enquiries.',
    keywords:
      'Tanmoy Sir physics Barasat, TD Physics Classes, NEET physics Barasat, JEE physics coaching Barasat, Pioneer Park tuition',
  },
};

export function whatsappUrl(message = '') {
  const num = (CENTER.whatsapp || '').replace(/\D/g, '');
  if (!num) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${num}${text}`;
}

export function telUrl() {
  const num = (CENTER.phone || CENTER.whatsapp || '').replace(/\D/g, '');
  return num ? `tel:+${num.startsWith('91') ? num : `91${num}`}` : null;
}

export function mapsUrl() {
  const q = encodeURIComponent(`TD Physics Classes ${CENTER.locationShort}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}
