import {
  Activity,
  Briefcase,
  LayoutDashboard,
  MailCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Send,
  Settings,
  Sparkles,
  Workflow,
  X,
} from 'lucide-react'
import { type DataMode, type NavSection } from '@/types/recruitflow'
import { cn } from '@/lib/utils'

interface SidebarProps {
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  dataMode: DataMode
}

interface NavItemConfig {
  id: NavSection
  label: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: Briefcase },
  { id: 'quick-apply', label: 'Quick Apply', icon: Send },
  { id: 'automation', label: 'Automation', icon: Workflow },
  { id: 'email-tracking', label: 'Email Tracking', icon: MailCheck },
  { id: 'audit-logs', label: 'Activity Logs', icon: ScrollText },
  { id: 'system-health', label: 'System Health', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  dataMode,
}: SidebarProps) {
  const renderNavList = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="Primary Navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const isActive = activeSection === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectSection(item.id)
              if (isMobile) onCloseMobile()
            }}
            title={collapsed && !isMobile ? item.label : undefined}
            className={cn(
              'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
              isActive
                ? 'bg-gradient-to-r from-indigo-500/15 via-violet-500/10 to-transparent text-indigo-600 dark:text-indigo-300 shadow-sm ring-1 ring-indigo-500/25'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#111a2e] dark:hover:text-slate-100',
              collapsed && !isMobile && 'justify-center px-2',
            )}
          >
            <Icon
              className={cn(
                'h-[18px] w-[18px] shrink-0 transition-colors',
                isActive
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200',
              )}
            />
            {(!collapsed || isMobile) && (
              <span className="flex-1 truncate text-left">{item.label}</span>
            )}
          </button>
        )
      })}
    </nav>
  )

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-200/80 bg-white/90 dark:border-slate-800/80 dark:bg-[#090e1a]/95 backdrop-blur transition-all duration-200',
          collapsed ? 'w-[74px]' : 'w-64',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-slate-200/80 dark:border-slate-800/80 px-4',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-600 text-white shadow-md shadow-indigo-500/25">
              <Sparkles className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                    RecruitFlow
                  </span>
                  <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                    UI
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Job Search CRM
                </p>
              </div>
            )}
          </div>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderNavList(false)}

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800/80">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex w-full items-center justify-center rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            <div className="rounded-xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-transparent p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                <span>Engine v2.3.5</span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-[10px] font-semibold',
                    dataMode === 'live'
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : 'text-amber-600 dark:text-amber-300',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      dataMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400',
                    )}
                  />
                  {dataMode === 'live' ? 'LIVE (RO)' : 'DEMO'}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {dataMode === 'live'
                  ? 'Connected to local read-only FastAPI (?mode=ro).'
                  : 'Demo Mode active. Production scripts & SQLite untouched.'}
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#090e1a]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">RecruitFlow</span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {dataMode === 'live' ? 'LIVE LOCAL API (RO)' : 'DEMO MODE'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  )
}
