# Kaghaz — 3-minute demo video script

Target length: **2:50–2:58**. Record at 1280×720 or 1440×900 with browser zoom 100%.
Use the deployed URL (with `XKIRO_API_KEY` set) so the trace shows the real AI reader.

## Before you record

1. Open the live URL in a clean browser profile with no saved Kaghaz cases (or clear the cases).
2. Check `/api/health` returns `{"ok":true,"ai":true}`.
3. Warm up the AI once on the ITR sample so the first request is fast.
4. Close extra tabs and notifications. Hide the bookmarks bar.
5. Keep the sample cards ready: already have the workspace at `/app` with the **Sample** tab selected.

## Shot list and voiceover

### 0:00–0:20 — Hook
**Screen:** Start on the landing hero (`/`), then slowly scroll to the ITR sample preview card where “22 days left” appears.
**Voice:** “This is a tax notice. Most people read the first line, feel confused, and put it away. Thirty days later, a demand they could have explained becomes interest and recovery. The letter was written for an officer — not for the person who has to answer it.”

### 0:20–0:35 — Problem
**Screen:** Landing sections “An ignored notice does not disappear” with the three cards (30 days, 60 days, Jargon), then the dark quote band.
**Voice:** “A GST notice gives thirty days. A bank can act on a SARFAESI notice after sixty. An RTI reply hides a thirty-day appeal window in its last line. Search gives articles. Portals give menus. A CA costs more than the notice. And chatbots invent dates.”

### 0:35–0:55 — Reveal
**Screen:** Scroll back to the hero, then click **Analyze a notice** to reach `/app`. Show the workspace.
**Voice:** “Kaghaz is an agent that opens the letter for you. Paste it, upload a photo or a PDF, or pick a sample. It reads the notice, checks the rules, calculates the deadline, builds a plan and drafts your reply. Not a chat window — a case file.”

### 0:55–1:40 — Live run, part 1 (use the ITR sample)
**Screen:** Click **Document** → choose a notice PDF (or open `/app?sample=itr` as a fallback). While the live trace runs, point at the tools appearing. On the case page, show the verdict card and key facts, then the **Your deadline** card with “22 days left” and 17 Jan 2027, then **Ways forward** and the **Action plan**. Tick one task.
**Voice:** “Watch the seven tools run. It reads the notice — authority, reference, date, eighteen thousand four hundred fifty rupees of demand. Matches the 143(1) playbook. Pulls the 30-day rule. Then the date engine computes 17 January 2027. The model never does that math. Here are the choices with pros and cons, and a dated plan. I can tick steps off as I go.”

### 1:40–2:10 — Live run, part 2 (timeline + draft + dates)
**Screen:** Scroll to the draft. Point at the amber “Fill these details” strip with placeholders, then the letter. Click **Copy draft** (or Download). Scroll up to **The countdown → What to do, and when**: show the four dates (start, finish “one step early”, last day to file, window closes). Click **Add all N to calendar** so the `.ics` download appears in the tray. Then open **Correct the dates**, change “Date you received it” to 20 Dec 2026, click **Recalculate** — deadline moves to 19 Jan and the timeline moves with it.
**Voice:** “The reply is ready, and it never invents facts — unknown details stay as placeholders. This is the part a chat cannot do. Kaghaz gives me the countdown: when to start, when to finish early, the last day to file, and the day the window closes. One click puts all four dates and their reminders into my phone calendar. If I got the letter late, I correct the date and every date recalculates in code — not in the model.”

### 2:10–2:20 — Ask
**Screen:** Scroll to **Ask Kaghaz**, click “What happens if I ignore this notice?” Point at the answer and its “Rules answer” / “AI answer” badge. Gesture at the **Agent run** trace on the right.
**Voice:** “I can ask a question grounded only in this notice and its playbook. The full tool trace stays on the right, so nothing is a black box.”

### 2:20–2:38 — Depth (GST sample + architecture)
**Screen:** Go back to **New notice** → Sample → **GST scrutiny notice**. Wait for the case; point at ₹1,12,300, ASMT-11 reply, 11 Jan 2027. Then show the landing **How it works** section (seven tools) for 5–7 seconds.
**Voice:** “Different notice, different playbook: GST ASMT-10, excess input tax credit of one lakh twelve thousand, reply in ASMT-11 by 11 January. Five playbooks ship today — income tax, GST, challan, SARFAESI and RTI. Unknown notices get a safe general plan and a warning. The AI model handles reading and drafting; code owns rules, dates and checks. If the AI call fails, built-in rules still produce a complete, labelled result.”

### 2:38–2:58 — Close
**Screen:** Landing **Why not just ask a chatbot?** table for 6–8 seconds, then the final dark CTA band.
**Voice:** “A chatbot answers a question. Kaghaz owns a deadline. The case stays in your browser, the AI provider is a detail we can swap in one commit, and if the model is down the built-in rules still finish the job. It is general information, not legal advice, and it does not file for you. It makes sure you can. Open the letter. We'll handle the rest.”

## If a judge asks “why not just use ChatGPT?”

Say this in one breath: “It is a good reader, and we do not claim otherwise. But a notice is a deadline, not a question. Our dates are computed in code and tested, the case and its tasks stay saved, the calendar gets the reminders, and the reply keeps the right form with the official link. And when the model is down, the rules engine still finishes the case. The model is a commodity — we changed providers in one commit last night.”

Then show the countdown card. It is the fastest proof.

## Editing notes

- Cut dead waiting time in the live run; keep at least one full trace where steps visibly arrive one by one.
- Add small lower-third labels: “Income tax 143(1)”, “Deadline in code”, “Draft with placeholders”, “Follow-up grounded in the case”.
- End card: **Kaghaz** · live URL · “Open the letter. We'll handle the rest.” · “AI Agent Hackathon 2026”.

## Upload checklist

- [ ] Upload as unlisted/public YouTube (or GitHub release asset) and copy the link.
- [ ] Add the link to README (“Demo video”) and in the GitHub repo description.
- [ ] Submit on Unstop with the repo URL, live URL and video link before **27 Dec 2026, 20:00 IST**.
