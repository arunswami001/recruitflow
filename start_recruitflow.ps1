<#
.SYNOPSIS
    One-click local launcher for RecruitFlow (Read-Only Backend + Vite Frontend).
.DESCRIPTION
    Safely starts:
      1. FastAPI read-only backend (127.0.0.1:8000) using .venv312\Scripts\python.exe
      2. Vite React frontend (http://localhost:5173/) in frontend\
    Checks ports 8000 and 5173 first to avoid launching duplicate servers.
    Does not modify SQLite, .env, credentials, or production automation.
#>

$ErrorActionPreference = "Stop"

$ProjectRoot = $PSScriptRoot
$VenvPython  = Join-Path $ProjectRoot ".venv312\Scripts\python.exe"
$BackendApp  = Join-Path $ProjectRoot "backend\app.py"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$FrontendPkg = Join-Path $FrontendDir "package.json"

function Test-PortInUse {
    param(
        [Parameter(Mandatory = $true)]
        [int]$Port
    )

    $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($listeners) {
        return $true
    }
    return $false
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  RecruitFlow Local Launcher (Read-Only + Dry-Run Mode)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Project Root: $ProjectRoot"

# Pre-flight path checks
if (-not (Test-Path $VenvPython)) {
    Write-Host "[ERROR] Python 3.12 venv not found at: $VenvPython" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $BackendApp)) {
    Write-Host "[ERROR] Backend entrypoint not found at: $BackendApp" -ForegroundColor Red
    exit 1
}
if (-not (Test-Path $FrontendPkg)) {
    Write-Host "[ERROR] Frontend package.json not found at: $FrontendPkg" -ForegroundColor Red
    exit 1
}

# 1. Start FastAPI Read-Only Backend (127.0.0.1:8000)
if (Test-PortInUse -Port 8000) {
    Write-Host "[SKIP] Port 8000 is already listening. Backend server not duplicated." -ForegroundColor Yellow
} else {
    $backendCmd = "`$Host.UI.RawUI.WindowTitle = 'RecruitFlow Backend (127.0.0.1:8000)'; Set-Location -LiteralPath '$ProjectRoot'; & '$VenvPython' -m uvicorn backend.app:app --host 127.0.0.1 --port 8000"
    Start-Process -FilePath "powershell.exe" -WorkingDirectory $ProjectRoot -ArgumentList "-NoExit", "-Command", $backendCmd | Out-Null
    Write-Host "[OK] Started FastAPI backend window at http://127.0.0.1:8000" -ForegroundColor Green
}

# 2. Start Vite Frontend (http://localhost:5173/)
if (Test-PortInUse -Port 5173) {
    Write-Host "[SKIP] Port 5173 is already listening. Frontend server not duplicated." -ForegroundColor Yellow
} else {
    $frontendCmd = "`$Host.UI.RawUI.WindowTitle = 'RecruitFlow Frontend (localhost:5173)'; Set-Location -LiteralPath '$FrontendDir'; npm.cmd run dev"
    Start-Process -FilePath "powershell.exe" -WorkingDirectory $FrontendDir -ArgumentList "-NoExit", "-Command", $frontendCmd | Out-Null
    Write-Host "[OK] Started Vite frontend window at http://localhost:5173/" -ForegroundColor Green
}

Write-Host ""
Write-Host "URLs:" -ForegroundColor Cyan
Write-Host "  Frontend UI : http://localhost:5173/"
Write-Host "  Backend API : http://127.0.0.1:8000/api/health"
Write-Host "  Swagger Docs: http://127.0.0.1:8000/docs"
Write-Host ""
Write-Host "Safety: Backend binds strictly to 127.0.0.1 (SQLite ?mode=ro, Quick Apply dry-run only)." -ForegroundColor DarkGray
Write-Host "To stop: Press Ctrl+C in each opened PowerShell window (or close the two windows)." -ForegroundColor DarkGray
