import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  Inbox,
  Loader2,
  Mail,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EMAIL_TRACKING_DATA } from '@/data/mockData'
import {
  mapApiRowToEmailTracking,
  recruitFlowApi,
  type ApiEmailTrackingResponse,
} from '@/lib/api'
import { cn } from '@/lib/utils'
import { type DataMode, type EmailDeliveryState, type EmailTrackingRecord } from '@/types/recruitflow'

interface EmailTrackingPageProps {
  dataMode: DataMode
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

type TrackingFilter = 'All' | EmailDeliveryState

function getDeliveryBadgeVariant(state: EmailDeliveryState) {
  switch (state) {
    case 'Delivered':
      return 'emerald'
    case 'Replied':
      return 'indigo'
    case 'Bounced':
      return 'rose'
    case 'Pending Confirmation':
      return 'amber'
  }
}

export function EmailTrackingPage({
  dataMode,
  onSwitchToDemo,
  onShowDemoNotice,
}: EmailTrackingPageProps) {
  const [filter, setFilter] = useState<TrackingFilter>('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedEmail, setSelectedEmail] = useState<EmailTrackingRecord | null>(
    EMAIL_TRACKING_DATA[0],
  )
  const [liveData, setLiveData] = useState<ApiEmailTrackingResponse | null>(null)
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveData(null)
      setLiveError(null)
      setSelectedEmail(EMAIL_TRACKING_DATA[0])
      return
    }
    const controller = new AbortController()
    setLiveLoading(true)
    setLiveError(null)
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('search', searchTerm.trim())
    params.set('state', filter)
    params.set('limit', '50')

