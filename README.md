# Kaghaz

**Open the letter. We'll handle the rest.**

Kaghaz is an AI agent for official Indian paperwork. Paste an income tax, GST, traffic, bank recovery or RTI notice — or upload a photo of it. Kaghaz reads it, matches a verified playbook, calculates every deadline in code, lays out your options, builds a dated action plan and drafts the reply you can send.

Built for **AI Agent Hackathon 2026** by Cosmicraft Labs (Open Innovation track).

- **Live app:** https://kaghaz-vc5yf3.freebuff.site
- **Repository:** https://github.com/Swapneel-Sethi/kaghaz
- **Demo video:** https://www.youtube.com/watch?v=PLACEHOLDER (unlisted) — storyboard in `docs/DEMO_SCRIPT.md`

## Demo video

A 3-minute walkthrough of the terminal hero and one full notice-to-action run (income tax 143(1) sample), with chapter labels. Watch it here: https://www.youtube.com/watch?v=PLACEHOLDER

---

## The problem

People in India receive official notices written for officers, not for them. A 143(1) intimation or a GST ASMT-10 can close in 30 days. A bank can act on a SARFAESI demand notice after 60 days. An RTI reply quietly mentions a 30-day appeal window.

Existing tools do not solve this:

- **Search engines** return generic articles and no deadline math.
- **Government portals** explain where to click, not what the letter means or what to do first.
- **A CA or lawyer** costs more than the notice is worth for many small demands.
- **Chatbots** will happily invent a date, a section or an amount.

So the letter goes into a drawer until the penalty arrives.

## Why not just ask a chatbot?

A good chatbot reads a notice well. It is a fine reader and a poor desk. A notice is not a question — it is a date you cannot miss, a reply in a set form, and a record you may need later.

| What you need | A chat window | Kaghaz |
|---|---|---|
| The date | Counts days in its head; can be a day off with no warning | A deterministic engine counts from the date on the notice, covered by tests |
| The proof | A paragraph you have to trust | Seven named steps, the rule behind each deadline, an official link per claim |
| Tomorrow | The tab closes and the letter is gone | A saved case: dates, ticked tasks, draft, calendar reminders |
| Privacy | PAN, address and demand go into a chat history on someone else's server | The case stays in the browser; only the notice text goes out, for one reading |
| When the AI is down | You wait, or you get a confident, made-up date | Built-in rules still produce the deadline, plan and reply |

**A chatbot answers a question. Kaghaz owns a deadline.** Use both: ask a chatbot to explain the law, keep Kaghaz to make sure the reply goes out on time, in the right form, with a record that it did.

This is also why the provider is a detail: the app moved from Gemini to xKiro in one commit. The model is a commodity; the workflow, the date engine and the case file are the product.

## What Kaghaz does

1. **Reads** the notice (text or photo) into structured facts: authority, reference number, dates, amount, what it asks for.
2. **Matches** one of five verified playbooks, or falls back to a safe general plan with a clear warning.
3. **Checks the rules**: law section, reply window, options, documents, official links.
4. **Calculates deadlines** with a deterministic date engine — never with the model.
5. **Builds** an ordered, dated action plan and a documents checklist.
6. **Drafts** a formal reply or representation. Unknown details stay as `[placeholders]`, never invented.
7. **Checks its own output**, saves the case in your browser, and answers follow-up questions grounded in the notice and playbook.

Every legal or process claim links to an official source, and every case carries a “verify this — not legal advice” note.

### Playbooks

| Notice | Law | Clock | Reply |
|---|---|---|---|
| Income Tax intimation u/s 143(1) | Income-tax Act, 1961 | 30 days from receipt | Online response on the e-filing portal |
| GST notice ASMT-10 (scrutiny) | Section 61, CGST Act, 2017 | 30 days from service | FORM GST ASMT-11 |
| Traffic e-Challan | Motor Vehicles Act, 1988 | Hearing date on the challan (14-day working target if none) | Pay on Parivahan or contest in court |
| Bank demand notice u/s 13(2) | SARFAESI Act, 2002 | 60 days from the notice | Pay, or representation u/s 13(3A) / settlement / restructuring |
| RTI reply → First Appeal | Section 19(1), RTI Act, 2005 | 30 days from the reply | First Appeal to the First Appellate Authority |
| Anything else | — | Date on the notice | Safe general plan + clarification template + warning |

The five sample notices in the app are **synthetic** and clearly marked as samples (fake names, PAN, GSTIN, account numbers and amounts).

