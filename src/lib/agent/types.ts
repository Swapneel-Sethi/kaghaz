/* Shared types for the Kaghaz agent. Used by the Worker and the browser. */

export type NoticeType = 'itr-143-1' | 'gst-asmt-10' | 'traffic-challan' | 'sarfaesi-13-2' | 'rti-first-appeal' | 'unknown'

export type ExtractedNotice = {
  type: NoticeType
  title: string
  authority: string
  referenceNo: string | null
  /** YYYY-MM-DD */
  noticeDate: string | null
  /** YYYY-MM-DD */
  receivedDate: string | null
  /** YYYY-MM-DD, only when the notice itself states a due/hearing date */
  dueDateOnNotice: string | null
  amount: number | null
  financialYear: string | null
  subject: string
  summary: string
  keyFacts: Array<{ label: string; value: string }>
  asks: string[]
  missing: string[]
  confidence: 'high' | 'medium' | 'low'
  extraction: 'ai' | 'rules'
}

export type DeadlineBasis = 'statutory' | 'on-notice' | 'recommended'

export type Deadline = {
  id: string
  label: string
  date: string | null
  basis: DeadlineBasis
  /** Why this date exists, in one line. */
  rule: string
  note: string
  /** True when Kaghaz had to assume a date (no date found on the notice). */
  provisional: boolean
  severity: 'critical' | 'high' | 'medium'
  daysLeft: number | null
}

export type Step = {
  id: string
  tool: string
  title: string
  detail: string
  meta?: string
  status: 'done' | 'fallback'
  durationMs: number
}

export type PlanTask = {
  id: string
  title: string
  detail: string
  due: string | null
  priority: 'now' | 'soon' | 'later'
}

export type Option = {
  id: string
  name: string
  summary: string
  pros: string[]
  cons: string[]
  recommended: boolean
  timeline?: string
}

export type Draft = {
  label: string
  kind: 'reply' | 'appeal' | 'representation' | 'clarification'
  body: string
  placeholders: string[]
  source: 'ai' | 'template'
}

export type Source = { label: string; url: string }

export type AgentMode = 'ai' | 'rules'

export type AnalyzeResult = {
  notice: ExtractedNotice
  playbookId: NoticeType
  playbookName: string
  authority: string
  law: string
  /** One-paragraph plain-language verdict. */
  verdict: string
  whatItMeans: string[]
  ifIgnored: string[]
  deadlines: Deadline[]
  options: Option[]
  plan: PlanTask[]
  documents: string[]
  draft: Draft
  sources: Source[]
  verifyNote: string
  disclaimer: string
  steps: Step[]
  mode: AgentMode
  aiError: string | null
  analyzedAt: string
}

export type AnalyzeInput = {
  text?: string
  receivedDate?: string | null
  image?: { data: string; mimeType: string } | null
  source?: 'sample' | 'paste' | 'image' | 'document'
  sampleId?: string
}

export type AnalyzeEvent =
  | { type: 'step'; step: Step }
  | { type: 'result'; result: AnalyzeResult }
  | { type: 'error'; error: string }

export const DISCLAIMER =
  'Kaghaz gives general information and document help, not legal, tax or financial advice. Rules and portals change. Check the linked official source and consult a qualified professional for anything complex or high-value before you act.'
