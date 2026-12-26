import {
  ArrowRight,
  Calendar,
  Car,
  Check,
  CheckSquare,
  ChevronDown,
  FileSearch,
  FileText,
  Landmark,
  Lock,
  Pencil,
  Receipt,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'

import { ButtonLink } from '../components/Button'
import { Logo } from '../components/Logo'
import { Reveal } from '../components/Reveal'
import { Link } from '../lib/router'

const NOTICE_CARDS: Array<{ sampleId: string; icon: LucideIcon; name: string; short: string; window: string }> = [
  {
    sampleId: 'itr',
    icon: Receipt,
    name: 'Income tax intimation u/s 143(1)',
    short: 'Automated processing of your return. Not a scrutiny notice.',
    window: '30 days · respond online',
  },
  {
    sampleId: 'gst',
    icon: FileText,
    name: 'GST notice ASMT-10',
    short: 'Scrutiny of your GST returns for a mismatch. Not a final demand yet.',
    window: '30 days · reply in ASMT-11',
  },
  {
    sampleId: 'challan',
    icon: Car,
    name: 'Traffic e-Challan',
    short: 'An alleged traffic offence with a fine or a court hearing date.',
    window: 'Date on the challan / hearing',
  },
  {
    sampleId: 'sarfaesi',
    icon: Landmark,
    name: 'Bank demand notice u/s 13(2)',
    short: 'Your secured loan is NPA and the bank demands payment within 60 days.',
    window: '60 days · pay or represent',
  },
  {
    sampleId: 'rti',
    icon: FileSearch,
    name: 'RTI First Appeal',
    short: 'An RTI reply was incomplete, refused or late. The next step is an appeal.',
    window: '30 days · first appeal',
  },
]

const TOOLS: Array<{ tool: string; icon: LucideIcon; title: string; body: string }> = [
  {
    tool: 'read_notice',
    icon: FileText,
    title: 'Read the letter.',
    body: 'Pulls out the authority, reference number, dates, amount and what the notice asks for. Photos work too.',
  },
  {
    tool: 'match_playbook',
    icon: Search,
    title: 'Match the playbook.',
    body: 'Chooses from five verified notice types. Unknown notices get a safe general plan and a clear warning.',
  },
  {
    tool: 'lookup_rules',
    icon: Scale,
    title: 'Look up the rules.',
    body: 'Brings the law section, the reply window, the checklist, the options and the official portal.',
  },
  {
    tool: 'calculate_deadlines',
    icon: Calendar,
    title: 'Do the date math.',
    body: 'Counts the 30- or 60-day window from the right date, honours an earlier date on the notice, and flags estimates.',
  },
  {
    tool: 'build_plan',
    icon: CheckSquare,
    title: 'Build the plan.',
    body: 'Turns the playbook into ordered tasks with dates, plus the documents to keep ready.',
  },
  {
    tool: 'draft_reply',
    icon: Pencil,
    title: 'Draft the reply.',
    body: 'Writes a formal letter from the notice facts only. Unknown details stay as [placeholders], never invented.',
  },
  {
    tool: 'quality_check',
    icon: ShieldCheck,
    title: 'Check its own work.',
    body: 'Confirms the deadline, counts remaining placeholders and flags missing details before showing the result.',
  },
]

const TRUST: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Calendar,
    title: 'Dates decided by code',
    body: 'The model never counts days. A deterministic engine computes deadlines from your dates and flags estimates.',
  },
  {
    icon: Scale,
    title: 'Grounded in sources',
    body: 'Every rule carries an official link. Every letter carries a “verify this” note and a not-legal-advice line.',
  },
  {
    icon: Lock,
    title: 'Private by default',
    body: 'Cases stay in this browser’s local storage. Only the notice you submit is sent for the one analysis call.',
  },
  {
    icon: Sparkles,
    title: 'Works without AI too',
    body: 'No key or a failed call? The built-in classifier, template drafter and date engine still produce a complete, labelled result.',
  },
]

