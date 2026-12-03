import {
  type ApplicationLifecycleStep,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuditLogEntry,
  type EmailDeliveryState,
  type EmailTrackingRecord,
  type ReplyStatus,
} from '@/types/recruitflow'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://127.0.0.1:8000'

async function fetchJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) {
    throw new Error(`API ${path} failed with status ${response.status}`)
  }
  return (await response.json()) as T
}

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) {
    let detail = `API ${path} failed with status ${response.status}`
    try {
      const errJson = (await response.json()) as { detail?: string }
      if (errJson?.detail) detail = errJson.detail
    } catch {
      // Keep default status error
    }
    throw new Error(detail)
  }
  return (await response.json()) as T
}

export interface ApiHealthResponse {
  status: 'healthy' | 'degraded'
  mode: string
  checked_at_ist: string
  database: {
    available: boolean
    read_only: boolean
    integrity: string
    reason: string | null
    tables: string[]
  }
  metrics_file: {
    available: boolean
    reason: string | null
  }
  resume: {
    available: boolean
    files: string[]
  }
}

export interface ApiOverviewResponse {
  available: boolean
  reason: string | null
  kpis: {
    total_recruiters_contacted: number
    emails_sent: number
    replies_received: number
    pending_applications: number
    bounced_emails: number
    response_rate_percent: number
    daily_quota: {
      used_today: number
      limit: number
      date_ist: string
    }
  } | null
  daily_activity: Array<{
    day: string
    sent: number
    replies: number
    pending: number
    bounced: number
  }>
  recent_activity: Array<Record<string, unknown>>
  latest_run: {
    available: boolean
    reason: string | null
    data: Record<string, unknown> | null
  }
}

export interface ApiApplicationsResponse {
  available: boolean
  reason: string | null
  items: Array<Record<string, unknown>>
  total: number
  page: number
  page_size: number
}

export interface ApiApplicationDetailResponse {
  available: boolean
  reason: string | null
  record: {
    recruiter: Record<string, unknown>
    application_requests: Array<Record<string, unknown>>
    outreach_logs: Array<Record<string, unknown>>
  } | null
}

export interface ApiEmailTrackingResponse {
  available: boolean
  reason: string | null
  summary: {
    sent_emails: number
    replies_received: number
    bounced_emails: number
    delivery_rate_percent: number
  } | null
  items: Array<Record<string, unknown>>
  limitation?: string
}

export interface ApiAuditLogsResponse {
  available: boolean
  reason: string | null
  items: Array<{
    id: number
    recruiter_email: string
    action: string
    status: string
    details: string
    created_at: string
  }>
}

export interface ApiAutomationResponse {
  available: boolean
  limitation: string
  schedules: Array<{
    id: string
    name: string
    workflow: string
    schedule_ist: string
    trigger_source: string
  }>
  daily_quota: {
    used_today: number
    limit: number
    date_ist: string
  }
  latest_run: {
    available: boolean
    reason: string | null
    data: {
      start_time_ist?: string
      end_time_ist?: string
      duration_seconds?: number
      processed?: number
      sent?: number
      failed?: number
      skipped?: number
      replies_synced?: number
      bounces_detected?: number
      daily_cap_reached?: boolean
      error_summary?: string
    } | null
  }
  bot_state: Array<{ key: string; value: string; updated_at: string }>
}

export interface ApiQuickApplyPreviewRequest {
  recruiter_email: string
  recruiter_name: string
  company_name: string
  position: string
  template_tone: 'qa-automation' | 'sdet-python'
}

export interface ApiQuickApplyQuota {
  used_today: number | null
  limit: number
  date_ist: string
  quota_reached?: boolean
}

export interface ApiQuickApplyPreviewResponse {
  mode: string
  valid_email: boolean
  eligible: boolean
  rejection_code: string | null
  rejection_reason: string | null
  db_available: boolean
  stale_warning: string | null
  resume_ready: boolean
  resume_file: string | null
  quota: ApiQuickApplyQuota | null
  preview: {
    to: string
    subject: string
    plain_body: string
  }
  checked_at_ist: string
}

export interface ApiQuickApplySubmitRequest extends ApiQuickApplyPreviewRequest {
  idempotency_key: string
  dry_run: true
}

