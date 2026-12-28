import { ArrowRight, ChevronDown } from 'lucide-react'

import { AsciiHeadline } from '../components/AsciiHeadline'
import { ButtonLink } from '../components/Button'
import { CountdownRing, GlyphRipple, MarqueeStrip, StepTimeline, SwishyBand, SystemTree, ThemeWash, WordWheel } from '../components/Kinetic'
import { Logo } from '../components/Logo'
import { NavPill } from '../components/NavPill'
import { Reveal } from '../components/Reveal'
import { Link } from '../lib/router'

const NAV_LINKS = [
  { label: 'How it works', href: '#how' },
  { label: 'Notices', href: '#reads' },
  { label: 'Trust', href: '#trust' },
  { label: 'Why not a chatbot', href: '#why' },
]

const NOTICES: Array<{ sampleId: string; name: string; short: string; window: string }> = [
  { sampleId: 'itr', name: 'Income tax intimation u/s 143(1)', short: 'Automated processing of your return. Not a scrutiny notice.', window: '30 days · respond online' },
  { sampleId: 'gst', name: 'GST notice ASMT-10', short: 'Scrutiny of your GST returns for a mismatch. Not a final demand yet.', window: '30 days · reply in ASMT-11' },
  { sampleId: 'challan', name: 'Traffic e-Challan', short: 'An alleged traffic offence with a fine or a court hearing date.', window: 'Date on the challan / hearing' },
  { sampleId: 'sarfaesi', name: 'Bank demand notice u/s 13(2)', short: 'Your secured loan is NPA and the bank demands payment within 60 days.', window: '60 days · pay or represent' },
  { sampleId: 'rti', name: 'RTI First Appeal', short: 'An RTI reply was incomplete, refused or late. The next step is an appeal.', window: '30 days · first appeal' },
]

const TOOLS: Array<{ tool: string; title: string; body: string }> = [
  { tool: 'read_notice', title: 'Read the letter.', body: 'Pulls out the authority, reference number, dates, amount and what the notice asks for. Photos work too.' },
  { tool: 'match_playbook', title: 'Match the playbook.', body: 'Chooses from five verified notice types. Unknown notices get a safe general plan and a clear warning.' },
  { tool: 'lookup_rules', title: 'Look up the rules.', body: 'Brings the law section, the reply window, the checklist, the options and the official portal.' },
  { tool: 'calculate_deadlines', title: 'Do the date math.', body: 'Counts the 30- or 60-day window from the right date, honours an earlier date on the notice, and flags estimates.' },
  { tool: 'build_plan', title: 'Build the plan.', body: 'Turns the playbook into ordered tasks with dates, plus the documents to keep ready.' },
  { tool: 'draft_reply', title: 'Draft the reply.', body: 'Writes a formal letter from the notice facts only. Unknown details stay as [placeholders], never invented.' },
  { tool: 'quality_check', title: 'Check its own work.', body: 'Confirms the deadline, counts remaining placeholders and flags missing details before showing the result.' },
]

const TRUST: Array<{ title: string; body: string }> = [
  { title: 'Dates decided by code', body: 'The model never counts days. A deterministic engine computes deadlines from your dates and flags estimates.' },
  { title: 'Grounded in sources', body: 'Every rule carries an official link. Every letter carries a “verify this” note and a not-legal-advice line.' },
  { title: 'Private by default', body: 'Cases stay in this browser’s local storage. Only the notice you submit is sent for the one analysis call.' },
  { title: 'Works without AI too', body: 'No key or a failed call? The built-in classifier, template drafter and date engine still produce a complete, labelled result.' },
]

const VERSUS: Array<{ title: string; chat: string; kaghaz: string }> = [
  { title: 'The date', chat: 'It counts the days in its head. It can be a day off, and you would never know.', kaghaz: 'Code counts from the date on your notice. The 30 and 60-day rules are covered by tests.' },
  { title: 'The proof', chat: 'A paragraph you have to trust.', kaghaz: 'Seven named steps, the rule behind each deadline and the official link for each claim.' },
  { title: 'Tomorrow', chat: 'The tab closes and the letter is gone.', kaghaz: 'A saved case: dates, ticked tasks, your draft, and reminders in your own calendar.' },
  { title: 'Your details', chat: 'Your PAN, address and demand go into a chat history on someone else’s server.', kaghaz: 'The case stays in this browser. Only the notice text goes out, for one reading.' },
  { title: 'When the AI is down', chat: 'You wait — or you get a confident, made-up date.', kaghaz: 'Built-in rules still give you the deadline, the plan and the reply.' },
]

