import { Calendar, CheckSquare, FileText, Pencil, Scale, Search, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react'

import { cn } from '../lib/cn'
import type { Step } from '../lib/agent/types'
import { Spinner } from '../components/Spinner'

const toolIcons: Record<string, LucideIcon> = {
  read_notice: FileText,
  match_playbook: Search,
  lookup_rules: Scale,
  calculate_deadlines: Calendar,
  build_plan: CheckSquare,
  draft_reply: Pencil,
  quality_check: ShieldCheck,
}

/** Vertical trace of the agent's tool calls. Real step data from the Worker. */
export function Trace({ steps, live = false, tone = 'light' }: { steps: Step[]; live?: boolean; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark'
  return (
    <ol className="grid">
      {steps.map((step, i) => {
        const Icon = toolIcons[step.tool] ?? Sparkles
        return (
          <li key={`${step.id}-${i}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-sm',
                  step.status === 'fallback'
                    ? dark
                      ? 'bg-accent text-ink'
                      : 'bg-amber-soft text-amber'
                    : dark
                      ? 'bg-surface/10 text-surface'
                      : 'bg-subtle text-ink',
                )}
              >
                <Icon aria-hidden className="size-3.5" />
              </span>
              {i < steps.length - 1 && <span aria-hidden className={cn('mt-1 w-px flex-1', dark ? 'bg-surface/15' : 'bg-line')} />}
            </div>
            <div className="min-w-0 flex-1 pb-4">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className={cn('text-sm leading-5 font-medium', dark ? 'text-surface' : 'text-ink')}>{step.title}</p>
                <span className={cn('text-[12px]', dark ? 'text-surface/50' : 'text-faint')}>{step.tool}</span>
                <span className={cn('ml-auto text-[11px] tabular-nums', dark ? 'text-surface/45' : 'text-faint')}>
                  {step.durationMs < 10 ? `${step.durationMs} ms` : `${(step.durationMs / 1000).toFixed(1)} s`}
                </span>
              </div>
              <p className={cn('mt-0.5 text-xs leading-[1.45] break-words', dark ? 'text-surface/65' : 'text-muted')}>{step.detail}</p>
              {step.meta && <p className={cn('mt-0.5 text-[11px]', dark ? 'text-surface/50' : 'text-faint')}>{step.meta}</p>}
            </div>
          </li>
        )
      })}
      {live && (
        <li className="flex items-center gap-3 pb-1">
          <span className={cn('grid size-7 shrink-0 place-items-center rounded-sm', dark ? 'bg-surface/10 text-surface/70' : 'bg-subtle text-muted')}>
            <Spinner className="size-3.5" />
          </span>
          <span className={cn('text-sm', dark ? 'text-surface/65' : 'text-muted')}>Working on the notice…</span>
        </li>
      )}
    </ol>
  )
}
