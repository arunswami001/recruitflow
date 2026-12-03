import { Bell, Database, Menu, Moon, Search, ShieldAlert, Sun } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { type DataMode, type NavSection } from '@/types/recruitflow'

interface TopbarProps {
  activeSection: NavSection
  darkMode: boolean
  onToggleTheme: () => void
  dataMode: DataMode
  onToggleDataMode: () => void
  onOpenMobileMenu: () => void
  searchQuery: string
  onSearchChange: (value: string) => void
  onShowDemoNotice: (message: string) => void
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Overview Dashboard',
    subtitle: 'Your Job Search. Engineered. Automated. Intelligent.',
  },
  applications: {
    title: 'Applications',
    subtitle: 'Recruiter outreach pipeline & status management',
  },
  'quick-apply': {
    title: 'Quick Apply',
    subtitle: 'Simulated single-recruiter outreach composer',
  },
  automation: {
    title: 'Automation Control',
    subtitle: 'Scheduled daily outreach & Telegram intake workflows',
  },
  'email-tracking': {
    title: 'Email Tracking',
    subtitle: 'Sent messages, replies, and bounce monitoring',
  },
  'audit-logs': {
    title: 'Activity Logs',
    subtitle: 'Lifecycle audit trail & duplicate detection events',
  },
  'system-health': {
    title: 'System Health',
    subtitle: 'Service & workflow diagnostics',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Profile, daily quota & appearance preferences',
  },
}

export function Topbar({
  activeSection,
  darkMode,
  onToggleTheme,
  dataMode,
  onToggleDataMode,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  onShowDemoNotice,
}: TopbarProps) {
  const meta = SECTION_TITLES[activeSection]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070b14]/85">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                {meta.title}
              </h1>
              {dataMode === 'live' ? (
                <Badge variant="emerald" className="shrink-0">
                  <Database className="h-3 w-3" />
                  LIVE LOCAL API
                </Badge>
              ) : (
                <Badge variant="amber" className="shrink-0">
                  <ShieldAlert className="h-3 w-3" />
                  DEMO MODE
                </Badge>
              )}
            </div>
            <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter recent activity..."
              aria-label="Filter recent activity"
              className="h-9 w-48 rounded-xl border border-slate-200 bg-slate-50/80 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 lg:w-56 dark:border-slate-800 dark:bg-[#0b1120] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <button
            type="button"
            onClick={onToggleDataMode}
            title="Switch between Live Local Read-Only API and Demo Mode"
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors',
              dataMode === 'live'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300',
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                dataMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400',
              )}
            />
            <span className="hidden sm:inline">
              {dataMode === 'live' ? 'Live API (RO)' : 'Demo Data'}
            </span>
          </button>

          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              onShowDemoNotice(
                dataMode === 'live'
                  ? 'Connected to local read-only FastAPI server (127.0.0.1:8000).'
                  : 'Simulated notifications: 2 new recruiter replies in DEMO MODE.',
              )
            }
            aria-label="View notifications"
            className="relative"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-indigo-500" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="gap-1.5"
          >
            {darkMode ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </header>
  )
}
