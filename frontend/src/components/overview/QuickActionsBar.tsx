import { Briefcase, Download, Send, Workflow } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type NavSection } from '@/types/recruitflow'

interface QuickActionsBarProps {
  onNavigate: (section: NavSection) => void
  onShowDemoNotice: (message: string) => void
}

export function QuickActionsBar({ onNavigate, onShowDemoNotice }: QuickActionsBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button variant="primary" size="sm" onClick={() => onNavigate('quick-apply')}>
        <Send className="h-3.5 w-3.5" />
        Quick Apply (Demo)
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onNavigate('applications')}>
        <Briefcase className="h-3.5 w-3.5" />
        View Applications
      </Button>
      <Button variant="outline" size="sm" onClick={() => onNavigate('automation')}>
        <Workflow className="h-3.5 w-3.5" />
        Automation Center
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          onShowDemoNotice(
            'Demo snapshot ready: 1,248 simulated contacts, 11.9% response rate. No live data exported.',
          )
        }
      >
        <Download className="h-3.5 w-3.5" />
        Export Demo Summary
      </Button>
    </div>
  )
}
