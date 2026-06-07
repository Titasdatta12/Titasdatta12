# Sentry — tuition app

Code is wired (`src/lib/sentry.js`). Plugin MCP works for triage in Cursor.

## One-time

1. [sentry.io](https://sentry.io) → your project → **Settings → Client Keys (DSN)**
2. In `tuition-app/.env` (not committed):

```env
VITE_SENTRY_DSN=https://xxxx@xxxx.ingest.sentry.io/xxxx
VITE_APP_RELEASE=coaching-center@1.0.0
```

3. `npm run build` && deploy — errors appear in Sentry dashboard.

## Session Replay

**On in production** when an error occurs (`replaysOnErrorSampleRate: 1.0`). Not every visit. Text/inputs masked. Dev: off.

## Optional: GitHub secret for CI

Only if you add real Firebase + Sentry to Actions later — use repo **Settings → Secrets**.

## Cursor cloud automation

After prod traffic: create **Investigate Sentry issues** at [cursor.com/automations](https://cursor.com/automations).