    recruitFlowApi
      .emailTracking(params, controller.signal)
      .then((res) => {
        setLiveData(res)
        if (res.available && res.items.length > 0) {
          setSelectedEmail(mapApiRowToEmailTracking(res.items[0], 0))
        } else {
          setSelectedEmail(null)
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setLiveError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
      .finally(() => setLiveLoading(false))

    return () => controller.abort()
  }, [dataMode, filter, searchTerm])

  const useLive = dataMode === 'live' && liveData?.available && !liveError

  const displayedEmails = useMemo(() => {
    if (useLive) {
      return liveData.items.map((row, idx) => mapApiRowToEmailTracking(row, idx))
    }
    const q = searchTerm.trim().toLowerCase()
    return EMAIL_TRACKING_DATA.filter((item) => {
      if (filter !== 'All' && item.deliveryState !== filter) return false
      if (!q) return true
      return (
        item.recipientEmail.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.recruiterName.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.messageId.toLowerCase().includes(q)
      )
    })
  }, [useLive, liveData, filter, searchTerm])

  const summary = useLive && liveData.summary
    ? {
        sent: liveData.summary.sent_emails.toLocaleString(),
        replies: liveData.summary.replies_received.toLocaleString(),
        bounced: liveData.summary.bounced_emails.toLocaleString(),
        rate: `${liveData.summary.delivery_rate_percent}%`,
      }
    : {
        sent: '1,194',
        replies: '142',
        bounced: '12',
        rate: '99.0%',
      }

  const handleCopy = (label: string, value: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value)
    }
    onShowDemoNotice(`${label} copied to clipboard.`)
  }

  return (
    <div className="space-y-6">
      {/* Mode Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/85">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {useLive ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · SQLite Email Delivery &amp; Reply Tracking</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>DEMO MODE · Email Delivery &amp; Reply Tracking</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {useLive
              ? liveData.limitation || 'Read-only status & Message-ID tracking from data/outreach.db.'
              : 'Simulated SMTP delivery responses, IMAP reply syncs, and DSN bounce records.'}
          </p>
        </div>
        <Badge variant={useLive ? 'emerald' : 'amber'}>
          {useLive ? 'SQLite RO' : 'Simulated Telemetry'}
        </Badge>
      </div>

      {dataMode === 'live' && liveError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{liveError} Showing Demo telemetry.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Sent Emails',
            value: summary.sent,
            sub: 'Marked Sent in DB',
            icon: Send,
            tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/12',
          },
          {
            label: 'Replies Received',
            value: summary.replies,
            sub: 'Positive / Replied / Interview',
            icon: Inbox,
            tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12',
          },
          {
            label: 'Bounced Emails',
            value: summary.bounced,
            sub: 'Marked Bounced in DB',
            icon: AlertTriangle,
            tone: 'text-rose-600 dark:text-rose-400 bg-rose-500/12',
          },
          {
            label: 'Delivery Rate',
            value: summary.rate,
            sub: 'Non-bounced / Sent',
            icon: CheckCircle2,
            tone: 'text-blue-600 dark:text-blue-400 bg-blue-500/12',
          },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardContent className="flex items-center justify-between p-4 sm:p-5">
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </div>
                  <div className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {stat.sub}
                  </div>
                </div>
                <div
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                    stat.tone,
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Delivery History + Selected Envelope Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">Delivery History</CardTitle>
                <CardDescription>
                  Click any message to inspect its Message-ID and thread metadata
                </CardDescription>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter email, company, Message-ID..."
                  aria-label="Search email tracking"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Delivered', 'Replied', 'Bounced', 'Pending Confirmation'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                      filter === tab
                        ? 'border-indigo-500/40 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#111a2e]/70 dark:text-slate-300',
                    )}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-2.5">
            {liveLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                <span>Loading delivery records...</span>
              </div>
            ) : displayedEmails.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
                <Mail className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                  No matching delivery records
                </p>
              </div>
            ) : (
              displayedEmails.map((item) => {
                const isSelected = selectedEmail?.id === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedEmail(item)}
                    className={cn(
                      'w-full rounded-xl border p-3.5 text-left transition-all',
                      isSelected
                        ? 'border-indigo-500/50 bg-indigo-500/8 ring-1 ring-indigo-500/25'
                        : 'border-slate-200/80 bg-slate-50/60 hover:border-indigo-500/30 dark:border-slate-800 dark:bg-[#111a2e]/50',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {item.companyName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {item.recruiterName}
                          </span>
                        </div>
                        <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {item.recipientEmail}
                        </div>
                      </div>

                      <Badge variant={getDeliveryBadgeVariant(item.deliveryState)}>
                        {item.deliveryState}
                      </Badge>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{item.smtpCode}</span>
                      <span>{item.timestampIst}</span>
                    </div>
                  </button>
                )
              })
            )}
          </CardContent>
        </Card>

        {/* Right: Selected Message Trace */}
        <Card className="xl:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Message Trace</CardTitle>
              {selectedEmail && (
                <Badge variant={getDeliveryBadgeVariant(selectedEmail.deliveryState)}>
                  {selectedEmail.deliveryState}
                </Badge>
              )}
            </div>
            <CardDescription>
              {selectedEmail ? `${selectedEmail.id} · Envelope` : 'Select a message'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            {!selectedEmail ? (
              <p className="text-slate-500 dark:text-slate-400">
                Select any row from Delivery History to inspect its metadata.
              </p>
            ) : (
              <>
                <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-[#111a2e]/70">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Recipient</div>
                    <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                      {selectedEmail.recruiterName} ({selectedEmail.recipientEmail})
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Subject</div>
                    <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                      {selectedEmail.subject}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Status</div>
                    <div className="mt-0.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                      {selectedEmail.smtpCode}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    RFC 2822 Message-ID
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#111a2e]/70">
                    <code className="truncate font-mono text-[11px] text-slate-700 dark:text-slate-200">
                      {selectedEmail.messageId}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopy('Message-ID', selectedEmail.messageId)}
                      className="h-7 shrink-0 px-2 text-[11px]"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </Button>
                  </div>
                </div>

                <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    {useLive ? 'Thread Metadata' : 'Latest Event Snippet (Demo)'}
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-300">
                    {selectedEmail.snippet}
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
