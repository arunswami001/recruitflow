# RecruitFlow — Portfolio & Interview Summary

> **Your Job Search. Engineered. Automated. Intelligent.**

## 1. Professional Project Overview

**RecruitFlow** is a two-part engineering project combining a production-hardened **Python 3.12 recruiter outreach automation engine (v2.3.5)** with a **local React + TypeScript + FastAPI SaaS dashboard** built for observability, pipeline analytics, and dry-run application validation.

To avoid dual-writer SQLite conflicts and protect live outreach reliability, the system maintains a strict architectural boundary:
- **Production Automation Engine (`v2.3.5`):** Runs scheduled daily outreach and 15-minute Telegram job-lead intake via GitHub Actions and CLI (`main.py`, `src/`), using `BEGIN IMMEDIATE` atomic SQLite transactions, pre-assigned RFC 2822 `Message-ID`s, and IMAP Sent-folder reconciliation.
- **Local RecruitFlow Platform (`frontend/` + `backend/`):** Runs strictly on localhost (`http://localhost:5173/` → `127.0.0.1:8000`) with **read-only SQLite access (`?mode=ro`)** on the local checkout's `data/outreach.db` and a **dry-run-only Quick Apply** workflow (`dry_run: true` enforced; `dry_run: false` unconditionally rejected with HTTP `403`). Live email sending from the RecruitFlow UI is intentionally disabled.

---

## 2. GitHub Repository About Description (Short)

> Full-stack recruiter outreach automation & QA observability platform: Python 3.12 + SQLite + GitHub Actions engine paired with a React, TypeScript, Vite & FastAPI read-only/dry-run SaaS dashboard.

---

## 3. Recommended GitHub Topics / Tags

`qa-automation` · `python` · `fastapi` · `react` · `typescript` · `tailwindcss` · `sqlite` · `github-actions` · `api-testing` · `smtp` · `playwright` · `selenium`

---

## 4. Key Features & Technology Stack

- **Automation & Reliability (v2.3.5):**
  - Mon–Fri 8:00 AM IST batch outreach and 15-minute Telegram group lead intake.
  - Atomic `BEGIN IMMEDIATE` SQLite duplicate prevention and `data/do_not_contact.txt` filtering.
  - No blind SMTP retries on uncertain outcomes (`UncertainSMTPError` → `Pending Confirmation` → IMAP `Message-ID` reconciliation before any retry).
  - Daily `50/day` IST quota enforcement and Excel formula-injection sanitization.
- **RecruitFlow Dashboard (8 Modules):**
  - `Overview`, `Applications` (with slide-over lifecycle & `Message-ID` drawer), `Quick Apply` (dry-run only), `Automation`, `Email Tracking`, `Activity Logs`, `System Health`, and `Settings`.
  - `Live API (RO)` vs. `Demo Mode` toggle with graceful offline fallback and Dark/Light theme switching.
- **Tech Stack:**
  - *Engine:* Python 3.12, SQLite (`sqlite3`), Gmail SMTP/IMAP, Google API Client, `pandas`, `openpyxl`, `python-dotenv`, GitHub Actions.
  - *Backend:* FastAPI (`0.115.6`), Uvicorn (`0.32.1`), Pydantic, `httpx` (testing).
  - *Frontend:* React 18, TypeScript 5.6, Vite 5.4 (`@rollup/wasm-node`), Tailwind CSS 3.4, Recharts, Framer Motion, Lucide Icons.

---

## 5. Architecture & Safety Highlights

- **Strict Read-Only Local API:** Opens SQLite exclusively via URI `?mode=ro` (`SELECT` and `PRAGMA integrity_check` only); never imports production automation modules (`src.*`, `config.*`).
- **Dry-Run Guardrail:** `POST /api/quick-apply/submit` defaults `dry_run: true` and rejects `dry_run: false` with HTTP `403`.
- **Reported QA Test Results:**
  - **37** Python engine unit/regression tests (`tests/`) covering dry-run safety, duplicate guardrails, Telegram intake, and crash alerting.
  - **10 / 10** FastAPI dry-run & security tests (`backend/tests/test_quick_apply_dry_run.py`) verified with `-W error::ResourceWarning`.
  - **0** TypeScript errors (`npx tsc --noEmit`) and verified Vite production build (`npm run build`).
