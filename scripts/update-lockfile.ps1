# PowerShell script to regenerate pnpm-lock.yaml
# Run this if lockfile is out of sync with package.json

Write-Host "Removing old lockfile..." -ForegroundColor Yellow
Remove-Item -Path "pnpm-lock.yaml" -ErrorAction SilentlyContinue

Write-Host "Installing dependencies with pnpm..." -ForegroundColor Yellow
pnpm install

Write-Host "Lockfile regenerated successfully!" -ForegroundColor Green
Write-Host "Please commit pnpm-lock.yaml to git" -ForegroundColor Cyan