const VERSUS: Array<{ title: string; chat: string; kaghaz: string }> = [
  {
    title: 'The date',
    chat: 'It counts the days in its head. It can be a day off, and you would never know.',
    kaghaz: 'Code counts from the date on your notice. The 30 and 60-day rules are covered by tests.',
  },
  {
    title: 'The proof',
    chat: 'A paragraph you have to trust.',
    kaghaz: 'Seven named steps, the rule behind each deadline and the official link for each claim.',
  },
  {
    title: 'Tomorrow',
    chat: 'The tab closes and the letter is gone.',
    kaghaz: 'A saved case: dates, ticked tasks, your draft, and reminders in your own calendar.',
  },
  {
    title: 'Your details',
    chat: 'Your PAN, address and demand go into a chat history on someone else\u2019s server.',
    kaghaz: 'The case stays in this browser. Only the notice text goes out, for one reading.',
  },
  {
    title: 'When the AI is down',
    chat: 'You wait \u2014 or you get a confident, made-up date.',
    kaghaz: 'Built-in rules still give you the deadline, the plan and the reply.',
  },
]

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Is this legal advice?',
    a: 'No. Kaghaz gives general information and drafts you can edit. For a court matter, a large demand or your home, get a qualified professional to review before you act.',
  },
  {
    q: 'Where does my notice go?',
    a: 'Cases are saved in this browser only. When you press Analyze, the notice text is sent to the serverless Worker and, when configured, to the AI model for reading and drafting. It is not stored on the server.',
  },
  {
    q: 'What if Kaghaz does not recognise my notice?',
    a: 'You still get a safe general plan, the dates and facts it could read, a clarification template and a clear note to verify with the issuing authority or a professional.',
  },
  {
    q: 'Does it send the reply for me?',
    a: 'No. It prepares the plan, the letter and calendar reminders; you submit on the official portal linked in the case. Kaghaz never pretends to file anything.',
  },
  {
    q: 'Is it free?',
    a: 'Yes. No signup and no payment. Paste a notice, upload a photo of one, or try the synthetic samples.',
  },
]

function HeroPreview() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[520px]">
      <div className="absolute -top-8 -right-4 hidden size-28 rounded-full border border-brand/20 sm:block" />
      <div className="absolute -bottom-10 -left-6 hidden size-16 rounded-full bg-brand-soft/70 sm:block" />

      <div className="rotate-[-1.5deg] rounded-lg border border-line bg-surface p-5 shadow-window sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">Income Tax Department</p>
            <p className="text-[11px] text-muted">Centralised Processing Centre, Bengaluru</p>
          </div>
          <span className="rounded-xs bg-subtle px-2 py-1 text-[10px] font-semibold tracking-[0.08em] text-muted uppercase">Sample</span>
        </div>
        <p className="mt-5 font-display text-xl leading-7 font-semibold text-ink">Intimation under section 143(1)</p>
        <div className="mt-3 grid gap-1.5 text-xs leading-5 text-body">
          <p>Assessment Year: 2025–26</p>
          <p>Date of Intimation: 18/12/2026</p>
          <p className="inline-flex w-fit rounded-xs bg-brand-soft px-1.5 py-0.5 font-semibold text-brand-press">Demand raised: ₹18,450</p>
          <p>You are requested to respond within 30 days from the date of receipt of this intimation.</p>
        </div>
        <div className="mt-5 h-1 w-24 rounded-full bg-line" />
        <div className="mt-2 h-1 w-36 rounded-full bg-line-soft" />
      </div>

      <div className="relative z-10 -mt-8 ml-auto w-[90%] rotate-[1.5deg] rounded-lg border border-line bg-surface p-5 shadow-pop sm:-mt-10 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-brand uppercase">Kaghaz read it</p>
            <p className="mt-1 font-display text-[30px] leading-none font-semibold tracking-[-0.02em] text-ink">22 days left</p>
            <p className="mt-1.5 text-xs text-muted">Respond by 17 Jan 2027</p>
          </div>
          <span className="grid size-12 shrink-0 rotate-[8deg] place-items-center rounded-full border-2 border-brand/60 text-center text-[7px] leading-[9px] font-bold tracking-[0.08em] text-brand uppercase">
            Case
            <br />
            file
          </span>
        </div>
        <ul className="mt-4 grid gap-2">
          {['Compare the demand with your ITR', 'Download 26AS, AIS and Form 16', 'Submit the response online'].map((t) => (
            <li key={t} className="flex items-center gap-2 text-xs leading-5 text-body">
              <span className="grid size-4 shrink-0 place-items-center rounded-[3px] bg-brand text-surface">
                <Check className="size-3" />
              </span>
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3 text-[11px] font-medium">
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-brand-press">Draft reply ready</span>
          <span className="rounded-full bg-subtle px-2.5 py-1 text-muted">3 official sources</span>
        </div>
      </div>
    </div>
  )
}

function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-sm" aria-label="Kaghaz home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <a href="#problem" className="hidden rounded-sm px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink md:inline-block">
            Problem
          </a>
          <a href="#how" className="hidden rounded-sm px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink md:inline-block">
            How it works
          </a>
          <a href="#reads" className="hidden rounded-sm px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink lg:inline-block">
            What it reads
          </a>
          <a href="#trust" className="hidden rounded-sm px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink lg:inline-block">
            Trust
          </a>
          <ButtonLink href="/app" size="sm" iconRight={<ArrowRight className="size-3.5" />}>
            Open a notice
          </ButtonLink>
        </nav>
      </div>
    </header>
  )
}

