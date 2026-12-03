import { useState, type ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { type DataMode, type NavSection } from '@/types/recruitflow'

interface AppShellProps {
  activeSection: NavSection
  onSelectSection: (section: NavSection) => void
  darkMode: boolean
  onToggleTheme: () => void
  dataMode: DataMode
  onToggleDataMode: () => void
  searchQuery: string
  onSearchChange: (value: string) => void
  onShowDemoNotice: (message: string) => void
  children: ReactNode
}

export function AppShell({
  activeSection,
  onSelectSection,
  darkMode,
  onToggleTheme,
  dataMode,
  onToggleDataMode,
  searchQuery,
  onSearchChange,
  onShowDemoNotice,
  children,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="relative flex min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#070b14] dark:text-slate-100">
      {/* Subtle midnight radial ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -15%, rgba(99, 102, 241, 0.14), transparent 70%)',
        }}
      />

      <Sidebar
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        dataMode={dataMode}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar
          activeSection={activeSection}
          darkMode={darkMode}
          onToggleTheme={onToggleTheme}
          dataMode={dataMode}
          onToggleDataMode={onToggleDataMode}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onShowDemoNotice={onShowDemoNotice}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