const FAQ: Array<{ q: string; a: string }> = [
  { q: 'Is this legal advice?', a: 'No. Kaghaz gives general information and drafts you can edit. For a court matter, a large demand or your home, get a qualified professional to review before you act.' },
  { q: 'Where does my notice go?', a: 'Cases are saved in this browser only. When you press Analyze, the notice text is sent to the serverless Worker and, when configured, to the AI model for reading and drafting. It is not stored on the server.' },
  { q: 'What if Kaghaz does not recognise my notice?', a: 'You still get a safe general plan, the dates and facts it could read, a clarification template and a clear note to verify with the issuing authority or a professional.' },
  { q: 'Does it send the reply for me?', a: 'No. It prepares the plan, the letter and calendar reminders; you submit on the official portal linked in the case. Kaghaz never pretends to file anything.' },
  { q: 'Is it free?', a: 'Yes. No signup and no payment. Paste a notice, upload a photo of one, or try the synthetic samples.' },
]

const BAR_WIDTHS = [1.2, 1.2, 2.8, 1.1, 1.3, 1.1, 3.4, 1.2, 1.1, 1.8, 1.1, 2.4, 1.2]

function barColor(i: number): string {
  if (i % 13 === 6) return '#9A86FF'
  return '#1A1A1A'
}

