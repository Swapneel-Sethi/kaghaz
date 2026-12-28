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
import { CountdownRing, GlyphRipple, StepTimeline } from '../components/Kinetic'
import { Reveal } from '../components/Reveal'
import { Card } from '../components/Card'
import { Dialog } from '../components/Dialog'
import { Field, Input } from '../components/Field'
import { useToast } from '../components/Toast'
import { askQuestion } from '../lib/analyzeClient'
import { buildIcs, buildMilestones, diffDays, recomputeSchedule, type DatePatch } from '../lib/agent/deadlines'
import { PLAYBOOKS } from '../lib/agent/playbooks'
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
    <Reveal>
      <Card id={id} className={cn('min-w-0 scroll-mt-28 p-5 sm:p-8', className)}>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="label-caps text-muted">{kicker}</p>
            <h2 className="mt-2 text-[28px] leading-[1.08] font-normal tracking-[-0.025em] text-ink sm:text-[34px]">{title}</h2>
          </div>
          {action}
        </div>
        <div className="mt-6">{children}</div>
      </Card>
    </Reveal>
  )
}

function LabelValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="label-caps text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-[1.45] break-words text-ink">{children}</dd>
    </div>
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
        <main className="mx-auto grid max-w-2xl justify-items-center px-4 pt-24 pb-24 text-center sm:px-6">
          <p className="label-caps text-muted">Case file</p>
          <h1 className="mt-4 text-[44px] leading-[0.95] font-normal tracking-[-0.035em] text-ink">Case not found</h1>
          <p className="mt-5 max-w-sm text-base leading-[1.5] text-muted">This case is not saved in this browser. It may have been deleted, or it was opened on another device.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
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
  const deadlineRule = PLAYBOOKS[result.playbookId]?.deadlineRule
  const ruleBase =
    deadlineRule?.from === 'receivedDate'
      ? result.notice.receivedDate ?? result.notice.noticeDate
      : result.notice.noticeDate ?? result.notice.receivedDate
  const realWindow =
    deadlineRule?.days ??
    (primary?.basis === 'on-notice' && primary.date && ruleBase
      ? Math.max(1, diffDays(ruleBase, primary.date))
      : (deadlineRule?.fallbackDays ?? 30))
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
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
        <Reveal>
          <div className="flex items-center justify-between gap-3">
            <Link href="/app" className="inline-flex items-center gap-1.5 rounded-sm text-xs text-muted transition-colors hover:text-ink">
              <ArrowLeft aria-hidden className="size-3.5" /> All cases
            </Link>
            <Button variant="ghost" size="sm" icon={<Trash2 className="size-3.5" />} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </div>
          <div className="mt-5 min-w-0">
            <p className="label-caps text-muted">
              Case file{c.sampleId ? ' · sample notice' : ''}
            </p>
            <h1 className="mt-3 max-w-4xl text-[36px] leading-[0.98] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[52px]">{c.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <Badge tone={urgencyInfo.tone} dot>
                {urgencyInfo.label}
              </Badge>
              <Badge tone={result.mode === 'ai' ? 'teal' : 'slate'}>{result.mode === 'ai' ? 'AI reader' : 'Rules reader'}</Badge>
              <Badge tone="slate">confidence: {result.notice.confidence}</Badge>
              <span className="text-xs text-muted">Opened {formatShort(c.createdAt.slice(0, 10))}</span>
            </div>
          </div>
        </Reveal>

        {result.mode === 'rules' && (
          <div className="mt-6 flex items-start gap-3 border-l-2 border-amber bg-amber-soft px-4 py-3.5 text-sm leading-[1.5] text-amber">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-medium">Built-in rules were used for this run.</span> Kaghaz’s keyword reader, playbooks and date engine handled the notice when the AI reader was not available
              {result.aiError ? ` (${result.aiError})` : ''}. The deadline, playbook and checklist come from the same tools.
            </p>
          </div>
        )}
        {result.mode === 'ai' && result.aiError && (
          <div className="mt-6 flex items-start gap-3 border-l-2 border-amber bg-amber-soft px-4 py-3.5 text-sm leading-[1.5] text-amber">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            <p>
              <span className="font-medium">The reply used the built-in template.</span> {result.aiError} Your plan and dates are unaffected.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5 rounded-lg border border-line bg-surface px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:px-6">
          <p className="label-caps text-muted">Do this next</p>
          {nextTask ? (
            <>
              <p className="min-w-0 flex-1 text-[18px] leading-[1.3] tracking-[-0.015em] text-ink">
                {nextTask.title}
                {nextTask.due && <span className="ml-2.5 text-xs tracking-normal whitespace-nowrap text-muted tabular-nums">by {formatShort(nextTask.due)}</span>}
              </p>
              <div className="flex items-center gap-5">
                <button type="button" onClick={() => toggleTask(nextTask.id)} className="inline-flex items-center gap-1.5 text-sm text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                  <Check aria-hidden className="size-4" />
                  Mark done
                </button>
                <a href="#plan" className="text-sm text-muted underline decoration-line underline-offset-4 hover:text-ink">
                  All {totalTasks} steps
                </a>
              </div>
            </>
          ) : (
            <p className="text-[18px] leading-[1.3] tracking-[-0.015em] text-ink">Every step is done. Keep the acknowledgement with the case file.</p>
          )}
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid min-w-0 gap-6">
            <Panel kicker="What this is" title="What it means for you">
              <p className="max-w-3xl text-[19px] leading-[1.45] tracking-[-0.01em] text-ink">{result.verdict}</p>
              <div className="mt-5 grid max-w-3xl gap-3">
                {result.whatItMeans.map((p, i) => (
                  <p key={i} className="text-sm leading-[1.6] text-muted">
                    {p}
                  </p>
                ))}
              </div>

              {result.notice.keyFacts.length > 0 && (
                <dl className="mt-7 grid gap-x-8 gap-y-4 border-t border-line pt-5 sm:grid-cols-2">
                  {result.notice.keyFacts.map((fact) => (
                    <LabelValue key={fact.label} label={fact.label}>
                      {fact.value}
                    </LabelValue>
                  ))}
                </dl>
              )}

              <div className="mt-7 grid gap-6 border-t border-line pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="label-caps text-muted">The notice asks you to</h3>
                  <ul className="mt-3 grid gap-2">
                    {result.notice.asks.map((askItem, i) => (
                      <li key={i} className="flex gap-3 text-sm leading-[1.5] text-body">
                        <span aria-hidden className="mt-[9px] h-px w-3 shrink-0 bg-ink/50" />
                        {askItem}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="flex items-center gap-1.5 label-caps text-muted">
                    <AlertTriangle aria-hidden className="size-3.5" /> If you ignore it
                  </h3>
                  <ul className="mt-3 grid gap-2">
                    {result.ifIgnored.map((item, i) => (
                      <li key={i} className="flex gap-3 text-sm leading-[1.5] text-body">
                        <span aria-hidden className="mt-[9px] h-px w-3 shrink-0 bg-ink/50" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {result.notice.missing.length > 0 && (
                <div className="mt-7 border-l-2 border-amber bg-amber-soft px-4 py-3.5 text-amber">
                  <p className="label-caps">Kaghaz could not find</p>
                  <ul className="mt-2 grid gap-1">
                    {result.notice.missing.map((m) => (
                      <li key={m} className="flex gap-2 text-sm leading-[1.45]">
                        <span aria-hidden>·</span>
                        {m}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs leading-[1.5]">Check the notice and add them with “Correct the dates” below. Missing details stay as [placeholders] in your draft.</p>
                </div>
              )}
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
                <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-[48px] leading-[0.95] font-normal tracking-[-0.035em] sm:text-[68px]',
                        primaryDays != null && primaryDays < 0 ? 'text-danger' : 'text-ink',
                      )}
                    >
                      {countdown(primaryDays)}
                    </p>
                    <p className="mt-4 text-[19px] leading-[1.3] tracking-[-0.01em] text-ink">{formatLong(primary.date)}</p>
                    <p className="mt-1.5 max-w-xl text-sm leading-[1.5] text-muted">{primary.rule}</p>
                  </div>
                  <CountdownRing
                    days={primaryDays == null ? 0 : Math.abs(primaryDays)}
                    label={primaryDays == null ? 'NO DATE' : primaryDays < 0 ? 'DAYS LATE' : primaryDays === 0 ? 'DUE TODAY' : 'DAYS LEFT'}
                    progress={primaryDays == null ? 0.2 : primaryDays <= 0 ? 1 : Math.min(1, Math.max(0.04, primaryDays / Math.max(1, realWindow)))}
                    tone="light"
                    className="mx-auto sm:mx-0"
                  />
                </div>
              )}
              <p className="mt-6 max-w-2xl border-l-2 border-accent pl-4 text-sm leading-[1.6] text-body">{primary.note}</p>
              {primary.provisional && (
                <p className="mt-3 flex items-start gap-2 text-xs leading-[1.5] text-amber">
                  <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  Estimated — Kaghaz found no usable date on the notice. Correct the dates below to replace this estimate.
                </p>
              )}

              <div className="mt-6 border-t border-line pt-5">
                <button
                  type="button"
                  aria-expanded={showDates}
                  onClick={() => setShowDates((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-sm text-sm text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
                >
                  {showDates ? <ChevronUp aria-hidden className="size-4" /> : <ChevronDown aria-hidden className="size-4" />}
                  Correct the dates
                </button>
                {showDates && (
                  <div className="mt-4 rounded-md bg-canvas p-4 sm:p-5">
                    <div className="grid gap-4 sm:grid-cols-3">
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
                    <p className="mt-4 text-xs leading-[1.5] text-muted">
                      Deadlines and plan dates are recalculated in code from these fields. Your draft text is not rewritten, so update any date you typed into it.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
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

            <Panel kicker="The countdown" title="Every date, in order" action={<span className="text-sm text-muted tabular-nums">{milestones.length} dates</span>}>
              <p className="max-w-2xl text-sm leading-[1.6] text-muted">
                A chat forgets your letter the moment the tab closes. These dates stay in the case, and one calendar file puts every step and reminder in your phone.
              </p>
              <ol className="mt-5 border-t border-line">
                {milestones.map((m) => {
                  const late = m.daysLeft < 0
                  const soon = m.daysLeft >= 0 && m.daysLeft <= 3
                  return (
                    <li key={`${m.id}-${m.date}`} className="flex gap-4 border-b border-line py-4">
                      <span aria-hidden className={cn('mt-2 h-2 w-2 shrink-0', m.id === 'deadline' ? 'bg-ink' : late ? 'bg-line' : soon ? 'bg-accent' : 'bg-ink/30')} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <p className="text-[17px] leading-[1.3] tracking-[-0.01em] text-ink">{m.label}</p>
                          <span className={cn('label-caps shrink-0 whitespace-nowrap tabular-nums', late ? 'text-danger' : soon ? 'text-ink' : 'text-muted')}>
                            {formatShort(m.date)} · {m.daysLeft < 0 ? `${-m.daysLeft}d late` : m.daysLeft === 0 ? 'today' : `in ${m.daysLeft}d`}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-[1.5] text-muted">{m.detail}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button size="sm" variant="outline" onClick={addToCalendar} icon={<Calendar className="size-3.5" />}>
                  Add all {milestones.length} to calendar
                </Button>
                <p className="text-xs leading-[1.5] text-muted">One .ics file. Reminders at 1 and 3 days before the deadline.</p>
              </div>
            </Panel>

            <Panel kicker="Your choices" title="Ways forward">
              <div className="grid gap-4">
                {result.options.map((option) => (
                  <article key={option.id} className={cn('relative rounded-md border p-5 sm:p-6', option.recommended ? 'border-line bg-canvas' : 'border-line bg-surface')}>
                    {option.recommended && <span aria-hidden className="absolute inset-y-0 left-0 w-[2px] rounded-l-md bg-accent" />}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[20px] leading-[1.25] tracking-[-0.015em] text-ink">{option.name}</h3>
                      {option.recommended && <Badge tone="brand">Suggested</Badge>}
                    </div>
                    <p className="mt-2 max-w-2xl text-sm leading-[1.55] text-muted">{option.summary}</p>
                    <div className="mt-5 grid gap-5 border-t border-line pt-4 sm:grid-cols-2">
                      <div>
                        <p className="label-caps text-free">Good</p>
                        <ul className="mt-2 grid gap-1.5">
                          {option.pros.map((pro, i) => (
                            <li key={i} className="flex gap-2 text-sm leading-[1.45] text-body">
                              <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-free" />
                              {pro}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="label-caps text-muted">Watch out</p>
                        <ul className="mt-2 grid gap-1.5">
                          {option.cons.map((con, i) => (
                            <li key={i} className="flex gap-2 text-sm leading-[1.45] text-body">
                              <X aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted" />
                              {con}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    {option.timeline && (
                      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
                        <Clock aria-hidden className="size-3.5" />
                        {option.timeline}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </Panel>

            <Panel id="plan" kicker="Your move" title="Action plan" action={<span className="text-sm text-muted tabular-nums">{doneTasks} of {totalTasks} done</span>}>
              <div className="h-[3px] w-full overflow-hidden bg-subtle" role="presentation">
                <div className="h-full bg-ink transition-[width] duration-500" style={{ width: `${totalTasks ? (doneTasks / totalTasks) * 100 : 0}%` }} />
              </div>
              <ol className="mt-5 border-t border-line">
                {result.plan.map((task) => {
                  const checked = Boolean(c.tasks[task.id])
                  return (
                    <li key={task.id} className="flex gap-4 border-b border-line py-4">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={`Mark step done: ${task.title}`}
                        onClick={() => toggleTask(task.id)}
                        className={cn(
                          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-xs border transition-colors',
                          checked ? 'border-ink bg-ink text-surface' : 'border-ink/35 bg-surface text-transparent hover:border-ink',
                        )}
                      >
                        <Check aria-hidden className="size-3.5" />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <p className={cn('text-[17px] leading-[1.3] tracking-[-0.01em]', checked ? 'text-muted line-through decoration-line' : 'text-ink')}>{task.title}</p>
                          {task.due && <span className="label-caps shrink-0 whitespace-nowrap text-muted tabular-nums">{formatShort(task.due)}</span>}
                        </div>
                        <p className={cn('mt-1 text-sm leading-[1.5]', checked ? 'text-faint' : 'text-muted')}>{task.detail}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-6">
                <h3 className="label-caps text-muted">Keep these ready</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {result.documents.map((doc, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-[1.5] text-body">
                      <FileText aria-hidden className="mt-1 size-3.5 shrink-0 text-muted" />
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
                <div className="mb-4 border-l-2 border-accent bg-brand-tint px-4 py-3">
                  <p className="label-caps text-muted">Fill {placeholders.length === 1 ? 'this detail' : `these ${placeholders.length} details`} before you send</p>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {placeholders.map((p) => (
                      <code key={p} className="rounded-xs border border-line bg-surface px-1.5 py-0.5 text-xs text-ink">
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
                className="ruled block max-h-[560px] min-h-[320px] w-full resize-y rounded-sm border border-line bg-surface p-5 text-sm leading-8 text-fg focus:border-ink focus:outline-none"
              />
              <div className="mt-4 flex flex-wrap items-center gap-2">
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
              <p className="mt-4 text-xs leading-[1.55] text-muted">Kaghaz does not file the reply for you. Submit it on the official portal linked below and keep the acknowledgement.</p>
            </Panel>

            <Panel kicker="Receipts" title="Where this comes from">
              <ul className="grid grid-cols-1 border-t border-line">
                {result.sources.map((source) => (
                  <li key={source.url} className="min-w-0 border-b border-line">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-4 py-4 transition-colors hover:bg-canvas"
                    >
                      <span className="min-w-0">
                        <span className="block text-[17px] leading-[1.3] tracking-[-0.01em] text-ink group-hover:underline group-hover:decoration-line group-hover:underline-offset-4">{source.label}</span>
                        <span className="mt-1 block truncate text-xs text-muted">{source.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                      </span>
                      <ExternalLink aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-5 max-w-2xl text-sm leading-[1.55] text-body">{result.verifyNote}</p>
              <p className="mt-4 max-w-2xl border-l-2 border-line pl-4 text-xs leading-[1.55] text-muted">{result.disclaimer}</p>
            </Panel>

            <Panel kicker="Ask Kaghaz" title="Questions about this notice">
              <div className="flex flex-wrap gap-2">
                {SUGGESTED.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={asking}
                    onClick={() => void ask(q)}
                    className="rounded-sm border border-line bg-surface px-3 py-2 text-xs leading-[1.3] text-body transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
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
                className="mt-4 flex flex-col gap-2 sm:flex-row"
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
                  className="h-10 min-w-0 flex-1 rounded-sm border border-line bg-subtle px-3 text-sm text-ink placeholder:text-faint hover:border-ink/30 focus:border-ink focus:bg-surface focus:outline-none disabled:bg-paper-deep"
                />
                <Button type="submit" loading={asking} disabled={asking || question.trim().length < 3} icon={<Send className="size-3.5" />}>
                  Ask
                </Button>
              </form>
              {answers.length > 0 && (
                <ul className="mt-6 border-t border-line">
                  {answers.map((a) => (
                    <li key={a.id} className="border-b border-line py-4">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-[17px] leading-[1.3] tracking-[-0.01em] text-ink">{a.q}</p>
                        <Badge tone={a.source === 'ai' ? 'teal' : 'slate'}>{a.source === 'ai' ? 'AI answer' : 'Rules answer'}</Badge>
                      </div>
                      <p className="mt-2 max-w-2xl text-sm leading-[1.6] whitespace-pre-line text-body">{a.a}</p>
                    </li>
                  ))}
                </ul>
              )}
              {answers.length === 0 && !asking && (
                <p className="mt-4 text-xs leading-[1.5] text-muted">Answers use only this notice and its playbook. They are general information, not legal advice.</p>
              )}
            </Panel>

            <Panel kicker="Source document" title="Notice text">
              {c.rawText ? (
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 border-y border-line py-4 text-[17px] leading-[1.3] tracking-[-0.01em] text-ink">
                    <span>Show the text Kaghaz read</span>
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <pre className="mt-4 max-h-96 overflow-auto rounded-sm border border-line bg-canvas p-4 font-sans text-xs leading-[1.7] break-words whitespace-pre-wrap text-body">{c.rawText}</pre>
                </details>
              ) : (
                <p className="text-sm leading-[1.5] text-muted">This case was read from a photo. Kaghaz does not keep the image; only the extracted facts are saved.</p>
              )}
            </Panel>
          </div>

          <aside className="grid min-w-0 gap-6 lg:self-start lg:[@media(min-height:960px)]:sticky lg:[@media(min-height:960px)]:top-24">
            <Reveal className="min-w-0">
              <div className="relative min-w-0 overflow-hidden rounded-lg bg-navy p-5 text-surface sm:p-6">
              <GlyphRipple className="pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_62%)]" />
              <div className="relative">
                <p className="label-caps text-surface/50">Agent run</p>
                <h2 className="mt-2 text-[24px] leading-[1.15] tracking-[-0.02em] text-surface">How Kaghaz got here</h2>
                <p className="mt-2 text-xs leading-[1.55] text-surface/60">
                  {result.steps.length} tools ran in order. The model read and drafted; code matched the playbook, calculated the dates and checked the output.
                </p>
                <StepTimeline count={result.steps.length || 1} active={result.steps.length} tone="dark" className="mt-1" />
                <div className="mt-2">
                  <Trace steps={result.steps} tone="dark" />
                </div>
                <p className="mt-2 border-t border-surface/15 pt-3 text-[11px] leading-[1.5] text-surface/50">
                  Run {result.mode === 'ai' ? 'with the AI reader' : 'with built-in rules'}
                  {result.aiError && result.mode === 'rules' ? ` · ${result.aiError}` : ''} ·{' '}
                  {new Date(result.analyzedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              </div>
            </Reveal>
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
