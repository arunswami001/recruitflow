export type DataMode = 'live' | 'demo'

export type NavSection =
  | 'overview'
  | 'applications'
  | 'quick-apply'
  | 'automation'
  | 'email-tracking'
  | 'audit-logs'
  | 'system-health'
  | 'settings'

export type ApplicationStatus =
  | 'Sent'
  | 'Pending'
  | 'Pending Confirmation'
  | 'Failed'
  | 'Duplicate'
  | 'Skipped'

export type ReplyStatus = 'No Reply' | 'Replied' | 'Positive' | 'Interview' | 'Rejected' | 'Bounced'

export interface ApplicationLifecycleStep {
  step: string
  timestampIst: string
  state: 'completed' | 'pending' | 'warning' | 'error'
  detail: string
}

export interface ApplicationRecord {
  id: string
  recruiterEmail: string
  recruiterName: string
  companyName: string
  position: string
  status: ApplicationStatus
  replyStatus: ReplyStatus
  submittedAtIst: string
  sortKey: number
  messageId: string
  source: 'Daily Batch' | 'Telegram Intake' | 'Quick Apply (Demo)'
  subject?: string
  resumeFile?: string
  notes?: string
  lifecycle?: ApplicationLifecycleStep[]
}

export interface KpiMetric {
  id: string
  label: string
  value: string
  change: string
  trend: 'up' | 'down' | 'neutral'
  sublabel: string
  accent: 'indigo' | 'violet' | 'emerald' | 'amber' | 'rose' | 'blue'
}

export interface DailyOutreachPoint {
  date: string
  sent: number
  replies: number
  pending: number
  bounced: number
}

export interface WeeklyPerformancePoint {
  week: string
  sent: number
  replied: number
  bounced: number
}

export interface AutomationJobStatus {
  id: string
  name: string
  scheduleLabel: string
  triggerSource: string
  status: 'Active' | 'Paused' | 'Warning'
  lastRunIst: string
  nextRunIst: string
  summaryMetric: string
  description: string
}

export interface WorkflowExecutionSummary {
  runNumber: string
  workflowName: string
  triggerSource: string
  status: 'Success' | 'Recovered' | 'Failed'
  startedAtIst: string
  duration: string
  emailsProcessed: number
  duplicatesSkipped: number
  checkpointStatus: string
}

export interface WorkflowRunRecord {
  id: string
  workflow: 'daily_outreach.yml' | 'telegram_intake.yml'
  triggerSource: string
  status: 'Success' | 'Recovered' | 'Failed'
  startedAtIst: string
  duration: string
  sentCount: number
  skippedCount: number
  failedCount: number
  note: string
}

export type EmailDeliveryState = 'Delivered' | 'Replied' | 'Bounced' | 'Pending Confirmation'

export interface EmailTrackingRecord {
  id: string
  recipientEmail: string
  recruiterName: string
  companyName: string
  subject: string
  messageId: string
  deliveryState: EmailDeliveryState
  smtpCode: string
  timestampIst: string
  source: 'Daily Batch' | 'Telegram Intake' | 'Quick Apply (Demo)'
  snippet: string
}

export type AuditCategory =
  | 'Lifecycle'
  | 'Duplicate Detection'
  | 'SMTP Errors'
  | 'Recovery Events'
  | 'Execution History'

export interface AuditLogEntry {
  id: string
  category: AuditCategory
  severity: 'Info' | 'Success' | 'Warning' | 'Error'
  title: string
  detail: string
  entityRef: string
  timestampIst: string
}

export interface SystemHealthService {
  id: string
  name: string
  subtitle: string
  status: 'Healthy' | 'Degraded'
  latencyMs: number
  uptime: string
  details: string[]
}
