/**
 * One-time: create / reset admin password via Firebase client SDK.
 * Run: node scripts/create-admin-user.mjs
 */
import { readFileSync } from 'fs';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updatePassword,
} from 'firebase/auth';

function loadEnv() {
  const text = readFileSync('.env', 'utf8').replace(/^\uFEFF/, '');
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return env;
}

const env = loadEnv();
const email = env.VITE_ADMIN_EMAIL || 'titasdatta78900@gmail.com';
const password = process.env.ADMIN_PASSWORD || 'TDPhysics@Barasat26';

const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

const auth = getAuth(app);

try {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  console.log('Created user:', cred.user.uid);
} catch (e) {
  if (e.code === 'auth/email-already-in-use') {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    console.log('Signed in with existing password — OK:', cred.user.uid);
  } else if (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password') {
    console.error('User exists but password from import may be wrong.');
    console.error('Delete user in Firebase Console → Authentication, then re-run this script.');
    process.exit(1);
  } else {
    console.error(e.code, e.message);
    process.exit(1);
  }
}
