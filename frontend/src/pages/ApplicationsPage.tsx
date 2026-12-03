import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Database,
  Eye,
  Filter,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { ApplicationDetailDrawer } from '@/components/applications/ApplicationDetailDrawer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  mapApiDetailToLifecycle,
  mapApiRowToApplication,
  recruitFlowApi,
} from '@/lib/api'
import { cn } from '@/lib/utils'
import { type ApplicationRecord, type DataMode } from '@/types/recruitflow'

interface ApplicationsPageProps {
  applications: ApplicationRecord[]
  dataMode: DataMode
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

type StatusFilter = 'All' | 'Sent' | 'Pending' | 'Replied' | 'Bounced' | 'Failed' | 'Duplicate'
type SourceFilter = 'All Sources' | 'Daily Batch' | 'Telegram Intake' | 'Quick Apply (Demo)'
type SortField = 'submitted' | 'company' | 'status'
type SortDirection = 'asc' | 'desc'

const PAGE_SIZE = 6

const FILTER_TABS: StatusFilter[] = [
  'All',
  'Sent',
  'Pending',
  'Replied',
  'Bounced',
  'Failed',
  'Duplicate',
]

function getStatusBadgeVariant(status: ApplicationRecord['status']) {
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

function getReplyBadgeVariant(reply: ApplicationRecord['replyStatus']) {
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

function matchesStatusFilter(item: ApplicationRecord, filter: StatusFilter): boolean {
  switch (filter) {
    case 'All':
      return true
    case 'Sent':
      return item.status === 'Sent'
    case 'Pending':
      return item.status === 'Pending' || item.status === 'Pending Confirmation'
    case 'Replied':
      return (
        item.replyStatus === 'Replied' ||
        item.replyStatus === 'Positive' ||
        item.replyStatus === 'Interview'
      )
    case 'Bounced':
      return item.replyStatus === 'Bounced'
    case 'Failed':
      return item.status === 'Failed'
    case 'Duplicate':
      return item.status === 'Duplicate'
  }
}

export function ApplicationsPage({
  applications,
  dataMode,
  onSwitchToDemo,
  onShowDemoNotice,
}: ApplicationsPageProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All Sources')
  const [sortField, setSortField] = useState<SortField>('submitted')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [page, setPage] = useState(1)
  const [selectedRecord, setSelectedRecord] = useState<ApplicationRecord | null>(null)

  const [liveItems, setLiveItems] = useState<ApplicationRecord[]>([])
  const [liveTotal, setLiveTotal] = useState(0)
  const [liveLoading, setLiveLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveError(null)
      return
    }
    const controller = new AbortController()
    setLiveLoading(true)
    setLiveError(null)

    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('search', searchTerm.trim())
    params.set('status', statusFilter)
    if (sourceFilter === 'Daily Batch') params.set('source', 'daily_batch')
    else if (sourceFilter === 'Telegram Intake') params.set('source', 'telegram_intake')
    else params.set('source', 'All')

    params.set(
      'sort_by',
      sortField === 'company'
        ? 'company_name'
        : sortField === 'status'
          ? 'outreach_status'
          : 'updated_at',
    )
    params.set('sort_dir', sortDirection)
    params.set('page', String(page))
    params.set('page_size', String(PAGE_SIZE))

    recruitFlowApi
      .applications(params, controller.signal)
      .then((res) => {
        if (!res.available) {
          setLiveError(res.reason || 'Database unavailable.')
          setLiveItems([])
          setLiveTotal(0)
        } else {
          setLiveItems(res.items.map((row, idx) => mapApiRowToApplication(row, idx)))
          setLiveTotal(res.total)
        }
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setLiveError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
      .finally(() => setLiveLoading(false))

    return () => controller.abort()
  }, [dataMode, searchTerm, statusFilter, sourceFilter, sortField, sortDirection, page])

  const useLive = dataMode === 'live' && !liveError

  const countsByFilter = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      All: applications.length,
      Sent: 0,
      Pending: 0,
      Replied: 0,
      Bounced: 0,
      Failed: 0,
      Duplicate: 0,
    }
    for (const item of applications) {
      if (matchesStatusFilter(item, 'Sent')) counts.Sent += 1
      if (matchesStatusFilter(item, 'Pending')) counts.Pending += 1
      if (matchesStatusFilter(item, 'Replied')) counts.Replied += 1
      if (matchesStatusFilter(item, 'Bounced')) counts.Bounced += 1
      if (matchesStatusFilter(item, 'Failed')) counts.Failed += 1
      if (matchesStatusFilter(item, 'Duplicate')) counts.Duplicate += 1
    }
    return counts
  }, [applications])

