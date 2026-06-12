$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$tuitionEnv = "C:\Users\datta\OneDrive\Desktop\Prototype\tuition-app\.env"
$barasatEnv = Join-Path $root ".env"
$functionsEnv = Join-Path $root "functions\.env"

# Root .env (Vite + Firebase client)
Get-Content $tuitionEnv |
  Where-Object { $_ -match '^(VITE_|RAZORPAY_)' } |
  Set-Content $barasatEnv -Encoding UTF8

# Functions .env (server-side Razorpay — not committed)
Get-Content $tuitionEnv |
  Where-Object { $_ -match '^RAZORPAY_' } |
  Set-Content $functionsEnv -Encoding UTF8

# Sentry source maps for barasat-app
$sentrySrc = "C:\Users\datta\OneDrive\Desktop\Prototype\tuition-app\.env.sentry-build-plugin"
$sentryPlugin = Join-Path $root ".env.sentry-build-plugin"
if ((Test-Path $sentrySrc) -and -not (Test-Path $sentryPlugin)) {
  (Get-Content $sentrySrc) -replace 'SENTRY_PROJECT=javascript-nextjs', 'SENTRY_PROJECT=barasat-app' |
    Set-Content $sentryPlugin -Encoding UTF8
}

Set-Location $root
npm run build
firebase deploy --only hosting,functions,firestore:rules --project coaching-portal-13a10
