import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  type DailyOutreachPoint,
  type DataMode,
  type WeeklyPerformancePoint,
} from '@/types/recruitflow'

interface OutreachChartsProps {
  dailyData: DailyOutreachPoint[]
  weeklyData: WeeklyPerformancePoint[]
  darkMode: boolean
  dataMode?: DataMode
}

export function OutreachCharts({
  dailyData,
  weeklyData,
  darkMode,
  dataMode = 'demo',
}: OutreachChartsProps) {
  const [range, setRange] = useState<'7d' | '14d'>('14d')
  const visibleDaily = range === '7d' ? dailyData.slice(-7) : dailyData

  const gridStroke = darkMode ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.25)'
  const tickColor = darkMode ? '#94a3b8' : '#64748b'
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    borderColor: darkMode ? '#1e293b' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '12px',
    color: darkMode ? '#f8fafc' : '#0f172a',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
  }

  return (
    <section aria-label="Outreach Analytics" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Daily Outreach Activity Chart */}
      <Card className="xl:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Daily Outreach Activity</CardTitle>
              <Badge variant={dataMode === 'live' ? 'emerald' : 'indigo'}>
                {dataMode === 'live' ? 'Live DB' : 'Simulated'}
              </Badge>
            </div>
            <CardDescription>Sent emails vs. replies received (IST window)</CardDescription>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-[#111a2e]">
            {(['7d', '14d'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors',
                  range === option
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-indigo-600 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="pt-2">
          {visibleDaily.length === 0 ? (
            <div className="flex h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center dark:border-slate-800">
              <BarChart3 className="h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No outreach activity in the last {range === '7d' ? '7' : '14'} days
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Local SQLite records are older than this window. Switch to Demo Data to preview sample charts.
              </p>
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={visibleDaily} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sentGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="replyGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Area
                    type="monotone"
                    dataKey="sent"
                    name="Emails Sent"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#sentGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="replies"
                    name="Replies"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#replyGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weekly Email Performance Chart */}
      <Card className="xl:col-span-5">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Weekly Email Performance</CardTitle>
              <CardDescription>6-week sent, reply, and bounce breakdown</CardDescription>
            </div>
            <Badge variant={dataMode === 'live' ? 'amber' : 'violet'}>
              {dataMode === 'live' ? 'Reference' : 'Demo Data'}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-2">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="sent" name="Sent" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="replied" name="Replied" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="bounced" name="Bounced" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
