import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Car, FileSearch, FileText, Landmark, Receipt, Sparkles, Upload, X, type LucideIcon } from 'lucide-react'

import { AppShell } from './AppShell'
import { Trace } from './Trace'
import { Badge, type Tone } from '../components/Badge'
import { Button } from '../components/Button'
import { GlyphRipple, StepTimeline, WordWheel } from '../components/Kinetic'
import { Reveal } from '../components/Reveal'
import { Card } from '../components/Card'
import { Dialog } from '../components/Dialog'
import { Segmented } from '../components/Segmented'
import { useToast } from '../components/Toast'
import { analyzeStream, extractPdfText, fileToImage, pdfFirstPageToImage } from '../lib/analyzeClient'
import { diffDays } from '../lib/agent/deadlines'
import { SAMPLES, sampleById, type Sample } from '../lib/agent/samples'
import type { Step } from '../lib/agent/types'
import { clearCases, createCase, useCases, type CaseFile, type CaseSource } from '../lib/caseStore'
import { cn } from '../lib/cn'
import { formatShort, todayKey } from '../lib/dates'
import { Link, navigate, useSearch } from '../lib/router'

type Mode = 'paste' | 'photo' | 'document' | 'sample'

type PickedImage = { data: string; mimeType: string; previewUrl: string; name: string }

type PickedDocument = { name: string; text: string; image: { data: string; mimeType: string } | null; previewUrl: string | null }

type RunPayload = {
  text?: string
  image?: { data: string; mimeType: string }
  rawText: string
  source: CaseSource
  sampleId?: string | null
}

const sampleIcons: Record<string, LucideIcon> = {
  itr: Receipt,
  gst: FileText,
  challan: Car,
  sarfaesi: Landmark,
  rti: FileSearch,
}

function deadlineChip(c: CaseFile): { tone: Tone; label: string } | null {
  const primary = c.result.deadlines.find((d) => d.id === 'primary')
  if (!primary?.date) return null
  const days = diffDays(todayKey(), primary.date)
  if (days < 0) return { tone: 'danger', label: `${-days}d overdue` }
  if (days === 0) return { tone: 'danger', label: 'Due today' }
  if (days <= 7) return { tone: 'brand', label: `${days}d left` }
  return { tone: 'slate', label: `${days}d left` }
}

function caseProgress(c: CaseFile): { done: number; total: number } {
  const total = c.result.plan.length
  const done = c.result.plan.filter((t) => c.tasks[t.id]).length
  return { done, total }
}

