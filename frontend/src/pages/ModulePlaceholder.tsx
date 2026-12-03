import { ArrowLeft, Layers } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { type NavSection } from '@/types/recruitflow'

interface ModulePlaceholderProps {
  section: Exclude<NavSection, 'overview'>
  onBackToOverview: () => void
}

const MODULE_DETAILS: Record<
  Exclude<NavSection, 'overview'>,
  { title: string; description: string; phaseLabel: string }
> = {
  applications: {
    title: 'Applications Management',
    description:
      'Searchable recruiter CRM table, status filters, and slide-over application details will be implemented in the next phase.',
    phaseLabel: 'Planned · Phase 4',
  },
  'quick-apply': {
    title: 'Quick Apply Workspace',
    description:
      'Simulated single-recruiter composer with live email preview and resume attachment card will be implemented in the next phase.',
    phaseLabel: 'Planned · Phase 4',
  },
  automation: {
    title: 'Automation Control Center',
    description:
      'Detailed schedule controls, workflow run history, and Telegram intake logs will be implemented in an upcoming phase.',
    phaseLabel: 'Planned · Phase 5',
  },
  'email-tracking': {
    title: 'Email Tracking',
    description:
      'Sent email logs, reply threads, and bounce diagnostics (simulated) will be implemented in an upcoming phase.',
    phaseLabel: 'Planned · Phase 5',
  },
  'audit-logs': {
    title: 'Activity & Audit Logs',
    description:
      'Application lifecycle events, duplicate prevention records, and recovery logs will be implemented in an upcoming phase.',
    phaseLabel: 'Planned · Phase 6',
  },
  'system-health': {
    title: 'System Health',
    description:
      'Simulated SQLite, Gmail SMTP/IMAP, Telegram Bot API, and GitHub Actions health indicators will be implemented in an upcoming phase.',
    phaseLabel: 'Planned · Phase 6',
  },
  settings: {
    title: 'Settings',
    description:
      'Profile settings, daily application limit display, template preferences, and theme controls will be implemented in an upcoming phase.',
    phaseLabel: 'Planned · Phase 6',
  },
}

export function ModulePlaceholder({ section, onBackToOverview }: ModulePlaceholderProps) {
  const info = MODULE_DETAILS[section]

  return (
    <Card className="mx-auto max-w-2xl">
      <CardContent className="flex flex-col items-center px-6 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-400">
          <Layers className="h-6 w-6" />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Badge variant="indigo">{info.phaseLabel}</Badge>
          <Badge variant="amber">DEMO MODE</Badge>
        </div>

        <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          {info.title}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {info.description}
        </p>

        <Button variant="primary" size="md" className="mt-6" onClick={onBackToOverview}>
          <ArrowLeft className="h-4 w-4" />
          Back to Overview
        </Button>
      </CardContent>
    </Card>
  )
}
