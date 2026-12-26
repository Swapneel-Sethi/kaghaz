import { formatLong, todayKey } from '../lib/dates'
import { buildPlan, computeDeadlines, computeMissing, inr } from '../lib/agent/deadlines'
import { PLAYBOOKS } from '../lib/agent/playbooks'
import { extractRules, fallbackAnswer, fillTemplate, mergeExtraction, placeholdersIn } from '../lib/agent/rules'
import { DISCLAIMER, type AnalyzeInput, type AnalyzeResult, type Draft, type Step } from '../lib/agent/types'
import { draftPrompt, draftSystem, extractionPrompt, extractionSystem, geminiJson, geminiText, askPrompt, askSystem, type LlmEnv } from './llm'

/*
  The agent pipeline. Seven tools run in order and each one emits a real step
  event. The model reads and drafts; code classifies as a fallback, looks up
  the playbook, and always computes the dates.
*/

export async function analyzeNotice(
  input: AnalyzeInput,
  env: LlmEnv,
  onStep?: (step: Step) => void,
): Promise<AnalyzeResult> {
  const today = todayKey()
  const text = (input.text ?? '').trim().slice(0, 24_000)
  const image = input.image ?? null
  const hasKey = Boolean(env?.GEMINI_API_KEY)
  const hasAiInput = Boolean(text || image)
  const steps: Step[] = []
  let aiError: string | null = null

  function emit(step: Step) {
    steps.push(step)
    onStep?.(step)
  }

  /* 1 — read_notice */
  let t = Date.now()
  const rulesNotice = extractRules(text)
  let aiRaw: Partial<AnalyzeResult['notice']> | null = null
  if (hasKey && hasAiInput) {
    const res = await geminiJson<Partial<AnalyzeResult['notice']>>(env, {
      system: extractionSystem(today),
      prompt: extractionPrompt(text, Boolean(image)),
      image,
      maxTokens: 1600,
      temperature: 0.1,
    })
    if (res.ok) aiRaw = res.data
    else aiError = res.error
  }
  const usedAi = Boolean(aiRaw)
  const notice = mergeExtraction(aiRaw, rulesNotice, input.receivedDate ?? null)
  emit({
    id: 'read',
    tool: 'read_notice',
    title: 'Read the notice',
    detail: `${notice.title}${notice.noticeDate ? ` · dated ${formatLong(notice.noticeDate)}` : ' · no clear date found'}${notice.amount != null ? ` · Rs. ${inr(notice.amount)}` : ''}`,
    meta: usedAi ? 'AI reader' : 'rules fallback',
    status: usedAi ? 'done' : 'fallback',
    durationMs: Date.now() - t,
  })

  /* 2 — match_playbook */
  t = Date.now()
  const playbook = PLAYBOOKS[notice.type]
  emit({
    id: 'match',
    tool: 'match_playbook',
    title: 'Match the playbook',
    detail: playbook.name,
    meta: `confidence: ${notice.confidence}`,
    status: 'done',
    durationMs: Date.now() - t,
  })

  /* 3 — lookup_rules */
  t = Date.now()
  emit({
    id: 'rules',
    tool: 'lookup_rules',
    title: 'Look up the rules',
    detail: `${playbook.law} · ${playbook.sources.length} official source${playbook.sources.length === 1 ? '' : 's'}`,
    meta: playbook.deadlineRule.kind === 'statutory' ? 'statutory window' : 'date on notice',
    status: 'done',
    durationMs: Date.now() - t,
  })

  /* 4 — calculate_deadlines (deterministic code, never the model) */
  t = Date.now()
  const deadlines = computeDeadlines(notice, playbook, today)
  const primary = deadlines.find((d) => d.id === 'primary') ?? deadlines[0]
  const daysText = (primary.daysLeft ?? 0) >= 0 ? `${primary.daysLeft} days left` : `overdue by ${-(primary.daysLeft ?? 0)} days`
  emit({
    id: 'dates',
    tool: 'calculate_deadlines',
    title: 'Calculate the deadline',
    detail: primary.date ? `${primary.label} → ${formatLong(primary.date)} · ${daysText}` : primary.label,
    meta: primary.provisional ? 'estimated date' : primary.basis,
    status: 'done',
    durationMs: Date.now() - t,
  })

  /* 5 — build_plan */
  t = Date.now()
  const plan = buildPlan(playbook, deadlines, today)
  emit({
    id: 'plan',
    tool: 'build_plan',
    title: 'Build the action plan',
    detail: `${plan.length} ordered tasks · first due ${formatLong(plan[0].due ?? today)}`,
    meta: 'checklist',
    status: 'done',
    durationMs: Date.now() - t,
  })

  /* 6 — draft_reply */
  t = Date.now()
  const template = fillTemplate(playbook.draft.body, notice)
  let draftBody: string | null = null
  if (usedAi && !aiError) {
    const res = await geminiText(env, {
      system: draftSystem(),
      prompt: draftPrompt({ playbookName: playbook.name, law: playbook.law, label: playbook.draft.label, notice, template }),
      maxTokens: 1400,
      temperature: 0.25,
    })
    if (res.ok && res.text.length >= 160 && /subject/i.test(res.text)) draftBody = res.text
    else if (!res.ok) aiError = res.error
  }
  const body = draftBody ?? template
  const draft: Draft = {
    label: playbook.draft.label,
    kind: playbook.draft.kind,
    body,
    placeholders: placeholdersIn(body),
    source: draftBody ? 'ai' : 'template',
  }
  emit({
    id: 'draft',
    tool: 'draft_reply',
    title: 'Draft your reply',
    detail: draft.label,
    meta: draft.source === 'ai' ? 'AI draft' : 'template fallback',
    status: draft.source === 'ai' ? 'done' : 'fallback',
    durationMs: Date.now() - t,
  })

  /* 7 — quality_check */
  t = Date.now()
  const missing = computeMissing(notice)
  notice.missing = missing
  const checks = [
    primary.date ? 'deadline computed in code' : 'no deadline found',
    draft.placeholders.length ? `${draft.placeholders.length} placeholder${draft.placeholders.length === 1 ? '' : 's'} for you` : 'no placeholders left',
    missing.length ? `${missing.length} missing detail${missing.length === 1 ? '' : 's'} flagged` : 'all key details found',
  ]
  emit({
    id: 'check',
    tool: 'quality_check',
    title: 'Check the output',
    detail: checks.join(' · '),
    meta: 'passed',
    status: 'done',
    durationMs: Date.now() - t,
  })

  return {
    notice,
    playbookId: playbook.id,
    playbookName: playbook.name,
    authority: playbook.authority,
    law: playbook.law,
    verdict: notice.summary,
    whatItMeans: playbook.whatItMeans,
    ifIgnored: playbook.ifIgnored,
    deadlines,
    options: playbook.options,
    plan,
    documents: playbook.documents,
    draft,
    sources: playbook.sources,
    verifyNote: playbook.verifyNote,
    disclaimer: DISCLAIMER,
    steps,
    mode: usedAi ? 'ai' : 'rules',
    aiError,
    analyzedAt: new Date().toISOString(),
  }
}

