import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Mail,
  ShieldAlert,
  User,
  X,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { type ApplicationLifecycleStep, type ApplicationRecord } from '@/types/recruitflow'

interface ApplicationDetailDrawerProps {
  record: ApplicationRecord | null
  onClose: () => void
  onCopy: (label: string, value: string) => void
}

function getStatusVariant(status: ApplicationRecord['status']) {
  switch (status) {
    case 'Sent':
      return 'emerald'
    case 'Pending':
    case 'Pending Confirmation':
      return 'amber'
    case 'Failed':
      return 'rose'
    case 'Duplicate':
    case 'Skipped':
      return 'slate'
  }
}

function getReplyVariant(reply: ApplicationRecord['replyStatus']) {
  switch (reply) {
    case 'Interview':
    case 'Positive':
      return 'indigo'
    case 'Replied':
      return 'blue'
    case 'Bounced':
    case 'Rejected':
      return 'rose'
    case 'No Reply':
      return 'outline'
  }
}

function buildDefaultLifecycle(record: ApplicationRecord): ApplicationLifecycleStep[] {
  if (record.lifecycle && record.lifecycle.length > 0) {
    return record.lifecycle
  }

  return [
    {
      step: `${record.source} Queued`,
      timestampIst: record.submittedAtIst,
      state: 'completed',
      detail: `Record ${record.id} created in simulated pipeline.`,
    },
    {
      step:
        record.status === 'Sent'
          ? 'SMTP Dispatch Confirmed'
          : record.status === 'Failed'
            ? 'Delivery Failed'
            : record.status === 'Duplicate'
              ? 'Duplicate Guardrail Triggered'
              : 'Pending Confirmation',
      timestampIst: record.submittedAtIst,
      state:
        record.status === 'Sent'
          ? 'completed'
          : record.status === 'Failed'
            ? 'error'
            : record.status === 'Duplicate'
              ? 'warning'
              : 'pending',
      detail: `Current delivery state: ${record.status}. Reply status: ${record.replyStatus}.`,
    },
  ]
}

export function ApplicationDetailDrawer({
  record,
  onClose,
  onCopy,
}: ApplicationDetailDrawerProps) {
  useEffect(() => {
    if (!record) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [record, onClose])

  const lifecycle = record ? buildDefaultLifecycle(record) : []

  return (
    <AnimatePresence>
      {record && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#090e1a]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800/80">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {record.id}
                  </span>
                  <Badge variant="amber">
                    <ShieldAlert className="h-3 w-3" />
                    DEMO MODE
                  </Badge>
                  <Badge variant={getStatusVariant(record.status)}>{record.status}</Badge>
                </div>
                <h2 className="mt-1.5 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  {record.companyName}
                </h2>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {record.position}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close application details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Recruiter Details */}
              <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#0b1120]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Recruiter &amp; Outreach Details
                </h3>

                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <User className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Recruiter</div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {record.recruiterName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Source</div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {record.source}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#111a2e]/70">
                  <div className="flex min-w-0 items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                      {record.recruiterEmail}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onCopy('Recruiter email', record.recruiterEmail)}
                    className="h-7 px-2 text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </Button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Reply Status:</span>
                    <Badge variant={getReplyVariant(record.replyStatus)}>{record.replyStatus}</Badge>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {record.submittedAtIst}
                  </span>
                </div>
              </section>

              {/* RFC 2822 Message-ID & Payload */}
              <section className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0b1120]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Email Envelope &amp; Attachment (Simulated)
                </h3>

                <div className="space-y-2 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Subject</div>
                    <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                      {record.subject ?? `Application for ${record.position} — Arun Swami`}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      RFC 2822 Message-ID
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#111a2e]/70">
                      <code className="truncate font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                        {record.messageId}
                      </code>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onCopy('Message-ID', record.messageId)}
                        className="h-7 shrink-0 px-2 text-[11px]"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <FileText className="h-3.5 w-3.5 text-blue-500" />
                    <span className="text-slate-600 dark:text-slate-300">
                      {record.resumeFile ?? 'Arun_Swami_QA_Automation_Resume.pdf'}
                    </span>
                  </div>
                </div>
              </section>

              {/* Notes if present */}
              {record.notes && (
                <section className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    Activity Note
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {record.notes}
                  </p>
                </section>
              )}

              {/* Application Lifecycle Timeline */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Application Lifecycle
                </h3>

                <div className="space-y-3">
                  {lifecycle.map((item, idx) => {
                    const isLast = idx === lifecycle.length - 1
                    const Icon =
                      item.state === 'completed'
                        ? CheckCircle2
                        : item.state === 'error'
                          ? XCircle
                          : item.state === 'warning'
                            ? AlertTriangle
                            : Clock

                    return (
                      <div key={`${item.step}-${idx}`} className="relative flex gap-3">
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="absolute left-[11px] top-6 h-[calc(100%-4px)] w-px bg-slate-200 dark:bg-slate-800"
                          />
                        )}

                        <div
                          className={cn(
                            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1',
                            item.state === 'completed' &&
                              'bg-emerald-500/15 text-emerald-600 ring-emerald-500/30 dark:text-emerald-400',
                            item.state === 'warning' &&
                              'bg-amber-500/15 text-amber-600 ring-amber-500/30 dark:text-amber-400',
                            item.state === 'error' &&
                              'bg-rose-500/15 text-rose-600 ring-rose-500/30 dark:text-rose-400',
                            item.state === 'pending' &&
                              'bg-slate-500/15 text-slate-600 ring-slate-500/30 dark:text-slate-400',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>

                        <div className="min-w-0 flex-1 pb-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {item.step}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              {item.timestampIst}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-200/80 px-5 py-3.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <span>Simulated record · Zero live DB connection</span>
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
