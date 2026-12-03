import { CheckCircle2, Clock, GitBranch, MessageSquare, ShieldCheck, Timer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { type AutomationJobStatus, type WorkflowExecutionSummary } from '@/types/recruitflow'

interface AutomationStatusPanelProps {
  jobs: AutomationJobStatus[]
  latestRun: WorkflowExecutionSummary
}

export function AutomationStatusPanel({ jobs, latestRun }: AutomationStatusPanelProps) {
  return (
    <section aria-label="Automation & Workflow Status" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {jobs.map((job) => (
        <Card key={job.id} className="flex flex-col justify-between hover:border-indigo-500/35">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-400">
                  {job.id === 'daily-outreach' ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <CardTitle>{job.name}</CardTitle>
                  <CardDescription>{job.scheduleLabel}</CardDescription>
                </div>
              </div>
              <Badge variant="emerald">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {job.status} (Demo)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-3 pt-0">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {job.description}
            </p>

            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Last Run</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {job.lastRunIst}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Next Run</div>
                <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                  {job.nextRunIst}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{job.triggerSource}</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                {job.summaryMetric}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Latest Workflow Execution Card */}
      <Card className="flex flex-col justify-between border-indigo-500/20 bg-gradient-to-br from-white via-white to-indigo-50/50 dark:from-[#0b1120] dark:via-[#0b1120] dark:to-indigo-950/25">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-400">
                <GitBranch className="h-4 w-4" />
              </div>
              <div>
                <CardTitle>Latest Workflow Execution</CardTitle>
                <CardDescription>{latestRun.workflowName}</CardDescription>
              </div>
            </div>
            <Badge variant="emerald">
              <CheckCircle2 className="h-3 w-3" />
              {latestRun.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-0">
          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-white/80 p-3 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Execution ID</div>
              <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                {latestRun.runNumber}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Duration</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                <Timer className="h-3 w-3 text-indigo-400" />
                {latestRun.duration}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Processed</div>
              <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                {latestRun.emailsProcessed} sent · {latestRun.duplicatesSkipped} skipped
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Started (IST)</div>
              <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                {latestRun.startedAtIst}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {latestRun.checkpointStatus}
            </span>
            <span>{latestRun.triggerSource}</span>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
