import { useEffect, useRef, useState } from 'react'

/**
  Terminal type-on headline, traced from the reference clip:
  a dark rounded window with three hollow dots, a 5x7 dot-matrix type in green
  on a ghost grid, a block cursor that types the two lines, holds, backspaces
  the text away, blinks, and types again. Geometry, colours and timings are
  measured from the clip (1920x1080) and kept in "u" units (1u = one character
  advance). Motion stops for prefers-reduced-motion, which shows the full text.
*/

/** 5x7 glyph bitmaps: B, U, I, L, D, N, P, C traced from the clip; the rest drawn in the same stroke style. */
const GLYPHS: Record<string, readonly string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  N: ['#...#', '#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  W: ['#...#', '#...#', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.'],
  "'": ['..#..', '..#..', '..#..', '.....', '.....', '.....', '.....'],
  '\u2019': ['..#..', '..#..', '..#..', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
}

/* Reference geometry (1920x1080 clip), converted to character-advance units. */
const U = 202.24
const CW = 173.3 / U
const GH = 318 / U
const CELL_W = CW / 5
const CELL_H = GH / 7
const PAD_L = 55 / U
const PAD_R = 55 / U
const PAD_T = 49 / U
const PAD_B = 47 / U
const HEADER = 63 / U
const LINE_PITCH = 408 / U
const WIN_RADIUS = 20 / U
const CURSOR_RADIUS = 10 / U
const STRIPE = 6 / U
const DOT_STEP = 26 / U
const DOT_R = 9.5 / U

/* Timings from the clip, in seconds. */
const HOLD = 2.0
const ERASE_PER = 0.8 / 14
const GAP = 0.2
const CURSOR_ON = 0.5
const CURSOR_OFF = 0.27
const TYPE_DELAY = 0.1
const TYPE_PER = 0.112
const TAIL = 2.57

const LIT = [96, 246, 142] as const
const GHOST = 'rgba(72, 206, 128, 0.055)'
const STRIPE_INK = 'rgba(2, 26, 12, 0.22)'

type Glyph = { ch: string; line: number; col: number }

function hash(a: number, b: number): number {
  let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)
  x = Math.imul(x ^ (x >>> 13), 1274126177)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.arcTo(x + w, y, x + w, y + rr, rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr)
  ctx.lineTo(x + rr, y + h)
  ctx.arcTo(x, y + h, x, y + h - rr, rr)
  ctx.lineTo(x, y + rr)
  ctx.arcTo(x, y, x + rr, y, rr)
  ctx.closePath()
}

function cursorPos(flat: number, lines: string[]): { line: number; col: number } {
  let li = 0
  let rest = flat
  while (li < lines.length - 1 && rest >= lines[li].length) {
    rest -= lines[li].length
    li++
  }
  return { line: li, col: Math.min(rest, lines[li].length) }
}

/** Below the `sm` breakpoint (640 px) the short line set keeps the glyphs large on a phone. */
const NARROW = '(max-width: 639px)'

