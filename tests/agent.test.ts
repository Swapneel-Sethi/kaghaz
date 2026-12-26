import { describe, expect, test } from 'bun:test'

import { addDays } from '../src/lib/dates'
import { buildIcs, buildMilestones, buildPlan, computeDeadlines, recomputeSchedule } from '../src/lib/agent/deadlines'
import { PLAYBOOKS } from '../src/lib/agent/playbooks'
import { classify, extractRules, fillTemplate, placeholdersIn } from '../src/lib/agent/rules'
import { SAMPLES, sampleById } from '../src/lib/agent/samples'
import type { AnalyzeResult } from '../src/lib/agent/types'

function rulesResult(sampleId: string): AnalyzeResult {
  const sample = sampleById(sampleId)!
  const notice = extractRules(sample.text)
  const playbook = PLAYBOOKS[notice.type]
  return {
    notice,
    playbookId: playbook.id,
    playbookName: playbook.name,
    authority: playbook.authority,
    law: playbook.law,
    verdict: notice.summary,
    whatItMeans: playbook.whatItMeans,
    ifIgnored: playbook.ifIgnored,
    deadlines: computeDeadlines(notice, playbook, '2026-12-26'),
    options: playbook.options,
    plan: [],
    documents: playbook.documents,
    draft: { label: playbook.draft.label, kind: playbook.draft.kind, body: playbook.draft.body, placeholders: [], source: 'template' },
    sources: playbook.sources,
    verifyNote: playbook.verifyNote,
    disclaimer: '',
    steps: [],
    mode: 'rules',
    aiError: null,
    analyzedAt: '2026-12-26T00:00:00.000Z',
  }
}

describe('classifier + extractor', () => {
  test('every sample maps to its own playbook', () => {
    for (const sample of SAMPLES) {
      expect(classify(sample.text).type).toBe(sample.playbookId)
      expect(extractRules(sample.text).type).toBe(sample.playbookId)
    }
  })

  test('unrelated text is not forced into a playbook', () => {
    expect(classify('Dear customer, your electricity bill for December is ready.').type).toBe('unknown')
  })

  test('income tax sample: date, reference, amount and assessment year', () => {
    const n = extractRules(sampleById('itr')!.text)
    expect(n.noticeDate).toBe('2026-12-18')
    expect(n.referenceNo).toBe('CPC/2025-26/1431/90873421')
    expect(n.amount).toBe(18450)
    expect(n.financialYear).toBe('2025-26')
    expect(n.keyFacts.some((f) => f.label === 'PAN' && f.value === 'ABCPS1234F')).toBe(true)
  })

  test('GST sample: excess ITC amount, 12 Dec date and reference', () => {
    const n = extractRules(sampleById('gst')!.text)
    expect(n.noticeDate).toBe('2026-12-12')
    expect(n.amount).toBe(112300)
    expect(n.referenceNo).toBe('ASMT/2026-27/00421')
  })

  test('challan sample: fine amount and hearing date', () => {
    const n = extractRules(sampleById('challan')!.text)
    expect(n.amount).toBe(2000)
    expect(n.dueDateOnNotice).toBe('2027-02-12')
  })

  test('SARFAESI sample: overdue amount and 60-day bank notice', () => {
    const n = extractRules(sampleById('sarfaesi')!.text)
    expect(n.noticeDate).toBe('2026-12-10')
    expect(n.amount).toBe(428650)
    expect(n.referenceNo).toBe('HL-44219087')
  })

  test('RTI sample: reply date and application number', () => {
    const n = extractRules(sampleById('rti')!.text)
    expect(n.noticeDate).toBe('2026-12-22')
    expect(n.referenceNo).toBe('MUN/RTI/2026/1187')
  })
})

