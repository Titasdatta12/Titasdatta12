/**
 * Reset admin password using Firebase CLI stored credentials.
 * Run: node scripts/reset-admin-user.mjs
 */
import { readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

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
const projectId = env.VITE_FIREBASE_PROJECT_ID || 'coaching-portal-13a10';
const email = env.VITE_ADMIN_EMAIL || 'titasdatta78900@gmail.com';
const password = process.env.ADMIN_PASSWORD || 'TDPhysics@Barasat26';

const cfgPath = join(homedir(), '.config', 'configstore', 'firebase-tools.json');
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
const refreshToken = cfg?.tokens?.refresh_token;
if (!refreshToken) {
  console.error('No Firebase CLI refresh token. Run: npx firebase-tools@latest login');
  process.exit(1);
}

const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e.apps.googleusercontent.com',
    client_secret: 'j9pVJ8S0X3HoO7Xar56Mpaa0',
  }),
});
const tokenJson = await tokenRes.json();
if (!tokenJson.access_token) {
  console.error('Could not refresh OAuth token. Re-run firebase login.');
  process.exit(1);
}
const accessToken = tokenJson.access_token;

async function deleteByEmail(targetEmail) {
  const lookup = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: [targetEmail] }),
    }
  );
  const lookupJson = await lookup.json();
  const localId = lookupJson?.users?.[0]?.localId;
  if (!localId) return false;

  const del = await fetch(
    `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:delete`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ localId }),
    }
  );
  if (!del.ok) {
    const err = await del.text();
    throw new Error(`Delete failed: ${err}`);
  }
  return true;
}

await deleteByEmail(email);

const create = await fetch(
  `https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts`,
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      emailVerified: true,
      displayName: 'TD Physics Admin',
    }),
  }
);

if (!create.ok) {
  console.error('Create failed:', await create.text());
  process.exit(1);
}

const created = await create.json();
console.log('Admin ready:', created.email, '(uid:', created.localId + ')');
