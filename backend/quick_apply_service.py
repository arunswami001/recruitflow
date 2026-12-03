"""
Stage 2C-1 Guarded Quick Apply Service (STRICTLY DRY-RUN ONLY).

Architecture & Safety Rules:
- Reads data/outreach.db strictly via URI ?mode=ro (zero writes, zero locks).
- Never imports src.* or config.* (zero side effects).
- Never calls SMTP, never sends emails, never mutates SQLite.
- Rejects dry_run=False unconditionally in Stage 2C-1, regardless of .env flags.

Future Single Authoritative Writer Architecture (for later Stage 2C-2+):
- Because automated daily outreach and Telegram intake run in GitHub Actions
  and commit data/outreach.db to origin/main, a local Windows SQLite writer
  cannot safely share the database using only `git pull` or an in-process
  threading.Lock.
- Safe live sending in a future stage requires ONE authoritative writer:
  either (a) dispatching Quick Apply requests to the single GitHub Actions
  workflow/queue that owns data/outreach.db, or (b) migrating state to a
  single remote ACID database / hosted API service shared by both RecruitFlow
  and the scheduled automation.
"""

from __future__ import annotations

import re
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

from backend.db_reader import (
    DAILY_SEND_LIMIT,
    DEFAULT_DB_PATH,
    DEFAULT_RESUME_DIR,
    PROJECT_ROOT,
    _get_existing_tables,
    _now_ist_str,
    _today_ist_str,
    open_readonly_db,
)

DEFAULT_DO_NOT_CONTACT_PATH = PROJECT_ROOT / "data" / "do_not_contact.txt"

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")
IDEMPOTENCY_KEY_REGEX = re.compile(r"^[a-zA-Z0-9._:\-]{8,128}$")

BLOCKING_OUTREACH_STATUSES = {
    "Sent",
    "Drafted",
    "Skipped",
    "Pending",
    "Pending Confirmation",
}
BLOCKING_LIFECYCLE_STATUSES = {
    "Pending",
    "Pending Confirmation",
    "Unknown / Pending Confirmation",
    "Sent",
}

# In-memory dry-run idempotency tracker (never touches SQLite)
_DRY_RUN_IDEMPOTENCY_CACHE: Dict[str, Dict[str, Any]] = {}


def clear_dry_run_idempotency_cache() -> None:
    """Clear in-memory dry-run idempotency cache (for tests)."""
    _DRY_RUN_IDEMPOTENCY_CACHE.clear()


def _load_do_not_contact_entries(path: Path = DEFAULT_DO_NOT_CONTACT_PATH) -> Set[str]:
    resolved = Path(path).resolve()
    if not resolved.exists():
        return set()
    entries: Set[str] = set()
    for raw_line in resolved.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.split("#", 1)[0].strip().lower()
        if line:
            entries.add(line)
    return entries


def _find_resume_pdf(resume_dir: Path = DEFAULT_RESUME_DIR) -> Tuple[bool, Optional[str], Optional[str]]:
    resolved = Path(resume_dir).resolve()
    if not resolved.exists():
        return False, None, "resume/ directory not found"
    pdfs = sorted(resolved.glob("*.pdf"))
    if not pdfs:
        return False, None, "No PDF resume found in resume/ directory"
    for pdf in pdfs:
        if pdf.stat().st_size > 0:
            return True, pdf.name, None
    return False, None, f"Resume PDF {pdfs[0].name} is empty (0 bytes)"


