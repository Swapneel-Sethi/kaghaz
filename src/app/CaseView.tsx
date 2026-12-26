import { useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Info,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react'

import { AppShell } from './AppShell'
import { Trace } from './Trace'
import { Badge, type Tone } from '../components/Badge'
import { Button, ButtonLink } from '../components/Button'
import { Card } from '../components/Card'
import { Dialog } from '../components/Dialog'
import { Field, Input } from '../components/Field'
import { useToast } from '../components/Toast'
import { askQuestion } from '../lib/analyzeClient'
import { buildIcs, buildMilestones, diffDays, recomputeSchedule, type DatePatch } from '../lib/agent/deadlines'
import { placeholdersIn } from '../lib/agent/rules'
import type { DeadlineBasis } from '../lib/agent/types'
import { deleteCase, newAnswerId, updateCase, useCase, type CaseAnswer } from '../lib/caseStore'
import { cn } from '../lib/cn'
import { formatLong, formatShort, todayKey } from '../lib/dates'
import { Link, navigate } from '../lib/router'

const SUGGESTED = ['What happens if I ignore this notice?', 'When exactly do I need to act?', 'What documents should I keep ready?', 'How do I respond or file this?']

function basisLabel(basis: DeadlineBasis): string {
  if (basis === 'statutory') return 'Statutory window'
  if (basis === 'on-notice') return 'Date on the notice'
  return 'Working target'
}

function urgency(days: number | null): { tone: Tone; label: string } {
  if (days == null) return { tone: 'slate', label: 'No date found' }
  if (days < 0) return { tone: 'danger', label: `Overdue by ${-days} day${-days === 1 ? '' : 's'}` }
  if (days === 0) return { tone: 'danger', label: 'Due today' }
  return days <= 7 ? { tone: 'brand', label: `${days} day${days === 1 ? '' : 's'} left` } : { tone: 'slate', label: `${days} days left` }
}

function countdown(days: number | null): string {
  if (days == null) return 'No date found'
  if (days < 0) return `${-days} day${-days === 1 ? '' : 's'} late`
  if (days === 0) return 'Due today'
  return `${days} day${days === 1 ? '' : 's'} left`
}

function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Panel({ kicker, title, action, children, className, id }: { kicker: string; title: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <Card id={id} className={cn('min-w-0 scroll-mt-20 p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xs font-semibold tracking-[0.16em] text-brand uppercase">{kicker}</p>
          <h2 className="mt-1 font-display text-[24px] leading-[30px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </Card>
  )
}

export function CaseView({ id }: { id: string }) {
  const c = useCase(id)
  const toast = useToast()

  const [draft, setDraft] = useState(c?.draftBody ?? '')
  const [answers, setAnswers] = useState<CaseAnswer[]>(c?.answers ?? [])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showDates, setShowDates] = useState(false)
  const [dateDraft, setDateDraft] = useState<DatePatch>({
    noticeDate: c?.result.notice.noticeDate ?? null,
    receivedDate: c?.result.notice.receivedDate ?? null,
    dueDateOnNotice: c?.result.notice.dueDateOnNotice ?? null,
  })

  if (!c) {
    return (
      <AppShell>
        <main className="mx-auto grid max-w-2xl justify-items-center px-4 py-20 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-brand-soft text-brand">
            <FileText aria-hidden className="size-5" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">Case not found</h1>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">This case is not saved in this browser. It may have been deleted, or it was opened on another device.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <ButtonLink href="/app">Open a notice</ButtonLink>
            <ButtonLink href="/" variant="outline">
              Home
            </ButtonLink>
          </div>
        </main>
      </AppShell>
    )
  }

  const result = c.result
  const primary = result.deadlines.find((d) => d.id === 'primary') ?? result.deadlines[0]
  const primaryDays = primary?.date ? diffDays(todayKey(), primary.date) : null
  const urgencyInfo = urgency(primaryDays)
  const placeholders = placeholdersIn(draft)
  const milestones = buildMilestones(result)
  const totalTasks = result.plan.length
  const doneTasks = result.plan.filter((t) => c.tasks[t.id]).length
  const nextTask = result.plan.find((t) => !c.tasks[t.id]) ?? null

  function persistDraft() {
    if (!c || draft === c.draftBody) return
    updateCase(c.id, (x) => ({ ...x, draftBody: draft }))
  }

  function toggleTask(taskId: string) {
    if (!c) return
    updateCase(c.id, (x) => ({ ...x, tasks: { ...x.tasks, [taskId]: !x.tasks[taskId] } }))
  }

  function applyDates() {
    if (!c) return
    const patch = recomputeSchedule(c.result, dateDraft, todayKey())
    updateCase(c.id, (x) => ({ ...x, result: { ...x.result, notice: patch.notice, deadlines: patch.deadlines, plan: patch.plan } }))
    setShowDates(false)
    toast({ tone: 'success', title: 'Dates recalculated', body: 'Deadlines and plan dates now use the corrected dates.' })
  }

  async function copyDraft() {
    persistDraft()
    try {
      await navigator.clipboard.writeText(draft)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
      toast({ tone: 'success', title: 'Draft copied' })
    } catch {
      toast({ tone: 'error', title: 'Could not copy', body: 'Select the text and copy it manually.' })
    }
  }

  function downloadDraft() {
    persistDraft()
    downloadFile('kaghaz-reply.txt', draft, 'text/plain;charset=utf-8')
    toast({ tone: 'success', title: 'Draft downloaded' })
  }

  function addToCalendar() {
    const ics = buildIcs(result)
    if (!ics) return
    downloadFile('kaghaz-deadline.ics', ics, 'text/calendar;charset=utf-8')
    toast({ tone: 'success', title: 'Calendar file downloaded', body: 'Open it to add every step, the finish date and the deadline reminders.' })
  }

  function resetDraft() {
    if (!c) return
    setDraft(result.draft.body)
    updateCase(c.id, (x) => ({ ...x, draftBody: result.draft.body }))
    toast({ tone: 'info', title: 'Draft reset', body: 'Back to the version Kaghaz prepared.' })
  }

  async function ask(q: string) {
    const text = q.trim()
    if (!c || asking || text.length < 3) return
    setAsking(true)
    try {
      const res = await askQuestion(text, c.result)
      const answer: CaseAnswer = { id: newAnswerId(), q: text, a: res.answer, source: res.source, at: new Date().toISOString() }
      const next = [...answers, answer]
      setAnswers(next)
      setQuestion('')
      updateCase(c.id, (x) => ({ ...x, answers: next }))
    } catch (err) {
      toast({ tone: 'error', title: 'No answer yet', body: err instanceof Error ? err.message : 'Try again in a moment.' })
    } finally {
      setAsking(false)
    }
  }

  function confirmAndDelete() {
    if (!c) return
    const caseId = c.id
    setConfirmDelete(false)
    deleteCase(caseId)
    navigate('/app')
  }

  return (
    <AppShell>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div>
          <div className="flex items-center justify-between gap-3">
            <Link href="/app" className="inline-flex items-center gap-1.5 rounded-sm text-xs font-semibold text-muted transition-colors hover:text-brand">
              <ArrowLeft aria-hidden className="size-3.5" /> All cases
            </Link>
            <Button variant="ghost" size="sm" icon={<Trash2 className="size-3.5" />} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </div>
          <div className="mt-4 min-w-0">
            <p className="text-2xs font-semibold tracking-[0.16em] text-brand uppercase">
              Case file{c.sampleId ? ' · sample notice' : ''}
            </p>
            <h1 className="mt-1 font-display text-[32px] leading-[1.08] font-semibold tracking-[-0.025em] text-ink sm:text-[40px] sm:leading-[44px]">{c.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone={urgencyInfo.tone} dot>
                {urgencyInfo.label}
              </Badge>
              <Badge tone={result.mode === 'ai' ? 'teal' : 'slate'}>{result.mode === 'ai' ? 'AI reader' : 'Rules reader'}</Badge>
              <Badge tone="slate">confidence: {result.notice.confidence}</Badge>
              <span className="text-xs text-muted">Opened {formatShort(c.createdAt.slice(0, 10))}</span>
            </div>
          </div>
        </div>

        {result.mode === 'rules' && (
          <div className="mt-5 flex items-start gap-2.5 rounded-sm border border-amber/25 bg-amber-soft px-4 py-3 text-sm leading-6 text-amber">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">Built-in rules were used for this run.</span> Kaghaz’s keyword reader, playbooks and date engine handled the notice when the AI reader was not available
              {result.aiError ? ` (${result.aiError})` : ''}. The deadline, playbook and checklist come from the same tools.
            </p>
          </div>
        )}
        {result.mode === 'ai' && result.aiError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-sm border border-amber/25 bg-amber-soft px-4 py-3 text-sm leading-6 text-amber">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-semibold">The reply used the built-in template.</span> {result.aiError} Your plan and dates are unaffected.
            </p>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2 rounded-sm border border-line bg-surface px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
          <p className="text-2xs font-semibold tracking-[0.16em] text-brand uppercase">Do this next</p>
          {nextTask ? (
            <>
              <p className="min-w-0 flex-1 text-sm font-medium text-ink">
                {nextTask.title}
                {nextTask.due && <span className="ml-2 text-xs font-normal whitespace-nowrap text-muted tabular-nums">by {formatShort(nextTask.due)}</span>}
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => toggleTask(nextTask.id)}
                  className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-brand hover:text-brand-hover"
                >
                  <Check aria-hidden className="size-4" />
                  Mark done
                </button>
                <a href="#plan" className="text-sm font-medium text-muted underline decoration-line underline-offset-2 hover:text-ink">
                  All {totalTasks} steps
                </a>
              </div>
            </>
          ) : (
            <p className="text-sm font-medium text-ink">Every step is done. Keep the acknowledgement with the case file.</p>
          )}
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid min-w-0 gap-5">
            <Panel kicker="What this is" title="What it means for you">
              <p className="text-base leading-7 text-body">{result.verdict}</p>
              <div className="mt-4 grid gap-3">
                {result.whatItMeans.map((p, i) => (
                  <p key={i} className="text-sm leading-6 text-body">
                    {p}
                  </p>
                ))}
              </div>

              {result.notice.keyFacts.length > 0 && (
                <dl className="mt-5 grid gap-x-6 gap-y-3 rounded-sm bg-canvas p-4 sm:grid-cols-2">
                  {result.notice.keyFacts.map((fact) => (
                    <div key={fact.label} className="min-w-0">
                      <dt className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">{fact.label}</dt>
                      <dd className="mt-0.5 text-sm font-medium break-words text-ink">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-5">
                <h3 className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">The notice asks you to</h3>
                <ul className="mt-2 grid gap-1.5">
                  {result.notice.asks.map((askItem, i) => (
                    <li key={i} className="flex gap-2 text-sm leading-6 text-body">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                      {askItem}
                    </li>
                  ))}
                </ul>
              </div>

              {result.notice.missing.length > 0 && (
                <div className="mt-5 rounded-sm border border-amber/25 bg-amber-soft px-4 py-3 text-sm text-amber">
                  <p className="font-semibold">Kaghaz could not find</p>
                  <ul className="mt-1 grid gap-1">
                    {result.notice.missing.map((m) => (
                      <li key={m} className="flex gap-2 text-xs leading-5">
                        <span aria-hidden>·</span>
                        {m}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1.5 text-xs leading-5">Check the notice and add them with “Correct the dates” below. Missing details stay as [placeholders] in your draft.</p>
                </div>
              )}

              <div className="mt-5 border-t border-line-soft pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] text-muted uppercase">
                  <AlertTriangle aria-hidden className="size-3.5" /> If you ignore it
                </h3>
                <ul className="mt-2 grid gap-1.5">
                  {result.ifIgnored.map((item, i) => (
                    <li key={i} className="flex gap-2 text-sm leading-6 text-body">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-ink/40" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>

            <Panel
              kicker="The clock"
              title="Your deadline"
              action={
                <Badge tone={primary.provisional ? 'amber' : 'brand'}>
                  {basisLabel(primary.basis)}
                  {primary.provisional ? ' · estimated' : ''}
                </Badge>
              }
            >
              {primary.date && (
                <div>
                  <p
                    className={cn(
                      'font-display text-[40px] leading-[1.05] font-semibold tracking-[-0.02em] sm:text-[52px]',
                      primaryDays != null && primaryDays < 0 ? 'text-danger' : primaryDays != null && primaryDays <= 7 ? 'text-brand' : 'text-ink',
                    )}
                  >
                    {countdown(primaryDays)}
                  </p>
                  <p className="mt-2 text-base font-medium text-ink">{formatLong(primary.date)}</p>
                  <p className="mt-1 text-sm text-muted">{primary.rule}</p>
                </div>
              )}
              <p className="mt-4 rounded-sm bg-canvas p-3.5 text-sm leading-6 text-body">{primary.note}</p>
              {primary.provisional && (
                <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-amber">
                  <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  Estimated — Kaghaz found no usable date on the notice. Correct the dates below to replace this estimate.
                </p>
              )}

              <div className="mt-4 border-t border-line-soft pt-4">
                <button
                  type="button"
                  aria-expanded={showDates}
                  onClick={() => setShowDates((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold text-brand hover:text-brand-hover"
                >
                  {showDates ? <ChevronUp aria-hidden className="size-4" /> : <ChevronDown aria-hidden className="size-4" />}
                  Correct the dates
                </button>
                {showDates && (
                  <div className="mt-3 rounded-sm bg-canvas p-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Date on the notice" hint="Printed date">
                        {(p) => <Input {...p} type="date" value={dateDraft.noticeDate ?? ''} onChange={(e) => setDateDraft((d) => ({ ...d, noticeDate: e.target.value || null }))} />}
                      </Field>
                      <Field label="Date you received it" hint="If you got it later">
                        {(p) => <Input {...p} type="date" value={dateDraft.receivedDate ?? ''} onChange={(e) => setDateDraft((d) => ({ ...d, receivedDate: e.target.value || null }))} />}
                      </Field>
                      <Field label="Due date stated in the notice" hint="If any">
                        {(p) => <Input {...p} type="date" value={dateDraft.dueDateOnNotice ?? ''} onChange={(e) => setDateDraft((d) => ({ ...d, dueDateOnNotice: e.target.value || null }))} />}
                      </Field>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-muted">
                      Deadlines and plan dates are recalculated in code from these fields. Your draft text is not rewritten, so update any date you typed into it.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" onClick={applyDates} icon={<RotateCcw className="size-3.5" />}>
                        Recalculate
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setShowDates(false)
                          setDateDraft({
                            noticeDate: result.notice.noticeDate ?? null,
                            receivedDate: result.notice.receivedDate ?? null,
                            dueDateOnNotice: result.notice.dueDateOnNotice ?? null,
                          })
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Panel>

                        <Panel kicker="The countdown" title="Every date, in order" action={<span className="text-sm font-medium tabular-nums text-muted">{milestones.length} dates</span>}>
              <p className="text-sm leading-6 text-body">
                A chat forgets your letter the moment the tab closes. These dates stay in the case, and one calendar file puts every step and reminder in your phone.
              </p>
              <ol className="mt-4 grid gap-2.5">
                {milestones.map((m) => {
                  const late = m.daysLeft < 0
                  const soon = m.daysLeft >= 0 && m.daysLeft <= 3
                  return (
                    <li key={`${m.id}-${m.date}`} className="relative flex gap-3 rounded-sm border border-line bg-surface p-3.5">
                      <span
                        aria-hidden
                        className={cn(
                          'mt-1.5 size-2.5 shrink-0 rounded-full ring-4',
                          m.id === 'deadline' ? 'bg-danger ring-danger/15' : late ? 'bg-faint ring-line-soft' : soon ? 'bg-brand ring-brand/15' : 'bg-ink/40 ring-line-soft',
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <p className={cn('text-sm font-semibold', m.id === 'deadline' ? 'text-ink' : 'text-body')}>{m.label}</p>
                          <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-xs px-1.5 py-0.5 text-[11px] font-medium tabular-nums', late ? 'bg-danger/10 text-danger' : soon ? 'bg-brand-soft text-brand-press' : 'bg-subtle text-muted')}>
                            <Calendar aria-hidden className="size-3" />
                            {formatShort(m.date)} · {m.daysLeft < 0 ? `${-m.daysLeft}d late` : m.daysLeft === 0 ? 'today' : `in ${m.daysLeft}d`}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs leading-5 text-muted">{m.detail}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button size="sm" variant="outline" onClick={addToCalendar} icon={<Calendar className="size-3.5" />}>
                  Add all {milestones.length} to calendar
                </Button>
                <p className="text-xs leading-5 text-muted">One .ics file. Reminders at 1 and 3 days before the deadline.</p>
              </div>
            </Panel>

            <Panel kicker="Your choices" title="Ways forward">
              <div className="grid gap-3">
                {result.options.map((option) => (
                  <article key={option.id} className={cn('rounded-sm border p-4', option.recommended ? 'border-brand/35 bg-brand-tint' : 'border-line bg-surface')}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-ink">{option.name}</h3>
                      {option.recommended && <Badge tone="brand">Suggested</Badge>}
                    </div>
                    <p className="mt-1.5 text-sm leading-6 text-body">{option.summary}</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.08em] text-free uppercase">Good</p>
                        <ul className="mt-1 grid gap-1">
                          {option.pros.map((pro, i) => (
                            <li key={i} className="flex gap-1.5 text-xs leading-5 text-body">
                              <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-free" />
                              {pro}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted uppercase">Watch out</p>
                        <ul className="mt-1 grid gap-1">
                          {option.cons.map((con, i) => (
                            <li key={i} className="flex gap-1.5 text-xs leading-5 text-body">
                              <X aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted" />
                              {con}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    {option.timeline && (
                      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted">
                        <Clock aria-hidden className="size-3.5" />
                        {option.timeline}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </Panel>

            <Panel id="plan" kicker="Your move" title="Action plan" action={<span className="text-sm font-medium tabular-nums text-muted">{doneTasks} of {totalTasks} done</span>}>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle" role="presentation">
                <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${totalTasks ? (doneTasks / totalTasks) * 100 : 0}%` }} />
              </div>
              <ol className="mt-4 grid gap-2.5">
                {result.plan.map((task) => {
                  const checked = Boolean(c.tasks[task.id])
                  return (
                    <li key={task.id} className={cn('flex gap-3 rounded-sm border p-3.5 transition-colors', checked ? 'border-line-soft bg-canvas' : 'border-line bg-surface')}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Mark step done: ${task.title}`}
                        onClick={() => toggleTask(task.id)}
                        className={cn(
                          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-[4px] border transition-colors',
                          checked ? 'border-brand bg-brand text-surface' : 'border-line bg-surface text-transparent hover:border-brand/60',
                        )}
                      >
                        <Check aria-hidden className="size-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                          <p className={cn('text-sm font-semibold', checked ? 'text-muted line-through' : 'text-ink')}>{task.title}</p>
                          {task.due && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-xs bg-subtle px-1.5 py-0.5 text-[11px] font-medium text-muted">
                              <Calendar aria-hidden className="size-3" />
                              {formatShort(task.due)}
                            </span>
                          )}
                        </div>
                        <p className={cn('mt-0.5 text-xs leading-5', checked ? 'text-faint' : 'text-muted')}>{task.detail}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-5 rounded-sm bg-canvas p-4">
                <h3 className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">Keep these ready</h3>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {result.documents.map((doc, i) => (
                    <li key={i} className="flex gap-2 text-xs leading-5 text-body">
                      <FileText aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted" />
                      {doc}
                    </li>
                  ))}
                </ul>
              </div>
            </Panel>

            <Panel
              kicker="Ready to send"
              title={result.draft.label}
              action={<Badge tone={result.draft.source === 'ai' ? 'teal' : 'slate'}>{result.draft.source === 'ai' ? 'AI draft' : 'Template draft'}</Badge>}
            >
              {placeholders.length > 0 && (
                <div className="mb-3 rounded-sm border border-amber/25 bg-amber-soft px-3.5 py-2.5 text-xs leading-5 text-amber">
                  <p className="font-semibold">Fill {placeholders.length === 1 ? 'this detail' : `these ${placeholders.length} details`} before you send</p>
                  <p className="mt-1.5 flex flex-wrap gap-1.5">
                    {placeholders.map((p) => (
                      <code key={p} className="rounded-xs bg-surface px-1.5 py-0.5 font-medium text-amber">
                        {p}
                      </code>
                    ))}
                  </p>
                </div>
              )}
              <label htmlFor="draft-body" className="sr-only">
                Reply draft
              </label>
              <textarea
                id="draft-body"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={persistDraft}
                rows={18}
                spellCheck={false}
                className="ruled block max-h-[560px] min-h-[320px] w-full resize-y rounded-sm border border-line bg-surface p-4 text-sm leading-8 text-fg focus:border-brand focus:ring-2 focus:ring-brand/30 focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={() => void copyDraft()} icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}>
                  {copied ? 'Copied' : 'Copy draft'}
                </Button>
                <Button size="sm" variant="outline" onClick={downloadDraft} icon={<Download className="size-3.5" />}>
                  Download .txt
                </Button>
                {draft !== result.draft.body && (
                  <Button size="sm" variant="ghost" onClick={resetDraft} icon={<RotateCcw className="size-3.5" />}>
                    Reset draft
                  </Button>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-muted">Kaghaz does not file the reply for you. Submit it on the official portal linked below and keep the acknowledgement.</p>
            </Panel>

            <Panel kicker="Receipts" title="Where this comes from">
              <ul className="grid grid-cols-1 gap-2">
                {result.sources.map((source) => (
                  <li key={source.url} className="min-w-0">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-3 rounded-sm border border-line bg-surface px-3.5 py-3 transition-colors hover:border-brand/40 hover:bg-brand-tint"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink group-hover:text-brand">{source.label}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted">{source.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                      </span>
                      <ExternalLink aria-hidden className="mt-0.5 size-4 shrink-0 text-muted" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm leading-6 text-body">{result.verifyNote}</p>
              <p className="mt-3 rounded-sm bg-canvas p-3.5 text-xs leading-5 text-muted">{result.disclaimer}</p>
            </Panel>

            <Panel kicker="Ask Kaghaz" title="Questions about this notice">
              <div className="flex flex-wrap gap-2">
                {SUGGESTED.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={asking}
                    onClick={() => void ask(q)}
                    className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-body transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-ink disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void ask(question)
                }}
                className="mt-3 flex flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="case-question" className="sr-only">
                  Ask about this notice
                </label>
                <input
                  id="case-question"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  maxLength={500}
                  disabled={asking}
                  placeholder="Ask about this notice…"
                  className="h-10 min-w-0 flex-1 rounded-sm bg-surface px-3 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-faint focus:ring-2 focus:ring-brand focus:outline-none disabled:bg-canvas"
                />
                <Button type="submit" loading={asking} disabled={asking || question.trim().length < 3} icon={<Send className="size-3.5" />}>
                  Ask
                </Button>
              </form>
              {answers.length > 0 && (
                <ul className="mt-4 grid gap-3">
                  {answers.map((a) => (
                    <li key={a.id} className="rounded-sm border border-line bg-surface p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-ink">{a.q}</p>
                        <Badge tone={a.source === 'ai' ? 'teal' : 'slate'}>{a.source === 'ai' ? 'AI answer' : 'Rules answer'}</Badge>
                      </div>
                      <p className="mt-1.5 text-sm leading-6 whitespace-pre-line text-body">{a.a}</p>
                    </li>
                  ))}
                </ul>
              )}
              {answers.length === 0 && !asking && (
                <p className="mt-3 text-xs leading-5 text-muted">Answers use only this notice and its playbook. They are general information, not legal advice.</p>
              )}
            </Panel>

            <Panel kicker="Source document" title="Notice text">
              {c.rawText ? (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-sm border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-body hover:border-brand/40">
                    <span>Show the text Kaghaz read</span>
                    <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
                  </summary>
                  <pre className="mt-2 max-h-96 overflow-auto rounded-sm border border-line bg-canvas p-3 font-sans text-xs leading-5 break-words whitespace-pre-wrap text-body">{c.rawText}</pre>
                </details>
              ) : (
                <p className="text-xs leading-5 text-muted">This case was read from a photo. Kaghaz does not keep the image; only the extracted facts are saved.</p>
              )}
            </Panel>
          </div>

          <aside className="grid min-w-0 gap-5 lg:sticky lg:top-20 lg:self-start">
            <Card className="min-w-0 p-5 sm:p-6">
              <p className="text-2xs font-semibold tracking-[0.16em] text-brand uppercase">Agent run</p>
              <h2 className="mt-1 font-display text-[22px] leading-7 font-semibold tracking-[-0.01em] text-ink">How Kaghaz got here</h2>
              <p className="mt-1 text-xs leading-5 text-muted">
                {result.steps.length} tools ran in order. The model read and drafted; code matched the playbook, calculated the dates and checked the output.
              </p>
              <div className="mt-4">
                <Trace steps={result.steps} />
              </div>
              <p className="mt-1 border-t border-line-soft pt-3 text-[11px] leading-4 text-muted">
                Run {result.mode === 'ai' ? 'with the AI reader' : 'with built-in rules'}
                {result.aiError && result.mode === 'rules' ? ` · ${result.aiError}` : ''} ·{' '}
                {new Date(result.analyzedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
            </Card>

          </aside>
        </div>
      </main>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this case?"
        description="It will be removed from this browser. This cannot be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(false)}>
              Keep case
            </Button>
            <Button variant="danger" onClick={confirmAndDelete}>
              Delete case
            </Button>
          </>
        }
      />
    </AppShell>
  )
}
