import { useSyncExternalStore } from 'react'

import type { AnalyzeResult } from './agent/types'

/*
  Case files live in this browser only (localStorage). Nothing is posted to a
  server except the notice text for the single analysis call. Same store
  pattern as a tiny external store: one cached array, one write path.
*/

export const STORAGE_KEY = 'kaghaz:v1'

export type CaseSource = 'sample' | 'paste' | 'image' | 'document'

export type CaseAnswer = {
  id: string
  q: string
  a: string
  source: 'ai' | 'rules'
  at: string
}

export type CaseFile = {
  id: string
  createdAt: string
  updatedAt: string
  title: string
  source: CaseSource
  sampleId: string | null
  rawText: string
  result: AnalyzeResult
  tasks: Record<string, boolean>
  draftBody: string
  answers: CaseAnswer[]
}

const EMPTY: CaseFile[] = []
const listeners = new Set<() => void>()
let cache: CaseFile[] | null = null

function isCaseFile(value: unknown): value is CaseFile {
  if (!value || typeof value !== 'object') return false
  const c = value as Partial<CaseFile>
  return (
    typeof c.id === 'string' &&
    typeof c.title === 'string' &&
    typeof c.rawText === 'string' &&
    typeof c.draftBody === 'string' &&
    Boolean(c.result) &&
    typeof c.result === 'object' &&
    Boolean(c.result?.notice) &&
    Array.isArray(c.result?.deadlines) &&
    Array.isArray(c.result?.plan) &&
    Array.isArray(c.result?.steps)
  )
}

function read(): CaseFile[] {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        cache = parsed.filter(isCaseFile).map((c) => ({ ...c, tasks: c.tasks ?? {}, answers: c.answers ?? [] }))
        cache.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        return cache
      }
    }
  } catch {
    // Storage blocked or corrupt: start empty.
  }
  cache = []
  return cache
}

function write(next: CaseFile[]) {
  cache = [...next].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch {
    // Quota or privacy mode: keep working in memory.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getCases(): CaseFile[] {
  return read()
}

export function useCases(): CaseFile[] {
  return useSyncExternalStore(subscribe, getCases, () => EMPTY)
}

export function useCase(id: string): CaseFile | undefined {
  return useCases().find((c) => c.id === id)
}

export function createCase(input: { result: AnalyzeResult; rawText: string; source: CaseSource; sampleId?: string | null }): CaseFile {
  const now = new Date().toISOString()
  const title = input.result.notice.type === 'unknown' ? input.result.notice.title : input.result.playbookName
  const file: CaseFile = {
    id: `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
    updatedAt: now,
    title,
    source: input.source,
    sampleId: input.sampleId ?? null,
    rawText: input.rawText,
    result: input.result,
    tasks: {},
    draftBody: input.result.draft.body,
    answers: [],
  }
  write([file, ...read()])
  return file
}

export function updateCase(id: string, updater: (existing: CaseFile) => CaseFile): CaseFile | undefined {
  const existing = read().find((c) => c.id === id)
  if (!existing) return undefined
  const next = { ...updater(existing), updatedAt: new Date().toISOString() }
  write(read().map((c) => (c.id === id ? next : c)))
  return next
}

export function deleteCase(id: string) {
  write(read().filter((c) => c.id !== id))
}

export function clearCases() {
  write([])
}

export function newAnswerId(): string {
  return `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
}