def _build_preview_email(
    recruiter_name: str,
    company_name: str,
    position: str,
    resume_filename: str,
    template_tone: str = "qa-automation",
) -> Tuple[str, str]:
    recipient = recruiter_name.strip() or "Hiring Team"
    company = company_name.strip() or "your team"
    role = position.strip() or "QA Engineer"
    subject = f"Application for {role} — Arun Swami"

    if template_tone == "sdet-python":
        body = "\n".join([
            f"Hi {recipient},",
            "",
            f"I hope you're doing well. I am writing to express my interest in the {role} opportunity at {company}.",
            "",
            "I bring hands-on experience building automated test suites in Python, Playwright, Selenium, and REST API frameworks integrated into GitHub Actions CI/CD pipelines.",
            "",
            f"I have attached my resume ({resume_filename}) for your review. I would welcome the chance to discuss how I can contribute to {company}'s quality engineering team.",
            "",
            "Best regards,",
            "Arun Swami",
        ])
    else:
        body = "\n".join([
            f"Hi {recipient},",
            "",
            f"I am reaching out regarding {role} openings at {company}.",
            "",
            "With practical experience across UI & API test automation, SQL validation, CI/CD test pipelines, and defect triage, I enjoy helping engineering teams ship reliable releases faster.",
            "",
            f"Please find my resume attached ({resume_filename}). Thank you for your time, and I look forward to connecting.",
            "",
            "Best regards,",
            "Arun Swami",
        ])
    return subject, body


