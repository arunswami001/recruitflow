"""
RecruitFlow Stage 2 FastAPI Local Server (Read-Only + Dry-Run Quick Apply).

Binds strictly to 127.0.0.1:8000 with CORS restricted to http://localhost:5173.
Zero database writes, zero SMTP calls, zero live email sending.
"""

from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.db_reader import (
    get_application_detail,
    get_applications_list,
    get_audit_logs,
    get_automation_status,
    get_email_tracking,
    get_health_status,
    get_overview_data,
)
from backend.quick_apply_service import (
    preview_quick_apply,
    submit_quick_apply_dry_run,
)

app = FastAPI(
    title="RecruitFlow Local API (Read-Only + Dry-Run Quick Apply)",
    version="2.0.0-stage2c1",
    description="Read-only local API (?mode=ro) and strictly dry-run Quick Apply endpoints.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


class QuickApplyPreviewRequest(BaseModel):
    recruiter_email: str = Field(..., min_length=3, max_length=254)
    recruiter_name: str = Field(default="", max_length=120)
    company_name: str = Field(..., min_length=1, max_length=120)
    position: str = Field(..., min_length=1, max_length=120)
    template_tone: Literal["qa-automation", "sdet-python"] = "qa-automation"


class QuickApplySubmitRequest(QuickApplyPreviewRequest):
    idempotency_key: str = Field(..., min_length=8, max_length=128)
    dry_run: bool = True


@app.get("/api/health")
def api_health():
    return get_health_status()


@app.get("/api/overview")
def api_overview(days: int = Query(default=14, ge=1, le=90)):
    return get_overview_data(days=days)


@app.get("/api/applications")
def api_applications(
    search: str = Query(default="", max_length=120),
    status: Literal[
        "All", "Sent", "Pending", "Replied", "Bounced", "Failed", "Duplicate"
    ] = "All",
    source: Literal["All", "daily_batch", "telegram_intake"] = "All",
    sort_by: Literal[
        "updated_at", "company_name", "outreach_status", "last_contact_date"
    ] = "updated_at",
    sort_dir: Literal["asc", "desc"] = "desc",
    page: int = Query(default=1, ge=1, le=1000),
    page_size: int = Query(default=20, ge=1, le=100),
):
    return get_applications_list(
        search=search,
        status=status,
        source=source,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )


@app.get("/api/applications/{email}")
def api_application_detail(email: str):
    result = get_application_detail(email=email)
    if not result["available"]:
        raise HTTPException(status_code=503, detail=result["reason"])
    if result["record"] is None:
        raise HTTPException(status_code=404, detail="Application record not found")
    return result


@app.get("/api/email-tracking")
def api_email_tracking(
    search: str = Query(default="", max_length=120),
    state: Literal[
        "All", "Delivered", "Replied", "Bounced", "Pending Confirmation"
    ] = "All",
    limit: int = Query(default=50, ge=1, le=200),
):
    return get_email_tracking(search=search, state=state, limit=limit)


@app.get("/api/audit-logs")
def api_audit_logs(
    category: Literal[
        "All", "Lifecycle", "Duplicate Detection", "SMTP Errors", "Recovery Events"
    ] = "All",
    search: str = Query(default="", max_length=120),
    limit: int = Query(default=50, ge=1, le=200),
):
    return get_audit_logs(category=category, search=search, limit=limit)


@app.get("/api/automation")
def api_automation():
    return get_automation_status()


@app.post("/api/quick-apply/preview")
def api_quick_apply_preview(payload: QuickApplyPreviewRequest):
    return preview_quick_apply(
        recruiter_email=payload.recruiter_email,
        recruiter_name=payload.recruiter_name,
        company_name=payload.company_name,
        position=payload.position,
        template_tone=payload.template_tone,
    )


@app.post("/api/quick-apply/submit")
def api_quick_apply_submit(payload: QuickApplySubmitRequest):
    if payload.dry_run is not True:
        raise HTTPException(
            status_code=403,
            detail="Live email sending is disabled in Stage 2C-1 (DRY-RUN ONLY).",
        )
    return submit_quick_apply_dry_run(
        recruiter_email=payload.recruiter_email,
        recruiter_name=payload.recruiter_name,
        company_name=payload.company_name,
        position=payload.position,
        template_tone=payload.template_tone,
        idempotency_key=payload.idempotency_key,
        dry_run=payload.dry_run,
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