export interface ApiQuickApplySubmitResponse {
  status: 'dry_run_validated' | 'rejected'
  dry_run: boolean
  email_sent: boolean
  db_written: boolean
  idempotent_replay?: boolean
  idempotency_key?: string
  rejection_code?: string | null
  recruiter_email?: string
  company_name?: string
  position?: string
  subject?: string
  resume_file?: string
  stale_warning?: string | null
  quota?: ApiQuickApplyQuota | null
  detail: string
  checked_at_ist: string
}

function normalizeStatus(raw: unknown): ApplicationStatus {
  const s = String(raw || '').trim()
  if (s === 'Sent') return 'Sent'
  if (s === 'Pending Confirmation' || s === 'Unknown / Pending Confirmation') {
    return 'Pending Confirmation'
  }
  if (s === 'Pending' || s === 'Drafted') return 'Pending'
  if (s === 'Failed') return 'Failed'
  if (s === 'Duplicate') return 'Duplicate'
  if (s === 'Skipped') return 'Skipped'
  return 'Pending'
}

function normalizeReplyStatus(raw: unknown): ReplyStatus {
  const r = String(raw || '').trim()
  if (r === 'Interview') return 'Interview'
  if (r === 'Positive' || r === 'Interested') return 'Positive'
  if (r === 'Replied') return 'Replied'
  if (r === 'Rejected') return 'Rejected'
  if (r === 'Bounced') return 'Bounced'
  return 'No Reply'
}

function normalizeSource(raw: unknown): ApplicationRecord['source'] {
  const s = String(raw || '').toLowerCase()
  if (s.includes('telegram')) return 'Telegram Intake'
  return 'Daily Batch'
}

export function mapApiRowToApplication(
  row: Record<string, unknown>,
  idx: number,
): ApplicationRecord {
  const email = String(row.recruiter_email || '')
  const company = String(row.company_name || '').trim() || email.split('@')[1] || 'Unknown Company'
  const subject = String(row.previous_email_subject || '')
  const position =
    String(row.position || '').trim() ||
    (subject.replace(/^Application for\s+/i, '').trim() || 'QA Engineer')
  const updated = String(row.updated_at || row.created_at_ist || row.last_contact_date || '')
  const numericSort = Number(updated.replace(/[^0-9]/g, '').slice(0, 12)) || idx

  return {
    id: `DB-${idx + 1}`,
    recruiterEmail: email,
    recruiterName: String(row.recruiter_name || '').trim() || 'Recruiter',
    companyName: company,
    position,
    status: normalizeStatus(row.lifecycle_status || row.outreach_status),
    replyStatus: normalizeReplyStatus(row.reply_status),
    submittedAtIst: String(row.last_contact_date || row.created_at_ist || updated || '—'),
    sortKey: numericSort,
    messageId: String(row.sent_message_id || row.message_id || '—'),
    source: normalizeSource(row.source),
    subject: subject || undefined,
    notes: String(row.error_detail || '').trim() || undefined,
  }
}

export function mapApiDetailToLifecycle(
  detail: ApiApplicationDetailResponse['record'],
): ApplicationLifecycleStep[] {
  if (!detail) return []
  const steps: ApplicationLifecycleStep[] = []
  for (const req of detail.application_requests) {
    const st = String(req.lifecycle_status || '')
    steps.push({
      step: `Request: ${st || 'Recorded'}`,
      timestampIst: String(req.updated_at_ist || req.created_at_ist || '—'),
      state:
        st === 'Sent'
          ? 'completed'
          : st === 'Failed'
            ? 'error'
            : st === 'Duplicate' || st.includes('Pending')
              ? 'warning'
              : 'pending',
      detail: String(req.error_detail || `Source: ${req.source || 'intake'} · Position: ${req.position || 'QA Engineer'}`),
    })
  }
  for (const log of detail.outreach_logs) {
    const st = String(log.status || '')
    steps.push({
      step: `Log: ${String(log.action || 'event')}`,
      timestampIst: String(log.created_at || '—'),
      state:
        st === 'Sent' || st === 'Success'
          ? 'completed'
          : st === 'Failed' || st === 'Error'
            ? 'error'
            : st === 'Duplicate' || st === 'Skipped'
              ? 'warning'
              : 'pending',
      detail: String(log.details || `Status: ${st}`),
    })
  }
  return steps
}