def _evaluate_readonly_eligibility(
    recruiter_email: str,
    idempotency_key: Optional[str] = None,
    db_path: Path = DEFAULT_DB_PATH,
    do_not_contact_path: Path = DEFAULT_DO_NOT_CONTACT_PATH,
    resume_dir: Path = DEFAULT_RESUME_DIR,
) -> Dict[str, Any]:
    email_norm = (recruiter_email or "").strip().lower()
    if not email_norm or len(email_norm) > 254 or not EMAIL_REGEX.match(email_norm):
        return {
            "valid_email": False,
            "eligible": False,
            "rejection_code": "invalid_email",
            "rejection_reason": "Invalid recruiter email format.",
        }

    _, _, domain = email_norm.partition("@")
    blocked_entries = _load_do_not_contact_entries(do_not_contact_path)
    if email_norm in blocked_entries or domain in blocked_entries:
        return {
            "valid_email": True,
            "eligible": False,
            "rejection_code": "do_not_contact",
            "rejection_reason": f"Recipient {email_norm} or domain {domain} is in do_not_contact.txt.",
        }

    resume_ready, resume_name, resume_err = _find_resume_pdf(resume_dir)

    db_resolved = Path(db_path).resolve()
    if not db_resolved.exists():
        return {
            "valid_email": True,
            "eligible": False,
            "rejection_code": "database_unavailable",
            "rejection_reason": "Local SQLite database (data/outreach.db) not found.",
            "db_available": False,
            "stale_warning": "Database unavailable; cannot verify duplicates or quota.",
            "resume_ready": resume_ready,
            "resume_file": resume_name,
            "resume_error": resume_err,
            "quota": {"used_today": None, "limit": DAILY_SEND_LIMIT, "date_ist": _today_ist_str()},
        }

    today_ist = _today_ist_str()
    duplicate_reason: Optional[str] = None
    idempotency_conflict: Optional[str] = None
    used_today = 0
    stale_warning: Optional[str] = None

    with open_readonly_db(db_resolved) as conn:
        tables = _get_existing_tables(conn)
        if "recruiters" not in tables:
            return {
                "valid_email": True,
                "eligible": False,
                "rejection_code": "database_unavailable",
                "rejection_reason": "recruiters table missing from SQLite database.",
                "db_available": False,
                "stale_warning": "recruiters table missing.",
                "resume_ready": resume_ready,
                "resume_file": resume_name,
                "resume_error": resume_err,
                "quota": {"used_today": None, "limit": DAILY_SEND_LIMIT, "date_ist": today_ist},
            }

        rec = conn.execute(
            "SELECT contact_status, outreach_status, last_contact_date FROM recruiters WHERE recruiter_email = ?",
            (email_norm,),
        ).fetchone()
        if rec:
            if rec["contact_status"] == "Do Not Contact":
                duplicate_reason = "Recruiter is marked Do Not Contact in SQLite."
            elif rec["outreach_status"] in BLOCKING_OUTREACH_STATUSES:
                duplicate_reason = (
                    f"Recruiter already has outreach_status='{rec['outreach_status']}' "
                    f"(last_contact_date={rec['last_contact_date'] or 'unknown'})."
                )

        used_recruiters = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE outreach_status = 'Sent' AND last_contact_date = ?",
            (today_ist,),
        ).fetchone()[0]

        used_requests = 0
        if "application_requests" in tables:
            if not duplicate_reason:
                active_req = conn.execute(
                    """
                    SELECT lifecycle_status FROM application_requests
                    WHERE recruiter_email = ?
                      AND lifecycle_status IN ('Pending', 'Pending Confirmation', 'Unknown / Pending Confirmation', 'Sent')
                    LIMIT 1
                    """,
                    (email_norm,),
                ).fetchone()
                if active_req:
                    duplicate_reason = (
                        f"Active application_requests row exists with lifecycle_status='{active_req['lifecycle_status']}'."
                    )

            if idempotency_key:
                existing_key = conn.execute(
                    "SELECT lifecycle_status FROM application_requests WHERE idempotency_key = ? LIMIT 1",
                    (idempotency_key,),
                ).fetchone()
                if existing_key:
                    idempotency_conflict = (
                        f"idempotency_key already recorded in SQLite (status={existing_key['lifecycle_status']})."
                    )

            used_requests = conn.execute(
                """
                SELECT COUNT(*) FROM application_requests
                WHERE lifecycle_status = 'Sent' AND substr(created_at_ist, 1, 10) = ?
                """,
                (today_ist,),
            ).fetchone()[0]

        latest_date_row = conn.execute(
            "SELECT MAX(last_contact_date) AS max_date FROM recruiters WHERE last_contact_date <> ''"
        ).fetchone()
        max_date = latest_date_row["max_date"] if latest_date_row else None
        if max_date and max_date < today_ist:
            stale_warning = (
                f"Local SQLite latest contact date is {max_date} (< {today_ist}); "
                "recent GitHub Actions sends may not be reflected locally."
            )

        used_today = max(used_recruiters, used_requests)

    quota_reached = used_today >= DAILY_SEND_LIMIT

    rejection_code: Optional[str] = None
    rejection_reason: Optional[str] = None
    if idempotency_conflict:
        rejection_code = "duplicate_idempotency_key"
        rejection_reason = idempotency_conflict
    elif duplicate_reason:
        rejection_code = "duplicate_recruiter"
        rejection_reason = duplicate_reason
    elif quota_reached:
        rejection_code = "quota_reached"
        rejection_reason = f"Daily IST sending limit reached ({used_today}/{DAILY_SEND_LIMIT})."
    elif not resume_ready:
        rejection_code = "missing_resume"
        rejection_reason = resume_err or "Resume PDF not available."

    return {
        "valid_email": True,
        "eligible": rejection_code is None,
        "rejection_code": rejection_code,
        "rejection_reason": rejection_reason,
        "db_available": True,
        "stale_warning": stale_warning,
        "resume_ready": resume_ready,
        "resume_file": resume_name,
        "resume_error": resume_err,
        "quota": {
            "used_today": used_today,
            "limit": DAILY_SEND_LIMIT,
            "date_ist": today_ist,
            "quota_reached": quota_reached,
        },
    }


