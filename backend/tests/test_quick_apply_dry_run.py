"""
Automated Stage 2C-2 Test Suite for Guarded Quick Apply (DRY-RUN ONLY).

Safety guarantees:
- Uses isolated tempfile directories and temporary SQLite databases only.
- Never reads or writes production data/outreach.db or resume/.
- Never makes SMTP or network calls.
- Verifies dry_run=false is unconditionally rejected with HTTP 403.
"""

from __future__ import annotations

import ast
import sqlite3
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend import quick_apply_service as qa_svc
from backend.app import app


def _create_temp_db(
    db_path: Path,
    sent_today: int = 0,
    duplicate_email: str | None = None,
    recorded_idempotency_key: str | None = None,
) -> Path:
    conn = sqlite3.connect(db_path)
    conn.execute(
        """
        CREATE TABLE recruiters (
            recruiter_email TEXT PRIMARY KEY,
            recruiter_name TEXT DEFAULT '',
            company_name TEXT DEFAULT '',
            previous_email_subject TEXT DEFAULT '',
            last_contact_date TEXT DEFAULT '',
            company_website TEXT DEFAULT '',
            recruiter_category TEXT DEFAULT '',
            contact_status TEXT DEFAULT 'Active',
            outreach_status TEXT DEFAULT 'Not Contacted',
            reply_status TEXT DEFAULT 'No Reply',
            follow_up_date TEXT DEFAULT '',
            thread_id TEXT DEFAULT '',
            draft_id TEXT DEFAULT '',
            sent_message_id TEXT DEFAULT '',
            approval_status TEXT NOT NULL DEFAULT 'Pending Review',
            updated_at TEXT DEFAULT ''
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE application_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            idempotency_key TEXT UNIQUE NOT NULL,
            recruiter_email TEXT NOT NULL,
            position TEXT DEFAULT 'QA Engineer',
            company_name TEXT DEFAULT '',
            message_id TEXT DEFAULT '',
            lifecycle_status TEXT NOT NULL DEFAULT 'Received',
            source TEXT NOT NULL DEFAULT 'telegram_intake',
            error_detail TEXT DEFAULT '',
            created_at_ist TEXT NOT NULL,
            updated_at_ist TEXT NOT NULL
        )
        """
    )
    today = qa_svc._today_ist_str()
    if duplicate_email:
        conn.execute(
            "INSERT INTO recruiters (recruiter_email, outreach_status, last_contact_date) VALUES (?, 'Sent', ?)",
            (duplicate_email.lower(), today),
        )
    if recorded_idempotency_key:
        conn.execute(
            """
            INSERT INTO application_requests (
                idempotency_key, recruiter_email, position, company_name,
                lifecycle_status, source, created_at_ist, updated_at_ist
            ) VALUES (?, 'prior@example.com', 'QA Engineer', 'PriorCo', 'Sent', 'telegram_intake', ?, ?)
            """,
            (recorded_idempotency_key, f"{today} 09:00:00", f"{today} 09:00:00"),
        )
    for idx in range(sent_today):
        conn.execute(
            "INSERT INTO recruiters (recruiter_email, outreach_status, last_contact_date) VALUES (?, 'Sent', ?)",
            (f"quota{idx}@example.com", today),
        )
    conn.commit()
    conn.close()
    return db_path