export function Landing() {
  return (
    <div className="min-h-dvh bg-canvas">
      <Nav />

      <main id="main" tabIndex={-1} className="outline-none">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div aria-hidden className="paper-dots absolute inset-0 opacity-60" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs font-semibold text-body shadow-card">
                <Sparkles aria-hidden className="size-3.5 text-brand" />
                AI agent for Indian paperwork
              </p>
              <h1 className="mt-5 font-display text-[44px] leading-[1.02] font-semibold tracking-[-0.035em] text-ink text-balance sm:text-[60px] lg:text-[68px]">
                Open the letter.
                <span className="mt-1 block text-brand italic">We’ll handle the rest.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-body text-pretty sm:text-lg sm:leading-8">
                Kaghaz reads your income tax, GST, traffic, bank or RTI notice, checks the rules, calculates every deadline, and hands you a plan and a ready reply — before the window closes.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <ButtonLink href="/app" size="lg" iconRight={<ArrowRight className="size-4" />}>
                  Analyze a notice
                </ButtonLink>
                <ButtonLink href="/app?sample=itr" size="lg" variant="outline">
                  Try a sample notice
                </ButtonLink>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-muted">
                {['No signup', 'Deadlines computed in code', 'Official sources shown'].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check aria-hidden className="size-3.5 text-free" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <Reveal delay={0.1} y={24}>
              <HeroPreview />
              <p className="mt-6 text-center text-[11px] text-muted">Illustration: a sample 143(1) intimation turned into a deadline, a plan and a reply draft.</p>
            </Reveal>
          </div>
        </section>

        {/* Reads ribbon */}
        <div className="border-b border-line bg-surface/60">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 text-xs sm:px-6">
            <span className="font-semibold tracking-[0.1em] text-muted uppercase">Reads today</span>
            {NOTICE_CARDS.map((card) => (
              <a key={card.sampleId} href={`/app?sample=${card.sampleId}`} className="flex items-center gap-1.5 font-medium text-body underline decoration-line underline-offset-4 transition-colors hover:text-brand">
                {card.name.replace(' u/s 143(1)', ' 143(1)').replace(' u/s 13(2)', ' 13(2)')}
              </a>
            ))}
          </div>
        </div>

        {/* Problem */}
        <section id="problem" className="scroll-mt-20 border-b border-line py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">The overlooked problem</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">
                An ignored notice does not disappear.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-body sm:text-lg">
                People in India get official letters written for officers, not for them. The deadline is real even when the letter is confusing. Nobody sits with you to read it calmly.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                { big: '30 days', tag: 'Tax and GST reply windows', body: 'A 143(1) intimation or a GST ASMT-10 can close in 30 days. Miss it and a demand becomes harder and costlier to reverse.' },
                { big: '60 days', tag: 'Before a bank can act', body: 'A bank can act on a SARFAESI demand notice after 60 days. Most people read the letter only when possession is threatened.' },
                { big: 'Jargon', tag: 'Why letters get ignored', body: 'Sections, amounts buried in paragraphs and one line about the reply window. Fear turns the letter into a drawer.' },
              ].map((item, i) => (
                <Reveal key={item.big} delay={i * 0.08}>
                  <article className="h-full rounded-lg border border-line bg-surface p-6 shadow-card">
                    <p className="font-display text-[36px] leading-none font-semibold tracking-[-0.02em] text-brand">{item.big}</p>
                    <p className="mt-2 text-xs font-semibold tracking-[0.1em] text-muted uppercase">{item.tag}</p>
                    <p className="mt-3 text-sm leading-6 text-body">{item.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.1}>
              <figure className="mt-10 rounded-lg bg-ink px-6 py-9 text-surface sm:px-12 sm:py-12">
                <blockquote className="max-w-4xl font-display text-[26px] leading-[1.2] font-medium tracking-[-0.02em] text-balance sm:text-[38px]">
                  “I’ll deal with it later” is the most expensive sentence in Indian paperwork.
                </blockquote>
                <figcaption className="mt-4 text-sm text-surface/60">The problem, in one line.</figcaption>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 border-b border-line bg-paper py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">How the agent works</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">Seven tools. One calm answer.</h2>
              <p className="mt-4 text-base leading-7 text-body">
                The language model reads and writes. Code owns the rules, the dates and the checks. That split is why you can trust the deadline on the screen.
              </p>
              <div className="mt-6 rounded-lg border border-brand/25 bg-brand-tint p-5">
                <p className="font-display text-xl leading-7 font-semibold text-ink">The model never does date math.</p>
                <p className="mt-2 text-sm leading-6 text-body">
                  30 days from receipt means exactly that — counted by a deterministic engine, calendar-correct, and shown as an estimate when the notice has no usable date.
                </p>
              </div>
              <a href="#reads" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-hover">
                See the five playbooks <ArrowRight aria-hidden className="size-4" />
              </a>
            </div>

            <ol className="grid">
              {TOOLS.map((tool, i) => {
                const Icon = tool.icon
                return (
                  <Reveal key={tool.tool} delay={i * 0.04} as="li">
                    <div className="flex gap-4 border-b border-line py-5 sm:gap-6">
                      <span aria-hidden className="w-9 shrink-0 pt-1 font-display text-lg leading-6 font-semibold text-brand">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-sm bg-surface text-ink ring-1 ring-line">
                            <Icon className="size-3.5" />
                          </span>
                          <code className="rounded-xs bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-line-soft">{tool.tool}</code>
                        </div>
                        <h3 className="mt-2 font-display text-[22px] leading-7 font-semibold tracking-[-0.01em] text-ink">{tool.title}</h3>
                        <p className="mt-1 text-sm leading-6 text-body">{tool.body}</p>
                      </div>
                    </div>
                  </Reveal>
                )
              })}
            </ol>
          </div>
        </section>

        {/* What it reads */}
        <section id="reads" className="scroll-mt-20 border-b border-line py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">What it reads today</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">Five notices, handled properly.</h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-body">
                Each playbook carries the law, the clock, the options, the documents, a reply template and official links. Tap any card to run a synthetic sample notice.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {NOTICE_CARDS.map((card, i) => {
                const Icon = card.icon
                return (
                  <Reveal key={card.sampleId} delay={i * 0.06}>
                    <Link
                      href={`/app?sample=${card.sampleId}`}
                      className="group flex h-full flex-col rounded-lg border border-line bg-surface p-5 shadow-card transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-soft"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span aria-hidden className="grid size-10 place-items-center rounded-md bg-brand-soft text-brand">
                          <Icon className="size-[18px]" />
                        </span>
                        <span className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-muted">{card.window}</span>
                      </div>
                      <h3 className="mt-4 font-display text-[22px] leading-7 font-semibold tracking-[-0.01em] text-ink group-hover:text-brand">{card.name}</h3>
                      <p className="mt-1.5 flex-1 text-sm leading-6 text-body">{card.short}</p>
                      <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                        Try the sample
                        <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </p>
                    </Link>
                  </Reveal>
                )
              })}

              <Reveal delay={0.3}>
                <div className="flex h-full flex-col rounded-lg bg-ink p-5 text-surface">
                  <span aria-hidden className="grid size-10 place-items-center rounded-md bg-surface/10 text-brand-soft">
                    <Sparkles className="size-[18px]" />
                  </span>
                  <h3 className="mt-4 font-display text-[22px] leading-7 font-semibold tracking-[-0.01em]">Got something else?</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-6 text-surface/70">
                    Kaghaz still extracts the dates, amount and authority, gives a safe general plan and says plainly when a professional should look first.
                  </p>
                  <Link href="/app" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-soft hover:text-surface">
                    Try your own notice <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Trust */}
        <section id="trust" className="scroll-mt-20 border-b border-line bg-paper py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">Built to be trusted</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">Careful by design.</h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-body">
                An agent that touches tax, bank and legal notices has to know its limits. Kaghaz shows its steps, cites its sources and never invents a number.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TRUST.map((item, i) => {
                const Icon = item.icon
                return (
                  <Reveal key={item.title} delay={i * 0.06}>
                    <article className="h-full rounded-lg border border-line bg-surface p-5 shadow-card">
                      <span aria-hidden className="grid size-9 place-items-center rounded-md bg-subtle text-ink">
                        <Icon className="size-4" />
                      </span>
                      <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-6 text-body">{item.body}</p>
                    </article>
                  </Reveal>
                )
              })}
            </div>

            <p className="mt-6 flex items-start gap-2 rounded-sm border border-line bg-surface/70 px-4 py-3 text-xs leading-5 text-muted">
              <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
              Kaghaz gives general information and document help, not legal, tax or financial advice. Rules and portals change — check the linked official source and consult a qualified professional for anything complex or high-value.
            </p>
          </div>
        </section>

        {/* Why not a chatbot */}
        <section id="why" className="scroll-mt-20 border-b border-line py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-3xl">
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">The fair question</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">
                Why not just ask a chatbot?
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-body sm:text-lg">
                A good chatbot reads a notice well. It is a fine reader and a poor desk. A notice is not a question — it is a date you must not miss, a reply in a set form, and a paper trail you may need later.
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-lg border border-line bg-surface shadow-card">
              <div className="hidden grid-cols-[0.7fr_1fr_1fr] gap-4 border-b border-line bg-canvas px-5 py-3 text-[11px] font-semibold tracking-[0.1em] text-muted uppercase sm:grid">
                <span>What you need</span>
                <span>A chat window</span>
                <span className="text-brand">Kaghaz</span>
              </div>
              <ul className="divide-y divide-line-soft">
                {VERSUS.map((row) => (
                  <li key={row.title} className="grid gap-2 px-5 py-4 sm:grid-cols-[0.7fr_1fr_1fr] sm:gap-4">
                    <p className="text-sm font-semibold text-ink">{row.title}</p>
                    <p className="flex gap-2 text-sm leading-6 text-muted">
                      <span aria-hidden className="mt-0.5 shrink-0 text-faint">
                        —
                      </span>
                      {row.chat}
                    </p>
                    <p className="flex gap-2 text-sm leading-6 text-body">
                      <Check aria-hidden className="mt-0.5 size-3.5 shrink-0 text-free" />
                      {row.kaghaz}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <p className="rounded-sm border border-brand/25 bg-brand-tint px-5 py-4 font-display text-xl leading-7 font-semibold text-ink">
                A chatbot answers a question. Kaghaz owns a deadline.
              </p>
              <p className="rounded-sm border border-line bg-surface/70 px-5 py-4 text-sm leading-6 text-body">
                Use both. Ask a chatbot to explain the law. Keep Kaghaz to make sure the reply goes out on time, in the right form, with a record that it did. We are not claiming a chatbot cannot read a letter. We are saying a letter needs dates, proof and a reminder — that is a product, not a prompt.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-b border-line py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="text-2xs font-semibold tracking-[0.18em] text-brand uppercase">FAQ</p>
              <h2 className="mt-2 font-display text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] text-ink text-balance sm:text-5xl">Questions, answered plainly.</h2>
              <p className="mt-4 text-base leading-7 text-body">No fine print hidden behind a signup.</p>
            </div>
            <div className="divide-y divide-line border-t border-line">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink">
                    {item.q}
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-body">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal>
              <div className="grid items-center gap-7 rounded-lg bg-ink px-6 py-10 text-surface sm:px-12 sm:py-14 md:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-2xs font-semibold tracking-[0.18em] text-brand-soft uppercase">Start with the letter you have</p>
                  <h2 className="mt-2 font-display text-[32px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[46px]">Open the letter. We’ll handle the rest.</h2>
                  <p className="mt-3 max-w-lg text-sm leading-6 text-surface/70">Paste the text or try a sample. The deadline, the plan and the draft are ready in under a minute.</p>
                </div>
                <div className="flex flex-col items-start gap-2">
                  <ButtonLink href="/app" size="lg" variant="soft" iconRight={<ArrowRight className="size-4" />}>
                    Analyze a notice
                  </ButtonLink>
                  <p className="text-xs text-surface/60">Free · No signup · Not legal advice</p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-xs">
              <Logo />
              <p className="mt-3 text-sm leading-6 text-muted">An AI agent that turns official notices into a plan, a deadline and a reply.</p>
            </div>
            <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-body" aria-label="Footer">
              <a href="#problem" className="hover:text-brand">
                Problem
              </a>
              <a href="#how" className="hover:text-brand">
                How it works
              </a>
              <a href="#reads" className="hover:text-brand">
                What it reads
              </a>
              <a href="#trust" className="hover:text-brand">
                Trust
              </a>
              <a href="#why" className="hover:text-brand">
                Why not a chatbot
              </a>
              <Link href="/app" className="hover:text-brand">
                Open app
              </Link>
            </nav>
          </div>
          <p className="mt-8 max-w-4xl border-t border-line pt-5 text-xs leading-5 text-muted">
            Kaghaz gives general information and document help, not legal, tax or financial advice. Rules and portals change. Check the linked official source and consult a qualified professional for anything complex or high-value before you act. Cases are saved in this browser only.
          </p>
          <p className="mt-3 text-xs text-muted">Built for AI Agent Hackathon 2026.</p>
        </div>
      </footer>
    </div>
  )
}