export function mapApiRowToEmailTracking(
  row: Record<string, unknown>,
  idx: number,
): EmailTrackingRecord {
  const outreach = String(row.outreach_status || '')
  const reply = String(row.reply_status || '')
  let deliveryState: EmailDeliveryState = 'Delivered'
  if (reply === 'Bounced') deliveryState = 'Bounced'
  else if (['Replied', 'Positive', 'Interview', 'Interested'].includes(reply)) {
    deliveryState = 'Replied'
  } else if (outreach === 'Pending' || outreach === 'Pending Confirmation') {
    deliveryState = 'Pending Confirmation'
  }

  const email = String(row.recruiter_email || '')
  return {
    id: `DB-EML-${idx + 1}`,
    recipientEmail: email,
    recruiterName: String(row.recruiter_name || '').trim() || 'Recruiter',
    companyName: String(row.company_name || '').trim() || email.split('@')[1] || 'Company',
    subject: String(row.previous_email_subject || 'Outreach Email'),
    messageId: String(row.sent_message_id || '—'),
    deliveryState,
    smtpCode: `${outreach || 'Unknown'} · ${reply || 'No Reply'}`,
    timestampIst: String(row.last_contact_date || row.updated_at || '—'),
    source: 'Daily Batch',
    snippet: `Thread ID: ${String(row.thread_id || 'Not recorded')}. Raw email bodies are not stored in SQLite.`,
  }
}

export function mapApiAuditRow(row: ApiAuditLogsResponse['items'][number]): AuditLogEntry {
  const action = row.action.toLowerCase()
  const status = row.status.toLowerCase()

  let category: AuditLogEntry['category'] = 'Lifecycle'
  if (action.includes('duplicate') || status === 'duplicate' || status === 'skipped') {
    category = 'Duplicate Detection'
  } else if (status === 'failed' || status === 'error' || status === 'bounced' || action.includes('smtp')) {
    category = 'SMTP Errors'
  } else if (action.includes('recover') || action.includes('reconcil') || status.includes('pending')) {
    category = 'Recovery Events'
  }

  let severity: AuditLogEntry['severity'] = 'Info'
  if (status === 'sent' || status === 'success' || status === 'replied') severity = 'Success'
  else if (status === 'failed' || status === 'error' || status === 'bounced') severity = 'Error'
  else if (status === 'duplicate' || status === 'skipped' || status.includes('pending')) {
    severity = 'Warning'
  }

  return {
    id: `LOG-${row.id}`,
    category,
    severity,
    title: `${row.action} (${row.status})`,
    detail: row.details || `Recruiter: ${row.recruiter_email}`,
    entityRef: row.recruiter_email,
    timestampIst: row.created_at,
  }
}

export const recruitFlowApi = {
  health: (signal?: AbortSignal) => fetchJson<ApiHealthResponse>('/api/health', signal),
  overview: (days = 14, signal?: AbortSignal) =>
    fetchJson<ApiOverviewResponse>(`/api/overview?days=${days}`, signal),
  applications: (params: URLSearchParams, signal?: AbortSignal) =>
    fetchJson<ApiApplicationsResponse>(`/api/applications?${params.toString()}`, signal),
  applicationDetail: (email: string, signal?: AbortSignal) =>
    fetchJson<ApiApplicationDetailResponse>(
      `/api/applications/${encodeURIComponent(email)}`,
      signal,
    ),
  emailTracking: (params: URLSearchParams, signal?: AbortSignal) =>
    fetchJson<ApiEmailTrackingResponse>(`/api/email-tracking?${params.toString()}`, signal),
  auditLogs: (params: URLSearchParams, signal?: AbortSignal) =>
    fetchJson<ApiAuditLogsResponse>(`/api/audit-logs?${params.toString()}`, signal),
  automation: (signal?: AbortSignal) =>
    fetchJson<ApiAutomationResponse>('/api/automation', signal),
  quickApplyPreview: (payload: ApiQuickApplyPreviewRequest, signal?: AbortSignal) =>
    postJson<ApiQuickApplyPreviewResponse>('/api/quick-apply/preview', payload, signal),
  quickApplySubmitDryRun: (payload: ApiQuickApplySubmitRequest, signal?: AbortSignal) =>
    postJson<ApiQuickApplySubmitResponse>('/api/quick-apply/submit', payload, signal),
}
