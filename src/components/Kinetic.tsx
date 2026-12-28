import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'

import { cn } from '../lib/cn'

/**
  The eight motion references from the design pack, rebuilt in code with
  Kaghaz content and the site's own palette:
  glyph ripple, word wheel, light-to-dark theme wash, step timeline,
  countdown ring, marquee strip, system tree and swishy ribbon.
  Every piece is decorative, pauses off-screen, and shows its full state
  when the visitor prefers reduced motion.
*/

const PAPER = '#f5f2ec'
const GREEN: readonly [number, number, number] = [96, 246, 142]
const ACCENT = '#9a86ff'

function hash(a: number, b: number): number {
  let x = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263)
  x = Math.imul(x ^ (x >>> 13), 1274126177)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

/** ASCII glyph ripple on a dark field, like the terminal hero's quiet cousin. */
export function GlyphRipple({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    const STEP = 26
    const GLYPHS = ['#', '%', '*', '+', 'x', '·']
    let w = 0
    let h = 0
    let dpr = 1
    let raf = 0
    let start = 0
    let last = 0
    let visible = true
    let stopped = false

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      const nw = Math.max(1, Math.round(r.width * dpr))
      const nh = Math.max(1, Math.round(r.height * dpr))
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw
        canvas.height = nh
      }
      w = r.width
      h = r.height
    }

    const draw = (t: number) => {
      if (w <= 0 || h <= 0) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const cols = Math.ceil(w / STEP) + 1
      const rows = Math.ceil(h / STEP) + 1
      const cx = (cols - 1) / 2
      const cy = (rows - 1) / 2
      const maxD = Math.sqrt(cx * cx + cy * cy) || 1
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const id = r * 131 + c * 17
          const dx = (c - cx) / maxD
          const dy = (r - cy) / maxD
          const d = Math.sqrt(dx * dx + dy * dy)
          const wave = Math.sin(d * 10.5 - t * 1.25 + hash(id, 3) * 0.8)
          const band = Math.pow(Math.max(0, wave), 3) * Math.max(0, 1 - d * 0.9)
          const on = band + hash(id, 7) * 0.22
          const gx = (c + 0.5) * STEP
          const gy = (r + 0.5) * STEP
          if (on > 0.6) {
            const size = 9 + on * 8
            ctx.font = `600 ${size.toFixed(1)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
            const a = Math.min(1, 0.3 + on * 0.8) * (0.72 + 0.28 * hash(id, 11))
            ctx.fillStyle = `rgba(${GREEN[0]},${GREEN[1]},${GREEN[2]},${a.toFixed(3)})`
            ctx.fillText(GLYPHS[id % GLYPHS.length], gx, gy)
          } else {
            ctx.fillStyle = 'rgba(96,246,142,0.14)'
            ctx.fillRect(gx - 0.7, gy - 0.7, 1.4, 1.4)
          }
        }
      }
    }

    const frame = (now: number) => {
      if (stopped) return
      raf = requestAnimationFrame(frame)
      if (!visible) return
      if (now - last < 33) return
      last = now
      if (!start) start = now
      draw((now - start) / 1000)
    }

    const startLoop = () => {
      cancelAnimationFrame(raf)
      resize()
      if (reduce.matches) {
        draw(0)
        return
      }
      start = 0
      last = 0
      raf = requestAnimationFrame(frame)
    }

    const ro = new ResizeObserver(() => {
      resize()
      if (reduce.matches) draw(0)
    })
    ro.observe(canvas)
    const io = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
    })
    io.observe(canvas)
    startLoop()
    reduce.addEventListener('change', startLoop)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      reduce.removeEventListener('change', startLoop)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ display: 'block', width: '100%', height: '100%' }} />
}

const WHEEL_WORDS = ['CLARITY', 'A DEADLINE', 'A PLAN', 'THE REPLY', 'REMINDERS', 'CALM']

/** Blurred word wheel: one sharp outcome at a time, the rest fall away. */
export function WordWheel({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => setActive((i) => (i + 1) % WHEEL_WORDS.length), 1900)
    return () => window.clearInterval(id)
  }, [reduce])

  const n = WHEEL_WORDS.length
  return (
    <div
      aria-hidden="true"
      className={cn('relative h-[220px] w-full overflow-hidden select-none', className)}
      style={{
        maskImage: 'linear-gradient(to bottom, transparent, black 24%, black 76%, transparent)',
        WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 24%, black 76%, transparent)',
      }}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        {WHEEL_WORDS.map((word, i) => {
          let off = i - active
          if (off > n / 2) off -= n
          if (off < -n / 2) off += n
          const abs = Math.abs(off)
          const hidden = abs > 2
          return (
            <span
              key={word}
              aria-hidden={hidden || undefined}
              className="absolute flex items-center gap-3 text-[28px] leading-none tracking-[-0.02em] whitespace-nowrap sm:text-[34px]"
              style={{
                transform: `translateY(${off * 58}px) rotate(${-5 + off * 1.4}deg) scale(${1 - abs * 0.08})`,
                filter: abs === 0 ? 'none' : `blur(${Math.min(4, abs * 1.8)}px)`,
                opacity: hidden ? 0 : abs === 0 ? 1 : Math.max(0.1, 0.42 - abs * 0.13),
                color: abs === 0 ? PAPER : 'rgba(245,242,236,0.75)',
                transition: 'transform 700ms cubic-bezier(0.22,1,0.36,1), opacity 700ms ease, filter 700ms ease, color 700ms ease',
              }}
            >
              {abs === 0 && <span style={{ color: ACCENT }}>→</span>}
              {word}
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** The light-to-dark chapter turn, played once when it enters the viewport. */
export function ThemeWash({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const on = inView || reduce
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn('h-[96px] w-full sm:h-[132px]', className)}
      style={{
        backgroundColor: '#f5f2ec',
        animation: on ? 'theme-wash 2s cubic-bezier(0.22,1,0.36,1) forwards' : undefined,
      }}
    />
  )
}

/** Seven nodes on one rule, filling in order, like the concept-cards timeline. */
export function StepTimeline({
  count,
  active,
  tone = 'light',
  className,
}: {
  count: number
  /** When set, the timeline follows real progress (0..count) instead of its one-time view animation. */
  active?: number
  tone?: 'light' | 'dark'
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, margin: '0px 0px -8% 0px' })
  const live = typeof active === 'number'
  const done = live ? Math.max(0, Math.min(count, active)) : inView || reduce ? count : 0
  const dark = tone === 'dark'
  const fill = count > 0 ? (done / count) * 100 : 0
  return (
    <div ref={ref} aria-hidden="true" className={cn('py-5', className)}>
      <div className="relative mx-1 h-3">
        <div className={cn('absolute top-1/2 right-0 left-0 h-px -translate-y-1/2', dark ? 'bg-surface/15' : 'bg-line')} />
        <div
          className={cn('absolute top-1/2 left-0 h-px -translate-y-1/2', dark ? 'bg-accent' : 'bg-ink')}
          style={{
            width: `${fill}%`,
            transition: reduce ? 'none' : live ? 'width 450ms var(--ease-out)' : 'width 1.6s linear',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-between">
          {Array.from({ length: count }, (_, i) => {
            const on = i < done
            return (
              <span
                key={i}
                className="grid size-[18px] place-items-center rounded-full border transition-colors duration-300"
                style={{
                  borderColor: on ? (dark ? ACCENT : '#1a1a1a') : dark ? 'rgba(245,242,236,0.25)' : '#d8d0c5',
                  backgroundColor: on ? (dark ? '#242422' : '#1a1a1a') : dark ? 'transparent' : '#ffffff',
                  transitionDelay: reduce || live ? '0s' : `${0.06 + i * 0.21}s`,
                }}
              >
                <span
                  className="size-[5px] rounded-full"
                  style={{
                    backgroundColor: on ? ACCENT : dark ? 'rgba(245,242,236,0.25)' : '#d8d0c5',
                    transition: 'background-color .3s',
                    transitionDelay: reduce || live ? '0s' : `${0.06 + i * 0.21}s`,
                  }}
                />
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** Glowing countdown ring: the deadline motif from the notices themselves. */
export function CountdownRing({
  days = 30,
  label = 'DAYS TO REPLY',
  progress = 0.78,
  tone = 'dark',
  className,
}: {
  days?: number
  label?: string
  progress?: number
  tone?: 'dark' | 'light'
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const on = inView || reduce
  const R = 84
  const C = 2 * Math.PI * R
  const frac = Math.min(1, Math.max(0.04, progress))
  const dark = tone === 'dark'
  return (
    <div ref={ref} className={cn('relative grid size-[190px] shrink-0 place-items-center', className)}>
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,106,92,0.20), transparent 68%)' }}
      />
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="100" cy="100" r={R} fill="none" stroke={dark ? 'rgba(245,242,236,0.14)' : 'rgba(26,26,26,0.12)'} strokeWidth="6" />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke="#ff6a5c"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={on ? C * (1 - frac) : C}
          style={{
            transition: reduce ? 'none' : 'stroke-dashoffset 2s cubic-bezier(0.22,1,0.36,1)',
            filter: 'drop-shadow(0 0 10px rgba(255,106,92,0.65))',
          }}
        />
      </svg>
      <div className="relative text-center">
        <div className="text-[58px] leading-none font-normal tracking-[-0.04em]" style={{ color: dark ? PAPER : '#1a1a1a' }}>
          {days}
        </div>
        <div className="label-caps mt-2 text-[10px]" style={{ color: dark ? 'rgba(245,242,236,0.6)' : '#5b564f' }}>
          {label}
        </div>
      </div>
    </div>
  )
}

const MARQUEE_NOTICES = ['INCOME TAX 143(1)', 'GST ASMT-10', 'E-CHALLAN', 'SARFAESI 13(2)', 'RTI FIRST APPEAL']
const MARQUEE_CHIPS = ['30 days to reply', '60 days to pay or represent', 'Reply in ASMT-11', 'Court date on the challan', '30-day first appeal']
const MARQUEE_WORDS = ['READ THE LETTER', 'CHECK THE RULES', 'COUNT THE DAYS', 'BUILD THE PLAN', 'DRAFT THE REPLY']

function MarqueeHalf({ items, kind }: { items: string[]; kind: 'big' | 'chip' | 'small' }) {
  return (
    <div className="flex shrink-0 items-center">
      {items.map((item, i) => (
        <span key={item} className="flex shrink-0 items-center">
          {kind === 'chip' ? (
            <span className="mx-1.5 rounded-full border border-surface/20 px-4 py-1.5 text-[12px] whitespace-nowrap text-surface/75">
              {item}
            </span>
          ) : (
            <span
              className={cn(
                'mx-5 tracking-[-0.02em] whitespace-nowrap',
                kind === 'big' ? 'text-[28px] sm:text-[38px]' : 'text-[22px] sm:text-[30px]',
                i % 2 ? 'text-surface/40' : 'text-surface',
              )}
            >
              {item}
            </span>
          )}
          {kind !== 'chip' && (
            <span aria-hidden="true" className="text-[22px] sm:text-[28px]" style={{ color: ACCENT }}>
              ✦
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

/** One dark strip of notice names, deadline chips and action words. */
export function MarqueeStrip({ className, compact = false }: { className?: string; compact?: boolean }) {
  if (compact) {
    return (
      <div aria-hidden="true" className={cn('overflow-hidden bg-navy py-3 text-surface', className)}>
        <div className="flex w-max" style={{ animation: 'marquee-x 38s linear infinite' }}>
          <MarqueeHalf items={MARQUEE_WORDS} kind="small" />
          <MarqueeHalf items={MARQUEE_WORDS} kind="small" />
        </div>
      </div>
    )
  }
  return (
    <div aria-hidden="true" className={cn('overflow-hidden bg-navy py-6 text-surface sm:py-8', className)}>
      <div className="flex w-max" style={{ animation: 'marquee-x 34s linear infinite' }}>
        <MarqueeHalf items={MARQUEE_NOTICES} kind="big" />
        <MarqueeHalf items={MARQUEE_NOTICES} kind="big" />
      </div>
      <div className="mt-3 flex w-max" style={{ animation: 'marquee-x-rev 46s linear infinite' }}>
        <MarqueeHalf items={MARQUEE_CHIPS} kind="chip" />
        <MarqueeHalf items={MARQUEE_CHIPS} kind="chip" />
      </div>
      <div className="mt-3 flex w-max" style={{ animation: 'marquee-x 38s linear infinite' }}>
        <MarqueeHalf items={MARQUEE_WORDS} kind="small" />
        <MarqueeHalf items={MARQUEE_WORDS} kind="small" />
      </div>
    </div>
  )
}

function TreeNode({
  label,
  on,
  delay,
  className,
}: {
  label: string
  on: boolean
  delay: number
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-sm border px-2.5 py-2 text-center text-[10px] leading-tight tracking-[0.08em] uppercase transition-colors duration-500 sm:px-3 sm:text-[12px]',
        className,
      )}
      style={{
        borderColor: on ? 'rgba(96,246,142,0.85)' : 'rgba(245,242,236,0.5)',
        color: on ? '#dffbe9' : PAPER,
        backgroundColor: on ? 'rgba(11,30,19,0.7)' : 'rgba(18,18,17,0.6)',
        boxShadow: on ? '0 0 18px -4px rgba(96,246,142,0.45)' : 'none',
        transitionDelay: `${delay}s`,
      }}
    >
      {label}
    </div>
  )
}

const TREE_BRANCHES = [
  {
    label: 'AI MODEL',
    delay: 0.15,
    leaves: [
      { label: 'READS THE LETTER', delay: 0.5 },
      { label: 'DRAFTS THE REPLY', delay: 0.68 },
    ],
  },
  {
    label: 'CODE ENGINE',
    delay: 0.34,
    leaves: [
      { label: 'COUNTS THE DAYS', delay: 0.86 },
      { label: 'BUILDS THE PLAN', delay: 1.02 },
    ],
  },
]

/** System tree: one notice in, the model and the code engine apart, four outcomes. */
export function SystemTree({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })
  const on = inView || Boolean(reduce)
  const line = (delay = 0) => ({
    backgroundColor: on ? 'rgba(96,246,142,0.5)' : 'rgba(245,242,236,0.25)',
    transition: `background-color .5s ease ${delay}s`,
  })
  return (
    <div ref={ref} className={cn('rounded-lg bg-navy p-5 text-surface sm:p-8', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-surface/15 pb-4">
        <p className="label-caps text-surface/50">The split, in one picture</p>
        <p className="text-sm text-surface/50">Model reads. Code decides.</p>
      </div>
      <div className="mx-auto mt-6 max-w-3xl">
        <div className="flex justify-center">
          <TreeNode label="YOUR NOTICE" on={on} delay={0} className="w-52" />
        </div>
        <div className="mx-auto h-4 w-px" style={line(0.1)} />
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {TREE_BRANCHES.map((branch) => (
            <div key={branch.label}>
              <div className="flex justify-center">
                <TreeNode label={branch.label} on={on} delay={branch.delay} className="w-full max-w-[200px]" />
              </div>
              <div className="mx-auto h-3 w-px" style={line(branch.delay + 0.1)} />
              <div className="relative grid grid-cols-2 gap-2 sm:gap-3">
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-[25%] left-[25%] h-px"
                  style={line(branch.delay + 0.2)}
                />
                {branch.leaves.map((leaf) => (
                  <div key={leaf.label} className="flex flex-col items-center">
                    <span aria-hidden="true" className="h-3 w-px" style={line(branch.delay + 0.2)} />
                    <TreeNode label={leaf.label} on={on} delay={leaf.delay} className="w-full" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-5 text-center text-xs leading-[1.5] text-surface/45">
        The deadline is never written by the model. It comes from the date rule and the calendar engine.
      </p>
    </div>
  )
}

const SWISH_TEXT = 'OPEN THE LETTER ✦ WE’LL HANDLE THE REST ✦ '
const SWISH_PATH = 'M -120 150 C 140 20, 380 20, 640 120 S 1040 230, 1280 130 S 1700 40, 1920 140'

/** Lavender ribbon with the promise running along a wavy path, as in the swishy clip. */
export function SwishyBand({ className, compact = false }: { className?: string; compact?: boolean }) {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden="true" className={cn('relative w-full overflow-hidden', className)} style={{ backgroundColor: ACCENT }}>
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="xMidYMid slice"
        className={compact ? 'block h-[120px] w-full sm:h-[150px]' : 'block h-[200px] w-full sm:h-[250px]'}
      >
        <defs>
          <path id="swish-path" d={SWISH_PATH} fill="none" />
        </defs>
        <path d={SWISH_PATH} fill="none" stroke={PAPER} strokeWidth="92" strokeLinecap="round" />
        <text
          fill="#1a1a1a"
          dy="19"
          style={{ fontFamily: "'Newsreader', Georgia, 'Times New Roman', serif", fontWeight: 600, fontSize: 58, letterSpacing: '-0.02em' }}
        >
          <textPath href="#swish-path" startOffset="0">
            {SWISH_TEXT.repeat(5)}
            {!reduce && (
              <animate
                attributeName="startOffset"
                values="0;64;0"
                keyTimes="0;0.5;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
                dur="9s"
                repeatCount="indefinite"
              />
            )}
          </textPath>
        </text>
      </svg>
    </div>
  )
}
