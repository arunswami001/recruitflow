import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Inbox,
  Minus,
  Send,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { type KpiMetric } from '@/types/recruitflow'

interface KpiGridProps {
  metrics: KpiMetric[]
}

const ICONS_BY_ID: Record<string, typeof Users> = {
  'recruiters-contacted': Users,
  'emails-sent': Send,
  'replies-received': Inbox,
  'pending-applications': Clock,
  'bounced-emails': AlertTriangle,
  'response-rate': TrendingUp,
}

const ACCENT_CLASSES: Record<KpiMetric['accent'], string> = {
  indigo: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 ring-indigo-500/20',
  blue: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 ring-blue-500/20',
  emerald: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20',
  amber: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 ring-amber-500/20',
  rose: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 ring-rose-500/20',
  violet: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 ring-violet-500/20',
}

export function KpiGrid({ metrics }: KpiGridProps) {
  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      {metrics.map((metric, idx) => {
        const Icon = ICONS_BY_ID[metric.id] ?? TrendingUp
        const TrendIcon =
          metric.trend === 'up' ? ArrowUpRight : metric.trend === 'down' ? ArrowDownRight : Minus

        return (
          <motion.div
            key={metric.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: idx * 0.04 }}
          >
            <Card className="group relative overflow-hidden hover:border-indigo-500/40 dark:hover:border-indigo-500/40">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {metric.label}
                  </span>
                  <div
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1',
                      ACCENT_CLASSES[metric.accent],
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {metric.value}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      metric.trend === 'up' &&
                        'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                      metric.trend === 'down' &&
                        'bg-rose-500/10 text-rose-700 dark:text-rose-300',
                      metric.trend === 'neutral' &&
                        'bg-slate-500/10 text-slate-600 dark:text-slate-300',
                    )}
                  >
                    <TrendIcon className="h-3 w-3" />
                    {metric.change}
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {metric.sublabel}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </section>
  )
}
