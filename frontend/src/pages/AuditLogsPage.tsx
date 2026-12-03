import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Info,
  Loader2,
  ScrollText,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AUDIT_LOGS_DATA } from '@/data/mockData'
import { mapApiAuditRow, recruitFlowApi, type ApiAuditLogsResponse } from '@/lib/api'
import { cn } from '@/lib/utils'
import { type AuditCategory, type AuditLogEntry, type DataMode } from '@/types/recruitflow'

interface AuditLogsPageProps {
  dataMode: DataMode
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

type CategoryFilter = 'All' | AuditCategory

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Lifecycle',
  'Duplicate Detection',
  'SMTP Errors',
  'Recovery Events',
  'Execution History',
]

function getSeverityBadgeVariant(severity: AuditLogEntry['severity']) {
  switch (severity) {
    case 'Success':
      return 'emerald'
    case 'Info':
      return 'indigo'
    case 'Warning':
      return 'amber'
    case 'Error':
      return 'rose'
  }
}

export function AuditLogsPage({
  dataMode,
  onSwitchToDemo,
  onShowDemoNotice,
}: AuditLogsPageProps) {
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [searchTerm, setSearchTerm] = useState('')
  const [liveData, setLiveData] = useState<ApiAuditLogsResponse | null>(null)
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveData(null)
      setLiveError(null)
      return
    }
    const controller = new AbortController()
    setLiveLoading(true)
    setLiveError(null)
    const params = new URLSearchParams()
    if (category !== 'Execution History') {
      params.set('category', category)
    } else {
      params.set('category', 'All')
    }
    if (searchTerm.trim()) params.set('search', searchTerm.trim())
    params.set('limit', '50')

    recruitFlowApi
      .auditLogs(params, controller.signal)
      .then((res) => setLiveData(res))
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setLiveError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
      .finally(() => setLiveLoading(false))

    return () => controller.abort()
  }, [dataMode, category, searchTerm])

  const useLive = dataMode === 'live' && liveData?.available && !liveError

  const filteredLogs = useMemo(() => {
    if (useLive) {
      return liveData.items.map(mapApiAuditRow)
    }
    const q = searchTerm.trim().toLowerCase()
    return AUDIT_LOGS_DATA.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false
      if (!q) return true
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        entry.entityRef.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q)
      )
    })
  }, [useLive, liveData, category, searchTerm])

  return (
    <div className="space-y-6">
      {/* Mode Header */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/85">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {useLive ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · SQLite outreach_logs Stream</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>DEMO MODE · Activity &amp; Audit Logs</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {useLive
              ? 'Read-only audit events queried directly from outreach_logs in data/outreach.db.'
              : 'Simulated lifecycle events, duplicate guardrails, SMTP errors, recovery events, and execution history.'}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            onShowDemoNotice(
              `Snapshot ready (${filteredLogs.length} visible audit entries).`,
            )
          }
        >
          <Download className="h-3.5 w-3.5" />
          Export Snapshot
        </Button>
      </div>

      {dataMode === 'live' && liveError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{liveError} Showing Demo audit logs.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* Filterable Audit Stream */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">Audit Event Stream</CardTitle>
              <CardDescription>
                Traceability across application lifecycle, duplicate prevention, and recovery safeguards
              </CardDescription>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search event, email, ID..."
                aria-label="Search audit logs"
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                  category === cat
                    ? 'border-indigo-500/40 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#111a2e]/70 dark:text-slate-300',
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          {liveLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              <span>Loading outreach_logs (?mode=ro)...</span>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-12 text-center dark:border-slate-800">
              <ScrollText className="h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching audit events
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLogs.map((entry) => {
                const SeverityIcon =
                  entry.severity === 'Success'
                    ? CheckCircle2
                    : entry.severity === 'Warning'
                      ? AlertTriangle
                      : entry.severity === 'Error'
                        ? XCircle
                        : Info

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 sm:flex-row sm:items-start dark:border-slate-800 dark:bg-[#111a2e]/50"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {entry.id}
                        </span>
                        <Badge variant={getSeverityBadgeVariant(entry.severity)}>
                          <SeverityIcon className="h-3 w-3" />
                          {entry.severity}
                        </Badge>
                        <Badge variant="outline">{entry.category}</Badge>
                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {entry.entityRef}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {entry.title}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {entry.detail}
                      </p>
                    </div>

                    <div className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                      {entry.timestampIst}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
