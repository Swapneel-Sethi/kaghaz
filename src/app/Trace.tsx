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
export function Trace({ steps, live = false }: { steps: Step[]; live?: boolean }) {
  return (
    <ol className="grid">
      {steps.map((step, i) => {
        const Icon = toolIcons[step.tool] ?? Sparkles
        return (
          <li key={`${step.id}-${i}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-full',
                  step.status === 'fallback' ? 'bg-amber-soft text-amber' : 'bg-brand-soft text-brand',
                )}
              >
                <Icon aria-hidden className="size-3.5" />
              </span>
              {i < steps.length - 1 && <span aria-hidden className="mt-1 w-px flex-1 bg-line" />}
            </div>
            <div className="min-w-0 flex-1 pb-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <p className="text-sm font-semibold text-fg">{step.title}</p>
                <code className="rounded-xs bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted">{step.tool}</code>
                <span className="ml-auto text-[11px] tabular-nums text-faint">
                  {step.durationMs < 10 ? `${step.durationMs} ms` : `${(step.durationMs / 1000).toFixed(1)} s`}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-5 break-words text-muted">{step.detail}</p>
              {step.meta && <p className="mt-0.5 text-[11px] font-medium text-faint">{step.meta}</p>}
            </div>
          </li>
        )
      })}
      {live && (
        <li className="flex items-center gap-3 pb-1 text-sm text-muted">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-subtle text-muted">
            <Spinner className="size-3.5" />
          </span>
          <span className="animate-pulse">Working on the notice…</span>
        </li>
      )}
    </ol>
  )
}