def preview_quick_apply(
    recruiter_email: str,
    company_name: str,
    position: str,
    recruiter_name: str = "",
    template_tone: str = "qa-automation",
    db_path: Path = DEFAULT_DB_PATH,
    do_not_contact_path: Path = DEFAULT_DO_NOT_CONTACT_PATH,
    resume_dir: Path = DEFAULT_RESUME_DIR,
) -> Dict[str, Any]:
    eval_result = _evaluate_readonly_eligibility(
        recruiter_email=recruiter_email,
        db_path=db_path,
        do_not_contact_path=do_not_contact_path,
        resume_dir=resume_dir,
    )
    resume_label = eval_result.get("resume_file") or "Arun_Swami_QA_Engineer_Resume.pdf"
    subject, plain_body = _build_preview_email(
        recruiter_name=recruiter_name,
        company_name=company_name,
        position=position,
        resume_filename=resume_label,
        template_tone=template_tone,
    )
    return {
        "mode": "dry_run_preview",
        "valid_email": eval_result["valid_email"],
        "eligible": eval_result["eligible"],
        "rejection_code": eval_result["rejection_code"],
        "rejection_reason": eval_result["rejection_reason"],
        "db_available": eval_result.get("db_available", False),
        "stale_warning": eval_result.get("stale_warning"),
        "resume_ready": eval_result.get("resume_ready", False),
        "resume_file": eval_result.get("resume_file"),
        "quota": eval_result.get("quota"),
        "preview": {
            "to": (recruiter_email or "").strip().lower(),
            "subject": subject,
            "plain_body": plain_body,
        },
        "checked_at_ist": _now_ist_str(),
    }


def submit_quick_apply_dry_run(
    recruiter_email: str,
    company_name: str,
    position: str,
    idempotency_key: str,
    recruiter_name: str = "",
    template_tone: str = "qa-automation",
    dry_run: bool = True,
    db_path: Path = DEFAULT_DB_PATH,
    do_not_contact_path: Path = DEFAULT_DO_NOT_CONTACT_PATH,
    resume_dir: Path = DEFAULT_RESUME_DIR,
) -> Dict[str, Any]:
    if dry_run is not True:
        raise PermissionError(
            "Live email sending is disabled in Stage 2C-1 (DRY-RUN ONLY)."
        )

    key_clean = (idempotency_key or "").strip()
    if not IDEMPOTENCY_KEY_REGEX.match(key_clean):
        return {
            "status": "rejected",
            "dry_run": True,
            "email_sent": False,
            "db_written": False,
            "rejection_code": "invalid_idempotency_key",
            "detail": "idempotency_key must be 8-128 characters ([a-zA-Z0-9._:-]).",
            "checked_at_ist": _now_ist_str(),
        }

    if key_clean in _DRY_RUN_IDEMPOTENCY_CACHE:
        cached = dict(_DRY_RUN_IDEMPOTENCY_CACHE[key_clean])
        cached["idempotent_replay"] = True
        cached["detail"] = "Repeated idempotency_key detected; returning prior dry-run result without re-processing."
        return cached

    eval_result = _evaluate_readonly_eligibility(
        recruiter_email=recruiter_email,
        idempotency_key=key_clean,
        db_path=db_path,
        do_not_contact_path=do_not_contact_path,
        resume_dir=resume_dir,
    )

    if not eval_result["eligible"]:
        return {
            "status": "rejected",
            "dry_run": True,
            "email_sent": False,
            "db_written": False,
            "idempotency_key": key_clean,
            "rejection_code": eval_result["rejection_code"],
            "detail": eval_result["rejection_reason"],
            "db_available": eval_result.get("db_available", False),
            "stale_warning": eval_result.get("stale_warning"),
            "quota": eval_result.get("quota"),
            "checked_at_ist": _now_ist_str(),
        }

    subject, _ = _build_preview_email(
        recruiter_name=recruiter_name,
        company_name=company_name,
        position=position,
        resume_filename=eval_result["resume_file"],
        template_tone=template_tone,
    )

    result = {
        "status": "dry_run_validated",
        "dry_run": True,
        "email_sent": False,
        "db_written": False,
        "idempotent_replay": False,
        "idempotency_key": key_clean,
        "recruiter_email": recruiter_email.strip().lower(),
        "company_name": company_name.strip(),
        "position": position.strip(),
        "subject": subject,
        "resume_file": eval_result["resume_file"],
        "stale_warning": eval_result.get("stale_warning"),
        "quota": eval_result.get("quota"),
        "detail": "Dry-run validation passed. Zero SMTP calls made and zero SQLite rows modified.",
        "checked_at_ist": _now_ist_str(),
    }
    _DRY_RUN_IDEMPOTENCY_CACHE[key_clean] = result
    return result