## How the agent works

```mermaid
flowchart LR
  B[Browser: React + Vite + Tailwind] -->|POST /api/analyze · NDJSON| W[Cloudflare Worker: Hono]
  W --> T1[1 read_notice]
  T1 --> T2[2 match_playbook]
  T2 --> T3[3 lookup_rules]
  T3 --> T4[4 calculate_deadlines]
  T4 --> T5[5 build_plan]
  T5 --> T6[6 draft_reply]
  T6 --> T7[7 quality_check]
  T7 -->|step events + final result| B
  B --> LS[(localStorage: case files)]
  T1 -. optional .-> G[xKiro: structured extraction]
  T6 -. optional .-> G
  B -->|POST /api/ask| W
  W -. optional .-> G
```

| Tool | Job | Who does it |
|---|---|---|
| `read_notice` | Extract authority, reference, dates, amount, key facts, asks | xKiro structured JSON, with regex extractor as fallback |
| `match_playbook` | Pick the notice type | xKiro classification, with weighted keyword classifier as fallback |
| `lookup_rules` | Law, clock, options, documents, template, official sources | Curated playbook in code (`src/lib/agent/playbooks.ts`) |
| `calculate_deadlines` | 30/60-day windows, earlier notice date wins, 3-day buffer, estimates | Pure date engine (`src/lib/agent/deadlines.ts`) |
| `build_plan` | Ordered tasks with due dates and priority | Pure code from the playbook |
| `draft_reply` | Formal letter using notice facts only | xKiro draft, with filled template as fallback |
| `quality_check` | Confirm deadline, count placeholders, flag missing details | Pure code |

**The split that matters:** the language model handles reading and writing. Code owns the playbook, the date arithmetic, the calendar export, the checklist and the checks. If the model is unavailable or returns something unusable, the built-in rules classifier, extractor and template drafter still return a complete result — labelled clearly as “Rules reader” in the UI.

Follow-up questions use the same split: xKiro answers from the case context only, and a grounded rules-only answer takes over if the call fails.

### Guardrails

- **No invented dates.** Deadlines are computed from the notice date or received date. If neither is present, the result is marked **estimated**, and the user can correct the dates; deadlines and plan dates recalculate in code.
- **No invented facts in drafts.** The model is told to leave `[placeholders]` for anything not in the notice; `quality_check` counts them and the case view lists them before sending.
- **Grounded sources.** Each playbook ships official links (e-filing portal, CBIC/GST portal, Parivahan e-Challan, India Code, RBI, RTI Online, CIC).
- **Prompt-injection hygiene.** The notice is passed as untrusted data; system prompts tell the model to ignore instructions inside it.
- **Privacy.** Case files live in `localStorage`. Only the submitted notice is sent for the one analysis call; the Worker does not store it.
- **Not legal advice.** Stated on the landing page, in every case and in the README.

## UI/UX

The interface is built from a published design system, not improvised: [`DESIGN.md`](./DESIGN.md) is the deepjudge.ai legal-tech template from opendesignmd.com (MIT).

- Warm paper field, white cream cards, charcoal stages (`#242422`), black controls and one thin lavender accent (`#9A86FF`). One serif family (Newsreader) carries every surface.
- **Landing** (`/`): announcement line, centred charcoal navigation capsule, oversized serif statement, the ordered line-bar motif, then alternating dark and light chapters — seven tools on a cream sheet, five notice cards, the chatbot comparison as a row of cream cards, trust, FAQ, closing card. Eight motion pieces from the design pack are rebuilt in code in `src/components/Kinetic.tsx` with Kaghaz content: a glyph ripple behind the dark tools chapter, a dark marquee strip of notice types and deadline chips, a step timeline over the seven tools, a light-to-dark theme wash between chapters, a countdown-ring and blurred word-wheel interlude, a system tree in Trust, and a lavender wavy ribbon before the closing card. All pause off-screen and show their full state under reduced motion.
- **Workspace** (`/app`): paste text, upload a photo (resized in the browser), attach a document (PDF or text file — text is extracted, scanned pages are read as images), or run a synthetic sample; live agent trace while tools finish; saved case list with deadline chips.
- **Case file** (`/app/case/:id`): verdict, key facts, deadline countdown with date correction, a **reminder timeline** (start, finish-early date, last day to file, window closes), options with pros/cons, persistent action-plan checklist, documents list, editable draft with copy/download/reset, sources, follow-up Q&A, full agent trace and original notice text. **Add to calendar** exports every dated step as its own `.ics` event with 1-day and 3-day alarms.
- **Motion across pages:** the same language runs through the app. The Workspace banner and the case Agent-run panel carry the green glyph ripple; a step timeline sits in the Workspace header and the case trace; the case deadline panel pairs its countdown with a live deadline ring; the 404 page is a dark terminal stage; every app page closes with the lavender ribbon and a slim marquee.
- Responsive from 360 px to desktop, keyboard-focusable controls, labelled fields, reduced-motion support, no horizontal overflow.

