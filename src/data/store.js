import { getDb, getFirebaseAuth, initFirebase } from './firebase-config.js';
import { CENTER } from '../config/center.js';
import { DEFAULT_BRANCH, normalizeBranchLocation } from '../config/branches.js';
import {
  collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, where, onSnapshot
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ═══════════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════════

/** Public startup: read-only check so the site loads without admin login. */
export async function initStore() {
  const success = initFirebase();
  if (!success) {
    throw new Error('Failed to initialize Firebase. Check your .env configuration.');
  }

  const db = getDb();
  // Warm Firestore (public read per firestore.rules)
  await getDocs(collection(db, 'schedule'));
}

/** Demo seeding only when an admin is signed in (writes are not public). */
export async function seedDemoDataIfNeeded() {
  if (!isAuthenticated()) return;

  const db = getDb();
  const [scheduleSnap, materialsSnap] = await Promise.all([
    getDocs(collection(db, 'schedule')),
    getDocs(collection(db, 'materials')),
  ]);

  if (scheduleSnap.empty) {
    await seedScheduleAndStudents();
  }
  if (materialsSnap.empty) {
    await seedMaterials();
  }

  await migrateLegacyScheduleIfNeeded();
}

/** Replace old Bright Minds demo schedule still stored in Firestore. */
export async function migrateLegacyScheduleIfNeeded() {
  if (!isAuthenticated()) return;

  const schedule = await getSchedule();
  if (schedule.length === 0) return;

  const isLegacy = schedule.some((e) => {
    const blob = `${e.teacher || ''} ${e.subject || ''} ${e.className || ''}`;
    if (/Sharma|Patel|Gupta|Verma|Kumar|Mathematics|English|Science|Hindi|Computer|Mrs\.|Mr\.|Ms\./i.test(blob)) {
      return true;
    }
    if (/Doubt Clearing|Foundation & Boards/i.test(e.className || '')) {
      return true;
    }
    if (/^Class [1-7]$/i.test((e.className || '').trim())) {
      return true;
    }
    return false;
  });

  if (!isLegacy) return;

  for (const entry of schedule) {
    await deleteScheduleEntry(entry.id);
  }
  await seedScheduleOnly();
}

function getTdPhysicsScheduleSeed() {
  const branches = ['Barasat', 'Dum Dum', 'Madhyamgram'];
  const rows = [
    { day: 'Monday', startTime: '16:00', endTime: '17:30', className: 'NEET', subject: 'Electrostatics', teacher: 'Tanmoy Sir' },
    { day: 'Monday', startTime: '18:00', endTime: '19:30', className: 'JEE (Main & Advanced)', subject: 'Current Electricity', teacher: 'Tanmoy Sir' },
    { day: 'Tuesday', startTime: '16:00', endTime: '17:30', className: 'Class 12', subject: 'Magnetism', teacher: 'Tanmoy Sir' },
    { day: 'Tuesday', startTime: '18:00', endTime: '19:30', className: 'Class 11', subject: 'Mechanics', teacher: 'Tanmoy Sir' },
    { day: 'Wednesday', startTime: '16:00', endTime: '17:30', className: 'NEET', subject: 'Optics', teacher: 'Tanmoy Sir' },
    { day: 'Wednesday', startTime: '18:00', endTime: '19:30', className: 'WBJEE', subject: 'Thermodynamics', teacher: 'Tanmoy Sir' },
    { day: 'Thursday', startTime: '16:00', endTime: '17:30', className: 'Class 11', subject: 'Electrostatics', teacher: 'Tanmoy Sir' },
    { day: 'Thursday', startTime: '18:00', endTime: '19:30', className: 'Boards Only (WBCHSE / CBSE / ICSE / ISC)', subject: 'Modern Physics', teacher: 'Tanmoy Sir' },
    { day: 'Friday', startTime: '16:00', endTime: '17:30', className: 'JEE (Main & Advanced)', subject: 'Rotational Mechanics', teacher: 'Tanmoy Sir' },
    { day: 'Friday', startTime: '18:00', endTime: '19:30', className: 'Class 10 (Foundation)', subject: 'Waves', teacher: 'Tanmoy Sir' },
    { day: 'Saturday', startTime: '09:00', endTime: '10:30', className: 'Class 12', subject: 'Optics', teacher: 'Tanmoy Sir' },
    { day: 'Saturday', startTime: '11:00', endTime: '12:30', className: 'JENPAS (Nursing & Paramedical Entrance)', subject: 'Thermodynamics', teacher: 'Tanmoy Sir' },
  ];
  return rows.map((row, i) => ({
    ...row,
    branch_location: branches[i % branches.length],
  }));
}

async function seedScheduleOnly() {
  const db = getDb();
  for (const entry of getTdPhysicsScheduleSeed()) {
    await addDoc(collection(db, 'schedule'), entry);
  }
}

async function seedMaterials() {
  const db = getDb();
  const sampleMaterials = [
    {
      title: 'Electrostatics — Assignment 1',
      batch: 'NEET',
      type: 'assignment',
      description: 'Chapter-wise numerical practice for NEET aspirants.',
      url: '',
      sortOrder: 1,
    },
    {
      title: 'Current Electricity — Class Notes',
      batch: 'JEE (Main & Advanced)',
      type: 'notes',
      description: 'Board + JEE mixed problem set.',
      url: '',
      sortOrder: 2,
    },
    {
      title: 'WBCHSE Unit Test — Sample Paper',
      batch: 'Boards Only (WBCHSE / CBSE / ICSE / ISC)',
      type: 'test',
      description: 'Model paper for board pattern.',
      url: '',
      sortOrder: 3,
    },
    {
      title: 'Foundation Mechanics — Class 9',
      batch: 'Class 9 (Foundation)',
      type: 'assignment',
      description: 'Basics for younger foundation batches.',
      url: '',
      sortOrder: 4,
    },
  ];
  for (const material of sampleMaterials) {
    await addDoc(collection(db, 'materials'), {
      ...material,
      createdAt: new Date().toISOString(),
    });
  }
}

async function seedScheduleAndStudents() {
  const db = getDb();

  const sampleStudents = [
    { name: 'Aarav Das', class: 'Class 11 · NEET', classBatch: 'Class 11', examTrack: 'NEET', board: 'WBCHSE', parentPhone: '9876543210', monthlyFee: 3000, enrolledDate: '2026-01-15', branch_location: 'Barasat' },
    { name: 'Priya Sen', class: 'Class 12 · NEET', classBatch: 'Class 12', examTrack: 'NEET', board: 'CBSE', parentPhone: '9876543211', monthlyFee: 3000, enrolledDate: '2026-02-01', branch_location: 'Dum Dum' },
    { name: 'Rohan Banerjee', class: 'Class 11 · JEE (Main & Advanced)', classBatch: 'Class 11', examTrack: 'JEE (Main & Advanced)', board: 'WBCHSE', parentPhone: '9876543212', monthlyFee: 3500, enrolledDate: '2026-01-20', branch_location: 'Barasat' },
    { name: 'Ananya Ghosh', class: 'Class 12 · Boards Only (WBCHSE / CBSE / ICSE / ISC)', classBatch: 'Class 12', examTrack: 'Boards Only (WBCHSE / CBSE / ICSE / ISC)', board: 'ICSE / ISC', parentPhone: '9876543213', monthlyFee: 2800, enrolledDate: '2026-03-10', branch_location: 'Dum Dum' },
    { name: 'Vikram Mondal', class: 'Class 10 (Foundation)', classBatch: 'Class 10 (Foundation)', examTrack: '', board: 'WBCHSE', parentPhone: '9876543214', monthlyFee: 2200, enrolledDate: '2026-01-05', branch_location: 'Barasat' },
  ];

  await seedScheduleOnly();

  for (const student of sampleStudents) {
    await addDoc(collection(db, 'students'), student);
  }
}

// ═══════════════════════════════════════════════════════════════════
// SCHEDULE
// ═══════════════════════════════════════════════════════════════════

function sortSchedule(data) {
  return data.sort((a, b) => {
    const dayDiff = DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);
    if (dayDiff !== 0) return dayDiff;
    return (a.startTime || '').localeCompare(b.startTime || '');
  });
}

