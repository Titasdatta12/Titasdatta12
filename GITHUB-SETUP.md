# GitHub + Actions (tuition-app)

This folder was initialized as a git repo on 3 Jun 2026. Playwright CI workflows are in `.github/workflows/`.

## One-time: connect to GitHub

1. Create a repo on GitHub (e.g. `tuition-app` or `coaching-center`) — **empty**, no README.
2. In this folder:

```bat
cd /d C:\Users\datta\OneDrive\Desktop\Prototype\tuition-app
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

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