export function Workspace() {
  const toast = useToast()
  const cases = useCases()
  const search = useSearch()
  const autoRan = useRef(false)

  const [mode, setMode] = useState<Mode>('paste')
  const [text, setText] = useState('')
  const [image, setImage] = useState<PickedImage | null>(null)
  const [document, setDocument] = useState<PickedDocument | null>(null)
  const [documentBusy, setDocumentBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [steps, setSteps] = useState<Step[]>([])
  const [error, setError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  async function run(payload: RunPayload) {
    if (busy) return
    setBusy(true)
    setError(null)
    setSteps([])
    try {
      const result = await analyzeStream(
        {
          text: payload.text,
          image: payload.image,
          source: payload.source,
        },
        (step) => setSteps((prev) => [...prev, step]),
      )
      const file = createCase({ result, rawText: payload.rawText, source: payload.source, sampleId: payload.sampleId ?? null })
      setBusy(false)
      navigate(`/app/case/${file.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not analyze this notice. Try again.')
      setBusy(false)
    }
  }

  // /app?sample=itr runs that sample once (used by the landing page links).
  useEffect(() => {
    if (autoRan.current) return
    const sample = sampleById(new URLSearchParams(search).get('sample'))
    if (!sample) return
    autoRan.current = true
    window.history.replaceState(null, '', '/app')
    void run({ text: sample.text, rawText: sample.text, source: 'sample', sampleId: sample.id })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  async function pickImage(file: File | null) {
    if (!file) return
    setError(null)
    try {
      const picked = await fileToImage(file)
      setImage({ ...picked, name: file.name })
    } catch (err) {
      setImage(null)
      setError(err instanceof Error ? err.message : 'Could not read that photo. Paste the text instead.')
    }
  }

  async function pickDocument(file: File | null) {
    if (!file) return
    setError(null)
    setDocumentBusy(true)
    try {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      const isImage = /^image\/(png|jpeg|webp)$/.test(file.type)
      if (isImage) {
        const picked = await fileToImage(file)
        setDocument({ name: file.name, text: '', image: { data: picked.data, mimeType: picked.mimeType }, previewUrl: picked.previewUrl })
        return
      }
      if (isPdf) {
        const text = await extractPdfText(file)
        if (text.length >= 40) {
          setDocument({ name: file.name, text, image: null, previewUrl: null })
          return
        }
        // Scanned PDF: render the first page as an image for the AI reader.
        const picked = await pdfFirstPageToImage(file)
        setDocument({ name: file.name, text: '', image: { data: picked.data, mimeType: picked.mimeType }, previewUrl: picked.previewUrl })
        return
      }
      // Plain text / other readable files.
      const text = await file.text()
      if (text.trim().length < 40) throw new Error('That file has too little readable text. Try a PDF or a photo instead.')
      setDocument({ name: file.name, text: text.trim(), image: null, previewUrl: null })
    } catch (err) {
      setDocument(null)
      setError(err instanceof Error ? err.message : 'Could not read that document. Paste the text instead.')
    } finally {
      setDocumentBusy(false)
    }
  }

  function submit() {
    if (busy) return
    if (mode === 'paste') {
      const trimmed = text.trim()
      if (trimmed.length < 40) {
        setError('Paste at least a few lines of the notice so Kaghaz can read it.')
        return
      }
      void run({ text: trimmed, rawText: trimmed, source: 'paste' })
    } else if (mode === 'photo') {
      if (!image) {
        setError('Choose a photo of the notice first.')
        return
      }
      void run({ image: { data: image.data, mimeType: image.mimeType }, rawText: '', source: 'image' })
    } else if (mode === 'document') {
      if (!document) {
        setError('Choose a document first.')
        return
      }
      if (document.text) {
        void run({ text: document.text, rawText: document.text, source: 'document' })
      } else if (document.image) {
        void run({ image: document.image, rawText: document.name, source: 'document' })
      } else {
        setError('That document has no readable content.')
      }
    }
  }

  function runSample(sample: Sample) {
    void run({ text: sample.text, rawText: sample.text, source: 'sample', sampleId: sample.id })
  }

  function doClear() {
    clearCases()
    setConfirmClear(false)
    toast({ tone: 'success', title: 'All cases cleared', body: 'Saved cases were removed from this browser.' })
  }

  return (
    <AppShell showNew={false}>
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14">
        <Reveal className="min-w-0">
          <div className="relative overflow-hidden rounded-lg bg-navy p-6 text-surface sm:p-10">
            <GlyphRipple className="pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_72%)]" />
            <div className="relative max-w-3xl">
              <p className="label-caps text-accent">New notice</p>
              <h1 className="mt-4 text-[42px] leading-[0.95] font-normal tracking-[-0.035em] text-surface text-balance sm:text-[60px]">Start with the letter.</h1>
              <p className="mt-5 max-w-xl text-base leading-[1.5] text-surface/65">
                Paste the text, upload a photo or document, or try a sample. Kaghaz reads it, checks the rules and builds your plan.
              </p>
              <StepTimeline count={7} tone="dark" className="mt-2 max-w-md" />
            </div>
          </div>
        </Reveal>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid min-w-0 gap-6">
            <Reveal delay={0.05} className="min-w-0">
              <Card className="min-w-0 p-5 sm:p-8">
                <Segmented<Mode>
                label="Notice input"
                value={mode}
                onChange={(v) => {
                  setMode(v)
                  setError(null)
                }}
                className="w-full sm:w-auto"
                options={[
                  { value: 'paste', label: 'Paste text', icon: <FileText /> },
                  { value: 'photo', label: 'Photo', icon: <Upload /> },
                  { value: 'document', label: 'Document', icon: <FileText /> },
                  { value: 'sample', label: 'Sample', icon: <Sparkles /> },
                ]}
              />

              {mode === 'paste' && (
                <div className="mt-6 grid gap-2">
                  <label htmlFor="notice-text" className="label-caps text-muted">
                    Notice text
                  </label>
                  <textarea
                    id="notice-text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={busy}
                    rows={10}
                    spellCheck={false}
                    placeholder={'Paste the full notice here — the heading, reference number, dates, amount and what it asks you to do.\n\nExample: “Intimation under section 143(1) … demand of Rs. 18,450 … respond within 30 days.”'}
                    className="min-h-[240px] w-full resize-y rounded-sm border border-line bg-subtle p-4 text-sm leading-[1.65] text-ink transition-colors placeholder:text-faint hover:border-ink/30 focus:border-ink focus:bg-surface focus:outline-none disabled:bg-paper-deep"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>Invoices, demand notices, challans, RTI replies — plain text works best.</span>
                    <span className="tabular-nums">{text.trim().length.toLocaleString('en-IN')} characters</span>
                  </div>
                </div>
              )}

              {mode === 'photo' && (
                <div className="mt-6">
                  {image ? (
                    <div className="grid gap-3">
                      <img src={image.previewUrl} alt="Preview of the notice photo you chose" className="max-h-80 w-full rounded-sm border border-line bg-subtle object-contain" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-xs text-muted">{image.name}</p>
                        <Button variant="ghost" size="sm" icon={<X className="size-3.5" />} onClick={() => setImage(null)} disabled={busy}>
                          Remove photo
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="notice-photo"
                      className="grid cursor-pointer justify-items-center gap-2 rounded-md border border-dashed border-line bg-canvas px-6 py-12 text-center transition-colors hover:border-ink/40 focus-within:border-ink"
                    >
                      <span aria-hidden className="grid size-10 place-items-center rounded-sm bg-subtle text-ink">
                        <Upload className="size-4" />
                      </span>
                      <span className="mt-1 text-base text-ink">Choose a photo of the notice</span>
                      <span className="max-w-xs text-xs leading-[1.5] text-muted">JPG, PNG or WEBP. Kaghaz resizes it in your browser before sending.</span>
                      <input
                        id="notice-photo"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null
                          e.target.value = ''
                          void pickImage(file)
                        }}
                      />
                    </label>
                  )}
                  <p className="mt-3 text-xs leading-[1.5] text-muted">Photo reading uses the AI reader. If the reader is not available, paste the text of the notice instead.</p>
                </div>
              )}

              {mode === 'document' && (
                <div className="mt-6">
                  {documentBusy && (
                    <p className="mb-3 text-xs text-muted">Reading the document…</p>
                  )}
                  {document ? (
                    <div className="grid gap-3">
                      {document.previewUrl ? (
                        <img src={document.previewUrl} alt="Preview of the document you chose" className="max-h-80 w-full rounded-sm border border-line bg-subtle object-contain" />
                      ) : (
                        <div className="rounded-sm border border-line bg-subtle p-4">
                          <p className="label-caps text-muted">{document.name}</p>
                          <p className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-[1.6] text-ink">{document.text.slice(0, 1200)}{document.text.length > 1200 ? '…' : ''}</p>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="min-w-0 truncate text-xs text-muted">{document.name}</p>
                        <Button variant="ghost" size="sm" icon={<X className="size-3.5" />} onClick={() => setDocument(null)} disabled={busy}>
                          Remove document
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="notice-document"
                      className="grid cursor-pointer justify-items-center gap-2 rounded-md border border-dashed border-line bg-canvas px-6 py-12 text-center transition-colors hover:border-ink/40 focus-within:border-ink"
                    >
                      <span aria-hidden className="grid size-10 place-items-center rounded-sm bg-subtle text-ink">
                        <Upload className="size-4" />
                      </span>
                      <span className="mt-1 text-base text-ink">Choose a notice file</span>
                      <span className="max-w-xs text-xs leading-[1.5] text-muted">PDF or text file (TXT, MD, CSV). Kaghaz reads the text, or the first page if it is a scan.</span>
                      <input
                        id="notice-document"
                        type="file"
                        accept="application/pdf,text/plain,text/markdown,text/csv,.pdf,.txt,.md,.csv"
                        className="sr-only"
                        disabled={busy || documentBusy}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null
                          e.target.value = ''
                          void pickDocument(file)
                        }}
                      />
                    </label>
                  )}
                  <p className="mt-3 text-xs leading-[1.5] text-muted">Document reading uses the AI reader when the file is a scan. If reading fails, paste the text instead.</p>
                </div>
              )}

              {mode === 'sample' && (
                <div className="mt-6">
                  <p className="text-sm leading-[1.5] text-muted">Five synthetic notices, one for each playbook. Tap one and watch the agent work.</p>
                  <div className="mt-3 border-t border-line">
                    {SAMPLES.map((sample, i) => {
                      const Icon = sampleIcons[sample.id] ?? FileText
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          disabled={busy}
                          onClick={() => runSample(sample)}
                          className="group flex w-full items-start gap-4 border-b border-line py-4 text-left transition-colors hover:bg-canvas disabled:pointer-events-none disabled:opacity-60"
                        >
                          <span className="label-caps w-6 shrink-0 pt-1.5 text-faint">{String(i + 1).padStart(2, '0')}</span>
                          <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-base leading-[1.3] tracking-[-0.01em] text-ink">{sample.label}</span>
                            <span className="mt-0.5 block text-xs text-muted">{sample.from}</span>
                            <span className="mt-1 block text-sm leading-[1.45] text-muted">{sample.blurb}</span>
                          </span>
                          <ArrowRight aria-hidden className="mt-1.5 size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {error && (
                <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-sm border border-danger/35 bg-danger-soft px-4 py-3 text-sm text-danger">
                  <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {mode !== 'sample' && (
                <div className="mt-7 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs leading-[1.5] text-muted">No signup. Nothing is filed for you. Not legal advice.</p>
                  <Button onClick={submit} loading={busy} disabled={busy} iconRight={<ArrowRight className="size-4" />}>
                    {busy ? 'Reading the notice…' : 'Analyze notice'}
                  </Button>
                </div>
              )}
              </Card>
            </Reveal>

            {busy && (
              <Reveal className="min-w-0">
                <Card rule className="min-w-0 p-5 sm:p-8" aria-live="polite">
                  <div className="flex items-center gap-2">
                    <span className="label-caps text-muted">Live agent run</span>
                  </div>
                  <h2 className="mt-3 text-[28px] leading-[1.1] tracking-[-0.02em] text-ink">Reading your notice</h2>
                  <p className="mt-2 text-sm text-muted">Each tool reports here as it finishes. Usually 5–20 seconds with the AI reader.</p>
                  <StepTimeline count={7} active={steps.length} tone="light" className="mt-2" />
                  <div className={cn('mt-2', steps.length === 0 && 'opacity-90')}>
                    <Trace steps={steps} live />
                  </div>
                </Card>
              </Reveal>
            )}
          </div>

          <aside className="grid min-w-0 gap-6">
            <Reveal className="min-w-0">
              <Card className="min-w-0 p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-[22px] leading-[1.2] tracking-[-0.015em] text-ink">Your cases</h2>
                {cases.length > 0 && <span className="label-caps text-muted">{cases.length} saved</span>}
              </div>

              {cases.length === 0 ? (
                <div className="mt-4 rounded-md border border-dashed border-line px-4 py-8 text-center">
                  <p className="text-sm text-ink">No cases yet.</p>
                  <p className="mt-1 text-xs leading-[1.5] text-muted">Analysed notices appear here and stay in this browser only.</p>
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {cases.map((c) => {
                    const chip = deadlineChip(c)
                    const { done, total } = caseProgress(c)
                    return (
                      <li key={c.id}>
                        <Link href={`/app/case/${c.id}`} className="group block py-3.5 transition-colors">
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm leading-[1.35] text-ink group-hover:underline group-hover:decoration-line group-hover:underline-offset-4">{c.title}</p>
                            {chip && <Badge tone={chip.tone}>{chip.label}</Badge>}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                            <span>{c.result.law.split(',')[0]}</span>
                            <span aria-hidden className="text-line">·</span>
                            <span>{formatShort(c.createdAt.slice(0, 10))}</span>
                            {total > 0 && (
                              <>
                                <span aria-hidden className="text-line">·</span>
                                <span className={cn(done === total && 'text-free')}>{done === total ? 'All steps done' : `${done}/${total} steps`}</span>
                              </>
                            )}
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}

              {cases.length > 0 && (
                <button type="button" onClick={() => setConfirmClear(true)} className="mt-4 text-xs text-muted underline decoration-line underline-offset-4 hover:text-danger">
                  Clear all cases
                </button>
              )}
              </Card>
            </Reveal>

            <Reveal delay={0.05} className="min-w-0">
              <div className="border-l-2 border-line pl-4">
                <p className="label-caps text-muted">Private by default</p>
                <p className="mt-1.5 text-xs leading-[1.55] text-muted">
                  Cases are saved in this browser’s local storage. Only the notice you submit is sent for analysis, and it is not stored on the server.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="min-w-0">
              <div className="relative overflow-hidden rounded-lg bg-navy p-5 text-surface sm:p-6">
                <GlyphRipple className="pointer-events-none absolute inset-0 opacity-25 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
                <div className="relative">
                  <p className="label-caps text-accent">What comes back</p>
                  <WordWheel />
                  <p className="mt-1 text-xs leading-[1.55] text-surface/60">A deadline, a plan, a reply and reminders — every time.</p>
                </div>
              </div>
            </Reveal>
          </aside>
        </div>
      </main>

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all cases?"
        description="This removes every saved case from this browser. It cannot be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmClear(false)}>
              Keep cases
            </Button>
            <Button variant="danger" onClick={doClear}>
              Clear all
            </Button>
          </>
        }
      />
    </AppShell>
  )
}
