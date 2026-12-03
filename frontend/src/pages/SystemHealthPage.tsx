import { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  FileText,
  GitBranch,
  Loader2,
  Mail,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { SYSTEM_HEALTH_SERVICES } from '@/data/mockData'
import { recruitFlowApi, type ApiHealthResponse } from '@/lib/api'
import { type DataMode } from '@/types/recruitflow'

interface SystemHealthPageProps {
  dataMode: DataMode
  onSwitchToDemo: () => void
  onShowDemoNotice: (message: string) => void
}

const SERVICE_ICONS: Record<string, typeof Database> = {
  'sqlite-db': Database,
  'gmail-smtp': Mail,
  'telegram-bot': MessageSquare,
  'github-actions': GitBranch,
}

export function SystemHealthPage({
  dataMode,
  onSwitchToDemo,
  onShowDemoNotice,
}: SystemHealthPageProps) {
  const [lastCheckedIst, setLastCheckedIst] = useState('Dec 02, 23:18:10 IST')
  const [liveHealth, setLiveHealth] = useState<ApiHealthResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [liveError, setLiveError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (dataMode !== 'live') {
      setLiveHealth(null)
      setLiveError(null)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setLiveError(null)
    recruitFlowApi
      .health(controller.signal)
      .then((res) => setLiveHealth(res))
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === 'AbortError') return
        setLiveError('Could not reach local FastAPI server at 127.0.0.1:8000.')
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [dataMode, refreshTick])

  const useLive = dataMode === 'live' && liveHealth !== null && !liveError

  const handleCheck = () => {
    if (dataMode === 'live') {
      setRefreshTick((t) => t + 1)
      onShowDemoNotice('Re-queried /api/health (read-only).')
      return
    }
    const now = new Date()
    const istTime = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    })
    setLastCheckedIst(`Dec 02, ${istTime} IST`)
    onShowDemoNotice('Simulated health check completed: 4/4 services Healthy (DEMO MODE).')
  }

  return (
    <div className="space-y-6">
      {/* Overall Automation Health Banner */}
      <Card className="border-emerald-500/30 bg-gradient-to-r from-emerald-500/8 via-indigo-500/5 to-transparent">
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Activity className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {useLive
                    ? `Local Read-Only API: ${liveHealth.status.toUpperCase()}`
                    : 'Overall Automation Health: 99.8% Operational'}
                </h2>
                <Badge variant={useLive ? 'emerald' : 'amber'}>
                  {useLive ? 'LIVE LOCAL API (RO)' : 'DEMO MODE (Simulated)'}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {useLive
                  ? `Checked at ${liveHealth.checked_at_ist}. Mode: ${liveHealth.mode}.`
                  : `All 4 simulated subsystems are nominal. Last simulated probe: ${lastCheckedIst}.`}
              </p>
            </div>
          </div>

          <Button variant="primary" size="sm" onClick={handleCheck} className="shrink-0">
            <RefreshCw className="h-3.5 w-3.5" />
            {useLive ? 'Refresh /api/health' : 'Run Health Check (Demo)'}
          </Button>
        </CardContent>
      </Card>

      {dataMode === 'live' && liveError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center dark:text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{liveError} Showing Demo health cards.</span>
          </div>
          <Button variant="outline" size="sm" onClick={onSwitchToDemo}>
            Switch to Demo Mode
          </Button>
        </div>
      )}

      {useLive ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* SQLite DB Card */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-500">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base">SQLite Database</CardTitle>
                  <CardDescription>data/outreach.db (?mode=ro)</CardDescription>
                </div>
              </div>
              <Badge variant={liveHealth.database.available ? 'emerald' : 'rose'}>
                {liveHealth.database.integrity}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div>Read-Only Mode: {liveHealth.database.read_only ? 'Yes' : 'No'}</div>
              <div>
                Tables:{' '}
                <span className="font-mono text-[11px]">
                  {liveHealth.database.tables.join(', ') || 'None'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Metrics File Card */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/12 text-violet-500">
                  <GitBranch className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base">Local Run Metrics</CardTitle>
                  <CardDescription>logs/run_metrics.json</CardDescription>
                </div>
              </div>
              <Badge variant={liveHealth.metrics_file.available ? 'emerald' : 'amber'}>
                {liveHealth.metrics_file.available ? 'Present' : 'Unavailable'}
              </Badge>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 dark:text-slate-300">
              {liveHealth.metrics_file.available
                ? 'Latest local run metrics file is available.'
                : liveHealth.metrics_file.reason || 'Not found locally.'}
            </CardContent>
          </Card>

          {/* Resume Card */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/12 text-blue-500">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-base">Resume Attachment</CardTitle>
                  <CardDescription>resume/ folder</CardDescription>
                </div>
              </div>
              <Badge variant={liveHealth.resume.available ? 'emerald' : 'rose'}>
                {liveHealth.resume.available ? 'Ready' : 'Missing'}
              </Badge>
            </CardHeader>
            <CardContent className="text-xs text-slate-600 dark:text-slate-300">
              {liveHealth.resume.files.length > 0
                ? liveHealth.resume.files.join(', ')
                : 'No PDF found in resume/'}
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {SYSTEM_HEALTH_SERVICES.map((service) => {
            const Icon = SERVICE_ICONS[service.id] ?? ShieldCheck
            return (
              <Card key={service.id} className="hover:border-indigo-500/35">
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{service.name}</CardTitle>
                      <CardDescription>{service.subtitle}</CardDescription>
                    </div>
                  </div>

                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3 w-3" />
                    {service.status}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Simulated Latency
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                        {service.latencyMs} ms
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        30d Uptime (Demo)
                      </div>
                      <div className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-300">
                        {service.uptime}
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {service.details.map((line) => (
                      <li key={line} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
