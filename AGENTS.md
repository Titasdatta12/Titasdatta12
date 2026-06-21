# AGENTS.md

## Cursor Cloud specific instructions

This is a **Vite vanilla-JS** tuition-center web app (TD Physics Classes) backed by **Firebase** (Firestore + Auth) with a small local **Express payments API** for Razorpay. There is no framework (no React/Next) and no test runner — verification is done via the build and a Playwright smoke script.

### Services and how to run them

The update script already runs `npm install` (root) and `npm install --prefix server`. Standard commands live in `package.json` / `server/package.json`; don't duplicate them. Key processes:

| Service | Command | Port | Notes |
|---------|---------|------|-------|
| Frontend (Vite dev) | `npm run dev` | 3000 | Proxies `/api` → `127.0.0.1:8787` (see `vite.config.js`). |
| Payments API (Express) | `npm run dev:api` | 8787 | Talks to Firestore via `firebase-admin`. |
| Both together | `npm run demo:local` | 3000 + 8787 | `concurrently`. |

`npm run build` (Vite) and `node scripts/playwright-ci-smoke.mjs` (against a `npm run preview` server on `:4173`) are the only "checks". The smoke test needs `npm install --no-save @playwright/test && npx playwright install --with-deps chromium` first (Playwright is intentionally not a declared dependency, matching CI in `.github/workflows/playwright-*.yml`).

### Non-obvious gotchas

- **Frontend is gated on Firebase web config.** Without a `.env` containing real `VITE_FIREBASE_*` values, the app renders only a "Setup" guide (this is the expected CI smoke state — `hasSetup: true`). The Firebase web config is public client config (safe in the shipped bundle); the live values can be read from the deployed site `https://coaching-portal-13a10.web.app` if `.env` is missing. `.env` is gitignored, so it does not persist across fresh VMs — recreate it when you need the full UI. Required keys: see `.env.example`.
- **Razorpay test keys in `server/config.js` are rotated/expired**, so `POST /api/razorpay/create-order` returns `Authentication failed`. The rest of the payments flow (`/api/health`, `/api/demo/students`, `/api/student/fee-status`, fee read/write) works fully. Treat live order creation as blocked on valid Razorpay test credentials, not an environment bug.
- **Backend needs Firestore credentials/access.** For local end-to-end testing without prod, run the **Firestore emulator** and point the API at it — no code changes needed:
  - `npx -y firebase-tools emulators:start --only firestore --project demo-td-physics` (Java 21 is preinstalled; the emulator jar downloads on first run).
  - Start the API with `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npm run dev:api` — `firebase-admin` auto-connects to the emulator.
  - The `/api/demo/students` picker only returns students with `demo: true`; seed one into the emulator (collection `students`) to exercise the Pay-fees flow.
  - Alternatively (writes to PROD), place a service account at `server/service-account.json` or run `gcloud auth application-default login`.
- **Avoid writing to production Firestore** during setup/testing (e.g. the public Enquire form writes to the prod `inquiries` collection). Prefer the emulator.
- **Firestore emulator clear endpoint** wipes ALL collections: `curl -X DELETE "http://127.0.0.1:8080/emulator/v1/projects/coaching-portal-13a10/databases/(default)/documents"`.
- Admin area (`/#/admin`) requires Firebase Auth email/password; the allowlisted admin is `CENTER.adminEmail` (`tnmyds.inc@gmail.com`, override via `VITE_ADMIN_EMAIL`). Admin writes hit real Firestore unless the emulator is wired into the web app (it is not, by default).
- Firebase Functions in `functions/` are for deploy only (Cloud Functions); they are not part of the local dev loop.
