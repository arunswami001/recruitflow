import { useEffect, useState } from 'react'
import { AlertTriangle, Database, Loader2, ShieldCheck } from 'lucide-react'
import {
  AUTOMATION_STATUS_CARDS,
  DAILY_OUTREACH_DATA,
  LATEST_WORKFLOW_EXECUTION,
  OVERVIEW_KPIS,
  WEEKLY_PERFORMANCE_DATA,
} from '@/data/mockData'
import { mapApiRowToApplication, recruitFlowApi, type ApiOverviewResponse } from '@/lib/api'
import {
  type ApplicationRecord,
  type DailyOutreachPoint,
  type DataMode,
  type KpiMetric,
  type NavSection,
} from '@/types/recruitflow'
import { AutomationStatusPanel } from '@/components/overview/AutomationStatusPanel'
import { KpiGrid } from '@/components/overview/KpiGrid'
import { OutreachCharts } from '@/components/overview/OutreachCharts'
import { QuickActionsBar } from '@/components/overview/QuickActionsBar'
import { RecentActivityTable } from '@/components/overview/RecentActivityTable'
import { Button } from '@/components/ui/button'

interface OverviewDashboardProps {
  darkMode: boolean
  dataMode: DataMode
  searchQuery: string
  applications: ApplicationRecord[]
  onNavigate: (section: NavSection) => void
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

export function OverviewDashboard({
  darkMode,
  dataMode,
  searchQuery,
  applications,
  onNavigate,
  onSwitchToDemo,
  onShowDemoNotice,
}: OverviewDashboardProps) {
  const [liveOverview, setLiveOverview] = useState<ApiOverviewResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveOverview(null)
      setError(null)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    recruitFlowApi
      .overview(14, controller.signal)
      .then((res) => {
        setLiveOverview(res)
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [dataMode])

  const useLiveData = dataMode === 'live' && liveOverview?.available && liveOverview.kpis

  const kpis: KpiMetric[] = useLiveData
    ? [
        {
          id: 'recruiters-contacted',
          label: 'Total Recruiters Contacted',
          value: liveOverview.kpis!.total_recruiters_contacted.toLocaleString(),
          change: 'SQLite RO',
          trend: 'neutral',
          sublabel: 'Rows in recruiters table',
          accent: 'indigo',
        },
        {
          id: 'emails-sent',
          label: 'Emails Sent',
          value: liveOverview.kpis!.emails_sent.toLocaleString(),
          change: `${liveOverview.kpis!.daily_quota.used_today} / ${liveOverview.kpis!.daily_quota.limit} today`,
          trend: 'up',
          sublabel: `IST quota (${liveOverview.kpis!.daily_quota.date_ist})`,
          accent: 'blue',
        },
        {
          id: 'replies-received',
          label: 'Replies Received',
          value: liveOverview.kpis!.replies_received.toLocaleString(),
          change: 'Synced',
          trend: 'up',
          sublabel: 'Positive / Replied / Interview',
          accent: 'emerald',
        },
        {
          id: 'pending-applications',
          label: 'Pending Applications',
          value: liveOverview.kpis!.pending_applications.toLocaleString(),
          change: 'Local DB',
          trend: 'neutral',
          sublabel: 'Pending / Drafted',
          accent: 'amber',
        },
        {
          id: 'bounced-emails',
          label: 'Bounced Emails',
          value: liveOverview.kpis!.bounced_emails.toLocaleString(),
          change: 'Suppressed',
          trend: 'down',
          sublabel: 'Marked Bounced in DB',
          accent: 'rose',
        },
        {
          id: 'response-rate',
          label: 'Response Rate',
          value: `${liveOverview.kpis!.response_rate_percent}%`,
          change: 'Calculated',
          trend: 'up',
          sublabel: 'Replies / Sent emails',
          accent: 'violet',
        },
      ]
    : OVERVIEW_KPIS

  const dailyData: DailyOutreachPoint[] = useLiveData
    ? liveOverview.daily_activity.map((d) => ({
        date: d.day,
        sent: d.sent || 0,
        replies: d.replies || 0,
        pending: d.pending || 0,
        bounced: d.bounced || 0,
      }))
    : DAILY_OUTREACH_DATA

  const recentRecords: ApplicationRecord[] = useLiveData
    ? liveOverview.recent_activity.map((row, idx) => mapApiRowToApplication(row, idx))
    : applications.slice(0, 6)

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/80">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {dataMode === 'live' ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · Read-Only SQLite (data/outreach.db)</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>DEMO MODE · Simulated v2.3.5 Telemetry (No Live Gmail/Telegram/SQLite)</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {dataMode === 'live'
              ? 'Displaying live read-only data from your local SQLite database.'
              : 'Showing sample QA Engineer outreach metrics, IST schedules, and recent recruiter leads.'}
          </p>
        </div>

        <QuickActionsBar onNavigate={onNavigate} onShowDemoNotice={onShowDemoNotice} />
      </div>

      {/* Live API Loading / Fallback Banner */}
      {dataMode === 'live' && loading && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-700 dark:text-indigo-200">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading live read-only metrics from http://127.0.0.1:8000...</span>
        </div>
      )}

      {dataMode === 'live' && error && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error} Showing Demo Data fallback until local API is running.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* 6 KPI Cards */}
      <KpiGrid metrics={kpis} />

      {/* Daily & Weekly Recharts */}
      <OutreachCharts
        dailyData={dailyData}
        weeklyData={WEEKLY_PERFORMANCE_DATA}
        darkMode={darkMode}
        dataMode={useLiveData ? 'live' : 'demo'}
      />

      {/* Automation Status & Latest Workflow Execution */}
      <AutomationStatusPanel
        jobs={AUTOMATION_STATUS_CARDS}
        latestRun={LATEST_WORKFLOW_EXECUTION}
      />

      {/* Recent Recruiter Outreach Activity */}
      <RecentActivityTable
        records={recentRecords}
        searchQuery={searchQuery}
        onNavigate={onNavigate}
      />
    </div>
  )
}
