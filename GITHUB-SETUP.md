# GitHub + Actions (tuition-app)

This folder was initialized as a git repo on 3 Jun 2026. Playwright CI workflows are in `.github/workflows/`.

## GitHub remote (connected)

- **Remote:** `https://github.com/Titasdatta12/Titasdatta12.git`
- **App code branch:** `tuition-app` (keeps your existing `main` on GitHub untouched)

```bat
cd /d C:\Users\datta\OneDrive\Desktop\Prototype\tuition-app
git remote -v
git push origin main:tuition-app
```

To make tuition the default branch: GitHub → **Settings → General → Default branch** → `tuition-app`.

Or merge into `main` only if you intend to replace old repo contents (back up first).

3. [cursor.com/dashboard → Integrations](https://cursor.com/dashboard?tab=integrations) → GitHub → allow this repo.

## Run Playwright CI manually

1. GitHub → your repo → **Actions**
2. Open **Playwright UI Check** → **Run workflow** → Run
3. When green, download artifact **playwright-ui-check** (video + screenshots)

Also: **Playwright PR Check** (on pull requests), **Playwright Nightly Full** (schedule).

## Install GitHub CLI (optional)

```bat
winget install GitHub.cli
gh auth login
gh workflow run "Playwright UI Check" --repo YOUR_USERNAME/YOUR_REPO
```
