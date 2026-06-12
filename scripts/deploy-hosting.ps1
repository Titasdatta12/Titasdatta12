$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
$tuitionEnv = "C:\Users\datta\OneDrive\Desktop\Prototype\tuition-app\.env"
$barasatEnv = Join-Path $root ".env"

Get-Content $tuitionEnv |
  Where-Object { $_ -match '^(VITE_FIREBASE|VITE_ADMIN|VITE_SENTRY|VITE_APP_RELEASE|VITE_USE_LOCAL)' } |
  Set-Content $barasatEnv -Encoding UTF8

Set-Location $root
npm run build
firebase deploy --only hosting --project coaching-portal-13a10
