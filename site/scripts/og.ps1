# Renders site/og/og.html to site/_content/assets/og.png (1200x630), the image social sites show for the page.
# Rerun after changing og.html: pwsh site/scripts/og.ps1 [-Browser <path to a Chromium or headless shell>]
param(
    [string]$Browser = (Get-ChildItem "$env:USERPROFILE\.copilot\skills\seo\ms-playwright\chromium_headless_shell-*\chrome-headless-shell-win64\chrome-headless-shell.exe" -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
)
$ErrorActionPreference = "Stop"
if (-not $Browser -or -not (Test-Path $Browser)) { throw "No headless Chromium found; pass -Browser <path>." }

$site = Split-Path $PSScriptRoot -Parent
$source = [Uri]::new((Join-Path $site "og\og.html")).AbsoluteUri
$target = Join-Path $site "_content\assets\og.png"

& $Browser --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 `
    --window-size=1200,630 --virtual-time-budget=3000 "--screenshot=$target" $source 2>$null | Out-Null
if (-not (Test-Path $target)) { throw "Rendering failed." }
Get-Item $target | ForEach-Object { "{0} ({1:N0} KB)" -f $_.FullName, ($_.Length / 1KB) }
