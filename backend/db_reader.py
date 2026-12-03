"""
Strictly Read-Only SQLite & Metrics Reader for RecruitFlow (Stage 2A).

Safety guarantees:
- Does NOT import config.settings or src.* modules (zero side effects).
- Resolves all paths relative to PROJECT_ROOT (parent of backend/).
- Opens SQLite exclusively with URI mode=ro (?mode=ro).
- Executes SELECT and read-only PRAGMA statements only.
- Never reads or exposes .env contents, tokens, passwords, or email bodies.
"""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

try:
    from zoneinfo import ZoneInfo

    IST_TZ = ZoneInfo("Asia/Kolkata")
except Exception:  # pragma: no cover
    IST_TZ = timezone(timedelta(hours=5, minutes=30))


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = PROJECT_ROOT / "data" / "outreach.db"
DEFAULT_METRICS_PATH = PROJECT_ROOT / "logs" / "run_metrics.json"
DEFAULT_RESUME_DIR = PROJECT_ROOT / "resume"
DAILY_SEND_LIMIT = 50


def _now_ist() -> datetime:
    return datetime.now(IST_TZ)


def _today_ist_str() -> str:
    return _now_ist().strftime("%Y-%m-%d")


def _now_ist_str() -> str:
    return _now_ist().strftime("%Y-%m-%d %H:%M:%S IST")


@contextmanager
def open_readonly_db(db_path: Path = DEFAULT_DB_PATH) -> Iterator[sqlite3.Connection]:
    """Open SQLite database strictly in URI read-only mode (?mode=ro)."""
    resolved = Path(db_path).resolve()
    if not resolved.exists():
        raise FileNotFoundError(f"SQLite database not found at {resolved}")
    uri = f"{resolved.as_uri()}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


def _get_existing_tables(conn: sqlite3.Connection) -> set[str]:
    rows = conn.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table'"
    ).fetchall()
    return {row["name"] for row in rows}


def _read_run_metrics(metrics_path: Path = DEFAULT_METRICS_PATH) -> Dict[str, Any]:
    resolved = Path(metrics_path).resolve()
    if not resolved.exists():
        return {
            "available": False,
            "reason": "logs/run_metrics.json not found",
            "data": None,
        }
    try:
        raw = json.loads(resolved.read_text(encoding="utf-8"))
        if not isinstance(raw, dict):
            return {
                "available": False,
                "reason": "logs/run_metrics.json is not a JSON object",
                "data": None,
            }
        # Expose only safe operational counters (never secrets)
        safe_data = {
            "start_time_ist": raw.get("start_time_ist", ""),
            "end_time_ist": raw.get("end_time_ist", ""),
            "duration_seconds": raw.get("duration_seconds", 0.0),
            "processed": raw.get("processed", 0),
            "sent": raw.get("sent", 0),
            "failed": raw.get("failed", 0),
            "skipped": raw.get("skipped", 0),
            "replies_synced": raw.get("replies_synced", 0),
            "bounces_detected": raw.get("bounces_detected", 0),
            "daily_cap_reached": bool(raw.get("daily_cap_reached", False)),
            "error_summary": raw.get("error_summary", ""),
        }
        return {"available": True, "reason": None, "data": safe_data}
    except Exception as exc:
        return {
            "available": False,
            "reason": f"Failed to parse run_metrics.json: {type(exc).__name__}",
            "data": None,
        }


def get_health_status(
    db_path: Path = DEFAULT_DB_PATH,
    metrics_path: Path = DEFAULT_METRICS_PATH,
    resume_dir: Path = DEFAULT_RESUME_DIR,
) -> Dict[str, Any]:
    checked_at = _now_ist_str()
    resume_pdfs = (
        sorted(p.name for p in resume_dir.glob("*.pdf"))
        if resume_dir.exists()
        else []
    )
    metrics_info = _read_run_metrics(metrics_path)

    if not Path(db_path).resolve().exists():
        return {
            "status": "degraded",
            "mode": "read-only",
            "checked_at_ist": checked_at,
            "database": {
                "available": False,
                "read_only": True,
                "integrity": "unavailable",
                "reason": "data/outreach.db not found",
                "tables": [],
            },
            "metrics_file": {
                "available": metrics_info["available"],
                "reason": metrics_info["reason"],
            },
            "resume": {
                "available": len(resume_pdfs) > 0,
                "files": resume_pdfs,
            },
        }

    with open_readonly_db(db_path) as conn:
        integrity_row = conn.execute("PRAGMA integrity_check").fetchone()
        integrity = integrity_row[0] if integrity_row else "unknown"
        tables = sorted(_get_existing_tables(conn))

    return {
        "status": "healthy" if integrity == "ok" else "degraded",
        "mode": "read-only",
        "checked_at_ist": checked_at,
        "database": {
            "available": True,
            "read_only": True,
            "integrity": integrity,
            "reason": None,
            "tables": tables,
        },
        "metrics_file": {
            "available": metrics_info["available"],
            "reason": metrics_info["reason"],
        },
        "resume": {
            "available": len(resume_pdfs) > 0,
            "files": resume_pdfs,
        },
    }


