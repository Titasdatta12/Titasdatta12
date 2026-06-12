/**
 * Mobile ship-check: build + preview + smoke + key routes
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'artifacts', 'ship-check');
const port = 4176;
const base = `http://127.0.0.1:${port}`;

function run(cmd, args, cwd = root) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, shell: true, stdio: 'inherit' });
    p.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exit ${code}`))));
  });
}

fs.mkdirSync(outDir, { recursive: true });
await run('npm', ['run', 'build']);
const preview = spawn('npm', ['run', 'preview', '--', '--port', String(port), '--host', '127.0.0.1'], {
  cwd: root,
  shell: true,
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 2500));

const issues = [];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => issues.push(`pageerror: ${e.message}`));

for (const route of ['/', '/#/services', '/#/notices', '/#/contact', '/#/admin']) {
  await page.goto(`${base}${route === '/' ? '' : route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);
  const text = await page.locator('body').innerText();
  if (/Connection Error/i.test(text)) issues.push(`${route}: connection error`);
  await page.screenshot({ path: path.join(outDir, `route-${route.replace(/[^a-z]+/gi, '_')}.png`), fullPage: true });
}

await browser.close();
preview.kill();

fs.writeFileSync(path.join(outDir, 'issues.txt'), issues.join('\n'), 'utf8');
if (issues.length) {
  console.error('barasat-app ship-check FAILED:\n', issues.join('\n'));
  process.exit(1);
}
console.log('barasat-app ship-check PASSED →', outDir);