class TestQuickApplyDryRun(unittest.TestCase):
    def setUp(self) -> None:
        qa_svc.clear_dry_run_idempotency_cache()
        self.tmpdir = tempfile.TemporaryDirectory()
        self.tmp = Path(self.tmpdir.name)
        self.dnc_path = self.tmp / "do_not_contact.txt"
        self.dnc_path.write_text(
            "blocked@bad.example\nblockeddomain.example\n", encoding="utf-8"
        )
        self.resume_dir = self.tmp / "resume"
        self.resume_dir.mkdir()
        (self.resume_dir / "Arun_Swami_QA_Engineer_Resume.pdf").write_bytes(
            b"%PDF-1.4 mock"
        )
        self.empty_resume_dir = self.tmp / "empty_resume"
        self.empty_resume_dir.mkdir()
        self.db_path = _create_temp_db(
            self.tmp / "outreach.db",
            sent_today=2,
            duplicate_email="dup@company.example",
            recorded_idempotency_key="existing-sql-key-1234",
        )
        self.client = TestClient(app)

    def tearDown(self) -> None:
        qa_svc.clear_dry_run_idempotency_cache()
        self.tmpdir.cleanup()

    @contextmanager
    def _isolated_env(
        self,
        db_path: Path | None = None,
        dnc_path: Path | None = None,
        resume_dir: Path | None = None,
    ) -> Iterator[None]:
        target_db = db_path or self.db_path
        target_dnc = dnc_path or self.dnc_path
        target_resume = resume_dir or self.resume_dir

        def _preview_wrapper(**kwargs):
            return qa_svc.preview_quick_apply(
                **kwargs,
                db_path=target_db,
                do_not_contact_path=target_dnc,
                resume_dir=target_resume,
            )

        def _submit_wrapper(**kwargs):
            return qa_svc.submit_quick_apply_dry_run(
                **kwargs,
                db_path=target_db,
                do_not_contact_path=target_dnc,
                resume_dir=target_resume,
            )

        with patch("backend.app.preview_quick_apply", side_effect=_preview_wrapper), \
             patch("backend.app.submit_quick_apply_dry_run", side_effect=_submit_wrapper):
            yield

    def test_01_static_no_smtp_or_write_sql(self) -> None:
        for file_path in ("backend/app.py", "backend/db_reader.py", "backend/quick_apply_service.py"):
            source = Path(file_path).read_text(encoding="utf-8")
            tree = ast.parse(source)
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    for alias in node.names:
                        self.assertFalse(alias.name.startswith(("smtplib", "src", "config")))
                elif isinstance(node, ast.ImportFrom):
                    mod = node.module or ""
                    self.assertFalse(mod.startswith(("smtplib", "src", "config")))
            for forbidden in ("INSERT ", "UPDATE ", "DELETE ", "DROP ", "ALTER ", "CREATE TABLE"):
                self.assertNotIn(forbidden, source.upper())

    def test_02_valid_preview(self) -> None:
        with self._isolated_env():
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "talent@acme.example",
                    "recruiter_name": "Priya",
                    "company_name": "Acme Corp",
                    "position": "QA Automation Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(data["valid_email"])
        self.assertTrue(data["eligible"])
        self.assertTrue(data["resume_ready"])
        self.assertEqual(data["mode"], "dry_run_preview")
        self.assertIn("Acme Corp", data["preview"]["plain_body"])

    def test_03_invalid_email_rejected(self) -> None:
        with self._isolated_env():
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "invalid-email",
                    "company_name": "Acme Corp",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["valid_email"])
        self.assertFalse(data["eligible"])
        self.assertEqual(data["rejection_code"], "invalid_email")

    def test_04_duplicate_recruiter_rejected(self) -> None:
        with self._isolated_env():
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "dup@company.example",
                    "company_name": "Company",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["eligible"])
        self.assertEqual(data["rejection_code"], "duplicate_recruiter")

    def test_05_do_not_contact_rejected(self) -> None:
        with self._isolated_env():
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "hr@blockeddomain.example",
                    "company_name": "BlockedCo",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["eligible"])
        self.assertEqual(data["rejection_code"], "do_not_contact")

    def test_06_daily_quota_reached_rejected(self) -> None:
        full_db = _create_temp_db(self.tmp / "full.db", sent_today=50)
        with self._isolated_env(db_path=full_db):
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "fresh@acme.example",
                    "company_name": "Acme",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["eligible"])
        self.assertEqual(data["rejection_code"], "quota_reached")
        self.assertTrue(data["quota"]["quota_reached"])

    def test_07_missing_resume_rejected(self) -> None:
        with self._isolated_env(resume_dir=self.empty_resume_dir):
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "fresh@acme.example",
                    "company_name": "Acme",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["eligible"])
        self.assertFalse(data["resume_ready"])
        self.assertEqual(data["rejection_code"], "missing_resume")

    def test_08_missing_database_handled_gracefully(self) -> None:
        missing_db = self.tmp / "does_not_exist.db"
        with self._isolated_env(db_path=missing_db):
            resp = self.client.post(
                "/api/quick-apply/preview",
                json={
                    "recruiter_email": "fresh@acme.example",
                    "company_name": "Acme",
                    "position": "QA Engineer",
                },
            )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertFalse(data["eligible"])
        self.assertFalse(data["db_available"])
        self.assertEqual(data["rejection_code"], "database_unavailable")

    def test_09_repeated_idempotency_key_and_sql_key_conflict(self) -> None:
        payload = {
            "recruiter_email": "fresh@acme.example",
            "company_name": "Acme",
            "position": "QA Engineer",
            "idempotency_key": "qa-dryrun-key-0001",
            "dry_run": True,
        }
        with self._isolated_env():
            first = self.client.post("/api/quick-apply/submit", json=payload).json()
            second = self.client.post("/api/quick-apply/submit", json=payload).json()

            # Simulate restart by clearing in-memory cache; SQLite key still blocks
            qa_svc.clear_dry_run_idempotency_cache()
            sql_conflict = self.client.post(
                "/api/quick-apply/submit",
                json={**payload, "idempotency_key": "existing-sql-key-1234"},
            ).json()

        self.assertEqual(first["status"], "dry_run_validated")
        self.assertFalse(first["email_sent"])
        self.assertFalse(first["db_written"])
        self.assertFalse(first["idempotent_replay"])
        self.assertTrue(second["idempotent_replay"])
        self.assertEqual(sql_conflict["status"], "rejected")
        self.assertEqual(sql_conflict["rejection_code"], "duplicate_idempotency_key")

    def test_10_dry_run_false_unconditionally_rejected_403(self) -> None:
        resp = self.client.post(
            "/api/quick-apply/submit",
            json={
                "recruiter_email": "fresh@acme.example",
                "company_name": "Acme",
                "position": "QA Engineer",
                "idempotency_key": "qa-dryrun-key-0002",
                "dry_run": False,
            },
        )
        self.assertEqual(resp.status_code, 403)
        self.assertIn("DRY-RUN ONLY", resp.json()["detail"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
