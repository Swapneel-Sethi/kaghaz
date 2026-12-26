import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import type { AnalyzeEvent, AnalyzeInput, AnalyzeResult } from '../lib/agent/types'
import { analyzeNotice, askKaghaz } from './agent'

type Env = {
  ASSETS?: Fetcher
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
}

const app = new Hono<{ Bindings: Env }>()

app.get('/api/health', (c) => c.json({ ok: true, ai: Boolean(c.env?.GEMINI_API_KEY) }))

// Streams NDJSON: one `step` line per agent tool as it finishes, then one `result` line.
app.post('/api/analyze', bodyLimit({ maxSize: 8 * 1024 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }), async (c) => {
  const body = await c.req.json<Partial<AnalyzeInput>>().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return c.json({ error: 'Send a JSON body with the notice.' }, 400)

  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 24_000) : ''
  const rawImage = body.image && typeof body.image === 'object' ? body.image : null
  const image =
    rawImage && typeof rawImage.data === 'string' && rawImage.data.length > 20 && rawImage.data.length < 7_000_000 && typeof rawImage.mimeType === 'string' && /^image\/(png|jpeg|webp)$/.test(rawImage.mimeType)
      ? { data: rawImage.data, mimeType: rawImage.mimeType }
      : null

  if (!text && !image) return c.json({ error: 'Paste the notice text or upload a photo.' }, 400)
  if (!text && image && !c.env?.GEMINI_API_KEY) {
    return c.json({ error: 'Photo reading needs the AI reader. Paste the text of the notice instead.' }, 422)
  }

  const receivedDate = typeof body.receivedDate === 'string' ? body.receivedDate : null
  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false
      const send = (event: AnalyzeEvent) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`))
        } catch {
          closed = true
        }
      }
      try {
        const result = await analyzeNotice({ text, image, receivedDate }, c.env ?? {}, (step) => send({ type: 'step', step }))
        send({ type: 'result', result })
      } catch {
        send({ type: 'error', error: 'Could not analyse this notice. Try again in a moment.' })
      } finally {
        if (!closed) controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
})

app.post('/api/ask', bodyLimit({ maxSize: 256 * 1024, onError: (c) => c.json({ error: 'Request is too large.' }, 413) }), async (c) => {
  const body = await c.req
    .json<{ question?: unknown; result?: unknown }>()
    .catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return c.json({ error: 'Send a JSON body with a question.' }, 400)
  const question = typeof body.question === 'string' ? body.question.trim() : ''
  if (question.length < 3) return c.json({ error: 'Ask a question of at least 3 characters.' }, 400)
  if (question.length > 500) return c.json({ error: 'Keep the question under 500 characters.' }, 400)

  const result = body.result as Partial<AnalyzeResult> | null
  if (!result || typeof result !== 'object' || !result.notice || typeof result.notice !== 'object' || typeof result.playbookId !== 'string' || !Array.isArray(result.deadlines) || !Array.isArray(result.options)) {
    return c.json({ error: 'Attach the analysed case to the question.' }, 400)
  }

  const answer = await askKaghaz({ question, result: result as AnalyzeResult }, c.env ?? {})
  return c.json(answer)
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => (c.env.ASSETS as Fetcher).fetch(c.req.raw))

export default app