## Tech stack

- React 19, Vite 8, Tailwind CSS 4, Motion, lucide-react
- Hono on Cloudflare Workers (`src/worker`)
- xKiro API (OpenAI-compatible) for reading, drafting and Q&A (optional key; server-side only). Model chain: `qwen/qwen3.7-plus:free` → `qwen/qwen3.5-omni-flash:free` → `qwen/qwen3.7-flash:free`
- localStorage for case files
- Bun for install, tests and build

## Run locally

Requirements: Bun (or Node 20+ with npm) and an xKiro API key for AI mode (optional).

```sh
bun install
cp .dev.vars.example .dev.vars   # add XKIRO_API_KEY=... for AI mode
bun run dev                      # http://localhost:5173
bun run typecheck
bun test tests
bun run build                    # dist/client + dist/kaghaz/index.js
```

Without a key the app uses the built-in rules reader and template drafter; everything still works and the UI says so.

### Environment

| Variable | Required | Use |
|---|---|---|
| `XKIRO_API_KEY` | No (AI mode) | Server-side key for xKiro. Get one at https://xkiro.com/dashboard/api/keys |
| `XKIRO_MODEL` | No | Preferred model. When unset, the app tries `qwen/qwen3.7-plus:free`, then `qwen/qwen3.5-omni-flash:free`, then `qwen/qwen3.7-flash:free`; the next model takes over on 402, 404, 429, 5xx, timeout or invalid JSON |

Set `.dev.vars` locally (gitignored). On Freebuff Sites, add `XKIRO_API_KEY` in the site's **Secrets** panel.

## Tests

`bun test tests` runs 24 tests covering:

- every synthetic sample maps to the right playbook
- extraction of dates, references, amounts, financial year and hearing dates
- 30/60-day statutory windows, on-notice hearing dates, earlier-date precedence, received-date preference, estimates when dates are missing, overdue math
- `.ics` calendar export (every dated step as its own event, with alarms)
- the reminder timeline order and its last-day-to-file date
- template filling and remaining placeholders
- `/api/health`, streamed NDJSON step events, rules-only analysis, follow-up answer with the right deadline
- malformed/empty/oversized requests and unknown API routes returning JSON errors, photo-without-key handling

The browser flow was also checked manually against the local dev server: sample auto-run, case rendering, task persistence, suggested question, and date correction recalculating 8 Feb → 18 Feb 2027.

## Deploy

`deploy.json` points at the built Worker (`dist/kaghaz/index.js`) and static assets (`dist/client`).

1. `bun run build`
2. Deploy `deploy.json` with the Freebuff Sites tool (site ID is kept in `site-id.txt`), or adapt `wrangler.jsonc` for a normal Cloudflare Workers deploy.
3. Add `XKIRO_API_KEY` as a Worker secret for AI mode.

## Limitations

- Five playbooks only; other notices get a general, clearly-labelled plan.
- Deadline rules reflect the stated windows for these notice types at the time of writing. Portals, fee amounts and local practice change; every case says to verify.
- Kaghaz does **not** file replies, pay challans or send letters. It prepares the plan, letter and reminders; the user submits on the official portal.
- Case history is per browser. There are no accounts or server-side storage.
- Photo reading needs the AI reader; without a key, paste the text.
- Information only — not legal, tax or financial advice.

## Hackathon checklist

- [x] Public GitHub repository with source and README
- [x] Working deployment link (Freebuff Sites, Cloudflare Worker)
- [x] Real AI-agent behaviour: 7 tools, streamed trace, grounded Q&A, guarded drafts
- [x] 24 automated tests, typecheck and production build passing
- [x] Demo video (≤ 3 minutes) — `demo/kaghaz-demo.mp4` (179 s, 1440×900, H.264 + AAC), storyboard in `docs/DEMO_SCRIPT.md`
- [ ] Unstop submission before 27 Dec 2026, 20:00 IST