def get_overview_data(
    days: int = 14,
    db_path: Path = DEFAULT_DB_PATH,
    metrics_path: Path = DEFAULT_METRICS_PATH,
) -> Dict[str, Any]:
    metrics_info = _read_run_metrics(metrics_path)
    if not Path(db_path).resolve().exists():
        return {
            "available": False,
            "reason": "data/outreach.db not found",
            "kpis": None,
            "daily_activity": [],
            "recent_activity": [],
            "latest_run": metrics_info,
        }

    today_ist = _today_ist_str()
    with open_readonly_db(db_path) as conn:
        tables = _get_existing_tables(conn)
        if "recruiters" not in tables:
            return {
                "available": False,
                "reason": "recruiters table not found in database",
                "kpis": None,
                "daily_activity": [],
                "recent_activity": [],
                "latest_run": metrics_info,
            }

        total_recruiters = conn.execute(
            "SELECT COUNT(*) FROM recruiters"
        ).fetchone()[0]
        emails_sent = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE outreach_status = 'Sent'"
        ).fetchone()[0]
        replies_received = conn.execute(
            """
            SELECT COUNT(*) FROM recruiters
            WHERE reply_status IN ('Replied', 'Positive', 'Interview', 'Interested')
            """
        ).fetchone()[0]
        pending_applications = conn.execute(
            """
            SELECT COUNT(*) FROM recruiters
            WHERE outreach_status IN ('Pending', 'Pending Confirmation', 'Drafted')
            """
        ).fetchone()[0]
        bounced_emails = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE reply_status = 'Bounced'"
        ).fetchone()[0]

        sent_today_recruiters = conn.execute(
            """
            SELECT COUNT(*) FROM recruiters
            WHERE outreach_status = 'Sent' AND last_contact_date = ?
            """,
            (today_ist,),
        ).fetchone()[0]

        sent_today_requests = 0
        if "application_requests" in tables:
            sent_today_requests = conn.execute(
                """
                SELECT COUNT(*) FROM application_requests
                WHERE lifecycle_status = 'Sent'
                  AND substr(created_at_ist, 1, 10) = ?
                """,
                (today_ist,),
            ).fetchone()[0]

        response_rate = (
            round((replies_received / emails_sent) * 100, 1)
            if emails_sent > 0
            else 0.0
        )

        # Daily activity grouped by last_contact_date
        cutoff_date = (_now_ist() - timedelta(days=days - 1)).strftime("%Y-%m-%d")
        daily_rows = conn.execute(
            """
            SELECT
                last_contact_date AS day,
                SUM(CASE WHEN outreach_status = 'Sent' THEN 1 ELSE 0 END) AS sent,
                SUM(CASE WHEN reply_status IN ('Replied', 'Positive', 'Interview', 'Interested') THEN 1 ELSE 0 END) AS replies,
                SUM(CASE WHEN outreach_status IN ('Pending', 'Pending Confirmation') THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN reply_status = 'Bounced' THEN 1 ELSE 0 END) AS bounced
            FROM recruiters
            WHERE last_contact_date >= ? AND last_contact_date <> ''
            GROUP BY last_contact_date
            ORDER BY last_contact_date ASC
            """,
            (cutoff_date,),
        ).fetchall()

        recent_rows = conn.execute(
            """
            SELECT
                recruiter_email, recruiter_name, company_name,
                previous_email_subject, last_contact_date, outreach_status,
                reply_status, sent_message_id, updated_at
            FROM recruiters
            ORDER BY updated_at DESC, last_contact_date DESC
            LIMIT 6
            """
        ).fetchall()

    return {
        "available": True,
        "reason": None,
        "kpis": {
            "total_recruiters_contacted": total_recruiters,
            "emails_sent": emails_sent,
            "replies_received": replies_received,
            "pending_applications": pending_applications,
            "bounced_emails": bounced_emails,
            "response_rate_percent": response_rate,
            "daily_quota": {
                "used_today": max(sent_today_recruiters, sent_today_requests),
                "limit": DAILY_SEND_LIMIT,
                "date_ist": today_ist,
            },
        },
        "daily_activity": [dict(r) for r in daily_rows],
        "recent_activity": [dict(r) for r in recent_rows],
        "latest_run": metrics_info,
    }


