# RecruitFlow Screenshots Guide

Use this checklist to capture clean, portfolio-ready screenshots of all 8 **RecruitFlow** modules without exposing personal information, real recruiter emails, credentials, or production database records.

---

## 1. Privacy & Safety Rules Before Capturing

1. **Switch the dashboard to `Demo Data` (`DEMO MODE`)** using the toggle in the top-right navigation bar before taking screenshots so live local SQLite records are not displayed.
   - As a precaution, **inspect every screenshot before publishing** to confirm that no personal details, real email addresses, credentials, or sensitive database fields appear anywhere in the frame (including sample profile names, resume filenames, or Settings inputs).
2. **Never capture:**
   - `.env`, `credentials/`, `data/outreach.db` real recruiter rows, or `logs/` output.
   - Browser bookmarks, personal Windows desktop notifications, or terminal windows containing tokens or local user paths.
3. **Recommended Capture Settings:**
   - Browser viewport: `1440×900` (or maximized browser window with bookmarks bar hidden: `Ctrl+Shift+B` in Chrome/Edge).
   - Capture primarily in **Midnight Dark** mode (plus one optional Light mode comparison if desired).

---

## 2. Recommended Screenshots & Exact Filenames

Save the captured PNG files in `docs/screenshots/` using these exact filenames (matching `README.md`):

| # | Module / View | Target Filename | What to Show |
| :--- | :--- | :--- | :--- |
| 1 | **Overview Dashboard** | `docs/screenshots/01_overview.png` | `DEMO MODE` badge, 6 KPI cards, Daily & Weekly Recharts graphs |
| 2 | **Applications Management** | `docs/screenshots/02_applications.png` | Status filter pills (`All`, `Sent`, `Pending`, `Replied`, `Bounced`, `Failed`, `Duplicate`) and paginated table |
| 3 | **Quick Apply (Dry-Run)** | `docs/screenshots/03_quick_apply.png` | Sample lead filled (`Fill Sample Lead`), live email preview, and resume attachment preview |
| 4 | **Automation Control** | `docs/screenshots/04_automation.png` | Daily Gmail Outreach (`8:00 AM IST`), Telegram Job Intake (`Every 15m`), quota bar, and workflow history |
| 5 | **Email Tracking** | `docs/screenshots/05_email_tracking.png` | Delivery KPIs, filterable delivery history, and Message Trace panel |
| 6 | **Activity & Audit Logs** | `docs/screenshots/06_audit_logs.png` | Audit Event Stream with category pills and severity badges |
| 7 | **System Health** | `docs/screenshots/07_system_health_settings.png` | System Health subsystem cards and diagnostics |
| 8 | **Settings** | `docs/screenshots/08_settings.png` | Profile preferences, `50/day` quota slider, and Dark/Light theme toggle |

---

## 3. Quick Capture Workflow (Windows 11)

1. Start RecruitFlow locally (`powershell -ExecutionPolicy Bypass -File .\start_recruitflow.ps1`).
2. Open `http://localhost:5173/` and click the Topbar data toggle so it reads **`Demo Data`** (`DEMO MODE` badge visible).
3. Press `Win + Shift + S` (Snipping Tool) to capture each browser viewport cleanly and save into `docs/screenshots/` with the filenames above.
4. Inspect every PNG carefully before committing or publishing to confirm zero personal or sensitive data is visible.
