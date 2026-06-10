import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';

function loadSentryBuildEnv() {
  const filePath = path.join(process.cwd(), '.env.sentry-build-plugin');
  if (!fs.existsSync(filePath)) return {};

  return Object.fromEntries(
    fs
      .readFileSync(filePath, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
      })
  );
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...loadSentryBuildEnv() };
  const razorpayKeyId = env.RAZORPAY_KEY_ID || env.VITE_RAZORPAY_KEY_ID || '';
  const hasSentryUpload = Boolean(env.SENTRY_AUTH_TOKEN && env.SENTRY_ORG && env.SENTRY_PROJECT);

  return {
    define: {
      'import.meta.env.VITE_RAZORPAY_KEY_ID': JSON.stringify(razorpayKeyId),
      'import.meta.env.VITE_USE_LOCAL_PAYMENTS': JSON.stringify(
        env.VITE_USE_LOCAL_PAYMENTS === 'true'
      ),
    },
    build: {
      sourcemap: hasSentryUpload ? 'hidden' : false,
    },
    plugins: [
      ...(hasSentryUpload
        ? [
            sentryVitePlugin({
              org: env.SENTRY_ORG,
              project: env.SENTRY_PROJECT,
              authToken: env.SENTRY_AUTH_TOKEN,
            }),
          ]
        : []),
    ],
    server: {
      port: 3000,
      host: true,
      open: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  };
});
