import { useState, type FormEvent } from 'react'
import { Moon, Save, ShieldCheck, Sliders, Sun, User } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface SettingsPageProps {
  darkMode: boolean
  onToggleTheme: () => void
  onShowDemoNotice: (message: string) => void
}

export function SettingsPage({
  darkMode,
  onToggleTheme,
  onShowDemoNotice,
}: SettingsPageProps) {
  const [fullName, setFullName] = useState('Arun Swami')
  const [headline, setHeadline] = useState('QA Automation / SDET Engineer')
  const [dailyLimit, setDailyLimit] = useState(50)
  const [defaultTemplate, setDefaultTemplate] = useState<'qa-automation' | 'sdet-python'>(
    'qa-automation',
  )
  const [includeGithubLink, setIncludeGithubLink] = useState(true)
  const [duplicateGuardrail, setDuplicateGuardrail] = useState(true)

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    onShowDemoNotice(
      `Saved Demo Settings (${dailyLimit}/day cap, ${defaultTemplate} template) in memory only.`,
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Demo Mode Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-slate-800/80 dark:bg-[#0b1120]/85">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>DEMO MODE · Settings &amp; Preferences</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Changes made here stay in browser memory only. Production .env, credentials, and Python configs are untouched.
          </p>
        </div>

        <Button type="submit" variant="primary" size="sm">
          <Save className="h-3.5 w-3.5" />
          Save Preferences (Demo)
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* User Profile */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-indigo-500" />
                <CardTitle className="text-base">User Profile (Demo)</CardTitle>
              </div>
              <Badge variant="amber">Simulated</Badge>
            </div>
            <CardDescription>Sender identity used in Quick Apply email previews</CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="settings-headline"
                className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Signature Role / Headline
              </label>
              <input
                id="settings-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-[#111a2e] dark:text-slate-100"
              />
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-[#111a2e]/70">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Timezone</div>
              <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                Asia/Kolkata (IST · UTC+05:30)
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Application Limit & Theme */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-violet-500" />
              <CardTitle className="text-base">Quota &amp; Appearance</CardTitle>
            </div>
            <CardDescription>Daily IST outreach cap and RecruitFlow UI theme</CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Daily Application Limit
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-300">
                  {dailyLimit} emails / day
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={50}
                step={5}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(Number(e.target.value))}
                aria-label="Daily application limit"
                className="w-full accent-indigo-600"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Capped at 50/day in v2.3.5 to protect Gmail App Password deliverability.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-[#111a2e]/70">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Interface Theme
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Currently using {darkMode ? 'Midnight Dark' : 'Clean Light'} mode
                </div>
              </div>

              <Button variant="secondary" size="sm" onClick={onToggleTheme}>
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Switch to Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-indigo-500" />
                    Switch to Dark
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Email Template Preferences */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Email Template &amp; Safety Preferences (Demo)</CardTitle>
            <CardDescription>
              Default outreach style and simulated duplicate protection controls
            </CardDescription>
          </CardHeader>

          <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Default Template Focus
              </span>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'qa-automation' as const, label: 'QA Automation Focus' },
                  { id: 'sdet-python' as const, label: 'SDET · Playwright & Python' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDefaultTemplate(opt.id)}
                    className={cn(
                      'rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors',
                      defaultTemplate === opt.id
                        ? 'border-indigo-500/50 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 bg-slate-50/70 text-slate-600 dark:border-slate-800 dark:bg-[#111a2e]/70 dark:text-slate-300',
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#111a2e]/60">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Include GitHub Portfolio Link
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Appends automation portfolio link in outgoing email signature.
                </p>
              </div>
              <input
                type="checkbox"
                checked={includeGithubLink}
                onChange={(e) => setIncludeGithubLink(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-indigo-600"
              />
            </label>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#111a2e]/60">
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Duplicate Cooldown Guardrail
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Warns and blocks duplicate outreach to previously contacted recruiters.
                </p>
              </div>
              <input
                type="checkbox"
                checked={duplicateGuardrail}
                onChange={(e) => setDuplicateGuardrail(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-indigo-600"
              />
            </label>
          </CardContent>
        </Card>
      </div>
    </form>
  )
}