function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW).matches)
  useEffect(() => {
    const mq = window.matchMedia(NARROW)
    const onChange = () => setNarrow(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return narrow
}

export function AsciiHeadline({
  lines,
  narrowLines,
  className,
}: {
  lines: string[]
  narrowLines?: string[]
  className?: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const narrow = useNarrow()
  const active = narrow && narrowLines?.length ? narrowLines : lines

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const lines = active

    const glyphs: Glyph[] = []
    lines.forEach((line, li) => {
      for (let c = 0; c < line.length; c++) glyphs.push({ ch: line[c], line: li, col: c })
    })
    const N = glyphs.length
    const maxCols = Math.max(...lines.map((l) => l.length))
    const lastCol = lines[lines.length - 1].length

    const winW = PAD_L + Math.max(maxCols, lastCol + CW) + PAD_R
    const winH = HEADER + PAD_T + (lines.length - 1) * LINE_PITCH + GH + PAD_B
    /* The clip frames the window with 6.8% side and 11% top/bottom dark margins. */
    const marginX = 0.136 * winW
    const marginY = 0.11 * winH
    const stageW = winW + 2 * marginX
    const stageH = winH + 2 * marginY
    const winX = marginX
    const winY = marginY
    const textX = winX + PAD_L
    const textY = winY + HEADER + PAD_T

    const E = N * ERASE_PER
    const tOn1 = HOLD + E + GAP
    const T0 = tOn1 + CURSOR_ON + CURSOR_OFF
    const tDone = T0 + TYPE_DELAY + (N - 1) * TYPE_PER
    const T = tDone + TAIL

    type State = { typed: number; cursorFlat: number; cursorOn: boolean }
    const stateAt = (p: number): State => {
      if (p < HOLD) return { typed: N, cursorFlat: N, cursorOn: Math.floor(p * 2) % 2 === 0 }
      if (p < HOLD + E) {
        const remaining = Math.max(0, N - 1 - Math.floor((p - HOLD) / ERASE_PER))
        return { typed: remaining, cursorFlat: remaining, cursorOn: true }
      }
      if (p < tOn1) return { typed: 0, cursorFlat: 0, cursorOn: false }
      if (p < tOn1 + CURSOR_ON) return { typed: 0, cursorFlat: 0, cursorOn: true }
      if (p < T0) return { typed: 0, cursorFlat: 0, cursorOn: false }
      if (p < tDone) {
        const typed = Math.min(N, Math.max(0, Math.floor((p - T0 - TYPE_DELAY) / TYPE_PER) + 1))
        return { typed, cursorFlat: typed, cursorOn: true }
      }
      const ph = p - tDone - 0.07
      return { typed: N, cursorFlat: N, cursorOn: ph - Math.floor(ph) >= 0.5 }
    }

    const emit = document.createElement('canvas')
    const ectx = emit.getContext('2d')
    if (!ectx) return

    let cssW = 0
    let dpr = 1

    const draw = (time: number, st: State) => {
      if (cssW <= 0) return
      const u = cssW / stageW
      const pxU = 1 / u
      const cw = canvas.width
      const ch = canvas.height

      /* Emissive layer: ghosts, lit dots, cursor, then scanline stripes. */
      ectx.setTransform(dpr * u, 0, 0, dpr * u, 0, 0)
      ectx.clearRect(0, 0, stageW, stageH)

      for (let k = 0; k < st.typed; k++) {
        const g = glyphs[k]
        const bitmap = GLYPHS[g.ch] ?? GLYPHS[' ']
        const gx = textX + g.col
        const gy = textY + g.line * LINE_PITCH
        for (let r = 0; r < 7; r++) {
          const row = bitmap[r]
          const cy = gy + r * CELL_H
          for (let c = 0; c < 5; c++) {
            const cx = gx + c * CELL_W
            if (row[c] === '#') {
              const id = k * 35 + r * 5 + c
              const shade = (0.68 + 0.38 * hash(id, 7)) * (0.9 + 0.1 * Math.sin(time * 2.6 + hash(id, 13) * 6.283))
              ectx.fillStyle = `rgb(${Math.min(255, Math.round(LIT[0] * shade))},${Math.min(255, Math.round(LIT[1] * shade))},${Math.min(255, Math.round(LIT[2] * shade))})`
              ectx.fillRect(cx, cy, CELL_W, CELL_H)
            } else {
              const gw = CELL_W * 0.49
              const gh = CELL_H * 0.64
              ectx.fillStyle = GHOST
              ectx.fillRect(cx + (CELL_W - gw) / 2, cy + (CELL_H - gh) / 2, gw, gh)
            }
          }
        }
      }

      if (st.cursorOn) {
        const cp = cursorPos(st.cursorFlat, lines)
        const cx = textX + cp.col
        const cy = textY + cp.line * LINE_PITCH
        const cg = ectx.createLinearGradient(0, cy, 0, cy + GH)
        cg.addColorStop(0, 'rgb(76, 214, 126)')
        cg.addColorStop(0.5, 'rgb(104, 252, 150)')
        cg.addColorStop(1, 'rgb(78, 216, 128)')
        roundRect(ectx, cx, cy, CW, GH, CURSOR_RADIUS)
        ectx.fillStyle = cg
        ectx.fill()
      }

      ectx.globalCompositeOperation = 'source-atop'
      ectx.fillStyle = STRIPE_INK
      for (let y = 0; y < stageH; y += STRIPE) ectx.fillRect(0, y, stageW, STRIPE * 0.45)
      ectx.globalCompositeOperation = 'source-over'

      /* Main layer. */
      ctx.setTransform(dpr * u, 0, 0, dpr * u, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      const bg = ctx.createRadialGradient(stageW * 0.5, stageH * 0.46, stageW * 0.04, stageW * 0.5, stageH * 0.5, stageW * 0.62)
      bg.addColorStop(0, '#06130c')
      bg.addColorStop(0.45, '#030d07')
      bg.addColorStop(1, '#010704')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, stageW, stageH)

      roundRect(ctx, winX, winY, winW, winH, WIN_RADIUS)
      const wg = ctx.createLinearGradient(0, winY, 0, winY + winH)
      wg.addColorStop(0, '#030c07')
      wg.addColorStop(1, '#05130c')
      ctx.fillStyle = wg
      ctx.fill()
      ctx.lineWidth = pxU
      ctx.strokeStyle = '#31543f'
      ctx.stroke()

      ctx.save()
      roundRect(ctx, winX, winY, winW, winH, WIN_RADIUS)
      ctx.clip()
      ctx.fillStyle = '#274532'
      ctx.fillRect(winX, winY + HEADER - pxU / 2, winW, pxU)
      ctx.strokeStyle = '#1c4a33'
      ctx.lineWidth = pxU
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.arc(winX + 0.2027 + i * DOT_STEP, winY + HEADER / 2, DOT_R, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()

      /* Bloom passes (device pixels, shadow only, image drawn off-screen). */
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'screen'
      const off = cw + 1000
      ctx.shadowOffsetX = off
      ctx.shadowColor = 'rgba(58, 214, 118, 0.8)'
      ctx.shadowBlur = 0.3 * u * dpr
      ctx.drawImage(emit, -off, 0)
      ctx.shadowColor = 'rgba(44, 170, 92, 0.42)'
      ctx.shadowBlur = 0.9 * u * dpr
      ctx.drawImage(emit, -off, 0)
      ctx.restore()

      /* Sharp layer. */
      ctx.setTransform(dpr * u, 0, 0, dpr * u, 0, 0)
      ctx.drawImage(emit, 0, 0, stageW, stageH)

      /* Slow sheen across the window, the diagonal glint in the clip. */
      ctx.save()
      roundRect(ctx, winX, winY, winW, winH, WIN_RADIUS)
      ctx.clip()
      ctx.globalCompositeOperation = 'screen'
      const prog = (time % 6.5) / 6.5
      ctx.translate(winX - 1.6 + prog * (winW + 3.2), winY + winH * 0.45)
      ctx.rotate(0.42)
      const sg = ctx.createLinearGradient(-0.5, 0, 0.5, 0)
      sg.addColorStop(0, 'rgba(120, 255, 170, 0)')
      sg.addColorStop(0.5, 'rgba(120, 255, 170, 0.05)')
      sg.addColorStop(1, 'rgba(120, 255, 170, 0)')
      ctx.fillStyle = sg
      ctx.fillRect(-0.5, -winH * 2, 1, winH * 4)
      ctx.restore()

      /* CRT scanlines over the whole stage. */
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const step = Math.max(2, Math.round(3 * dpr))
      const lh = Math.max(1, Math.round(dpr * 0.6))
      ctx.fillStyle = 'rgba(0, 0, 0, 0.10)'
      for (let y = 0; y < ch; y += step) ctx.fillRect(0, y, cw, lh)
      ctx.restore()
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = rect.width
      dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.max(1, Math.round(rect.width * dpr))
      const h = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        emit.width = w
        emit.height = h
      }
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const ro = new ResizeObserver(() => {
      resize()
      if (reduce.matches) draw(0, { typed: N, cursorFlat: N, cursorOn: false })
    })
    ro.observe(canvas)
    let visible = true
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
    })
    io.observe(canvas)

    let raf = 0
    let startTime = 0
    let lastKey = -1
    let lastTick = -1
    let stopped = false

    const frame = (now: number) => {
      if (stopped) return
      raf = requestAnimationFrame(frame)
      if (!visible) return
      if (!startTime) startTime = now
      const t = (now - startTime) / 1000
      const p = (t + T0) % T
      const st = stateAt(p)
      const key = st.typed * 64 + st.cursorFlat * 2 + (st.cursorOn ? 1 : 0)
      const tick = Math.floor(t * 18)
      if (key === lastKey && tick === lastTick) return
      lastKey = key
      lastTick = tick
      draw(t, st)
    }

    const start = () => {
      canvas.style.aspectRatio = `${stageW} / ${stageH}`
      resize()
      if (reduce.matches) {
        cancelAnimationFrame(raf)
        draw(0, { typed: N, cursorFlat: N, cursorOn: false })
        return
      }
      startTime = 0
      lastKey = -1
      lastTick = -1
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(frame)
    }

    start()
    reduce.addEventListener('change', start)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      reduce.removeEventListener('change', start)
    }
  }, [active, narrow])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', width: '100%', background: '#020a06' }}
    />
  )
}
