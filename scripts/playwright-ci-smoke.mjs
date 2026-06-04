/**
 * CI smoke: build preview without .env — expects setup guide OR loaded app.
 * Ignores expected Firebase/network noise when secrets are not in GitHub Actions.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173';
const outDir = process.env.PLAYWRIGHT_OUT_DIR || 'artifacts';
const viewportName = process.env.PLAYWRIGHT_VIEWPORT || 'mobile';
const viewports = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1280, height: 800 },
};
const vp = viewports[viewportName] || viewports.mobile;
fs.mkdirSync(outDir, { recursive: true });

const IGNORE_CONSOLE = [
  /firebase/i,
  /firestore/i,
  /WebChannel/i,
  /permissions/i,
  /Failed to initialize Firebase/i,
  /Connection timed out/i,
  /Could not connect/i,
  /ERR_/i,
  /net::/i,
];

function shouldIgnoreConsole(text) {
  return IGNORE_CONSOLE.some((re) => re.test(text));
}

const issues = [];
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: vp,
  recordVideo: { dir: outDir, size: { width: vp.width, height: Math.min(vp.height, 844) } },
});
const page = await context.newPage();

page.on('pageerror', (err) => issues.push(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() !== 'error') return;
  const text = msg.text();
  if (shouldIgnoreConsole(text)) return;
  issues.push(`console: ${text}`);
});
page.on('response', (res) => {
  const url = res.url();
  if (url.includes('firebase') || url.includes('googleapis')) return;
  if (res.status() >= 400) issues.push(`http ${res.status()}: ${url}`);
});

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(2000);

const bodyText = await page.locator('body').innerText();
const hasSetup = /Configure Firebase|Setup/i.test(bodyText);
const hasLoading = /Loading/i.test(bodyText);
const hasError = /Connection Error/i.test(bodyText);
const hasApp = (await page.locator('header, .main-content, nav').count()) > 0;

if (!hasSetup && !hasLoading && !hasError && !hasApp) {
  issues.push('smoke: page did not show setup guide, app shell, or known states');
}

await page.screenshot({ path: path.join(outDir, 'home-mobile.png'), fullPage: true });

const btn = page.getByRole('button').first();
if (await btn.count()) {
  try {
    await btn.click({ timeout: 5000 });
    await page.waitForTimeout(800);
  } catch {
    /* setup page may have no actionable buttons */
  }
}

await page.mouse.wheel(0, 1200);
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(outDir, 'after-scroll.png'), fullPage: true });

await context.close();
await browser.close();

fs.writeFileSync(path.join(outDir, 'issues.txt'), issues.join('\n'), 'utf8');
fs.writeFileSync(
  path.join(outDir, 'smoke-meta.json'),
  JSON.stringify({ hasSetup, hasLoading, hasError, hasApp, base: BASE }, null, 2)
);

if (issues.length) {
  console.error('UI issues:\n' + issues.slice(0, 30).join('\n'));
  process.exit(1);
}
console.log('CI smoke passed.', { hasSetup, hasApp });