describe('deadline engine', () => {
  test('income tax: 30 days from 18 Dec 2026', () => {
    const r = rulesResult('itr')
    const primary = r.deadlines.find((d) => d.id === 'primary')!
    expect(primary.date).toBe(addDays('2026-12-18', 30))
    expect(primary.date).toBe('2027-01-17')
    expect(primary.basis).toBe('statutory')
    expect(primary.daysLeft).toBe(22)
    expect(primary.provisional).toBe(false)
  })

  test('GST 30 days, SARFAESI 60 days, RTI 30 days from the stated dates', () => {
    expect(rulesResult('gst').deadlines.find((d) => d.id === 'primary')!.date).toBe('2027-01-11')
    expect(rulesResult('sarfaesi').deadlines.find((d) => d.id === 'primary')!.date).toBe('2027-02-08')
    expect(rulesResult('rti').deadlines.find((d) => d.id === 'primary')!.date).toBe('2027-01-21')
  })

  test('challan uses the hearing date on the notice', () => {
    const primary = rulesResult('challan').deadlines.find((d) => d.id === 'primary')!
    expect(primary.date).toBe('2027-02-12')
    expect(primary.basis).toBe('on-notice')
  })

  test('an earlier date on the notice beats the statutory window', () => {
    const r = rulesResult('itr')
    r.notice.dueDateOnNotice = '2027-01-05'
    const primary = computeDeadlines(r.notice, PLAYBOOKS['itr-143-1'], '2026-12-26').find((d) => d.id === 'primary')!
    expect(primary.date).toBe('2027-01-05')
    expect(primary.basis).toBe('on-notice')
  })

  test('no dates on the notice give an estimated deadline, never a silent guess', () => {
    const r = rulesResult('itr')
    r.notice.noticeDate = null
    r.notice.receivedDate = null
    const primary = computeDeadlines(r.notice, PLAYBOOKS['itr-143-1'], '2026-12-26').find((d) => d.id === 'primary')!
    expect(primary.provisional).toBe(true)
    expect(primary.date).toBe('2027-01-25')
    expect(primary.rule).toContain('estimated')
  })

  test('received date is preferred for statutory windows', () => {
    const r = rulesResult('itr')
    r.notice.receivedDate = '2026-12-20'
    const updated = recomputeSchedule(r, { noticeDate: '2026-12-18', receivedDate: '2026-12-20', dueDateOnNotice: null }, '2026-12-26')
    expect(updated.deadlines.find((d) => d.id === 'primary')!.date).toBe('2027-01-19')
    expect(updated.notice.receivedDate).toBe('2026-12-20')
  })

  test('calendar export has an all-day event and reminders', () => {
    const ics = buildIcs(rulesResult('itr'))
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270117')
    expect(ics).toContain('TRIGGER:-P3D')
  })

  test('reminder timeline runs in order and ends on the deadline', () => {
    const r = rulesResult('itr')
    r.plan = buildPlan(PLAYBOOKS['itr-143-1'], r.deadlines, '2026-12-26')
    const ms = buildMilestones(r, '2026-12-26')
    expect(ms.length).toBeGreaterThanOrEqual(3)
    expect(ms.map((m) => m.date)).toEqual([...ms.map((m) => m.date)].sort())
    expect(ms[ms.length - 1].id).toBe('deadline')
    expect(ms[ms.length - 1].date).toBe('2027-01-17')
    expect(ms.find((m) => m.id === 'check')!.date).toBe('2027-01-16')
    expect(ms.every((m) => typeof m.daysLeft === 'number')).toBe(true)
  })

  test('calendar export carries every dated step as its own event', () => {
    const r = rulesResult('itr')
    r.plan = buildPlan(PLAYBOOKS['itr-143-1'], r.deadlines, '2026-12-26')
    const ics = buildIcs(r)
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBeGreaterThanOrEqual(3)
    expect(ics).toContain('SUMMARY:Deadline:')
    expect(ics).toContain('SUMMARY:Step 1:')
  })
})

describe('template drafting', () => {
  test('known facts are filled and unknown details stay as placeholders', () => {
    const r = rulesResult('itr')
    const body = fillTemplate(PLAYBOOKS['itr-143-1'].draft.body, r.notice)
    expect(body).toContain('ABCPS1234F')
    expect(body).toContain('18,450')
    expect(body).toContain('18/12/2026')
    expect(body).toContain('CPC/2025-26/1431/90873421')
    expect(placeholdersIn(body)).toContain('[City]')
    expect(placeholdersIn(body)).not.toContain('[PAN]')
  })
})
