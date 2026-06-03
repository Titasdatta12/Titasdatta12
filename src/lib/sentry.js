import * as Sentry from '@sentry/browser';

let initialized = false;

/**
 * Client error monitoring. Set VITE_SENTRY_DSN in .env (from Sentry project settings).
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn || initialized) return false;

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_RELEASE || undefined,
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: import.meta.env.PROD ? 1.0 : 0,
  });
  initialized = true;
  return true;
}

export { Sentry };
