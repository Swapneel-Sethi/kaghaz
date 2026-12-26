import { expect, test } from 'bun:test'

import { SAMPLES } from '../src/lib/agent/samples'
import type { AnalyzeEvent, AnalyzeResult } from '../src/lib/agent/types'
import app from '../src/worker/index'

const env = {}
const itr = SAMPLES.find((s) => s.id === 'itr')!

async function analyze(sampleText: string): Promise<{ status: number; steps: number; result?: AnalyzeResult; error?: string }> {
  const res = await app.request(
    'https://example.test/api/analyze',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: sampleText }) },
    env,
  )
  const text = await res.text()
  if (res.status !== 200) return { status: res.status, steps: 0, error: (JSON.parse(text) as { error: string }).error }
  const events = text
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line) as AnalyzeEvent)
  const result = events.find((e): e is Extract<AnalyzeEvent, { type: 'result' }> => e.type === 'result')?.result
  return { status: res.status, steps: events.filter((e) => e.type === 'step').length, result }
}

test('health reports status and whether an AI key is configured', async () => {
  const res = await app.request('https://example.test/api/health', undefined, env)
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ ok: true, ai: false })
})

test('rules-only run streams every agent step and returns a complete case', async () => {
  const out = await analyze(itr.text)
  expect(out.status).toBe(200)
  expect(out.steps).toBe(7)
  const result = out.result!
  expect(result.mode).toBe('rules')
  expect(result.playbookId).toBe('itr-143-1')
  expect(result.notice.noticeDate).toBe('2026-12-18')
  expect(result.notice.amount).toBe(18450)
  expect(result.steps.map((s) => s.tool)).toEqual([
    'read_notice',
    'match_playbook',
    'lookup_rules',
    'calculate_deadlines',
    'build_plan',
    'draft_reply',
    'quality_check',
  ])
  expect(result.deadlines.find((d) => d.id === 'primary')!.date).toBe('2027-01-17')
  expect(result.plan.length).toBeGreaterThanOrEqual(4)
  expect(result.draft.body).toContain('ABCPS1234F')
  expect(result.draft.placeholders.length).toBeGreaterThan(0)
  expect(result.sources.length).toBeGreaterThan(0)
})

test('fresh cases work without the field being in the case', async () => {
  const res = await app.request('https://example.test/api/analyze', { method: 'POST', body: JSON.stringify({ text: ' ' }) }, env)
  expect(res.status).toBe(400)
  expect(((await res.json()) as { error: string }).error).toBeString()
})

test('malformed and empty input gets a 4xx JSON error, not an HTML page', async () => {
  for (const body of ['null', '[]', '{}', '{', '{"text": {}}']) {
    const res = await app.request('https://example.test/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }, env)
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(res.status).toBeLessThan(500)
    expect(((await res.json()) as { error: string }).error).toBeString()
  }
})

test('a photo without the AI reader asks for text instead of failing', async () => {
  const res = await app.request(
    'https://example.test/api/analyze',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: { data: 'a'.repeat(100), mimeType: 'image/png' } }) },
    env,
  )
  expect(res.status).toBe(422)
  expect(((await res.json()) as { error: string }).error).toContain('Paste the text')
})

test('oversized requests and unknown API routes stay JSON', async () => {
  const oversized = await app.request('https://example.test/api/analyze', { method: 'POST', body: 'x'.repeat(9 * 1024 * 1024) }, env)
  expect(oversized.status).toBe(413)
  const missing = await app.request('https://example.test/api/missing', undefined, env)
  expect(missing.status).toBe(404)
  expect(((await missing.json()) as { error: string }).error).toBeString()
})

test('follow-up questions get a grounded rules-only answer with the right deadline', async () => {
  const first = await analyze(itr.text)
  const result = first.result!

  const res = await app.request(
    'https://example.test/api/ask',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'When is the deadline?', result }) },
    env,
  )
  expect(res.status).toBe(200)
  const answer = (await res.json()) as { answer: string; source: string }
  expect(answer.source).toBe('rules')
  expect(answer.answer).toContain('January 17, 2027')
  expect(answer.answer).toContain('not legal advice')

  const bad = await app.request('https://example.test/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'Hi' }) }, env)
  expect(bad.status).toBe(400)
})