export async function getSchedule() {
  const db = getDb();
  const snapshot = await getDocs(collection(db, 'schedule'));
  const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  return sortSchedule(data);
}

export function onScheduleChange(callback) {
  const db = getDb();
  return onSnapshot(collection(db, 'schedule'), (snapshot) => {
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(sortSchedule(data));
  });
}

export async function addScheduleEntry(entry) {
  const db = getDb();
  const docRef = await addDoc(collection(db, 'schedule'), entry);
  return docRef.id;
}

export async function updateScheduleEntry(id, data) {
  const db = getDb();
  await updateDoc(doc(db, 'schedule', id), data);
}

export async function deleteScheduleEntry(id) {
  const db = getDb();
  await deleteDoc(doc(db, 'schedule', id));
}

// ═══════════════════════════════════════════════════════════════════
// MATERIALS
// ═══════════════════════════════════════════════════════════════════

function sortMaterials(data) {
  return data.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
}

export async function getMaterials() {
  const db = getDb();
  const snapshot = await getDocs(collection(db, 'materials'));
  const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  return sortMaterials(data);
}

export function onMaterialsChange(callback) {
  const db = getDb();
  return onSnapshot(collection(db, 'materials'), (snapshot) => {
    const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(sortMaterials(data));
  });
}

export async function addMaterial(material) {
  const db = getDb();
  const docRef = await addDoc(collection(db, 'materials'), {
    ...material,
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
}

export async function updateMaterial(id, data) {
  const db = getDb();
  await updateDoc(doc(db, 'materials', id), data);
}

export async function deleteMaterial(id) {
  const db = getDb();
  await deleteDoc(doc(db, 'materials', id));
}

// ═══════════════════════════════════════════════════════════════════
// STUDENTS
// ═══════════════════════════════════════════════════════════════════

export async function getStudents() {
  const db = getDb();
  const snapshot = await getDocs(collection(db, 'students'));
  const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  return data.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

export async function addStudent(student) {
  const db = getDb();
  const docRef = await addDoc(collection(db, 'students'), {
    ...student,
    branch_location: normalizeBranchLocation(student.branch_location),
    monthlyFee: Number(student.monthlyFee) || CENTER.defaultMonthlyFee || 0,
    enrolledDate: student.enrolledDate || new Date().toISOString().split('T')[0],
  });
  return docRef.id;
}

export async function updateStudent(id, data) {
  const db = getDb();
  const payload = { ...data };
  if ('branch_location' in payload) {
    payload.branch_location = normalizeBranchLocation(payload.branch_location);
  }
  await updateDoc(doc(db, 'students', id), payload);
}

export async function deleteStudent(id) {
  const db = getDb();
  const feeSnap = await getDocs(
    query(collection(db, 'fees'), where('studentId', '==', id))
  );
  const deletePromises = feeSnap.docs.map(d => deleteDoc(d.ref));
  await Promise.all(deletePromises);
  await deleteDoc(doc(db, 'students', id));
}

// ═══════════════════════════════════════════════════════════════════
// FEES
// ═══════════════════════════════════════════════════════════════════

export async function getFeeRecords(month, year) {
  const db = getDb();
  const snapshot = await getDocs(
    query(
      collection(db, 'fees'),
      where('month', '==', month),
      where('year', '==', year)
    )
  );
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function setFeePaid(studentId, month, year, paid, options = {}) {
  const db = getDb();
  const snapshot = await getDocs(
    query(
      collection(db, 'fees'),
      where('studentId', '==', studentId),
      where('month', '==', month),
      where('year', '==', year)
    )
  );

  const update = {
    studentId,
    month,
    year,
    paid,
    paidDate: paid ? new Date().toISOString().split('T')[0] : null,
    paymentMethod: paid ? (options.paymentMethod || 'manual') : null,
    updatedAt: new Date().toISOString(),
  };

  if (snapshot.empty) {
    await addDoc(collection(db, 'fees'), update);
  } else {
    await updateDoc(snapshot.docs[0].ref, update);
  }
}

// ═══════════════════════════════════════════════════════════════════
// INQUIRIES (contact form)
// ═══════════════════════════════════════════════════════════════════

export async function submitInquiry({ name, phone, message, batch, classBatch, examTrack, board }) {
  const db = getDb();
  const parts = [classBatch, examTrack, board, batch].filter(Boolean);
  await addDoc(collection(db, 'inquiries'), {
    name: name.trim(),
    phone: phone.trim(),
    message: message.trim(),
    batch: batch || parts.join(' · ') || '',
    classBatch: classBatch || '',
    examTrack: examTrack || '',
    board: board || '',
    createdAt: new Date().toISOString(),
    read: false,
  });
}

export async function getInquiries() {
  const db = getDb();
  const snapshot = await getDocs(collection(db, 'inquiries'));
  const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  return data.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function markInquiryRead(id) {
  const db = getDb();
  await updateDoc(doc(db, 'inquiries', id), { read: true });
}

export async function deleteInquiry(id) {
  const db = getDb();
  await deleteDoc(doc(db, 'inquiries', id));
}

// ═══════════════════════════════════════════════════════════════════
// AUTH (Firebase Authentication)
// ═══════════════════════════════════════════════════════════════════

const ADMIN_EMAIL = CENTER.adminEmail;

export async function loginAdmin(email, password) {
  const auth = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const userEmail = (cred.user.email || '').toLowerCase();
  if (ADMIN_EMAIL && userEmail !== ADMIN_EMAIL) {
    await signOut(auth);
    throw new Error('This account is not authorized for admin access.');
  }
  return cred.user;
}

export async function logout() {
  await signOut(getFirebaseAuth());
}

export function isAuthenticated() {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user) return false;
  if (!ADMIN_EMAIL) return true;
  return (user.email || '').toLowerCase() === ADMIN_EMAIL;
}

export function watchAuth(callback) {
  const auth = getFirebaseAuth();
  return onAuthStateChanged(auth, callback);
}

export function getAdminEmailHint() {
  return ADMIN_EMAIL || 'your admin email';
}

// ═══════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════

export function formatTime(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

export function formatInr(amount) {
  const n = Number(amount);
  if (!n) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export function getSubjectColor(subject) {
  const isLight =
    typeof document !== 'undefined'
    && document.documentElement.getAttribute('data-theme') === 'light';

  const darkColors = {
    electrostatics: { bg: 'rgba(108, 92, 231, 0.15)', text: '#a29bfe' },
    'current electricity': { bg: 'rgba(116, 185, 255, 0.18)', text: '#74b9ff' },
    magnetism: { bg: 'rgba(0, 206, 201, 0.15)', text: '#00cec9' },
    optics: { bg: 'rgba(253, 203, 110, 0.15)', text: '#fdcb6e' },
    thermodynamics: { bg: 'rgba(255, 118, 117, 0.15)', text: '#ff7675' },
    'modern physics': { bg: 'rgba(129, 236, 236, 0.15)', text: '#81ecec' },
    mechanics: { bg: 'rgba(108, 92, 231, 0.15)', text: '#6c5ce7' },
    'rotational mechanics': { bg: 'rgba(85, 239, 196, 0.15)', text: '#55efc4' },
    waves: { bg: 'rgba(162, 155, 254, 0.15)', text: '#a29bfe' },
    physics: { bg: 'rgba(116, 185, 255, 0.18)', text: '#74b9ff' },
  };

  const lightColors = {
    electrostatics: { bg: 'rgba(91, 76, 219, 0.14)', text: '#4338ca' },
    'current electricity': { bg: 'rgba(9, 132, 227, 0.12)', text: '#0369a1' },
    magnetism: { bg: 'rgba(13, 148, 136, 0.12)', text: '#0f766e' },
    optics: { bg: 'rgba(217, 119, 6, 0.12)', text: '#b45309' },
    thermodynamics: { bg: 'rgba(220, 38, 38, 0.1)', text: '#b91c1c' },
    'modern physics': { bg: 'rgba(13, 148, 136, 0.12)', text: '#0d9488' },
    mechanics: { bg: 'rgba(91, 76, 219, 0.14)', text: '#5b21b6' },
    'rotational mechanics': { bg: 'rgba(5, 150, 105, 0.12)', text: '#047857' },
    waves: { bg: 'rgba(91, 76, 219, 0.14)', text: '#5b21b6' },
    physics: { bg: 'rgba(9, 132, 227, 0.12)', text: '#0369a1' },
  };

  const colors = isLight ? lightColors : darkColors;
  const key = (subject || '').toLowerCase();
  return colors[key] || (isLight
    ? { bg: 'rgba(100, 116, 139, 0.12)', text: '#475569' }
    : { bg: 'rgba(139, 149, 176, 0.15)', text: '#8b95b0' });
}

export { DAY_ORDER, CENTER };
