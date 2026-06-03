/**
 * Assign branch_location to students missing it or re-randomize demo set.
 * Run: node scripts/randomize-branches.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { FIREBASE_PROJECT_ID } from '../server/config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const saPath = path.join(__dirname, '../server/service-account.json');
const BRANCHES = ['Barasat', 'Dum Dum', 'Madhyamgram'];

function initDb() {
  if (!fs.existsSync(saPath)) {
    console.error('Missing server/service-account.json');
    process.exit(1);
  }
  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
  if (!getApps().length) {
    initializeApp({
      credential: cert(sa),
      projectId: sa.project_id || FIREBASE_PROJECT_ID,
    });
  }
  return getFirestore();
}

/** Fisher–Yates shuffle */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function main() {
  const db = initDb();
  const snap = await db.collection('students').get();
  if (snap.empty) {
    console.log('No students found.');
    return;
  }

  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const shuffled = shuffle(docs);
  const counts = { Barasat: 0, 'Dum Dum': 0, Madhyamgram: 0 };

  for (let i = 0; i < docs.length; i++) {
    const s = shuffled[i];
    const branch = BRANCHES[i % BRANCHES.length];
    await db.collection('students').doc(s.id).update({ branch_location: branch });
    counts[branch]++;
    console.log(`📍 ${s.name || s.id} → ${branch}`);
  }

  console.log(
    `\nDone: ${counts.Barasat} Barasat, ${counts['Dum Dum']} Dum Dum, ${counts.Madhyamgram} Madhyamgram (${docs.length} total).`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