export async function askKaghaz(
  input: { question: string; result: AnalyzeResult },
  env: LlmEnv,
): Promise<{ answer: string; source: 'ai' | 'rules' }> {
  const question = input.question.trim()
  const result = input.result
  const fallback = fallbackAnswer(question, result)
  const key = env?.GEMINI_API_KEY
  if (!key) return { answer: fallback, source: 'rules' }

  const context = JSON.stringify({
    notice: result.notice,
    playbook: result.playbookName,
    law: result.law,
    verdict: result.verdict,
    whatItMeans: result.whatItMeans,
    ifIgnored: result.ifIgnored,
    deadlines: result.deadlines.map((d) => ({ label: d.label, date: d.date, rule: d.rule, basis: d.basis, provisional: d.provisional, daysLeft: d.daysLeft })),
    options: result.options.map((o) => ({ name: o.name, summary: o.summary, pros: o.pros, cons: o.cons, recommended: o.recommended })),
    documents: result.documents,
    plan: result.plan.map((p) => ({ title: p.title, detail: p.detail, due: p.due })),
    draftLabel: result.draft.label,
    sources: result.sources,
    note: 'This is general information, not legal advice.',
  })

  const res = await geminiText(env, {
    system: askSystem(),
    prompt: askPrompt(question, context.slice(0, 12_000)),
    maxTokens: 420,
    temperature: 0.15,
  })
  if (!res.ok || !res.text.trim()) return { answer: fallback, source: 'rules' }
  return { answer: res.text.trim(), source: 'ai' }
}
