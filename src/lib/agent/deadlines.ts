import { addDays, formatLong, fromKey, todayKey, toKey } from '../dates'
import type { Playbook } from './playbooks'
import { PLAYBOOKS } from './playbooks'
import type { AnalyzeResult, Deadline, ExtractedNotice, PlanTask } from './types'

/* Deterministic date arithmetic. The model never computes a deadline. */

export function isValidDateKey(key: string | null | undefined): key is string {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
  const d = fromKey(key)
  return !Number.isNaN(d.getTime()) && toKey(d) === key
}

export function cleanDate(value: unknown): string | null {
  return typeof value === 'string' && isValidDateKey(value.trim()) ? value.trim() : null
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function diffDays(from: string, to: string): number {
  const a = fromKey(from)
  const b = fromKey(to)
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000)
}

export function shortDate(key: string): string {
  const d = fromKey(key)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

export function inr(n: number): string {
  return n.toLocaleString('en-IN')
}

export function computeDeadlines(notice: ExtractedNotice, playbook: Playbook, today = todayKey()): Deadline[] {
  const rule = playbook.deadlineRule
  const received = cleanDate(notice.receivedDate)
  const dated = cleanDate(notice.noticeDate)
  const onNotice = cleanDate(notice.dueDateOnNotice)

  let base: string = rule.from === 'receivedDate' ? received ?? dated ?? today : dated ?? received ?? today
  let provisionalBase = false
  if (!received && !dated) {
    provisionalBase = true
    base = today
  }

  const statutory = rule.days ? addDays(base, rule.days) : null
  let primary: Deadline

  if (rule.kind === 'statutory' && statutory) {
    if (onNotice && onNotice < statutory) {
      primary = {
        id: 'primary',
        label: rule.label,
        date: onNotice,
        basis: 'on-notice',
        rule: 'Date stated on the notice (earlier than the statutory window)',
        note: `${rule.note} The ${rule.days}-day statutory window would end on ${formatLong(statutory)}.`,
        provisional: provisionalBase,
        severity: 'critical',
        daysLeft: diffDays(today, onNotice),
      }
    } else {
      primary = {
        id: 'primary',
        label: rule.label,
        date: statutory,
        basis: provisionalBase ? 'recommended' : 'statutory',
        rule: provisionalBase ? `${rule.rule} — estimated because no date was found on the notice` : rule.rule,
        note: onNotice && onNotice !== statutory ? `${rule.note} The notice also mentions ${formatLong(onNotice)}; the earlier date applies.` : rule.note,
        provisional: provisionalBase,
        severity: 'critical',
        daysLeft: diffDays(today, statutory),
      }
    }
  } else if (onNotice) {
    primary = {
      id: 'primary',
      label: rule.label,
      date: onNotice,
      basis: 'on-notice',
      rule: rule.rule,
      note: rule.note,
      provisional: provisionalBase,
      severity: 'critical',
      daysLeft: diffDays(today, onNotice),
    }
  } else {
    const est = addDays(base, rule.fallbackDays ?? 14)
    primary = {
      id: 'primary',
      label: `${rule.label} (estimated)`,
      date: est,
      basis: 'recommended',
      rule: `${rule.rule} — estimated because no date was found on the notice`,
      note: `${rule.note} Update the notice date to replace this estimate.`,
      provisional: true,
      severity: 'critical',
      daysLeft: diffDays(today, est),
    }
  }

  // Internal target: finish three days early, but never earlier than today.
  let bufferDate = addDays(primary.date ?? today, -3)
  if (diffDays(today, bufferDate) < 0 && diffDays(today, primary.date ?? today) >= 0) bufferDate = today
  const buffer: Deadline = {
    id: 'buffer',
    label: primary.provisional ? 'Working target: prepare the reply' : 'Internal target: finish 3 days early',
    date: bufferDate,
    basis: 'recommended',
    rule: 'Recommended buffer before the real deadline',
    note: 'Finish the reply and keep proof of filing before this date so a portal or postal delay does not make you late.',
    provisional: primary.provisional,
    severity: 'medium',
    daysLeft: diffDays(today, bufferDate),
  }

  return [primary, buffer].sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))
}

export function computeMissing(notice: ExtractedNotice): string[] {
  const out: string[] = []
  if (!cleanDate(notice.noticeDate)) out.push('Date printed on the notice')
  if (!notice.referenceNo) out.push('Notice / reference number')
  if (notice.amount == null && notice.type !== 'rti-first-appeal' && notice.type !== 'unknown') out.push('Amount demanded')
  if (!cleanDate(notice.noticeDate) && !cleanDate(notice.receivedDate)) out.push('Date you received the notice')
  return out
}

export function buildPlan(playbook: Playbook, deadlines: Deadline[], today = todayKey()): PlanTask[] {
  const primary = deadlines.find((d) => d.id === 'primary')?.date ?? null
  return playbook.plan.map((p, i) => {
    let due = addDays(today, p.offsetDays)
    if (primary && due > primary) due = primary
    return { id: `task-${i + 1}`, title: p.title, detail: p.detail, due, priority: p.priority }
  })
}

export type DatePatch = { noticeDate: string | null; receivedDate: string | null; dueDateOnNotice: string | null }

/** Recompute dates, deadlines and plan due dates from corrected dates, keeping the rest of the case. */
export function recomputeSchedule(
  result: AnalyzeResult,
  patch: DatePatch,
  today = todayKey(),
): Pick<AnalyzeResult, 'notice' | 'deadlines' | 'plan'> {
  const notice: ExtractedNotice = {
    ...result.notice,
    noticeDate: cleanDate(patch.noticeDate),
    receivedDate: cleanDate(patch.receivedDate),
    dueDateOnNotice: cleanDate(patch.dueDateOnNotice),
  }
  const playbook = PLAYBOOKS[result.playbookId]
  const deadlines = computeDeadlines(notice, playbook, today)
  const plan = buildPlan(playbook, deadlines, today)
  const missing = computeMissing(notice)
  notice.missing = missing
  return { notice, deadlines, plan }
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** All-day calendar events for the primary deadline, with two reminders. */
export function buildIcs(result: AnalyzeResult): string {
  const primary = result.deadlines.find((d) => d.id === 'primary' && d.date)
  if (!primary?.date) return ''
  const end = addDays(primary.date, 1)
  const ymd = (key: string) => key.replace(/-/g, '')
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const summary = `Deadline: ${result.notice.title}`
  const description = `${primary.label} — ${result.notice.title}. ${primary.rule}. ${primary.provisional ? 'Estimated date: check the notice.' : 'Check the notice.'}\nKaghaz — general information, not legal advice.`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kaghaz//Notice agent//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${result.playbookId}-${ymd(primary.date)}@kaghaz`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(primary.date)}`,
    `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${icsEscape(summary)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-P3D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(summary)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