/** The filing-system motif: a calm band of barcode rules, contained to the page measure. */
function LineField() {
  const cols = Array.from({ length: 76 }, (_, i) => i)
  const xAt = (i: number) => i * 16 + ((i * 5) % 3)
  const wAt = (i: number) => BAR_WIDTHS[(i * 5 + 1) % BAR_WIDTHS.length]
  const topH = (i: number) => 84 + ((i * 7 + 2) % 21)
  const botH = (i: number) => 24 + ((i * 5 + 1) % 11)
  return (
    <div aria-hidden className="mx-auto w-full max-w-[1328px] overflow-hidden px-4 sm:px-6">
      <svg viewBox="0 0 1200 152" preserveAspectRatio="none" className="block h-[84px] w-full sm:h-[124px] lg:h-[150px]">
        <rect x="0" y="110" width="1200" height="1" fill="#D8D0C5" />
        {cols.map((i) => {
          const x = xAt(i)
          return (
            <g key={i} className={i % 2 ? 'hidden sm:block' : undefined}>
              <rect x={x} y={108 - topH(i)} width={wAt(i)} height={topH(i)} fill={barColor(i)} />
              <rect x={x + 1.5} y={116} width={wAt(i)} height={botH(i)} fill={barColor(i + 3)} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Landing() {
  return (
    <div className="min-h-dvh bg-canvas">
      <NavPill links={NAV_LINKS} cta={{ label: 'Open a notice', href: '/app' }} sticky={false} />

      <main id="main" tabIndex={-1} className="outline-none">
        {/* Cover: announcement, statement, line field */}
        <section className="pt-8 pb-0 sm:pt-12">
          <p className="px-4 text-center text-xs text-muted sm:text-[13px]">
            Built for AI Agent Hackathon 2026 <span className="mx-1.5 text-line">·</span> Free, no signup{' '}
            <span className="mx-1.5 text-line">·</span> Not legal advice
          </p>
          <div className="mx-auto max-w-5xl px-4 pt-10 text-center sm:pt-14">
            <h1 className="sr-only">Open the letter. We’ll handle the rest.</h1>
            <AsciiHeadline
              lines={['OPEN THE LETTER.', 'WE’LL HANDLE THE REST.']}
              narrowLines={['OPEN THE LETTER.', 'WE’LL HANDLE', 'THE REST.']}
              className="rounded-[10px]"
            />
            <p className="mx-auto mt-6 max-w-[560px] text-base leading-[1.5] text-muted text-pretty sm:mt-7">
              Kaghaz reads your income tax, GST, traffic, bank or RTI notice, checks the rules, calculates every deadline, and hands you a plan and a ready reply — before the window closes.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:mt-8">
              <ButtonLink href="/app" size="md">
                Analyze a notice
              </ButtonLink>
              <Link href="/app?sample=itr" className="inline-flex items-center gap-1.5 text-base text-ink underline decoration-line underline-offset-4 transition-colors hover:decoration-ink">
                Try a sample notice <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
          <div className="mt-10 sm:mt-12">
            <LineField />
          </div>
          <div className="mt-10 sm:mt-12">
            <MarqueeStrip />
          </div>
        </section>

        {/* Dark chapter: the seven tools, on a cream sheet */}
        <section id="how" className="relative scroll-mt-24 overflow-hidden bg-navy py-16 text-surface sm:py-24">
          <GlyphRipple className="pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_78%)]" />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <p className="label-caps text-surface/50">How the agent works</p>
                <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-surface text-balance sm:text-[58px] lg:text-[68px]">
                  Seven tools. One calm answer.
                </h2>
                <p className="mt-5 max-w-md text-base leading-[1.5] text-surface/65">
                  The language model reads and writes. Code owns the rules, the dates and the checks. That split is why you can trust the deadline on the screen.
                </p>
                <div className="mt-7 flex gap-4 border-l-2 border-accent pl-4">
                  <p className="text-base leading-[1.45] text-surface">
                    <span className="block text-[20px] leading-[1.25] tracking-[-0.01em] text-surface">The model never does date math.</span>
                    <span className="mt-1 block text-sm text-surface/60">
                      30 days from receipt means exactly that — counted by a deterministic engine, calendar-correct, and shown as an estimate when the notice has no usable date.
                    </span>
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface p-5 text-ink sm:p-8">
                <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
                  <p className="label-caps text-muted">The run, in order</p>
                  <p className="text-sm text-muted">7 steps</p>
                </div>
                <StepTimeline count={TOOLS.length} />
                <ol className="grid">
                  {TOOLS.map((tool, i) => (
                    <Reveal key={tool.tool} as="li" delay={i * 0.03} className="border-b border-line-soft last:border-b-0">
                      <div className="grid gap-x-5 gap-y-1 py-4 sm:grid-cols-[44px_1fr]">
                        <span className="label-caps pt-1.5 text-faint">{String(i + 1).padStart(2, '0')}</span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <h3 className="text-[20px] leading-[1.25] tracking-[-0.015em] text-ink">{tool.title}</h3>
                            <span className="text-[13px] text-muted">{tool.tool}</span>
                          </div>
                          <p className="mt-1 text-sm leading-[1.45] text-muted">{tool.body}</p>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* What it reads */}
        <section id="reads" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="label-caps text-muted">What it reads today</p>
              <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[58px]">
                Five notices, handled properly.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-[1.5] text-muted">
                Each playbook carries the law, the clock, the options, the documents, a reply template and official links. Tap any card to run a synthetic sample notice.
              </p>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {NOTICES.map((card, i) => (
                <Reveal key={card.sampleId} delay={i * 0.05}>
                  <Link href={`/app?sample=${card.sampleId}`} className="group flex h-full flex-col bg-surface p-6 transition-colors hover:bg-canvas sm:p-7">
                    <span className="label-caps text-faint">{card.window}</span>
                    <h3 className="mt-4 text-[24px] leading-[1.15] tracking-[-0.02em] text-ink">{card.name}</h3>
                    <p className="mt-3 flex-1 text-sm leading-[1.5] text-muted">{card.short}</p>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-sm text-ink">
                      Try the sample
                      <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </Reveal>
              ))}
              <Reveal delay={0.25}>
                <div className="flex h-full flex-col bg-navy p-6 text-surface sm:p-7">
                  <span className="label-caps text-accent">Something else</span>
                  <h3 className="mt-4 text-[24px] leading-[1.15] tracking-[-0.02em]">Got something else?</h3>
                  <p className="mt-3 flex-1 text-sm leading-[1.5] text-surface/65">
                    Kaghaz still extracts the dates, amount and authority, gives a safe general plan and says plainly when a professional should look first.
                  </p>
                  <Link href="/app" className="mt-6 inline-flex items-center gap-1.5 text-sm text-surface underline decoration-surface/40 underline-offset-4 hover:decoration-surface">
                    Try your own notice <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* The clock: countdown ring and word wheel */}
        <section id="clock" className="scroll-mt-24 pt-0 pb-16 sm:pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="label-caps text-muted">The clock is real</p>
              <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[58px]">
                A notice is a date you must not miss.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-[1.5] text-muted">
                Kaghaz turns the letter into plain outcomes — and counts the days in code, not in the model.
              </p>
            </div>

            <div className="mt-10 grid gap-4 lg:grid-cols-2">
              <Reveal>
                <div className="flex h-full flex-col items-center gap-7 rounded-lg bg-navy p-7 text-surface sm:flex-row sm:p-8">
                  <CountdownRing />
                  <div>
                    <p className="label-caps text-accent">Deadline engine</p>
                    <h3 className="mt-3 text-[28px] leading-[1.05] tracking-[-0.03em] text-surface text-balance sm:text-[34px]">
                      Thirty days from the date you received it.
                    </h3>
                    <p className="mt-3 text-sm leading-[1.55] text-surface/65">
                      Not from the date printed on top. Not by guessing. The date rule and the calendar engine count the window, honour an earlier date on the notice, and flag estimates.
                    </p>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={0.05}>
                <div className="flex h-full flex-col items-center gap-5 rounded-lg bg-navy p-7 text-surface sm:p-8">
                  <WordWheel />
                  <div>
                    <p className="label-caps text-accent">From the letter</p>
                    <h3 className="mt-3 text-[28px] leading-[1.05] tracking-[-0.03em] text-surface text-balance sm:text-[34px]">
                      Confusion in. Clarity out.
                    </h3>
                    <p className="mt-3 text-sm leading-[1.55] text-surface/65">
                      Every case returns the same set of things: the deadline, the plan, the reply and the reminders. Add them all to your calendar in one click.
                    </p>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <ThemeWash />

        {/* Dark chapter: cream cards row, the fair question */}
        <section id="why" className="scroll-mt-24 bg-navy py-16 text-surface sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="label-caps text-accent">The fair question</p>
              <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-surface text-balance sm:text-[58px]">
                Why not just ask a chatbot?
              </h2>
              <p className="mt-5 max-w-xl text-base leading-[1.5] text-surface/65">
                A good chatbot reads a notice well. It is a fine reader and a poor desk. A notice is not a question — it is a date you must not miss, a reply in a set form, and a paper trail you may need later.
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {VERSUS.map((row, i) => (
                <Reveal key={row.title} delay={i * 0.05}>
                  <article className="flex h-full flex-col rounded-lg bg-surface p-5 text-ink">
                    <h3 className="label-caps text-muted">{row.title}</h3>
                    <p className="mt-3 text-sm leading-[1.45] text-muted">{row.chat}</p>
                    <div className="mt-4 flex flex-1 gap-3 border-t border-line pt-4">
                      <span aria-hidden className="mt-1 w-[2px] shrink-0 self-stretch bg-accent" />
                      <p className="text-sm leading-[1.45] text-ink">{row.kaghaz}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>

            <div className="mt-12 grid gap-8 border-t border-surface/15 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
              <p className="text-[28px] leading-[1.05] tracking-[-0.03em] text-surface text-balance sm:text-[42px]">
                A chatbot answers a question. Kaghaz owns a deadline.
              </p>
              <p className="max-w-md text-sm leading-[1.6] text-surface/65">
                Use both. Ask a chatbot to explain the law. Keep Kaghaz to make sure the reply goes out on time, in the right form, with a record that it did. We are not claiming a chatbot cannot read a letter. We are saying a letter needs dates, proof and a reminder — that is a product, not a prompt.
              </p>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="scroll-mt-24 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="label-caps text-muted">Built to be trusted</p>
              <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[58px]">Careful by design.</h2>
              <p className="mt-5 max-w-xl text-base leading-[1.5] text-muted">
                An agent that touches tax, bank and legal notices has to know its limits. Kaghaz shows its steps, cites its sources and never invents a number.
              </p>
            </div>

            <div className="mt-10 sm:mt-12">
              <SystemTree />
            </div>

            <div className="mt-8 grid border-t border-line sm:grid-cols-2 lg:grid-cols-4">
              {TRUST.map((item, i) => (
                <Reveal key={item.title} delay={i * 0.05} className="border-b border-line py-6 sm:max-lg:pr-8 sm:max-lg:odd:border-r sm:max-lg:even:pl-8 sm:max-lg:even:pr-0 sm:max-lg:[&:nth-last-child(-n+2)]:border-b-0 lg:border-r lg:border-b-0 lg:border-line lg:pr-8 lg:pl-8 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0">
                  <article className="h-full">
                    <span className="label-caps text-faint">{String(i + 1).padStart(2, '0')}</span>
                    <h3 className="mt-3 text-[22px] leading-[1.2] tracking-[-0.015em] text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm leading-[1.5] text-muted">{item.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            <p className="mt-10 max-w-3xl border-l-2 border-line pl-4 text-[13px] leading-[1.5] text-muted">
              Kaghaz gives general information and document help, not legal, tax or financial advice. Rules and portals change — check the linked official source and consult a qualified professional for anything complex or high-value.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-line py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="label-caps text-muted">FAQ</p>
              <h2 className="mt-4 text-[38px] leading-[0.95] font-normal tracking-[-0.035em] text-ink text-balance sm:text-[46px]">Questions, answered plainly.</h2>
              <p className="mt-5 max-w-sm text-base leading-[1.5] text-muted">No fine print hidden behind a signup.</p>
            </div>
            <div className="border-t border-line">
              {FAQ.map((item) => (
                <details key={item.q} className="group border-b border-line py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[18px] leading-[1.3] tracking-[-0.01em] text-ink">
                    {item.q}
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 max-w-2xl text-sm leading-[1.6] text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <SwishyBand />

        {/* Closing chapter */}
        <section className="bg-navy py-16 sm:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Reveal>
              <div className="rounded-lg bg-surface px-6 py-10 text-center text-ink sm:px-12 sm:py-14">
                <p className="label-caps text-muted">Start with the letter you have</p>
                <h2 className="mx-auto mt-4 max-w-xl text-[34px] leading-[0.98] font-normal tracking-[-0.035em] text-balance sm:text-[56px]">
                  Open the letter. We’ll handle the rest.
                </h2>
                <p className="mx-auto mt-5 max-w-md text-sm leading-[1.55] text-muted">
                  Paste the text or try a sample. The deadline, the plan and the draft are ready in under a minute.
                </p>
                <div className="mt-8 flex justify-center">
                  <ButtonLink href="/app" size="md" iconRight={<ArrowRight className="size-4" />}>
                    Analyze a notice
                  </ButtonLink>
                </div>
                <p className="mt-4 text-xs text-muted">Free · No signup · Not legal advice</p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <Logo />
              <p className="mt-3 text-sm leading-[1.5] text-muted">An AI agent that turns official notices into a plan, a deadline and a reply.</p>
            </div>
            <nav className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-muted sm:flex sm:flex-wrap sm:gap-x-6" aria-label="Footer">
              <a href="#how" className="hover:text-ink">How it works</a>
              <a href="#reads" className="hover:text-ink">Notices</a>
              <a href="#trust" className="hover:text-ink">Trust</a>
              <a href="#why" className="hover:text-ink">Why not a chatbot</a>
              <Link href="/app" className="hover:text-ink">Open app</Link>
            </nav>
          </div>
          <p className="mt-10 max-w-4xl border-t border-line pt-6 text-xs leading-[1.55] text-muted">
            Kaghaz gives general information and document help, not legal, tax or financial advice. Rules and portals change. Check the linked official source and consult a qualified professional for anything complex or high-value before you act. Cases are saved in this browser only.
          </p>
          <p className="mt-3 text-xs text-muted">Built for AI Agent Hackathon 2026.</p>
        </div>
      </footer>
    </div>
  )
}
