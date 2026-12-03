import { useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Database,
  Eye,
  FileText,
  Loader2,
  Mail,
  Paperclip,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  recruitFlowApi,
  type ApiQuickApplyPreviewResponse,
  type ApiQuickApplySubmitResponse,
} from '@/lib/api'
import { cn } from '@/lib/utils'
import { type ApplicationRecord, type DataMode, type NavSection } from '@/types/recruitflow'

interface QuickApplyPageProps {
  existingApplications: ApplicationRecord[]
  dataMode: DataMode
  onSwitchToDemo: () => void
  onSubmitApplication: (record: ApplicationRecord) => void
  onNavigate: (section: NavSection) => void
  onShowDemoNotice: (message: string) => void
}

type TemplateTone = 'qa-automation' | 'sdet-python'

interface FormErrors {
  recruiterEmail?: string
  companyName?: string
  position?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function createIdempotencyKey(): string {
  const rand = Math.random().toString(36).slice(2, 8)
  return `qa-ui-${Date.now()}-${rand}`
}

export function QuickApplyPage({
  existingApplications,
  dataMode,
  onSwitchToDemo,
  onSubmitApplication,
  onNavigate,
  onShowDemoNotice,
}: QuickApplyPageProps) {
  const [recruiterEmail, setRecruiterEmail] = useState('')
  const [recruiterName, setRecruiterName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [position, setPosition] = useState('QA Automation Engineer')
  const [templateTone, setTemplateTone] = useState<TemplateTone>('qa-automation')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [showResumePreview, setShowResumePreview] = useState(false)

  const [lastDemoSubmitted, setLastDemoSubmitted] = useState<ApplicationRecord | null>(null)
  const [apiPreview, setApiPreview] = useState<ApiQuickApplyPreviewResponse | null>(null)
  const [apiSubmitResult, setApiSubmitResult] = useState<ApiQuickApplySubmitResponse | null>(null)
  const [apiError, setApiError] = useState<string | null>(null)
  const [lastIdempotencyKey, setLastIdempotencyKey] = useState<string | null>(null)

  const normalizedEmail = recruiterEmail.trim().toLowerCase()

  const demoDuplicateMatch = useMemo(() => {
    if (dataMode === 'live') return null
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) return null
    return (
      existingApplications.find(
        (item) => item.recruiterEmail.toLowerCase() === normalizedEmail,
      ) ?? null
    )
  }, [dataMode, existingApplications, normalizedEmail])

  const previewRecipient = recruiterName.trim() || 'Hiring Team'
  const previewCompany = companyName.trim() || '[Company Name]'
  const previewRole = position.trim() || '[Job Role]'
  const defaultSubject = `Application for ${previewRole} — Arun Swami`

  const defaultBody = useMemo(() => {
    if (templateTone === 'sdet-python') {
      return [
        `Hi ${previewRecipient},`,
        '',
        `I hope you're doing well. I am writing to express my interest in the ${previewRole} opportunity at ${previewCompany}.`,
        '',
        `I bring hands-on experience building automated test suites in Python, Playwright, Selenium, and REST API frameworks integrated into GitHub Actions CI/CD pipelines. I focus on reliable regression coverage, flaky-test elimination, and fast release verification.`,
        '',
        `I have attached my resume (Arun_Swami_QA_Engineer_Resume.pdf) for your review. I would welcome the chance to discuss how I can contribute to ${previewCompany}'s quality engineering team.`,
        '',
        'Best regards,',
        'Arun Swami',
        'QA Automation / SDET Engineer',
      ].join('\n')
    }

    return [
      `Hi ${previewRecipient},`,
      '',
      `I am reaching out regarding ${previewRole} openings at ${previewCompany}.`,
      '',
      `With practical experience across UI & API test automation, SQL validation, CI/CD test pipelines, and defect triage, I enjoy helping engineering teams ship reliable releases faster with minimal manual regression effort.`,
      '',
      `Please find my resume attached (Arun_Swami_QA_Engineer_Resume.pdf). Thank you for your time, and I look forward to connecting.`,
      '',
      'Best regards,',
      'Arun Swami',
      'QA Automation Engineer',
    ].join('\n')
  }, [previewCompany, previewRecipient, previewRole, templateTone])

  const validate = (): FormErrors => {
    const next: FormErrors = {}
    if (!recruiterEmail.trim()) {
      next.recruiterEmail = 'Recruiter email is required.'
    } else if (!EMAIL_REGEX.test(recruiterEmail.trim())) {
      next.recruiterEmail = 'Enter a valid email address (e.g., hr@company.example).'
    }
    if (!companyName.trim()) {
      next.companyName = 'Company name is required.'
    }
    if (!position.trim()) {
      next.position = 'Job role is required.'
    }
    return next
  }

  const handleFillSample = () => {
    setRecruiterEmail('talent.lead@cloudscale-qa.example')
    setRecruiterName('Sneha Kulkarni')
    setCompanyName('CloudScale QA')
    setPosition('Senior QA Automation Engineer')
    setErrors({})
    setLastDemoSubmitted(null)
    setApiPreview(null)
    setApiSubmitResult(null)
    setApiError(null)
  }

  const handleReset = () => {
    setRecruiterEmail('')
    setRecruiterName('')
    setCompanyName('')
    setPosition('QA Automation Engineer')
    setErrors({})
    setLastDemoSubmitted(null)
    setApiPreview(null)
    setApiSubmitResult(null)
    setApiError(null)
    setLastIdempotencyKey(null)
  }

  const handleApiPreview = async () => {
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsPreviewing(true)
    setApiError(null)
    try {
      const res = await recruitFlowApi.quickApplyPreview({
        recruiter_email: recruiterEmail.trim(),
        recruiter_name: recruiterName.trim(),
        company_name: companyName.trim(),
        position: position.trim(),
        template_tone: templateTone,
      })
      setApiPreview(res)
      onShowDemoNotice(
        res.eligible
          ? 'Live API dry-run preview verified: eligible for outreach.'
          : `Live API check flagged: ${res.rejection_code || 'not eligible'}.`,
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach local FastAPI server.'
      setApiError(msg)
    } finally {
      setIsPreviewing(false)
    }
  }

  const runDryRunSubmit = async (overrideKey?: string) => {
    const key = overrideKey || createIdempotencyKey()
    setIsSubmitting(true)
    setApiError(null)
    try {
      const res = await recruitFlowApi.quickApplySubmitDryRun({
        recruiter_email: recruiterEmail.trim(),
        recruiter_name: recruiterName.trim(),
        company_name: companyName.trim(),
        position: position.trim(),
        template_tone: templateTone,
        idempotency_key: key,
        dry_run: true,
      })
      setApiSubmitResult(res)
      setLastIdempotencyKey(key)
      onShowDemoNotice(
        res.status === 'dry_run_validated'
          ? res.idempotent_replay
            ? 'Idempotent replay verified (no duplicate processing, no email sent).'
            : 'Dry-run validated via FastAPI (zero SMTP calls, zero DB writes).'
          : `Dry-run rejected: ${res.rejection_code || res.detail}`,
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reach local FastAPI server.'
      setApiError(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (dataMode === 'live') {
      void runDryRunSubmit()
      return
    }

    setIsSubmitting(true)
    const now = new Date()
    const istTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    })
    const randomNum = Math.floor(2500 + Math.random() * 7000)

    window.setTimeout(() => {
      const newRecord: ApplicationRecord = {
        id: `APP-${randomNum}`,
        recruiterEmail: recruiterEmail.trim(),
        recruiterName: recruiterName.trim() || 'Hiring Team',
        companyName: companyName.trim(),
        position: position.trim(),
        status: demoDuplicateMatch ? 'Duplicate' : 'Sent',
        replyStatus: 'No Reply',
        submittedAtIst: `Dec 02, ${istTime} IST`,
        sortKey: Number(`20261202${istTime.replace(':', '')}`),
        messageId: `<rf-demo-${randomNum}@recruitflow.local>`,
        source: 'Quick Apply (Demo)',
        subject: defaultSubject,
        resumeFile: 'Arun_Swami_QA_Engineer_Resume.pdf',
        notes: demoDuplicateMatch
          ? `Simulated duplicate check flagged against ${demoDuplicateMatch.id} (DEMO MODE).`
          : 'Simulated Quick Apply submission added to in-memory Demo Records. Zero real email sent.',
        lifecycle: [
          {
            step: 'Quick Apply Form Validated',
            timestampIst: `Dec 02, ${istTime} IST`,
            state: 'completed',
            detail: 'Validated email format, company, role, and attached resume preview.',
          },
          {
            step: demoDuplicateMatch ? 'Duplicate Guardrail Triggered' : 'Simulated Dispatch Complete',
            timestampIst: `Dec 02, ${istTime} IST`,
            state: demoDuplicateMatch ? 'warning' : 'completed',
            detail: demoDuplicateMatch
              ? `Matched existing record ${demoDuplicateMatch.id} for ${recruiterEmail.trim()}.`
              : 'Added to in-memory Applications list in DEMO MODE (no SMTP connection).',
          },
        ],
      }

      onSubmitApplication(newRecord)
      setLastDemoSubmitted(newRecord)
      setIsSubmitting(false)
      onShowDemoNotice(
        demoDuplicateMatch
          ? `Simulated duplicate recorded for ${newRecord.companyName} (DEMO MODE — no email sent).`
          : `Simulated application to ${newRecord.companyName} added to Demo Records (no email sent).`,
      )
    }, 550)
  }

  const displayedSubject =
    dataMode === 'live' && apiPreview ? apiPreview.preview.subject : defaultSubject
  const displayedBody =
    dataMode === 'live' && apiPreview ? apiPreview.preview.plain_body : defaultBody
  const displayedResumeFile =
    dataMode === 'live' && apiPreview?.resume_file
      ? apiPreview.resume_file
      : 'Arun_Swami_QA_Engineer_Resume.pdf'

  return (
    <div className="space-y-6">
      {/* Safety Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            {dataMode === 'live' ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · DRY-RUN ONLY (Zero Real Emails / Zero DB Writes)</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                <span>DEMO MODE · Simulated Quick Apply Workspace</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {dataMode === 'live'
              ? 'Connected to POST /api/quick-apply/preview and /submit with dry_run: true enforced. Real SQLite writes and SMTP remain permanently disabled.'
              : 'Submitting this form simulates validation, duplicate checking, and record creation in memory only. No real Gmail SMTP emails are sent.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleFillSample}>
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Fill Sample Lead
          </Button>
          <Button variant="outline" size="sm" onClick={handleReset}>
            Clear Form
          </Button>
        </div>
      </div>

      {dataMode === 'live' && apiError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{apiError} Ensure Uvicorn is running at http://127.0.0.1:8000.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Composer Form + Resume Attachment */}
        <div className="space-y-5 xl:col-span-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Recruiter &amp; Role Details</CardTitle>
                  <CardDescription>
                    Enter target recruiter details to verify eligibility and run dry-run validation
                  </CardDescription>
                </div>
                <Badge variant="amber">DRY-RUN ONLY</Badge>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {/* Recruiter Email */}
                <div>
                  <label
                    htmlFor="qa-recruiter-email"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Recruiter Email <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="qa-recruiter-email"
                      type="email"
                      value={recruiterEmail}
                      onChange={(e) => {
                        setRecruiterEmail(e.target.value)
                        setApiPreview(null)
                        setApiSubmitResult(null)
                        if (errors.recruiterEmail) {
                          setErrors((prev) => ({ ...prev, recruiterEmail: undefined }))
                        }
                      }}
                      placeholder="e.g. talent@company.example"
                      className={cn(
                        'h-10 w-full rounded-xl border bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500',
                        errors.recruiterEmail
                          ? 'border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-800',
                      )}
                    />
                  </div>
                  {errors.recruiterEmail && (
                    <p className="mt-1 text-xs text-rose-500">{errors.recruiterEmail}</p>
                  )}
                </div>

                {/* Demo Duplicate Guardrail Warning */}
                {demoDuplicateMatch && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    <div>
                      <span className="font-semibold">Duplicate Guardrail Notice:</span>{' '}
                      {demoDuplicateMatch.recruiterEmail} already exists in Demo Records ({demoDuplicateMatch.id} · {demoDuplicateMatch.companyName}).
                    </div>
                  </div>
                )}

                {/* Recruiter Name */}
                <div>
                  <label
                    htmlFor="qa-recruiter-name"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Recruiter Name <span className="text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="qa-recruiter-name"
                      type="text"
                      value={recruiterName}
                      onChange={(e) => {
                        setRecruiterName(e.target.value)
                        setApiPreview(null)
                      }}
                      placeholder="Defaults to Hiring Team"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>

                {/* Company Name */}
                <div>
                  <label
                    htmlFor="qa-company-name"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="qa-company-name"
                      type="text"
                      value={companyName}
                      onChange={(e) => {
                        setCompanyName(e.target.value)
                        setApiPreview(null)
                        if (errors.companyName) {
                          setErrors((prev) => ({ ...prev, companyName: undefined }))
                        }
                      }}
                      placeholder="e.g. VeloxCloud Systems"
                      className={cn(
                        'h-10 w-full rounded-xl border bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500',
                        errors.companyName
                          ? 'border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-800',
                      )}
                    />
                  </div>
                  {errors.companyName && (
                    <p className="mt-1 text-xs text-rose-500">{errors.companyName}</p>
                  )}
                </div>

                {/* Job Role */}
                <div>
                  <label
                    htmlFor="qa-job-role"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Job Role <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="qa-job-role"
                      type="text"
                      value={position}
                      onChange={(e) => {
                        setPosition(e.target.value)
                        setApiPreview(null)
                        if (errors.position) {
                          setErrors((prev) => ({ ...prev, position: undefined }))
                        }
                      }}
                      placeholder="e.g. QA Automation Engineer"
                      className={cn(
                        'h-10 w-full rounded-xl border bg-slate-50/80 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500',
                        errors.position
                          ? 'border-rose-500 focus:ring-rose-500/20'
                          : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-800',
                      )}
                    />
                  </div>
                  {errors.position && (
                    <p className="mt-1 text-xs text-rose-500">{errors.position}</p>
                  )}
                </div>

                {/* Template Tone Selector */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Outreach Template Focus
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'qa-automation' as const, label: 'QA Automation' },
                      { id: 'sdet-python' as const, label: 'SDET · Playwright & Python' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTemplateTone(opt.id)
                          setApiPreview(null)
                        }}
                        className={cn(
                          'rounded-xl border px-3 py-2 text-xs font-medium transition-all',
                          templateTone === opt.id
                            ? 'border-indigo-500/50 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#111a2e]/70 dark:text-slate-400',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resume Attachment Preview Card */}
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-[#111a2e]/70">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {displayedResumeFile}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {dataMode === 'live' && apiPreview
                            ? apiPreview.resume_ready
                              ? 'Verified in resume/ directory'
                              : 'Missing resume PDF'
                            : 'PDF Attachment (Dry-Run)'}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowResumePreview((prev) => !prev)}
                      className="shrink-0 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {showResumePreview ? 'Hide' : 'Preview'}
                    </Button>
                  </div>

                  {showResumePreview && (
                    <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        Arun Swami — QA Automation / SDET Profile Summary
                      </div>
                      <p>
                        Core Stack: Python, Playwright, Selenium, Pytest, REST API Testing, SQL, GitHub Actions CI/CD.
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2 sm:flex-row">
                  {dataMode === 'live' && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      disabled={isPreviewing}
                      onClick={handleApiPreview}
                      className="sm:flex-1"
                    >
                      {isPreviewing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Checking...
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-4 w-4" />
                          Verify &amp; Preview
                        </>
                      )}
                    </Button>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isSubmitting}
                    className="sm:flex-1"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Running Dry-Run...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        {dataMode === 'live' ? 'Submit Dry-Run (API)' : 'Submit Application (Demo)'}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Live Email Preview & Dry-Run Results */}
        <div className="space-y-5 xl:col-span-7">
          {/* Backend Eligibility Card (Live API Mode) */}
          {dataMode === 'live' && apiPreview && (
            <Card
              className={cn(
                apiPreview.eligible
                  ? 'border-emerald-500/35 bg-emerald-500/5'
                  : 'border-rose-500/35 bg-rose-500/5',
              )}
            >
              <CardContent className="space-y-2 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    {apiPreview.eligible ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-rose-500" />
                    )}
                    <span>
                      {apiPreview.eligible
                        ? 'Backend Dry-Run Eligibility: Passed'
                        : `Blocked: ${apiPreview.rejection_code}`}
                    </span>
                  </div>
                  {apiPreview.quota && (
                    <Badge variant="indigo">
                      Quota: {apiPreview.quota.used_today ?? '?'} / {apiPreview.quota.limit} ({apiPreview.quota.date_ist})
                    </Badge>
                  )}
                </div>
                {apiPreview.rejection_reason && (
                  <p className="text-rose-700 dark:text-rose-300">{apiPreview.rejection_reason}</p>
                )}
                {apiPreview.stale_warning && (
                  <p className="text-amber-700 dark:text-amber-300">
                    Stale DB Notice: {apiPreview.stale_warning}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Email Preview</CardTitle>
                <CardDescription>
                  {dataMode === 'live' && apiPreview
                    ? `Generated by backend /api/quick-apply/preview at ${apiPreview.checked_at_ist}`
                    : 'Real-time message preview generated from your form inputs'}
                </CardDescription>
              </div>
              <Badge variant={dataMode === 'live' ? 'emerald' : 'amber'}>
                {dataMode === 'live' ? 'Dry-Run API' : 'Simulated Preview'}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400">
                    To:
                  </span>
                  <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                    {recruiterEmail.trim() || 'recruiter@company.example'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400">
                    Subject:
                  </span>
                  <span className="truncate font-semibold text-indigo-600 dark:text-indigo-300">
                    {displayedSubject}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 font-medium text-slate-500 dark:text-slate-400">
                    Attach:
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                    <Paperclip className="h-3 w-3 text-blue-500" />
                    {displayedResumeFile}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-4 font-sans text-sm leading-relaxed text-slate-700 whitespace-pre-line dark:border-slate-800 dark:bg-[#090e1a] dark:text-slate-200">
                {displayedBody}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>
                  Dry-run safety active: SMTP sending and SQLite writes are disabled.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Live Dry-Run API Submission Result Card */}
          {dataMode === 'live' && apiSubmitResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Card
                className={cn(
                  apiSubmitResult.status === 'dry_run_validated'
                    ? 'border-emerald-500/35 bg-emerald-500/5'
                    : 'border-rose-500/35 bg-rose-500/5',
                )}
              >
                <CardContent className="space-y-3 p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {apiSubmitResult.status === 'dry_run_validated' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-rose-500" />
                      )}
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {apiSubmitResult.status === 'dry_run_validated'
                          ? 'Dry-Run Validated (No Email Sent)'
                          : `Dry-Run Rejected (${apiSubmitResult.rejection_code})`}
                      </span>
                      {apiSubmitResult.idempotent_replay && (
                        <Badge variant="indigo">Idempotent Replay</Badge>
                      )}
                    </div>
                    <Badge variant="amber">dry_run: true</Badge>
                  </div>

                  <p className="text-slate-600 dark:text-slate-300">{apiSubmitResult.detail}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">
                      Key: {apiSubmitResult.idempotency_key || lastIdempotencyKey}
                    </span>
                    <span>
                      email_sent={String(apiSubmitResult.email_sent)} · db_written=
                      {String(apiSubmitResult.db_written)}
                    </span>
                  </div>

                  {lastIdempotencyKey && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() => void runDryRunSubmit(lastIdempotencyKey)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Test Idempotent Replay (Same Key)
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Demo Mode Submission Result Card */}
          {dataMode === 'demo' && lastDemoSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Card className="border-emerald-500/35 bg-emerald-500/5">
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        Simulated Submission Recorded ({lastDemoSubmitted.id})
                      </span>
                      <Badge variant="amber">DEMO MODE</Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {lastDemoSubmitted.companyName} · {lastDemoSubmitted.position} ({lastDemoSubmitted.status}) — {lastDemoSubmitted.submittedAtIst}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      Message-ID: {lastDemoSubmitted.messageId}
                    </p>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate('applications')}
                    className="shrink-0"
                  >
                    View in Applications
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
