/**
 * Real-device / cloud browser smoke via BrowserStack Playwright CDP.
 * Requires: BROWSERSTACK_USERNAME, BROWSERSTACK_ACCESS_KEY
 * Optional: PLAYWRIGHT_BASE_URL (default live site)
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const user = process.env.BROWSERSTACK_USERNAME;
const key = process.env.BROWSERSTACK_ACCESS_KEY;
if (!user || !key) {
  console.error("Missing BROWSERSTACK_USERNAME or BROWSERSTACK_ACCESS_KEY");
  process.exit(1);
}

const BASE = process.env.PLAYWRIGHT_BASE_URL || "https://coaching-portal-13a10.web.app/";
const outDir = process.env.PLAYWRIGHT_OUT_DIR || "artifacts/browserstack";
fs.mkdirSync(outDir, { recursive: true });

const caps = {
  browser: "chrome",
  browser_version: "latest",
  os: "windows",
  os_version: "11",
  name: "Barasat TD Physics smoke",
  build: process.env.GITHUB_RUN_ID || "local",
  "browserstack.username": user,
  "browserstack.accessKey": key,
};

const wsEndpoint = `wss://cdp.browserstack.com/playwright?caps=${encodeURIComponent(JSON.stringify(caps))}`;
const browser = await chromium.connect({ wsEndpoint });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();

const issues = [];
page.on("pageerror", (err) => issues.push(`pageerror: ${err.message}`));

await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 90000 });
await page.waitForTimeout(3000);

const title = await page.title();
if (!/TD Physics|Tanmoy/i.test(title)) {
  issues.push(`unexpected title: ${title}`);
}

await page.screenshot({ path: path.join(outDir, "browserstack-mobile.png"), fullPage: true });
await browser.close();

if (issues.length) {
  console.error(issues.join("\n"));
  process.exit(1);
}

console.log("BrowserStack smoke PASSED →", outDir);