  const filteredAndSortedDemo = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const filtered = applications.filter((item) => {
      if (!matchesStatusFilter(item, statusFilter)) return false
      if (sourceFilter !== 'All Sources' && item.source !== sourceFilter) return false
      if (!q) return true

      return (
        item.companyName.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q) ||
        item.recruiterName.toLowerCase().includes(q) ||
        item.recruiterEmail.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.messageId.toLowerCase().includes(q)
      )
    })

    return [...filtered].sort((a, b) => {
      let comparison = 0
      if (sortField === 'submitted') {
        comparison = a.sortKey - b.sortKey
      } else if (sortField === 'company') {
        comparison = a.companyName.localeCompare(b.companyName)
      } else {
        comparison = a.status.localeCompare(b.status)
      }
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [applications, searchTerm, statusFilter, sourceFilter, sortField, sortDirection])

  const totalCount = useLive ? liveTotal : filteredAndSortedDemo.length
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedRecords = useLive
    ? liveItems
    : filteredAndSortedDemo.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection(field === 'submitted' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const handleResetFilters = () => {
    setSearchTerm('')
    setStatusFilter('All')
    setSourceFilter('All Sources')
    setSortField('submitted')
    setSortDirection('desc')
    setPage(1)
  }

  const handleSelectRow = (row: ApplicationRecord) => {
    setSelectedRecord(row)
    if (useLive) {
      recruitFlowApi
        .applicationDetail(row.recruiterEmail)
        .then((res) => {
          if (res.available && res.record) {
            const lifecycle = mapApiDetailToLifecycle(res.record)
            setSelectedRecord((prev) =>
              prev && prev.recruiterEmail === row.recruiterEmail
                ? { ...prev, lifecycle }
                : prev,
            )
          }
        })
        .catch(() => {
          // Keep basic row details if detail fetch fails
        })
    }
  }

  const handleCopy = (label: string, value: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(value)
    }
    onShowDemoNotice(`${label} copied to clipboard.`)
  }

  return (
    <div className="space-y-6">
      {/* Context Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/85">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {useLive ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · SQLite Read-Only Recruiter Directory</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>DEMO MODE · Simulated Recruiter Applications Pipeline</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any application row to inspect its lifecycle, RFC 2822 Message-ID, and recruiter metadata.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Badge variant="indigo">
            {totalCount.toLocaleString()} {useLive ? 'DB Records' : 'Demo Records'}
          </Badge>
          <Badge variant={useLive ? 'emerald' : 'amber'}>
            {useLive ? 'Read-Only API' : 'Read-Only Simulation'}
          </Badge>
        </div>
      </div>

      {dataMode === 'live' && liveError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{liveError} Falling back to Demo Records.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* Main Applications Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">Applications Directory</CardTitle>
              <CardDescription>
                Search, filter, sort, and inspect {useLive ? 'live local SQLite' : 'simulated'} outreach records
              </CardDescription>
            </div>

            {/* Search & Source Filter */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search company, role, recruiter, email..."
                  aria-label="Search applications"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="relative flex items-center">
                <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
                <select
                  value={sourceFilter}
                  onChange={(e) => {
                    setSourceFilter(e.target.value as SourceFilter)
                    setPage(1)
                  }}
                  aria-label="Filter by source"
                  className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-auto dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-200"
                >
                  <option value="All Sources">All Sources</option>
                  <option value="Daily Batch">Daily Batch</option>
                  <option value="Telegram Intake">Telegram Intake</option>
                  {!useLive && <option value="Quick Apply (Demo)">Quick Apply (Demo)</option>}
                </select>
              </div>
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab)
                    setPage(1)
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
                    active
                      ? 'border-indigo-500/40 bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                      : 'border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#111a2e]/70 dark:text-slate-300 dark:hover:bg-[#1a2540]',
                  )}
                >
                  <span>{tab}</span>
                  {!useLive && (
                    <span
                      className={cn(
                        'rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
                      )}
                    >
                      {countsByFilter[tab]}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </CardHeader>

        <CardContent>
          {liveLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              <span>Querying SQLite (?mode=ro)...</span>
            </div>
          ) : paginatedRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-14 text-center dark:border-slate-800">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <Mail className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                No matching applications found
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Adjust your search query, status pill, or source filter to view outreach records.
              </p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={handleResetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </Button>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => handleSort('company')}
                          className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Company &amp; Role
                          <ArrowDownUp className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-3 pr-4">Recruiter</th>
                      <th className="py-3 pr-4">Source</th>
                      <th className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => handleSort('status')}
                          className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Delivery Status
                          <ArrowDownUp className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-3 pr-4">Reply Status</th>
                      <th className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => handleSort('submitted')}
                          className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          Timestamp (IST)
                          <ArrowDownUp className="h-3 w-3" />
                        </button>
                      </th>
                      <th className="py-3 text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                    {paginatedRecords.map((row) => (
                      <tr
                        key={`${row.id}-${row.recruiterEmail}`}
                        onClick={() => handleSelectRow(row)}
                        className="cursor-pointer transition-colors hover:bg-indigo-50/50 dark:hover:bg-[#111a2e]/80"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {row.companyName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.position}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {row.recruiterName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {row.recruiterEmail}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
                            {row.source}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={getStatusBadgeVariant(row.status)}>{row.status}</Badge>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={getReplyBadgeVariant(row.replyStatus)}>
                            {row.replyStatus}
                          </Badge>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-500 dark:text-slate-400">
                          {row.submittedAtIst}
                        </td>
                        <td className="py-3.5 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSelectRow(row)
                            }}
                            aria-label={`Inspect ${row.companyName}`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List */}
              <div className="space-y-3 md:hidden">
                {paginatedRecords.map((row) => (
                  <button
                    key={`${row.id}-${row.recruiterEmail}`}
                    type="button"
                    onClick={() => handleSelectRow(row)}
                    className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-left transition-colors hover:border-indigo-500/40 dark:border-slate-800 dark:bg-[#111a2e]/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {row.companyName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {row.position}
                        </div>
                      </div>
                      <Badge variant={getStatusBadgeVariant(row.status)}>{row.status}</Badge>
                    </div>
                    <div className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                      {row.recruiterName} · {row.recruiterEmail}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={getReplyBadgeVariant(row.replyStatus)}>
                          {row.replyStatus}
                        </Badge>
                        <span>{row.source}</span>
                      </div>
                      <span>{row.submittedAtIst}</span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Pagination Footer */}
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-500 sm:flex-row dark:border-slate-800/80 dark:text-slate-400">
                <span>
                  Showing {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, totalCount)} of{' '}
                  {totalCount.toLocaleString()} matching {useLive ? 'SQLite' : 'demo'} records
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </Button>
                  <span className="px-2 font-medium text-slate-700 dark:text-slate-200">
                    Page {safePage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Slide-over Detail Drawer */}
      <ApplicationDetailDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onCopy={handleCopy}
      />
    </div>
  )
}
