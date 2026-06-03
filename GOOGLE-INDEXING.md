# Get TD Physics on Google Search

> **Paused until after you sell / launch.** The site currently has `noindex` and `robots.txt` blocking crawlers. Follow this guide only when Tanmoy Sir is ready to go public on Google.

Your live site: **https://coaching-portal-13a10.web.app**

Google does not auto-list new sites. You claim the site in **Google Search Console**, then ask Google to crawl it. This takes a few minutes of setup; ranking for “Tanmoy Sir Physics Barasat” can take days or weeks.

---

## Step 1 — Open Search Console

1. Go to [Google Search Console](https://search.google.com/search-console).
2. Sign in with the Google account you want to own the site (your Gmail is fine).

---

## Step 2 — Add your property

1. Click **Add property**.
2. Choose **URL prefix** (not “Domain” unless you own a custom domain).
3. Enter exactly:
   ```
   https://coaching-portal-13a10.web.app
   ```
4. Click **Continue**.

---

## Step 3 — Verify you own the site

Google will show verification methods. Easiest for this project:

### Option A — HTML tag (recommended)

1. Pick **HTML tag**. Google gives a line like:
   ```html
   <meta name="google-site-verification" content="abc123..." />
   ```
2. Copy the **whole line**.
3. Open `index.html` in this project and paste it inside `<head>`, above `</head>`.
4. Save, then run:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```
5. Back in Search Console, click **Verify**.

### Option B — HTML file upload

1. Pick **HTML file**. Download the file Google gives you (e.g. `google123.html`).
2. Put that file in the `public/` folder in this project.
3. Build and deploy (same commands as above).
4. Click **Verify** in Search Console.

---

## Step 4 — Submit sitemap

1. In Search Console, open your property.
2. Left menu → **Sitemaps**.
3. Under “Add a new sitemap”, enter:
   ```
   sitemap.xml
   ```
4. Click **Submit**. Status should become “Success” after a short while.

(`robots.txt` and `sitemap.xml` are already in the project under `public/`.)

---

## Step 5 — Request indexing (important)

1. Left menu → **URL inspection**.
2. Paste:
   ```
   https://coaching-portal-13a10.web.app/
   ```
3. Press Enter → **Request indexing** (or “Test live URL” then request indexing).
4. Wait until status shows the URL is on Google (can take hours to a few days).

Repeat URL inspection after big content changes.

---

## Optional — Bing (extra visibility)

1. [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. Add site URL, verify (similar to Google).
3. Submit the same sitemap: `https://coaching-portal-13a10.web.app/sitemap.xml`

---

## Tips for “Tanmoy Sir Physics Barasat”

- Share the **official site link** on WhatsApp status, YouTube description, and Google Business Profile (if you create one).
- Ask a few parents to search your name and click your site (real clicks help over time).
- Later: a custom domain (e.g. `tdphysicsbarasat.in`) looks more official; you can add it in Search Console as another property.

---

## If verification fails

- Confirm deploy finished: open `https://coaching-portal-13a10.web.app/robots.txt` in a browser — you should see the robots file text.
- Hard refresh the homepage after deploy before clicking Verify in Search Console.

When you have the verification meta tag from Google, paste it in chat and we can add it to `index.html` and deploy for you.
