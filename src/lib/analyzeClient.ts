import type { AnalyzeEvent, AnalyzeInput, AnalyzeResult, Step } from './agent/types'

/** Streams the agent run from /api/analyze and calls `onStep` as each tool finishes. */
export async function analyzeStream(input: AnalyzeInput, onStep: (step: Step) => void): Promise<AnalyzeResult> {
  let res: Response
  try {
    res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
  } catch {
    throw new Error('Could not reach the agent. Check your connection and try again.')
  }
  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? 'Could not analyze this notice. Try again.')
  }
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result: AnalyzeResult | null = null
  let streamError: string | null = null

  const handleLine = (line: string) => {
    if (!line.trim()) return
    let event: AnalyzeEvent
    try {
      event = JSON.parse(line) as AnalyzeEvent
    } catch {
      return
    }
    if (event.type === 'step') onStep(event.step)
    else if (event.type === 'result') result = event.result
    else if (event.type === 'error') streamError = event.error
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let index = buffer.indexOf('\n')
    while (index >= 0) {
      handleLine(buffer.slice(0, index))
      buffer = buffer.slice(index + 1)
      index = buffer.indexOf('\n')
    }
  }
  buffer += decoder.decode()
  handleLine(buffer)

  if (streamError) throw new Error(streamError)
  if (!result) throw new Error('The agent returned no result. Try again.')
  return result
}

export async function askQuestion(question: string, result: AnalyzeResult): Promise<{ answer: string; source: 'ai' | 'rules' }> {
  let res: Response
  try {
    res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, result }),
    })
  } catch {
    throw new Error('Could not reach the agent. Check your connection and try again.')
  }
  const data = (await res.json().catch(() => null)) as { answer?: string; source?: 'ai' | 'rules'; error?: string } | null
  if (!res.ok || !data?.answer) throw new Error(data?.error ?? 'Could not answer that question. Try again.')
  return { answer: data.answer, source: data.source === 'ai' ? 'ai' : 'rules' }
}

/** Resize a photo in the browser and return base64 JPEG for the AI reader. */
export async function fileToImage(file: File): Promise<{ data: string; mimeType: string; previewUrl: string }> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Use a JPG, PNG or WEBP photo.')
  if (file.size > 12 * 1024 * 1024) throw new Error('That photo is larger than 12 MB. Use a smaller photo or paste the text.')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Could not open that photo. Use a JPG, PNG or WEBP file, or paste the text.')
  }
  const maxSide = 1600
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Could not process that photo in this browser. Paste the text instead.')
  }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86)
  const data = dataUrl.slice(dataUrl.indexOf(',') + 1)
  return { data, mimeType: 'image/jpeg', previewUrl: dataUrl }
}
