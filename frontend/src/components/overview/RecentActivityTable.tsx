import { useMemo, useState } from 'react'
import { Mail, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { type ApplicationRecord, type NavSection } from '@/types/recruitflow'

interface RecentActivityTableProps {
  records: ApplicationRecord[]
  searchQuery: string
  onNavigate: (section: NavSection) => void
}

type ActivityFilter = 'All' | 'Sent' | 'Replied' | 'Pending'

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

export function RecentActivityTable({
  records,
  searchQuery,
  onNavigate,
}: RecentActivityTableProps) {
  const [filter, setFilter] = useState<ActivityFilter>('All')

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter((item) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Sent' && item.status === 'Sent') ||
        (filter === 'Replied' &&
          (item.replyStatus === 'Replied' ||
            item.replyStatus === 'Interview' ||
            item.replyStatus === 'Positive')) ||
        (filter === 'Pending' &&
          (item.status === 'Pending' || item.status === 'Pending Confirmation'))

      if (!matchesFilter) return false
      if (!q) return true

      return (
        item.companyName.toLowerCase().includes(q) ||
        item.recruiterEmail.toLowerCase().includes(q) ||
        item.recruiterName.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q)
      )
    })
  }, [records, filter, searchQuery])

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle>Recent Recruiter Outreach Activity</CardTitle>
            <Badge variant="amber">Demo Records</Badge>
          </div>
          <CardDescription>
            Latest simulated applications across Daily Batch and Telegram Intake
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-[#111a2e]">
            {(['All', 'Sent', 'Replied', 'Pending'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  filter === tab
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <Button variant="ghost" size="sm" onClick={() => onNavigate('applications')}>
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center dark:border-slate-800">
            <Mail className="h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              No matching demo records
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try clearing your search filter or switching tabs.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-3 pr-4">Company &amp; Role</th>
                    <th className="py-3 pr-4">Recruiter</th>
                    <th className="py-3 pr-4">Source</th>
                    <th className="py-3 pr-4">Delivery</th>
                    <th className="py-3 pr-4">Reply</th>
                    <th className="py-3 text-right">Timestamp (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-slate-50/80 dark:hover:bg-[#111a2e]/60"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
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
                      <td className="py-3.5 text-right text-xs text-slate-500 dark:text-slate-400">
                        {row.submittedAtIst}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
              {filtered.map((row) => (
                <div
                  key={row.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-[#111a2e]/50"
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
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <Badge variant={getReplyBadgeVariant(row.replyStatus)}>{row.replyStatus}</Badge>
                    <span>{row.submittedAtIst}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