- **Windows Smart App Control Compatibility:** Configured `@rollup/wasm-node` in `frontend/package.json` and `python -m pip` / `start_recruitflow.ps1` without weakening OS security policies.

---

## 6. Interview Pitch (30-Second & 2-Minute Versions)

### 30-Second Version
> "I built RecruitFlow to automate my recruiter outreach and treat it like a production QA system. The Python automation engine runs on GitHub Actions with SQLite atomic reservations, a 50-email daily IST quota, and Pending Confirmation plus IMAP Message-ID reconciliation safeguards so uncertain SMTP errors are checked before any retry. On top of that, I built an isolated React, TypeScript, and FastAPI observability dashboard that reads my local SQLite checkout strictly in read-only mode (`?mode=ro`) and enforces dry-run-only validation on Quick Apply, backed by 37 engine tests and 10 FastAPI security/dry-run tests."

### 2-Minute Version
> "RecruitFlow solves two problems: reducing repetitive manual recruiter outreach and ensuring reliable automation and error handling when interacting with external mail servers.
>
> First, the **v2.3.5 Python automation engine** handles daily scheduled outreach and 15-minute Telegram group lead intake in GitHub Actions. To prevent duplicate sends using idempotency and reconciliation safeguards, I used SQLite `BEGIN IMMEDIATE` transactions, pre-assigned RFC 2822 `Message-ID`s before SMTP, and `UncertainSMTPError` handling that marks ambiguous mid-send failures as `Pending Confirmation` so an IMAP Sent-folder check can verify whether the message was sent before any retry.
>
> Second, to inspect pipeline health and metrics, I built the **RecruitFlow** web platform using React, TypeScript, Vite, Tailwind CSS, and FastAPI. Because GitHub Actions owns writes to the production database, I deliberately isolated the local FastAPI backend (`127.0.0.1:8000`) to open the local SQLite checkout in URI read-only mode (`?mode=ro`) and kept Quick Apply strictly dry-run (`dry_run: false` returns HTTP `403`).
>
> On the QA side, I ran 37 unit and regression tests for the Python engine, 10 FastAPI `TestClient` tests covering email validation, Do Not Contact filtering, `50/day` quota limits, idempotent replay, and missing-DB handling, plus TypeScript and Vite production build verification—all while resolving Windows Smart App Control native-binary blocks safely using `@rollup/wasm-node`."

---

## 7. ATS-Friendly QA Automation Engineer Resume Bullet Points

- **Architected and tested** a production-grade Python 3.12 recruiter outreach automation system (`v2.3.5`) with atomic SQLite `BEGIN IMMEDIATE` idempotency, pre-assigned RFC 2822 `Message-ID` tracking, and IMAP Sent-folder reconciliation to prevent duplicate sends using idempotency and reconciliation safeguards.
- **Built a full-stack QA observability dashboard (RecruitFlow)** using React 18, TypeScript, Vite, Tailwind CSS, and FastAPI (`127.0.0.1:8000`), enforcing read-only SQLite URI (`?mode=ro`) isolation, CORS restrictions, and dry-run-only Quick Apply validation (`HTTP 403` on live-send attempts).
- **Designed and executed automated test suites** comprising 37 Python unit/regression tests and 10 FastAPI `TestClient` security/dry-run tests (`-W error::ResourceWarning`), validating input rules, Do Not Contact suppression, `50/day` quota enforcement, and idempotency-key replay.
- **Resolved Windows 11 Smart App Control build blocks** in Vite/Rollup without weakening OS security by configuring `@rollup/wasm-node` overrides and delivering a port-checked PowerShell launcher (`start_recruitflow.ps1`).
