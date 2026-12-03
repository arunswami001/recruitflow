import { useEffect, useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { APPLICATIONS_DATA } from '@/data/mockData'
import { ApplicationsPage } from '@/pages/ApplicationsPage'
import { AuditLogsPage } from '@/pages/AuditLogsPage'
import { AutomationPage } from '@/pages/AutomationPage'
import { EmailTrackingPage } from '@/pages/EmailTrackingPage'
import { OverviewDashboard } from '@/pages/OverviewDashboard'
import { QuickApplyPage } from '@/pages/QuickApplyPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SystemHealthPage } from '@/pages/SystemHealthPage'
import { type ApplicationRecord, type DataMode, type NavSection } from '@/types/recruitflow'

export function App() {
  const [darkMode, setDarkMode] = useState(true)
  const [dataMode, setDataMode] = useState<DataMode>('live')
  const [activeSection, setActiveSection] = useState<NavSection>('overview')
  const [searchQuery, setSearchQuery] = useState('')
  const [applications, setApplications] = useState<ApplicationRecord[]>(APPLICATIONS_DATA)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    const root = document.documentElement
    if (darkMode) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [darkMode])

  useEffect(() => {
    if (!toastMessage) return
    const timer = window.setTimeout(() => setToastMessage(null), 4000)
    return () => window.clearTimeout(timer)
  }, [toastMessage])

  const handleAddSimulatedApplication = (record: ApplicationRecord) => {
    setApplications((prev) => [record, ...prev])
  }

  const handleToggleDataMode = () => {
    setDataMode((prev) => {
      const next: DataMode = prev === 'live' ? 'demo' : 'live'
      setToastMessage(
        next === 'live'
          ? 'Switched to LIVE LOCAL API (Read-Only + Dry-Run Quick Apply).'
          : 'Switched to DEMO MODE (Simulated sample data).',
      )
      return next
    })
  }

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        dataMode={dataMode}
        onToggleDataMode={handleToggleDataMode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onShowDemoNotice={setToastMessage}
      >
        {activeSection === 'overview' && (
          <OverviewDashboard
            darkMode={darkMode}
            dataMode={dataMode}
            searchQuery={searchQuery}
            applications={applications}
            onNavigate={setActiveSection}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'applications' && (
          <ApplicationsPage
            applications={applications}
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'quick-apply' && (
          <QuickApplyPage
            existingApplications={applications}
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onSubmitApplication={handleAddSimulatedApplication}
            onNavigate={setActiveSection}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'automation' && (
          <AutomationPage
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'email-tracking' && (
          <EmailTrackingPage
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'audit-logs' && (
          <AuditLogsPage
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'system-health' && (
          <SystemHealthPage
            dataMode={dataMode}
            onSwitchToDemo={() => setDataMode('demo')}
            onShowDemoNotice={setToastMessage}
          />
        )}
        {activeSection === 'settings' && (
          <SettingsPage
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode((prev) => !prev)}
            onShowDemoNotice={setToastMessage}
          />
        )}
      </AppShell>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border border-indigo-500/30 bg-white/95 px-4 py-3 text-xs text-slate-800 shadow-xl backdrop-blur dark:bg-[#0f172a]/95 dark:text-slate-100"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <span className="flex-1 leading-relaxed">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  )
}

export default App
