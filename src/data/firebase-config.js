import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let app = null;
let db = null;
let auth = null;

export function isFirebaseConfigured() {
  const key = firebaseConfig.apiKey || '';
  const project = firebaseConfig.projectId || '';
  if (!key || !project) return false;
  if (key.includes('your-') || project.includes('your-')) return false;
  if (key === 'undefined' || project === 'undefined') return false;
  return true;
}

export function initFirebase() {
  if (db && auth) return true;
  if (!isFirebaseConfigured()) return false;
  try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    return true;
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    return false;
  }
}

export function getDb() {
  if (!db) throw new Error('Firebase not initialized. Call initFirebase() first.');
  return db;
}

export function getFirebaseAuth() {
  if (!auth) throw new Error('Firebase not initialized. Call initFirebase() first.');
  return auth;
}

export function getFirebaseApp() {
  if (!app) throw new Error('Firebase not initialized. Call initFirebase() first.');
  return app;
}
