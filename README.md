# RecruitFlow — QA Observability & Job-Search Dashboard

> **Your Job Search. Engineered. Automated. Intelligent.**

**RecruitFlow** is a local full-stack QA observability and job-search CRM dashboard built with **React 18, TypeScript, Vite, Tailwind CSS, FastAPI, and SQLite**. It is designed with strict safety boundaries: read-only SQLite access (`?mode=ro`) and **dry-run-only** Quick Apply validation (`dry_run: true` enforced; `dry_run: false` rejected with HTTP `403`).

---

## 1. Architecture Diagram

```mermaid
flowchart LR
    UI["React + Vite Dashboard<br/>(http://localhost:5173/)"] -->|"GET + Dry-Run POST<br/>(CORS: localhost:5173)"| API["FastAPI Server<br/>(127.0.0.1:8000)"]
    API -->|"SQLite URI ?mode=ro<br/>(Zero Writes)"| DB[("Optional Local SQLite<br/>data/outreach.db")]
    API -->|"Read-Only"| METRICS["Optional Local Metrics<br/>& Demo Fallback"]
```

> **Mode Support:** RecruitFlow supports both **`Demo Data` (`DEMO MODE`)** out of the box (zero database required) and **`Live API (RO)`** when connected to a local read-only SQLite database. Live email sending is disabled.

---

## 2. Dashboard Modules (8 Views)

1. **Overview Dashboard:** 6 KPI cards, interactive Recharts daily/weekly visualizations, automation schedule cards, and recent activity.
2. **Applications Management:** Searchable, sortable, paginated recruiter directory with status filter pills (`All`, `Sent`, `Pending`, `Replied`, `Bounced`, `Failed`, `Duplicate`) and a slide-over detail drawer displaying `Message-ID` and lifecycle steps.
3. **Quick Apply Workspace (Dry-Run Only):** Form validation, live email & resume preview, backend eligibility/duplicate/quota check (`POST /api/quick-apply/preview`), and dry-run validation (`POST /api/quick-apply/submit`) with idempotency-key replay testing.
4. **Automation Control Center:** Displays scheduled outreach status, daily IST quota progress bar, and latest local run metrics.
5. **Email Tracking:** Delivery, reply, and bounce KPIs with filterable delivery history and an interactive Message Trace panel.
6. **Activity & Audit Logs:** Filterable event stream across `Lifecycle`, `Duplicate Detection`, `SMTP Errors`, and `Recovery Events`.
7. **System Health:** Read-only SQLite `PRAGMA integrity_check`, table inspection, and subsystem health indicators.
8. **Settings:** Dark (`Midnight`) / Light theme toggle, profile preview preferences, and daily quota display.

---

## 3. Technology Stack

- **Frontend:** React 18, TypeScript 5.6, Vite 6.4.6, Tailwind CSS 3.4, Lucide Icons, Recharts, Framer Motion, `@rollup/wasm-node` (Windows Smart App Control compatible).
- **Backend API:** FastAPI (`0.115.6`), Uvicorn (`0.32.1`), Pydantic, Python `sqlite3` (`?mode=ro`), `httpx` (testing).

---

## 4. Safety Architecture

- **Read-Only Database Access:** `backend/db_reader.py` and `backend/quick_apply_service.py` open SQLite strictly via URI `?mode=ro` and execute `SELECT` / `PRAGMA integrity_check` only.
- **Dry-Run Enforcement:** `POST /api/quick-apply/submit` defaults to `dry_run: true` and unconditionally rejects `dry_run: false` with **HTTP `403`**.
- **Localhost Isolation:** Uvicorn binds strictly to `127.0.0.1:8000` with CORS restricted to `http://localhost:5173`.
- **Graceful Missing-File Handling:** When no local `data/outreach.db` is present, endpoints report `available: false` cleanly and the UI can be explored in `Demo Data` mode.

---

## 5. QA Testing & Verification

| Suite | Command | Result |
| :--- | :--- | :--- |
| **Backend Dry-Run & Security Suite** | `python -W error::ResourceWarning -m unittest -v backend/tests/test_quick_apply_dry_run.py` | **10 / 10 passed** (static no-SMTP/no-write-SQL AST check, valid preview, invalid email, duplicate, Do Not Contact, `50/50` quota, missing resume, missing DB, idempotent replay, `dry_run=false` HTTP `403`) |
| **Frontend TypeScript & Build** | `npx tsc --noEmit && npm run build` | **0 TypeScript errors**; Vite production bundle succeeds with `@rollup/wasm-node` (prints Vite's standard chunk-size notice: `Some chunks are larger than 500 kB after minification`) |

---

## 6. Windows 11 Installation & Startup

### 1. Backend Setup
```powershell
cd "C:\path\to\recruitflow-public"
py -3.12 -m venv .venv312
.\.venv312\Scripts\Activate.ps1
python -m pip install -r backend\requirements-api.txt
python -m pip install httpx
```

### 2. Frontend Setup
> `frontend/package.json` configures `"overrides": { "rollup": "npm:@rollup/wasm-node@^4.69.3" }` for Windows Smart App Control compatibility.

```powershell
cd "C:\path\to\recruitflow-public\frontend"
npm install
npx tsc --noEmit
npm run build
```

### 3. Launch Both Servers (`start_recruitflow.ps1`)
```powershell
cd "C:\path\to\recruitflow-public"
powershell -ExecutionPolicy Bypass -File .\start_recruitflow.ps1
```

Open **`http://localhost:5173/`** and switch to **`Demo Data`** in the top-right bar to explore all 8 modules without a local database.

---

## 7. Screenshots

| Module | Screenshot Path | Description |
| :--- | :--- | :--- |
| Overview Dashboard | `docs/screenshots/01_overview.png` | KPI cards, Daily & Weekly Recharts graphs, and recent activity |
| Applications Management | `docs/screenshots/02_applications.png` | Searchable, filterable, paginated recruiter applications table |
| Quick Apply (Dry-Run API) | `docs/screenshots/03_quick_apply.png` | Recruiter form, resume attachment check, and dry-run email preview |
| Automation Control | `docs/screenshots/04_automation.png` | Schedule status cards, quota bar, and run history |
| Email Tracking | `docs/screenshots/05_email_tracking.png` | Delivery KPIs, filterable delivery history, and Message Trace panel |
| Activity & Audit Logs | `docs/screenshots/06_audit_logs.png` | Filterable audit event stream across lifecycle and safety events |
| System Health | `docs/screenshots/07_system_health_settings.png` | Subsystem health cards and diagnostics |
| Settings | `docs/screenshots/08_settings.png` | Profile preferences, daily `50/day` quota display, and theme toggle |
