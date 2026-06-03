import { readFileSync } from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, deleteDoc, addDoc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);
const db = getFirestore(app);

const email = env.VITE_ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD || 'TDPhysics@Barasat26';

const schedule = [
  { day: 'Monday', startTime: '16:00', endTime: '17:30', className: 'NEET', subject: 'Electrostatics', teacher: 'Tanmoy Sir' },
  { day: 'Monday', startTime: '18:00', endTime: '19:30', className: 'JEE', subject: 'Current Electricity', teacher: 'Tanmoy Sir' },
  { day: 'Tuesday', startTime: '16:00', endTime: '17:30', className: 'Class 12', subject: 'Magnetism', teacher: 'Tanmoy Sir' },
  { day: 'Tuesday', startTime: '18:00', endTime: '19:30', className: 'Class 11', subject: 'Mechanics', teacher: 'Tanmoy Sir' },
  { day: 'Wednesday', startTime: '16:00', endTime: '17:30', className: 'NEET', subject: 'Optics', teacher: 'Tanmoy Sir' },
  { day: 'Wednesday', startTime: '18:00', endTime: '19:30', className: 'JEE', subject: 'Thermodynamics', teacher: 'Tanmoy Sir' },
  { day: 'Thursday', startTime: '16:00', endTime: '17:30', className: 'Class 11', subject: 'Electrostatics', teacher: 'Tanmoy Sir' },
  { day: 'Thursday', startTime: '18:00', endTime: '19:30', className: 'Class 12', subject: 'Modern Physics', teacher: 'Tanmoy Sir' },
  { day: 'Friday', startTime: '16:00', endTime: '17:30', className: 'JEE', subject: 'Rotational Mechanics', teacher: 'Tanmoy Sir' },
  { day: 'Friday', startTime: '18:00', endTime: '19:30', className: 'NEET', subject: 'Waves', teacher: 'Tanmoy Sir' },
  { day: 'Saturday', startTime: '09:00', endTime: '10:30', className: 'Class 12', subject: 'Optics', teacher: 'Tanmoy Sir' },
  { day: 'Saturday', startTime: '11:00', endTime: '12:30', className: 'Class 11', subject: 'Thermodynamics', teacher: 'Tanmoy Sir' },
];

await signInWithEmailAndPassword(auth, email, password);
const snap = await getDocs(collection(db, 'schedule'));
for (const docSnap of snap.docs) {
  await deleteDoc(docSnap.ref);
}
for (const entry of schedule) {
  await addDoc(collection(db, 'schedule'), entry);
}
console.log(`Schedule updated: removed ${snap.size} old classes, added ${schedule.length} physics sessions.`);