def get_applications_list(
    search: str = "",
    status: str = "All",
    source: str = "All",
    sort_by: str = "updated_at",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 20,
    db_path: Path = DEFAULT_DB_PATH,
) -> Dict[str, Any]:
    if not Path(db_path).resolve().exists():
        return {
            "available": False,
            "reason": "data/outreach.db not found",
            "items": [],
            "total": 0,
            "page": page,
            "page_size": page_size,
        }

    with open_readonly_db(db_path) as conn:
        tables = _get_existing_tables(conn)
        if "recruiters" not in tables:
            return {
                "available": False,
                "reason": "recruiters table not found",
                "items": [],
                "total": 0,
                "page": page,
                "page_size": page_size,
            }

        has_requests = "application_requests" in tables
        if has_requests:
            base_query = """
                SELECT
                    r.recruiter_email,
                    r.recruiter_name,
                    r.company_name,
                    r.previous_email_subject,
                    r.last_contact_date,
                    r.outreach_status,
                    r.reply_status,
                    r.sent_message_id,
                    r.updated_at,
                    COALESCE(ar.position, 'QA Engineer') AS position,
                    COALESCE(ar.source, 'daily_batch') AS source,
                    COALESCE(ar.lifecycle_status, r.outreach_status) AS lifecycle_status,
                    COALESCE(ar.created_at_ist, r.last_contact_date) AS created_at_ist,
                    COALESCE(ar.error_detail, '') AS error_detail
                FROM recruiters r
                LEFT JOIN application_requests ar
                  ON ar.id = (
                      SELECT id FROM application_requests ar2
                      WHERE ar2.recruiter_email = r.recruiter_email
                      ORDER BY ar2.id DESC
                      LIMIT 1
                  )
            """
        else:
            base_query = """
                SELECT
                    r.recruiter_email,
                    r.recruiter_name,
                    r.company_name,
                    r.previous_email_subject,
                    r.last_contact_date,
                    r.outreach_status,
                    r.reply_status,
                    r.sent_message_id,
                    r.updated_at,
                    'QA Engineer' AS position,
                    'daily_batch' AS source,
                    r.outreach_status AS lifecycle_status,
                    r.last_contact_date AS created_at_ist,
                    '' AS error_detail
                FROM recruiters r
            """

        where_clauses: List[str] = []
        params: List[Any] = []

        q = search.strip()
        if q:
            like = f"%{q}%"
            where_clauses.append(
                "(r.recruiter_email LIKE ? OR r.recruiter_name LIKE ? OR r.company_name LIKE ? OR r.sent_message_id LIKE ?)"
            )
            params.extend([like, like, like, like])

        if status == "Sent":
            where_clauses.append("r.outreach_status = 'Sent'")
        elif status == "Pending":
            where_clauses.append("r.outreach_status IN ('Pending', 'Pending Confirmation', 'Drafted')")
        elif status == "Replied":
            where_clauses.append("r.reply_status IN ('Replied', 'Positive', 'Interview', 'Interested')")
        elif status == "Bounced":
            where_clauses.append("r.reply_status = 'Bounced'")
        elif status == "Failed":
            where_clauses.append("r.outreach_status = 'Failed'")
        elif status == "Duplicate":
            where_clauses.append("r.outreach_status IN ('Duplicate', 'Skipped')")

        if source != "All" and has_requests:
            where_clauses.append("COALESCE(ar.source, 'daily_batch') = ?")
            params.append(source)

        where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""

        sort_map = {
            "updated_at": "r.updated_at",
            "company_name": "r.company_name",
            "outreach_status": "r.outreach_status",
            "last_contact_date": "r.last_contact_date",
        }
        order_col = sort_map.get(sort_by, "r.updated_at")
        order_dir = "ASC" if sort_dir.lower() == "asc" else "DESC"

        count_sql = f"SELECT COUNT(*) FROM ({base_query}{where_sql}) sub"
        total = conn.execute(count_sql, params).fetchone()[0]

        offset = (page - 1) * page_size
        data_sql = f"{base_query}{where_sql} ORDER BY {order_col} {order_dir} LIMIT ? OFFSET ?"
        rows = conn.execute(data_sql, [*params, page_size, offset]).fetchall()

    return {
        "available": True,
        "reason": None,
        "items": [dict(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_application_detail(
    email: str,
    db_path: Path = DEFAULT_DB_PATH,
) -> Dict[str, Any]:
    if not Path(db_path).resolve().exists():
        return {"available": False, "reason": "data/outreach.db not found", "record": None}

    email_norm = email.strip().lower()
    with open_readonly_db(db_path) as conn:
        tables = _get_existing_tables(conn)
        if "recruiters" not in tables:
            return {"available": False, "reason": "recruiters table not found", "record": None}

        rec = conn.execute(
            """
            SELECT
                recruiter_email, recruiter_name, company_name,
                previous_email_subject, last_contact_date, company_website,
                recruiter_category, contact_status, outreach_status,
                reply_status, follow_up_date, thread_id, sent_message_id,
                approval_status, updated_at
            FROM recruiters
            WHERE recruiter_email = ?
            """,
            (email_norm,),
        ).fetchone()

        if not rec:
            return {"available": True, "reason": None, "record": None}

        requests: List[Dict[str, Any]] = []
        if "application_requests" in tables:
            req_rows = conn.execute(
                """
                SELECT
                    id, idempotency_key, position, company_name,
                    message_id, lifecycle_status, source, error_detail,
                    created_at_ist, updated_at_ist
                FROM application_requests
                WHERE recruiter_email = ?
                ORDER BY id DESC
                """,
                (email_norm,),
            ).fetchall()
            requests = [dict(r) for r in req_rows]

        logs: List[Dict[str, Any]] = []
        if "outreach_logs" in tables:
            log_rows = conn.execute(
                """
                SELECT id, action, status, details, created_at
                FROM outreach_logs
                WHERE recruiter_email = ?
                ORDER BY id DESC
                LIMIT 25
                """,
                (email_norm,),
            ).fetchall()
            logs = [dict(r) for r in log_rows]

    return {
        "available": True,
        "reason": None,
        "record": {
            "recruiter": dict(rec),
            "application_requests": requests,
            "outreach_logs": logs,
        },
    }


def get_email_tracking(
    search: str = "",
    state: str = "All",
    limit: int = 50,
    db_path: Path = DEFAULT_DB_PATH,
) -> Dict[str, Any]:
    if not Path(db_path).resolve().exists():
        return {
            "available": False,
            "reason": "data/outreach.db not found",
            "summary": None,
            "items": [],
        }

    with open_readonly_db(db_path) as conn:
        tables = _get_existing_tables(conn)
        if "recruiters" not in tables:
            return {
                "available": False,
                "reason": "recruiters table not found",
                "summary": None,
                "items": [],
            }

        sent_count = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE outreach_status = 'Sent'"
        ).fetchone()[0]
        replied_count = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE reply_status IN ('Replied', 'Positive', 'Interview', 'Interested')"
        ).fetchone()[0]
        bounced_count = conn.execute(
            "SELECT COUNT(*) FROM recruiters WHERE reply_status = 'Bounced'"
        ).fetchone()[0]

        where_clauses = ["outreach_status IN ('Sent', 'Pending', 'Pending Confirmation', 'Failed')"]
        params: List[Any] = []

        q = search.strip()
        if q:
            like = f"%{q}%"
            where_clauses.append(
                "(recruiter_email LIKE ? OR company_name LIKE ? OR sent_message_id LIKE ?)"
            )
            params.extend([like, like, like])

        if state == "Delivered":
            where_clauses.append("outreach_status = 'Sent' AND reply_status = 'No Reply'")
        elif state == "Replied":
            where_clauses.append("reply_status IN ('Replied', 'Positive', 'Interview', 'Interested')")
        elif state == "Bounced":
            where_clauses.append("reply_status = 'Bounced'")
        elif state == "Pending Confirmation":
            where_clauses.append("outreach_status IN ('Pending', 'Pending Confirmation')")

        sql = f"""
            SELECT
                recruiter_email, recruiter_name, company_name,
                previous_email_subject, sent_message_id, thread_id,
                outreach_status, reply_status, last_contact_date, updated_at
            FROM recruiters
            WHERE {' AND '.join(where_clauses)}
            ORDER BY updated_at DESC
            LIMIT ?
        """
        rows = conn.execute(sql, [*params, limit]).fetchall()

    delivery_rate = (
        round(((sent_count - bounced_count) / sent_count) * 100, 1)
        if sent_count > 0
        else 0.0
    )

    return {
        "available": True,
        "reason": None,
        "summary": {
            "sent_emails": sent_count,
            "replies_received": replied_count,
            "bounced_emails": bounced_count,
            "delivery_rate_percent": delivery_rate,
        },
        "items": [dict(r) for r in rows],
        "limitation": "Raw SMTP response codes and email bodies are not stored in SQLite.",
    }


def get_audit_logs(
    category: str = "All",
    search: str = "",
    limit: int = 50,
    db_path: Path = DEFAULT_DB_PATH,
) -> Dict[str, Any]:
    if not Path(db_path).resolve().exists():
        return {
            "available": False,
            "reason": "data/outreach.db not found",
            "items": [],
        }

    with open_readonly_db(db_path) as conn:
        tables = _get_existing_tables(conn)
        if "outreach_logs" not in tables:
            return {
                "available": False,
                "reason": "outreach_logs table not found",
                "items": [],
            }

        where_clauses: List[str] = []
        params: List[Any] = []

        q = search.strip()
        if q:
            like = f"%{q}%"
            where_clauses.append("(recruiter_email LIKE ? OR action LIKE ? OR details LIKE ?)")
            params.extend([like, like, like])

        if category == "Duplicate Detection":
            where_clauses.append("(action LIKE '%duplicate%' OR status = 'Duplicate' OR status = 'Skipped')")
        elif category == "SMTP Errors":
            where_clauses.append("(status IN ('Failed', 'Error', 'Bounced') OR action LIKE '%smtp%')")
        elif category == "Recovery Events":
            where_clauses.append("(action LIKE '%recover%' OR action LIKE '%reconcil%' OR status = 'Pending Confirmation')")
        elif category == "Lifecycle":
            where_clauses.append("action IN ('send', 'draft', 'reply', 'intake')")

        where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
        rows = conn.execute(
            f"""
            SELECT id, recruiter_email, action, status, details, created_at
            FROM outreach_logs
            {where_sql}
            ORDER BY id DESC
            LIMIT ?
            """,
            [*params, limit],
        ).fetchall()

    return {
        "available": True,
        "reason": None,
        "items": [dict(r) for r in rows],
    }


def get_automation_status(
    db_path: Path = DEFAULT_DB_PATH,
    metrics_path: Path = DEFAULT_METRICS_PATH,
) -> Dict[str, Any]:
    metrics_info = _read_run_metrics(metrics_path)
    bot_state_items: List[Dict[str, Any]] = []
    db_available = Path(db_path).resolve().exists()
    used_today = 0

    if db_available:
        today_ist = _today_ist_str()
        with open_readonly_db(db_path) as conn:
            tables = _get_existing_tables(conn)
            if "bot_state" in tables:
                rows = conn.execute(
                    "SELECT key, value, updated_at FROM bot_state ORDER BY key ASC"
                ).fetchall()
                bot_state_items = [dict(r) for r in rows]
            if "recruiters" in tables:
                used_today = conn.execute(
                    """
                    SELECT COUNT(*) FROM recruiters
                    WHERE outreach_status = 'Sent' AND last_contact_date = ?
                    """,
                    (today_ist,),
                ).fetchone()[0]

    return {
        "available": metrics_info["available"] or db_available,
        "limitation": "logs/run_metrics.json stores only the single latest run; multi-run history is not persisted in SQLite.",
        "schedules": [
            {
                "id": "daily-outreach",
                "name": "Daily Gmail Outreach — 8:00 AM IST",
                "workflow": "daily_outreach.yml",
                "schedule_ist": "Mon-Fri 08:00 IST",
                "trigger_source": "cron-job.org -> workflow_dispatch",
            },
            {
                "id": "telegram-intake",
                "name": "Telegram Job Intake — Every 15 minutes",
                "workflow": "telegram_intake.yml",
                "schedule_ist": "Every 15m 24x7 IST",
                "trigger_source": "cron-job.org -> workflow_dispatch",
            },
        ],
        "daily_quota": {
            "used_today": used_today,
            "limit": DAILY_SEND_LIMIT,
            "date_ist": _today_ist_str(),
        },
        "latest_run": metrics_info,
        "bot_state": bot_state_items,
    }
