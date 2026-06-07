import * as Sentry from '@sentry/browser';

let initialized = false;

/**
 * Client error monitoring. Set VITE_SENTRY_DSN in .env (from Sentry project settings).
 */
export function initSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn || initialized) return false;

  const isProd = import.meta.env.PROD;

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_RELEASE || undefined,
    tracesSampleRate: isProd ? 0.1 : 1.0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: isProd ? 1.0 : 0,
    integrations: [
      Sentry.replayIntegration({
        maskAllText: true,
        maskAllInputs: true,
        blockAllMedia: true,
      }),
    ],
  });
  initialized = true;
  return true;
}

/** Dev-only: send a test message + exception to Sentry. Call from console: __testSentry() */
export function testSentryInDev() {
  if (!import.meta.env.DEV) {
    console.warn('__testSentry only works in dev (npm run dev)');
    return { ok: false, reason: 'not-dev' };
  }
  const dsn = import.meta.env.VITE_SENTRY_DSN;
  if (!dsn || dsn.includes('PASTE_SENTRY')) {
    console.error('Set VITE_SENTRY_DSN in .env and restart npm run dev');
    return { ok: false, reason: 'missing-dsn' };
  }
  if (!initialized) initSentry();
  Sentry.captureMessage('Tuition app Sentry dev test (message)', 'info');
  Sentry.captureException(new Error('Tuition app Sentry dev test (exception)'));
  console.info('Sentry test sent. Check sentry.io → Issues (may take ~30s).');
  return { ok: true };
}

export { Sentry };
