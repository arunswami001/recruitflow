import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Database,
  GitBranch,
  Info,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Timer,
  XCircle,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { WORKFLOW_HISTORY_DATA } from '@/data/mockData'
import { recruitFlowApi, type ApiAutomationResponse } from '@/lib/api'
import { cn } from '@/lib/utils'
import { type DataMode, type WorkflowRunRecord } from '@/types/recruitflow'

interface AutomationPageProps {
  dataMode: DataMode
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

type HistoryFilter = 'All' | 'daily_outreach.yml' | 'telegram_intake.yml' | 'Issues'

function getRunStatusVariant(status: WorkflowRunRecord['status']) {
  switch (status) {
    case 'Success':
      return 'emerald'
    case 'Recovered':
      return 'amber'
    case 'Failed':
      return 'rose'
  }
}

export function AutomationPage({
  dataMode,
  onSwitchToDemo,
  onShowDemoNotice,
}: AutomationPageProps) {
  const [dailyEnabled, setDailyEnabled] = useState(true)
  const [telegramEnabled, setTelegramEnabled] = useState(true)
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('All')
  const [runs, setRuns] = useState<WorkflowRunRecord[]>(WORKFLOW_HISTORY_DATA)
  const [liveData, setLiveData] = useState<ApiAutomationResponse | null>(null)
  const [liveError, setLiveError] = useState<string | null>(null)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveData(null)
      setLiveError(null)
      return
    }
    const controller = new AbortController()
    setLiveError(null)
    recruitFlowApi
      .automation(controller.signal)
      .then((res) => setLiveData(res))
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setLiveError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
    return () => controller.abort()
  }, [dataMode])

  const useLive = dataMode === 'live' && liveData !== null && !liveError

  const filteredRuns = useMemo(() => {
    return runs.filter((run) => {
      if (historyFilter === 'All') return true
      if (historyFilter === 'Issues') return run.status === 'Recovered' || run.status === 'Failed'
      return run.workflow === historyFilter
    })
  }, [runs, historyFilter])

  const handleToggleDaily = () => {
    const next = !dailyEnabled
    setDailyEnabled(next)
    onShowDemoNotice(
      `Daily Gmail Outreach ${next ? 'resumed' : 'paused'} in UI simulation (production cron untouched).`,
    )
  }

  const handleToggleTelegram = () => {
    const next = !telegramEnabled
    setTelegramEnabled(next)
    onShowDemoNotice(
      `Telegram Job Intake ${next ? 'resumed' : 'paused'} in UI simulation (production bot untouched).`,
    )
  }

  const handleSimulateDryRun = () => {
    const now = new Date()
    const istTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    })
    const nextNum = 249 + (runs.length - WORKFLOW_HISTORY_DATA.length)
    const simulated: WorkflowRunRecord = {
      id: `RUN-${nextNum}`,
      workflow: 'telegram_intake.yml',
      triggerSource: 'Manual Dry-Run (Demo)',
      status: 'Success',
      startedAtIst: `Dec 02, ${istTime} IST`,
      duration: '14s',
      sentCount: 0,
      skippedCount: 2,
      failedCount: 0,
      note: 'Simulated dry-run completed in memory. Zero GitHub Actions or SMTP calls made.',
    }
    setRuns((prev) => [simulated, ...prev])
    onShowDemoNotice(`Simulated ${simulated.id} completed (DEMO MODE — no live workflow triggered).`)
  }

  const quotaUsed = useLive ? liveData.daily_quota.used_today : 46
  const quotaMax = useLive ? liveData.daily_quota.limit : 50
  const quotaPct = quotaMax > 0 ? Math.min(100, Math.round((quotaUsed / quotaMax) * 100)) : 0

  return (
    <div className="space-y-6">
      {/* Mode Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/85">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            {useLive ? (
              <>
                <Database className="h-4 w-4 text-emerald-500" />
                <span>LIVE LOCAL API · Read-Only Automation Telemetry</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <span>DEMO MODE · Automation Control Center (Simulated Schedules)</span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controls remain read-only/simulated. Your live cron-job.org triggers and GitHub Actions are untouched.
          </p>
        </div>

        {!useLive && (
          <Button variant="primary" size="sm" onClick={handleSimulateDryRun}>
            <RefreshCw className="h-3.5 w-3.5" />
            Simulate Dry-Run (Demo)
          </Button>
        )}
      </div>

      {dataMode === 'live' && liveError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{liveError} Showing Demo automation view.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {/* Primary Workflow Control Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="hover:border-indigo-500/35">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-400">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">Daily Gmail Outreach</CardTitle>
                <CardDescription>Mon–Fri · 8:00 AM IST · daily_outreach.yml</CardDescription>
              </div>
            </div>

            <Badge variant={dailyEnabled ? 'emerald' : 'amber'}>
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  dailyEnabled ? 'bg-emerald-400' : 'bg-amber-400',
                )}
              />
              {useLive ? 'Configured (RO)' : dailyEnabled ? 'Active (Demo)' : 'Paused (Demo)'}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Last Local Metric</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {useLive
                    ? liveData.latest_run.available
                      ? liveData.latest_run.data?.end_time_ist || 'Recorded'
                      : 'Not run locally'
                    : 'Dec 02, 08:00:14 IST'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Schedule (IST)</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  Mon–Fri · 08:00 IST
                </div>
              </div>
            </div>

            {/* Daily Quota Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  Daily IST Send Quota {useLive ? `(${liveData.daily_quota.date_ist})` : ''}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {quotaUsed} / {quotaMax} ({quotaPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-blue-500 transition-all"
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Trigger: cron-job.org → workflow_dispatch
              </span>
              {!useLive && (
                <Button variant="outline" size="sm" onClick={handleToggleDaily}>
                  {dailyEnabled ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause (Demo)
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume (Demo)
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-violet-500/35">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-400">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">Telegram Job Intake</CardTitle>
                <CardDescription>Every 15 minutes · 24×7 IST · telegram_intake.yml</CardDescription>
              </div>
            </div>

            <Badge variant={telegramEnabled ? 'emerald' : 'amber'}>
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  telegramEnabled ? 'bg-emerald-400' : 'bg-amber-400',
                )}
              />
              {useLive ? 'Configured (RO)' : telegramEnabled ? 'Active (Demo)' : 'Paused (Demo)'}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Bot State Rows</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {useLive ? `${liveData.bot_state.length} keys in local DB` : 'Offset synced (Demo)'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Poll Cadence</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  Every 15m (IST)
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 px-3 py-2.5 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Source Group</div>
                <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                  QA Job Leads
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 px-3 py-2.5 dark:border-slate-800">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Safety Guardrail</div>
                <div className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-300">
                  15m IMAP Grace Active
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Atomic BEGIN IMMEDIATE · Concurrency: queue
              </span>
              {!useLive && (
                <Button variant="outline" size="sm" onClick={handleToggleTelegram}>
                  {telegramEnabled ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause (Demo)
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume (Demo)
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Latest Run vs Demo History */}
      {useLive ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Latest Local Run Metrics</CardTitle>
                <CardDescription>
                  Read directly from logs/run_metrics.json (no fabricated multi-run history)
                </CardDescription>
              </div>
              <Badge variant={liveData.latest_run.available ? 'emerald' : 'amber'}>
                {liveData.latest_run.available ? 'Available' : 'Unavailable'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3.5 text-slate-700 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <span>{liveData.limitation}</span>
            </div>
            {!liveData.latest_run.available ? (
              <p className="text-slate-500 dark:text-slate-400">
                Reason: {liveData.latest_run.reason}. (Automated runs execute on GitHub Actions rather than locally.)
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-slate-500">Sent</div>
                  <div className="mt-1 text-lg font-bold">{liveData.latest_run.data?.sent ?? 0}</div>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-slate-500">Processed</div>
                  <div className="mt-1 text-lg font-bold">{liveData.latest_run.data?.processed ?? 0}</div>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-slate-500">Skipped</div>
                  <div className="mt-1 text-lg font-bold">{liveData.latest_run.data?.skipped ?? 0}</div>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-slate-500">Duration</div>
                  <div className="mt-1 text-lg font-bold">{liveData.latest_run.data?.duration_seconds ?? 0}s</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">Workflow Execution History</CardTitle>
                <Badge variant="amber">Simulated Runs</Badge>
              </div>
              <CardDescription>
                Recent scheduled and dispatched runs with success, recovery, and failure indicators
              </CardDescription>
            </div>

            <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-[#111a2e]">
              {(
                [
                  { id: 'All', label: 'All Runs' },
                  { id: 'daily_outreach.yml', label: 'Daily Outreach' },
                  { id: 'telegram_intake.yml', label: 'Telegram Intake' },
                  { id: 'Issues', label: 'Recovered / Failed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryFilter(tab.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    historyFilter === tab.id
                      ? 'bg-white text-indigo-600 shadow-sm dark:bg-indigo-600 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <div className="space-y-3">
              {filteredRuns.map((run) => {
                const StatusIcon =
                  run.status === 'Success'
                    ? CheckCircle2
                    : run.status === 'Recovered'
                      ? AlertTriangle
                      : XCircle

                return (
                  <div
                    key={run.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition-colors hover:border-indigo-500/35 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-[#111a2e]/50"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {run.id}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <GitBranch className="h-3 w-3" />
                          {run.workflow}
                        </span>
                        <Badge variant={getRunStatusVariant(run.status)}>
                          <StatusIcon className="h-3 w-3" />
                          {run.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{run.note}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {run.sentCount}
                        </span>{' '}
                        sent ·{' '}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {run.skippedCount}
                        </span>{' '}
                        skipped ·{' '}
                        <span className="font-semibold text-rose-500">{run.failedCount}</span> failed
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <Timer className="h-3.5 w-3.5" />
                        {run.duration}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {run.startedAtIst}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
