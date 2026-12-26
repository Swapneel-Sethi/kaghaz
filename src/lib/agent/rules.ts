import { formatLong, fromKey, toKey, todayKey } from '../dates'
import { PLAYBOOKS } from './playbooks'
import { computeMissing, inr, shortDate } from './deadlines'
import type { AnalyzeResult, Deadline, ExtractedNotice, NoticeType } from './types'

/*
  Built-in rules: keyword classifier, regex extractor, template filler and a
  grounded fallback for follow-up questions. Used when no LLM key is set, or
  when the LLM call fails. Pure functions, safe to import in the browser.
*/

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
}

function makeDate(y: number, m: number, d: number): string | null {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null
  const dt = new Date(y, m - 1, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null
  return toKey(dt)
}

/** First date in a piece of text, as YYYY-MM-DD (Indian D/M/Y order). */
export function parseDate(text: string): string | null {
  let m = /\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(text)
  if (m) return makeDate(Number(m[1]), Number(m[2]), Number(m[3]))
  m = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\b/.exec(text)
  if (m) return makeDate(Number(m[3]), Number(m[2]), Number(m[1]))
  m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?,?\s+(\d{4})\b/.exec(text)
  if (m && MONTHS[m[2].toLowerCase()]) return makeDate(Number(m[3]), MONTHS[m[2].toLowerCase()], Number(m[1]))
  m = /\b([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})\b/.exec(text)
  if (m && MONTHS[m[1].toLowerCase()]) return makeDate(Number(m[3]), MONTHS[m[1].toLowerCase()], Number(m[2]))
  return null
}

export function classify(text: string): { type: NoticeType; score: number } {
  let type: NoticeType = 'unknown'
  let score = 0
  for (const id of Object.keys(PLAYBOOKS) as NoticeType[]) {
    let s = 0
    for (const kw of PLAYBOOKS[id].keywords) {
      if (new RegExp(kw.pattern, 'i').test(text)) s += kw.weight
    }
    if (s > score) {
      score = s
      type = id
    }
  }
  return score >= 3 ? { type, score } : { type: 'unknown', score }
}

function pickLine(lines: string[], re: RegExp): string | undefined {
  return lines.find((l) => re.test(l))
}

function guessAuthority(lines: string[], type: NoticeType): string {
  switch (type) {
    case 'itr-143-1':
      return 'Centralised Processing Centre (CPC), Income Tax Department'
    case 'gst-asmt-10':
      return 'Proper Officer, GST Department'
    case 'traffic-challan':
      return 'Traffic Police / Parivahan e-Challan system'
    case 'sarfaesi-13-2': {
      const bank = pickLine(lines, /\b(bank|finance|nbfc|housing|capital)\b/i)
      return bank && bank.length < 70 ? bank : 'Bank / NBFC (Secured Creditor)'
    }
    default: {
      const first = lines.find(
        (l) =>
          !/^sample\b/i.test(l) &&
          !/^form\s+gst\b/i.test(l) &&
          !/^\[/.test(l) &&
          l.length > 4 &&
          l.length < 70 &&
          !/^to\b/i.test(l),
      )
      return first ?? 'Issuing authority'
    }
  }
}

function extractAmount(text: string, type: NoticeType): number | null {
  const perType: Partial<Record<NoticeType, RegExp[]>> = {
    'itr-143-1': [/demand of (?:rs\.?\s*)?([\d,]+)/i, /raised on account of[^.\n]{0,60}?rs\.?\s*([\d,]+)/i],
    'gst-asmt-10': [
      /excess (?:input tax credit|itc|credit)[^0-9\n]{0,25}(?:rs\.?\s*)?([\d,]+)/i,
      /(?:excess|short|mismatch|discrepancy)[^.\n]{0,60}?(?:rs\.?|₹)\s*([\d,]+)/i,
    ],
    'traffic-challan': [/fine amount[^0-9\n]{0,15}(?:rs\.?\s*)?([\d,]+)/i, /(?:rs\.?|₹)\s*([\d,]+)/i],
    'sarfaesi-13-2': [
      /overdue amount[^.\n]{0,80}?(?:rs\.?|₹)\s*([\d,]+)/i,
      /demanding (?:rs\.?\s*)?([\d,]+)/i,
      /(?:rs\.?|₹)\s*([\d,]+)/i,
    ],
  }
  const generic = [
    /(?:demand|payable|due|amount|fine|total)[^.\n]{0,40}?(?:rs\.?|₹)\s*([\d,]+)/i,
    /(?:rs\.?|₹|inr)\s*([\d,]+)/i,
  ]
  for (const re of [...(perType[type] ?? []), ...generic]) {
    const m = re.exec(text)
    if (m) {
      const n = Math.round(Number(m[1].replace(/,/g, '')))
      if (Number.isFinite(n) && n > 0) return n
    }
  }
  return null
}

function extractReference(lines: string[]): string | null {
  const res = [
    /(?:reference no\.?|ref\.?\s*(?:no\.?)?|intimation no\.?|challan no\.?|loan account no\.?|rti application no\.?|application no\.?|notice no\.?)\s*[:\-]\s*([A-Za-z0-9][A-Za-z0-9/\-]{3,})/i,
    /\bno\.?\s*[:\-]\s*([A-Za-z0-9][A-Za-z0-9/\-]{4,})/i,
  ]
  for (const re of res) {
    for (const line of lines) {
      const m = re.exec(line)
      if (m) return m[1].replace(/[.,;]+$/, '')
    }
  }
  return null
}

function extractAsks(lines: string[]): string[] {
  const out: string[] = []
  const sentences = lines
    .filter((l) => !/^sample\b/i.test(l))
    .flatMap((l) => l.split(/(?<=[.!?])\s+/))
  for (const s of sentences) {
    if (out.length >= 3) break
    const clean = s.trim()
    if (clean.length < 25 || clean.length > 220) continue
    if (/(requested to|directed to|hereby directed|requires you to|you are requested|pay the|respond within|reply in|file a first appeal|may file|fails? to)/i.test(clean)) {
      const norm = clean.replace(/\s+/g, ' ')
      if (!out.some((x) => x.toLowerCase() === norm.toLowerCase())) out.push(norm)
    }
  }
  return out
}

function extractKeyFacts(lines: string[]): Array<{ label: string; value: string }> {
  const out: Array<{ label: string; value: string }> = []
  const skip = /^(subject|point\s+\d+|sample|dear|sir|madam|to|from)$/i
  for (const line of lines) {
    if (out.length >= 6) break
    const m = /^([A-Za-z][A-Za-z0-9 &./()\-]{1,28}?)\s*:\s*(.+)$/.exec(line)
    if (!m) continue
    const label = m[1].replace(/\s+/g, ' ').trim()
    const value = m[2].replace(/\s+/g, ' ').trim()
    if (skip.test(label) || value.length < 2 || value.length > 70) continue
    if (/^(date|date of|dated)$/i.test(label) && parseDate(value)) continue
    if (/(no\.?|number)$/i.test(label) && out.some((f) => f.value === value)) continue
    if (out.some((f) => f.label.toLowerCase() === label.toLowerCase())) continue
    out.push({ label, value })
  }
  return out
}

export function extractRules(text: string): ExtractedNotice {
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  const lines = normalized.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const cls = classify(normalized)
  const playbook = PLAYBOOKS[cls.type]

  let noticeDate: string | null = null
  let dueDateOnNotice: string | null = null
  let receivedDate: string | null = null
  for (const line of lines) {
    const d = parseDate(line)
    if (!d) continue
    if (!dueDateOnNotice && /(hearing|due date|last date|deadline|payable by|respond by|reply by|appear before|before the date)/i.test(line)) {
      dueDateOnNotice = d
    } else if (!noticeDate && /(date of (intimation|notice|reply|issue|order)|notice date|^date\s*[:\-]|dated|reply dated|intimation dated)/i.test(line)) {
      noticeDate = d
    } else if (!receivedDate && /(received on|date of receipt|date you received)/i.test(line)) {
      receivedDate = d
    }
  }
  if (!noticeDate) {
    for (const line of lines) {
      const d = parseDate(line)
      if (d && d !== dueDateOnNotice) {
        noticeDate = d
        break
      }
    }
  }

  const fyLine = pickLine(lines, /(assessment year|financial year|\bA\.?Y\.?\b|\bF\.?Y\.?\b)/i)
  const fy = fyLine ? /\b(20\d{2}[-–]\d{2})\b/.exec(fyLine) : null
  const referenceNo = extractReference(lines)
  const amount = extractAmount(normalized, cls.type)
  const authority = guessAuthority(lines, cls.type)
  const keyFacts = extractKeyFacts(lines)
  const asks = extractAsks(lines)
  const meaningful = lines.find((l) => !/^sample\b/i.test(l) && l.length > 3)

  let title = playbook.name
  if (cls.type === 'unknown') {
    title = meaningful ? meaningful.slice(0, 80) : 'Official notice'
  }

  const summaryBits = [
    `${playbook.name} from ${authority}`,
    noticeDate ? `dated ${formatLong(noticeDate)}` : 'with no clear date found',
  ]
  if (amount != null) summaryBits.push(amount ? `for Rs. ${inr(amount)}` : '')
  let summary = `${summaryBits.filter(Boolean).join(' ')}.`
  if (cls.type === 'unknown') summary = `${playbook.name}. ${playbook.short}`

  const notice: ExtractedNotice = {
    type: cls.type,
    title,
    authority,
    referenceNo,
    noticeDate,
    receivedDate,
    dueDateOnNotice,
    amount,
    financialYear: fy ? fy[1].replace('–', '-') : null,
    subject: playbook.short,
    summary,
    keyFacts,
    asks: asks.length ? asks : ['Respond or act by the deadline stated in this notice.'],
    missing: [],
    confidence: cls.type === 'unknown' ? 'low' : noticeDate && (amount != null || cls.type === 'rti-first-appeal') ? 'high' : 'medium',
    extraction: 'rules',
  }
  notice.missing = computeMissing(notice)
  return notice
}

/** Merge a model extraction with the rules extraction. Model values win where present. */
export function mergeExtraction(
  ai: Partial<ExtractedNotice> | null | undefined,
  rules: ExtractedNotice,
  receivedDateInput?: string | null,
): ExtractedNotice {
  if (!ai || typeof ai !== 'object') {
    return { ...rules, receivedDate: clean(receivedDateInput) ?? rules.receivedDate, extraction: 'rules' }
  }
  const aiType = typeof ai.type === 'string' && ai.type in PLAYBOOKS ? (ai.type as NoticeType) : 'unknown'
  const type: NoticeType = aiType !== 'unknown' ? aiType : rules.type
  const playbook = PLAYBOOKS[type]
  const cleanStr = (v: unknown): string | null => (typeof v === 'string' && v.trim() && v.trim().toLowerCase() !== 'null' ? v.trim() : null)
  const aiAmount = (() => {
    if (typeof ai.amount === 'number' && Number.isFinite(ai.amount) && ai.amount > 0) return Math.round(ai.amount)
    if (typeof ai.amount === 'string') {
      const m = /([\d,]+(?:\.\d+)?)/.exec(ai.amount)
      if (m) {
        const n = Math.round(Number(m[1].replace(/,/g, '')))
        if (Number.isFinite(n) && n > 0) return n
      }
    }
    return null
  })()
  const keyFacts = Array.isArray(ai.keyFacts)
    ? ai.keyFacts
        .filter((f): f is { label: string; value: string } => Boolean(f && typeof f.label === 'string' && typeof f.value === 'string' && f.label.trim() && f.value.trim()))
        .slice(0, 6)
        .map((f) => ({ label: f.label.trim().slice(0, 40), value: f.value.trim().slice(0, 80) }))
    : []
  const asks = Array.isArray(ai.asks) ? ai.asks.filter((a): a is string => typeof a === 'string' && a.trim().length > 8).slice(0, 3).map((a) => a.trim()) : []

  const notice: ExtractedNotice = {
    type,
    title: playbook.id === 'unknown' ? cleanStr(ai.title) ?? rules.title : playbook.name,
    authority: cleanStr(ai.authority) ?? rules.authority,
    referenceNo: cleanStr(ai.referenceNo) ?? rules.referenceNo,
    noticeDate: validOrNull(ai.noticeDate) ?? rules.noticeDate,
    receivedDate: clean(receivedDateInput) ?? validOrNull(ai.receivedDate) ?? rules.receivedDate,
    dueDateOnNotice: validOrNull(ai.dueDateOnNotice) ?? rules.dueDateOnNotice,
    amount: aiAmount ?? rules.amount,
    // The labelled line on the notice is the only source for AY/FY; models tend to guess it.
    financialYear: rules.financialYear,
    subject: cleanStr(ai.subject) ?? rules.subject,
    summary: cleanStr(ai.summary) ?? rules.summary,
    keyFacts: keyFacts.length ? keyFacts : rules.keyFacts,
    asks: asks.length ? asks : rules.asks,
    missing: [],
    confidence: ai.confidence === 'high' || ai.confidence === 'medium' || ai.confidence === 'low' ? ai.confidence : rules.confidence,
    extraction: 'ai',
  }
  notice.missing = computeMissing(notice)
  return notice
}

function validOrNull(v: unknown): string | null {
  return clean(v)
}
function clean(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = fromKey(s)
  return !Number.isNaN(d.getTime()) && toKey(d) === s ? s : null
}

/** Unique `[Placeholder]` tokens left in a draft, in order. */
export function placeholdersIn(body: string): string[] {
  const out: string[] = []
  for (const m of body.matchAll(/\[([^\[\]\n]{1,60})\]/g)) {
    if (!out.includes(m[0])) out.push(m[0])
  }
  return out
}

/** Fill template tokens from notice facts; unknown tokens stay as placeholders. */
export function fillTemplate(template: string, notice: ExtractedNotice): string {
  const facts = new Map(notice.keyFacts.map((f) => [f.label.toLowerCase(), f.value]))
  const map: Record<string, string | null | undefined> = {
    'assessment year': notice.financialYear,
    ay: notice.financialYear,
    'financial year': notice.financialYear,
    pan: facts.get('pan'),
    gstin: facts.get('gstin') ?? facts.get('gst identification number'),
    'reference no.': notice.referenceNo,
    'reference no': notice.referenceNo,
    'notice date': notice.noticeDate ? shortDate(notice.noticeDate) : null,
    amount: notice.amount != null ? inr(notice.amount) : null,
    'challan no.': facts.get('challan no.') ?? notice.referenceNo,
    'vehicle no.': facts.get('vehicle no.'),
    'loan account no.': facts.get('loan account no.') ?? notice.referenceNo,
    'application no.': facts.get('rti application no.') ?? notice.referenceNo,
    'rti application no.': facts.get('rti application no.') ?? notice.referenceNo,
    period: facts.get('period'),
    'bank name': notice.authority,
    'authority name': notice.authority,
    name: facts.get('name') ?? facts.get('applicant') ?? facts.get('borrower') ?? facts.get('owner'),
    'application date': facts.get('date of application'),
  }
  // Dates kept in ISO form inside keyFacts should read as dd/mm/yyyy in a letter.
  const pretty = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? shortDate(v) : v)
  return template.replace(/\[([^\[\]\n]{1,60})\]/g, (whole, inner: string) => {
    const v = pretty(map[inner.trim().toLowerCase()])
    return v ? v : whole
  })
}

/** Grounded, rules-only answer for follow-up questions (no model call). */
export function fallbackAnswer(question: string, result: AnalyzeResult): string {
  const q = question.toLowerCase()
  const parts: string[] = []
  const primary: Deadline | undefined = result.deadlines.find((d) => d.id === 'primary')
  const money = (n: number | null) => (n != null ? `Rs. ${inr(n)}` : 'the amount in the notice')

  if (/(deadline|due|last date|last day|when|how long|time left|how many days)/.test(q) && primary?.date) {
    const left = primary.daysLeft ?? 0
    parts.push(
      `The key date is ${formatLong(primary.date)} — ${primary.rule} (${left >= 0 ? `${left} days left` : `overdue by ${-left} days`}).${primary.provisional ? ' This date is estimated because no date was found on the notice, so check the letter.' : ''}`,
    )
  } else if (/(ignore|miss|not respond|late|consequence|what happens|happen if)/.test(q)) {
    parts.push(result.ifIgnored[0] ?? 'Ignoring the notice can lead to missed deadlines or penalties.')
    if (result.ifIgnored[1]) parts.push(result.ifIgnored[1])
  } else if (/(pay|payment|settle|instal|emi|online|challan|drc)/.test(q)) {
    const rec = result.options.find((o) => o.recommended) ?? result.options[0]
    parts.push(`${rec ? `${rec.name}: ${rec.summary}` : ''}`)
    if (result.notice.amount != null) parts.push(`The notice mentions ${money(result.notice.amount)}.`)
    parts.push('Confirm the exact payable amount on the official portal before paying.')
  } else if (/(document|paper|attach|proof|upload|enclos)/.test(q)) {
    parts.push(`Keep these ready: ${result.documents.slice(0, 6).join('; ')}.`)
  } else if (/(where|how do i|how to|portal|file|submit|send|address|appeal)/.test(q)) {
    const rec = result.options.find((o) => o.recommended) ?? result.options[0]
    parts.push(rec ? `${rec.name}: ${rec.summary}` : result.options[0].summary)
    const s = result.sources[0]
    if (s) parts.push(`Official source: ${s.label} — ${s.url}`)
  } else if (/(is this|what is this|mean|about|explain|legit|real|genuine)/.test(q)) {
    parts.push(result.whatItMeans[0] ?? result.verdict)
    parts.push(result.whatItMeans[1] ?? '')
  } else {
    parts.push(result.whatItMeans[0] ?? result.verdict)
    const rec = result.options.find((o) => o.recommended)
    if (rec) parts.push(`Suggested next step: ${rec.name} — ${rec.summary}`)
  }
  const text = parts.filter(Boolean).join(' ')
  return `${text} This is general information from the notice and Kaghaz's playbook, not legal advice.`
}

/** For today's date in prompts and tests. */
export function currentDay(): string {
  return todayKey()
}
