import type { NoticeType } from './types'

/*
  The rulebook. Every notice type Kaghaz knows has one entry here:
  plain-language meaning, what happens if ignored, the deadline rule,
  options, documents, an ordered plan, a reply template, and official links.
  Dates are always computed in code (deadlines.ts), never by the model.
*/

export type Playbook = {
  id: NoticeType
  name: string
  short: string
  authority: string
  law: string
  /** Regex sources (case-insensitive) used by the rules classifier. */
  keywords: Array<{ pattern: string; weight: number }>
  deadlineRule: {
    kind: 'statutory' | 'on-notice'
    days?: number
    fallbackDays?: number
    from: 'noticeDate' | 'receivedDate'
    label: string
    rule: string
    note: string
  }
  whatItMeans: string[]
  ifIgnored: string[]
  options: Option[]
  documents: string[]
  plan: Array<{ title: string; detail: string; offsetDays: number; priority: 'now' | 'soon' | 'later' }>
  draft: { label: string; kind: 'reply' | 'appeal' | 'representation' | 'clarification'; body: string }
  sources: Source[]
  verifyNote: string
}

type Option = {
  id: string
  name: string
  summary: string
  pros: string[]
  cons: string[]
  recommended: boolean
  timeline?: string
}
type Source = { label: string; url: string }

const SOURCE_CODES = { label: 'India Code — Central Acts (official text of the Act)', url: 'https://www.indiacode.nic.in/' }

export const PLAYBOOKS: Record<NoticeType, Playbook> = {
  'itr-143-1': {
    id: 'itr-143-1',
    name: 'Income Tax intimation u/s 143(1)',
    short: 'Automated processing of your income tax return. Not a scrutiny notice.',
    authority: 'Centralised Processing Centre (CPC), Income Tax Department',
    law: 'Section 143(1), Income-tax Act, 1961',
    keywords: [
      { pattern: '143\\s*\\(\\s*1\\s*\\)', weight: 6 },
      { pattern: 'intimation', weight: 1 },
      { pattern: 'income[\\s-]?tax', weight: 2 },
      { pattern: 'centralised processing centre|\\bCPC\\b', weight: 2 },
      { pattern: 'form\\s*26AS|annual information statement|\\.?AIS\\b|TDS credit', weight: 1 },
    ],
    deadlineRule: {
      kind: 'statutory',
      days: 30,
      from: 'receivedDate',
      label: 'Respond online within 30 days',
      rule: '30 days from the date you received the intimation',
      note: 'The intimation asks for a response within 30 days of receipt. Respond on the e-filing portal under Pending Actions. If the notice date is earlier than the date you actually received it, keep proof of the date of receipt.',
    },
    whatItMeans: [
      'This is an automated intimation from the Centralised Processing Centre (CPC) after your return was processed. It usually compares your return with department records such as Form 26AS, the Annual Information Statement, TDS credits and challan payments.',
      'A demand can come from a mismatch, a wrong claim or a calculation difference. The intimation may also reduce a refund or adjust it against old dues. It is not a scrutiny notice, and you can respond online.',
    ],
    ifIgnored: [
      'Ignoring the intimation is treated as accepting the demand. Interest under section 220(2) can run at 1% per month on the unpaid amount.',
      'The department can adjust future refunds or start recovery. Responding online within 30 days is the cheapest way to explain a mismatch before recovery steps begin.',
    ],
    options: [
      {
        id: 'contest',
        name: 'Respond online with proof',
        summary: 'Dispute the mismatch on the e-filing portal and upload evidence such as Form 26AS, AIS entries, Form 16 or challan receipts.',
        pros: ['Direct path to rectify a wrong demand', 'No fee', 'Keeps your response on record'],
        cons: ['You must collect and upload the right proof', 'Takes a few working days to reflect'],
        recommended: true,
        timeline: 'File before the 30-day window closes',
      },
      {
        id: 'pay',
        name: 'Agree and pay the demand',
        summary: 'If the computation is correct, pay the demand through Challan 280 on the e-filing portal.',
        pros: ['Stops interest from running', 'Closes the matter quickly'],
        cons: ['You lose the chance to contest the same point later', 'Pay only after checking the computation'],
        recommended: false,
      },
      {
        id: 'rectify',
        name: 'File a rectification u/s 154',
        summary: 'Ask for rectification when a mistake is apparent from the records on the portal.',
        pros: ['Simple online form', 'Useful when the error is on the department side'],
        cons: ['Only for mistakes visible on the face of the record', 'Not a substitute for a detailed reply'],
        recommended: false,
      },
    ],
    documents: [
      'Copy of the intimation u/s 143(1)',
      'Income tax return and computation',
      'Form 26AS, AIS and TDS certificates / Form 16',
      'Challan receipts for tax paid',
      'Proof for any deduction or exemption you claimed',
    ],
    plan: [
      { title: 'Compare the demand with your ITR', detail: 'Find the exact line where the department’s computation differs from your return.', offsetDays: 0, priority: 'now' },
      { title: 'Download Form 26AS, AIS and Form 16', detail: 'Match every TDS credit and challan payment shown in your return with the department’s records.', offsetDays: 1, priority: 'soon' },
      { title: 'Collect proof for the mismatch', detail: 'Save the relevant Form 16, TDS certificate, challan receipt or bank statement as a PDF.', offsetDays: 2, priority: 'soon' },
      { title: 'Submit the response on the e-filing portal', detail: 'Open Pending Actions → e-Proceedings / Intimation u/s 143(1), paste your reply and upload the proofs.', offsetDays: 4, priority: 'soon' },
      { title: 'Pay, only if the demand is correct', detail: 'Use Challan 280 (minor head 300 or the head shown) and save the receipt.', offsetDays: 5, priority: 'later' },
      { title: 'Save the acknowledgement', detail: 'Download the response acknowledgement and keep a reminder to check the revised intimation.', offsetDays: 6, priority: 'later' },
    ],
    draft: {
      label: 'Online response to intimation u/s 143(1)',
      kind: 'reply',
      body: `To
The Assessing Officer (CPC)
Income Tax Department

Subject: Response to intimation under section 143(1) of the Income-tax Act, 1961 — AY [Assessment Year] — PAN [PAN] — Ref. [Reference No.]

Sir/Madam,

1. I refer to the intimation dated [Notice Date] issued under section 143(1) for Assessment Year [Assessment Year], raising a demand of Rs. [Amount].
2. On verification of my return, Form 26AS, the Annual Information Statement and my challan receipts, the difference in the demand is on account of: [explain the mismatch in one or two lines].
3. Supporting documents for the claim — [list the proof: TDS certificate / Form 16 / challan receipt / bank statement] — are uploaded with this response.
4. I request you to rectify the demand and revise the intimation accordingly. If any amount remains payable after verification, I will pay it within the time allowed.

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
PAN: [PAN]
Mobile: [Mobile Number]`,
    },
    sources: [
      { label: 'Income Tax e-filing portal — pending actions and responses', url: 'https://www.incometax.gov.in/iec/foportal/' },
      { label: 'Income Tax Department — Acts and rules', url: 'https://www.incometaxindia.gov.in/pages/acts/income-tax-act.aspx' },
      SOURCE_CODES,
    ],
    verifyNote: 'Intimation details and menu names on the e-filing portal change from time to time. Confirm the demand and the response window in your e-filing account before you submit.',
  },

  'gst-asmt-10': {
    id: 'gst-asmt-10',
    name: 'GST notice ASMT-10 (scrutiny)',
    short: 'Scrutiny of your GST returns for a mismatch. Not a final demand yet.',
    authority: 'Proper Officer, GST (State or Central)',
    law: 'Section 61, CGST Act, 2017 — FORM GST ASMT-10',
    keywords: [
      { pattern: 'ASMT[\\s-]*10', weight: 7 },
      { pattern: 'ASMT[\\s-]*11', weight: 3 },
      { pattern: '\\bGSTIN\\b|goods and services tax', weight: 2 },
      { pattern: 'GSTR[\\s-]*[123][AB]?', weight: 1 },
      { pattern: 'section\\s*61', weight: 1 },
      { pattern: 'input tax credit|\\bITC\\b', weight: 1 },
    ],
    deadlineRule: {
      kind: 'statutory',
      days: 30,
      from: 'receivedDate',
      label: 'Reply in FORM GST ASMT-11 within 30 days',
      rule: '30 days from the date of service of the ASMT-10 notice',
      note: 'Section 61(2) gives 30 days from service of the notice to reply in FORM GST ASMT-11. The GST portal shows the due date in the notice. If the date of service is later than the date on the notice, keep proof of when you saw it.',
    },
    whatItMeans: [
      'ASMT-10 is a scrutiny notice from your GST officer. The department’s system found a difference between what you reported in your returns and other data, such as GSTR-1 vs GSTR-3B, GSTR-2B vs input tax credit claimed, or e-way bills.',
      'The notice asks you to explain the difference, or accept it and pay the tax with interest. It is not a final demand order. At this stage you can still reconcile and explain.',
    ],
    ifIgnored: [
      'If you do not reply within 30 days, the officer may accept the discrepancy and issue a demand under section 73 in FORM GST ASMT-13 / DRC-07, with interest and penalty exposure.',
      'You lose the easy chance to explain timing differences, credit notes or return corrections before a demand is raised.',
    ],
    options: [
      {
        id: 'explain',
        name: 'Reply in ASMT-11 with reconciliation',
        summary: 'Explain each difference with a reconciliation sheet and supporting documents. Best when the mismatch is a timing difference, credit note, or a reporting error that was corrected.',
        pros: ['No tax if the explanation is accepted', 'Keeps the matter at scrutiny stage', 'Preserves your right to contest later'],
        cons: ['Needs careful reconciliation of returns and books', 'The officer may ask more questions'],
        recommended: true,
        timeline: 'Submit on the GST portal within 30 days of service',
      },
      {
        id: 'accept',
        name: 'Accept and pay through DRC-03',
        summary: 'If the excess credit or short payment is real, accept it in the reply and pay the tax with interest through FORM DRC-03.',
        pros: ['Ends the dispute early', 'Avoids penalty exposure under section 73'],
        cons: ['You pay the tax and interest', 'Cannot be reversed easily'],
        recommended: false,
      },
      {
        id: 'part',
        name: 'Part accept, part explain',
        summary: 'Accept the portion that is genuinely short and explain the rest with evidence.',
        pros: ['Practical when only one of several points is wrong', 'Shows good faith to the officer'],
        cons: ['More drafting work', 'Needs a clear split of amounts'],
        recommended: false,
      },
    ],
    documents: [
      'Copy of FORM GST ASMT-10',
      'GSTR-1, GSTR-3B and GSTR-2B for the notice period',
      'Sales and purchase registers',
      'Credit notes, e-way bills and invoices for the disputed entries',
      'Reconciliation sheet and proof of tax paid (if any)',
    ],
    plan: [
      { title: 'Read the discrepancy table in ASMT-10', detail: 'Note each point, the tax amount and the period the officer has listed.', offsetDays: 0, priority: 'now' },
      { title: 'Download returns and reconcile', detail: 'Pull GSTR-1, GSTR-3B and GSTR-2B for the period and match each point with your books.', offsetDays: 1, priority: 'soon' },
      { title: 'Prepare the reconciliation sheet', detail: 'Make an Annexure A table: as per returns, as per books, difference, reason, document reference.', offsetDays: 3, priority: 'soon' },
      { title: 'Draft and file the ASMT-11 reply', detail: 'Reply on the GST portal against the notice, attach the annexure and proofs, and submit.', offsetDays: 5, priority: 'soon' },
      { title: 'Pay any accepted portion via DRC-03', detail: 'If part of the discrepancy is accepted, pay tax with interest and attach the DRC-03 receipt.', offsetDays: 6, priority: 'later' },
      { title: 'Save the acknowledgement', detail: 'Download the filed ASMT-11 and keep a reminder for the officer’s response.', offsetDays: 7, priority: 'later' },
    ],
    draft: {
      label: 'Reply in FORM GST ASMT-11',
      kind: 'reply',
      body: `To
The Proper Officer
GST Department

Subject: Reply to notice in FORM GST ASMT-10 dated [Notice Date] — GSTIN [GSTIN] — Ref. [Reference No.] — Period [Period]

Sir/Madam,

1. This is with reference to notice in FORM GST ASMT-10 dated [Notice Date] pointing out a discrepancy of Rs. [Amount] for the period [Period].
2. The discrepancy is explained as follows: [state whether it is a timing difference, credit note, return correction, or an error — one or two lines].
3. A reconciliation between GSTR-1, GSTR-3B, GSTR-2B and the books of account is enclosed as Annexure A.
4. Supporting documents — [reconciliation sheet / credit notes / e-way bills / proof of payment] — are uploaded with this reply.
5. In view of the above, no demand may be raised and the scrutiny proceedings may be dropped.

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
GSTIN: [GSTIN]`,
    },
    sources: [
      { label: 'CBIC — CGST Act, 2017 and rules', url: 'https://www.cbic.gov.in/' },
      { label: 'GST portal — notices, ASMT-11 reply and DRC-03', url: 'https://www.gst.gov.in/' },
      SOURCE_CODES,
    ],
    verifyNote: 'The reply form and due date are shown on the GST portal against the notice. Check the portal before filing and attach only documents that match your books.',
  },

  'traffic-challan': {
    id: 'traffic-challan',
    name: 'Traffic e-Challan',
    short: 'An alleged traffic offence with a fine or a court hearing date.',
    authority: 'State Traffic Police / Parivahan e-Challan system',
    law: 'Motor Vehicles Act, 1988 (as amended)',
    keywords: [
      { pattern: 'e[\\s-]?challan', weight: 6 },
      { pattern: 'challan\\s*(no|number)', weight: 3 },
      { pattern: 'traffic\\s*police|parivahan', weight: 2 },
      { pattern: 'vehicle\\s*no|registration\\s*number', weight: 2 },
      { pattern: 'over[\\s-]?speed|helmet|red light|signal jump', weight: 1 },
    ],
    deadlineRule: {
      kind: 'on-notice',
      fallbackDays: 14,
      from: 'noticeDate',
      label: 'Pay or contest by the date on the challan',
      rule: 'Date shown on the challan / court hearing date',
      note: 'e-Challans usually list a court date or an online payment option. If no date is visible, act within 14 days so late fees or court steps do not start.',
    },
    whatItMeans: [
      'An e-Challan alleges a traffic offence such as over-speeding, jumping a signal or riding without a helmet. It is issued from a camera, a spot check or the Parivahan system, and carries a challan number, vehicle number, offence, fine and usually a court hearing date.',
      'You can pay the fine online, contest it before the listed court if it is wrong, or settle it at a Lok Adalat when one is announced.',
    ],
    ifIgnored: [
      'Unpaid challans can block vehicle services such as ownership transfer and RC renewal, and the fine can increase once the matter goes to court.',
      'Some states suspend the driving licence or issue warrants for repeated non-appearance. Check your challan status on the Parivahan portal.',
    ],
    options: [
      {
        id: 'pay',
        name: 'Pay online via Parivahan',
        summary: 'Pay the fine on the National e-Challan portal when the offence is correctly recorded. Keep the payment receipt.',
        pros: ['Fast and avoids the court date', 'No further action if the payment is confirmed'],
        cons: ['You accept the offence', 'Late payment can attract additional charges'],
        recommended: true,
        timeline: 'Pay before the hearing date shown on the challan',
      },
      {
        id: 'contest',
        name: 'Contest in court or send a representation',
        summary: 'If the challan is wrong — wrong vehicle, vehicle was elsewhere, valid documents, or an emergency — send a representation and appear on the hearing date.',
        pros: ['You can get a wrong challan cancelled', 'Evidence such as dashcam or location data helps'],
        cons: ['Requires attending court or a virtual hearing', 'Court fee or travel may cost more than a small fine'],
        recommended: false,
        timeline: 'Before the court hearing date',
      },
      {
        id: 'lok-adalat',
        name: 'Check for a Lok Adalat',
        summary: 'When a traffic Lok Adalat is announced, pending challans can often be settled at a reduced amount.',
        pros: ['Lower payment', 'Clears old pending challans quickly'],
        cons: ['Not always available', 'Depends on state announcements'],
        recommended: false,
      },
    ],
    documents: [
      'Copy of the e-Challan',
      'Registration certificate (RC), driving licence, insurance and PUC',
      'Payment receipt if already paid',
      'Evidence if contesting: dashcam clip, location history, photos or repair bills',
    ],
    plan: [
      { title: 'Check the challan details', detail: 'Confirm the vehicle number, offence, amount and hearing date on the Parivahan e-Challan portal.', offsetDays: 0, priority: 'now' },
      { title: 'Decide: pay or contest', detail: 'Pay if the offence is correct. If it is wrong, collect evidence before the hearing date.', offsetDays: 1, priority: 'soon' },
      { title: 'Pay online or file your representation', detail: 'Pay on echallan.parivahan.gov.in and save the receipt, or send the representation to the traffic court listed.', offsetDays: 3, priority: 'soon' },
      { title: 'Keep the proof', detail: 'Save the payment receipt or representation acknowledgement and check the portal after 2–3 days.', offsetDays: 5, priority: 'later' },
    ],
    draft: {
      label: 'Representation to contest the e-Challan',
      kind: 'representation',
      body: `To
The Traffic Police / Hon'ble Traffic Court
[City]

Subject: Representation against e-Challan No. [Challan No.] dated [Notice Date] — vehicle [Vehicle No.]

Sir/Madam,

1. I have received e-Challan No. [Challan No.] dated [Notice Date] alleging an offence on vehicle [Vehicle No.] at [location].
2. I respectfully submit that the challan is not correct because: [state the reason clearly — for example, wrong vehicle number, the vehicle was elsewhere, or valid documents were in place].
3. The following documents are enclosed: copy of RC, driving licence, insurance, PUC and [evidence such as dashcam footage or location record].
4. I request that the e-Challan be cancelled or the matter be dropped after verification of the above.

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
Mobile: [Mobile Number]`,
    },
    sources: [
      { label: 'National e-Challan portal — payment and status', url: 'https://echallan.parivahan.gov.in/' },
      { label: 'Parivahan Sewa — vehicle and licence services', url: 'https://parivahan.gov.in/' },
      SOURCE_CODES,
    ],
    verifyNote: 'Challan status and payable amount are shown on the Parivahan e-Challan portal. Pay or file your representation only after checking the challan there.',
  },

  'sarfaesi-13-2': {
    id: 'sarfaesi-13-2',
    name: 'Bank demand notice u/s 13(2), SARFAESI Act',
    short: 'A bank notice that your secured loan is NPA and demands payment within 60 days.',
    authority: 'Bank / NBFC (Secured Creditor)',
    law: 'Section 13(2), SARFAESI Act, 2002',
    keywords: [
      { pattern: 'sarfaesi|securitisation and reconstruction of financial', weight: 7 },
      { pattern: 'section\\s*13\\s*\\(\\s*2\\s*\\)', weight: 5 },
      { pattern: 'section\\s*13\\s*\\(\\s*4\\s*\\)', weight: 2 },
      { pattern: 'demand notice', weight: 2 },
      { pattern: 'non[\\s-]?performing asset|\\bNPA\\b', weight: 2 },
      { pattern: 'secured asset|secured creditor', weight: 2 },
    ],
    deadlineRule: {
      kind: 'statutory',
      days: 60,
      from: 'receivedDate',
      label: '60 days to pay or raise a written representation',
      rule: '60 days from the date of the section 13(2) notice',
      note: 'After 60 days the bank can take action under section 13(4) to take possession of the secured asset. If you send a representation under section 13(3A), the bank must reply within 7 days of receiving it.',
    },
    whatItMeans: [
      'The bank says your secured loan (home, car or business loan) is a Non-Performing Asset and demands the overdue amount within 60 days. This is a formal pre-possession notice under the SARFAESI Act.',
      'The notice is not a court order, but it gives the bank power to take possession of the secured asset after 60 days if the amount is not paid and no valid representation is made.',
    ],
    ifIgnored: [
      'After 60 days, the bank can issue a possession notice under section 13(4), take symbolic or physical possession, and auction the asset.',
      'Once section 13(4) action is taken, your remedy is an appeal to the Debts Recovery Tribunal (DRT) within 45 days, which is costlier and slower than resolving it now.',
    ],
    options: [
      {
        id: 'resolve',
        name: 'Write to the bank with a concrete proposal',
        summary: 'Send a representation u/s 13(3A) asking for the dues computation and proposing a one-time settlement or restructuring, or pay the overdue amount.',
        pros: ['Keeps possession and the loan account alive', 'Statutory duty on the bank to reply to a 13(3A) representation', 'Creates a written record for any later appeal'],
        cons: ['Bank may reject the proposal', 'Need income proof or funds for a realistic offer'],
        recommended: true,
        timeline: 'Send before the 60-day window closes, by registered post and email',
      },
      {
        id: 'pay',
        name: 'Pay the overdue amount in full',
        summary: 'Pay the full overdue amount stated in the notice before the 60 days end and keep the bank’s written confirmation.',
        pros: ['Ends the NPA risk and stops further action', 'Asset and credit record are protected'],
        cons: ['Requires arranging the full amount quickly', 'Must confirm the exact amount in writing'],
        recommended: false,
      },
      {
        id: 'drt',
        name: 'Prepare a DRT appeal (after 13(4) action)',
        summary: 'A secured borrower can appeal to the DRT within 45 days after the bank takes action under section 13(4). This is a larger step and needs a lawyer.',
        pros: ['Independent tribunal review', 'Can get the action stayed'],
        cons: ['Time and cost', 'Requires pre-deposit under the SARFAESI Act'],
        recommended: false,
      },
    ],
    documents: [
      'Copy of the section 13(2) demand notice and envelope',
      'Loan account statement and repayment receipts',
      'Proof of income or funds for a settlement or restructuring request',
      'Previous correspondence with the bank, insurance claim papers or dispute documents',
      'Property or vehicle documents (kept safely, not sent in original)',
    ],
    plan: [
      { title: 'Read the notice and the amount claimed', detail: 'Note the loan account, the secured asset, the overdue amount and the exact notice date.', offsetDays: 0, priority: 'now' },
      { title: 'Ask the bank for the dues statement', detail: 'Email the authorised officer for a full computation of dues and charges in writing. Keep a copy of the notice and envelope.', offsetDays: 1, priority: 'soon' },
      { title: 'Work out your proposal', detail: 'Decide between paying the overdue amount, a one-time settlement, or restructuring. Arrange the proof of funds or income.', offsetDays: 4, priority: 'soon' },
      { title: 'Send the representation u/s 13(3A)', detail: 'Send the signed letter by registered post with acknowledgement due and by email to the authorised officer. Keep both proofs.', offsetDays: 7, priority: 'soon' },
      { title: 'Follow up in writing within 7 days', detail: 'If the bank does not reply to the representation, send a reminder and record the gap.', offsetDays: 14, priority: 'later' },
      { title: 'Get professional review if unresolved', detail: 'If the bank moves under 13(4), consult a counsel about a DRT appeal within 45 days of the action.', offsetDays: 30, priority: 'later' },
    ],
    draft: {
      label: 'Representation u/s 13(3A) to the bank',
      kind: 'representation',
      body: `To
The Authorised Officer
[Bank Name]
[Branch or Office Address]

Subject: Representation under section 13(3A) of the SARFAESI Act, 2002 against demand notice dated [Notice Date] — loan account [Loan Account No.]

Sir/Madam,

1. This representation is against the demand notice dated [Notice Date] issued under section 13(2) of the Securitisation and Reconstruction of Financial Assets and Enforcement of Security Interest Act, 2002, demanding Rs. [Amount] for loan account [Loan Account No.].
2. I do not dispute the loan account, but the dues and the computation need review: [state your genuine point — for example, payments not credited, unexplained charges, a pending insurance claim, or a request for restructuring].
3. I am willing to resolve the account: [state the proposal — for example, a one-time settlement of Rs. [settlement amount], restructuring in [number] instalments, or a fresh statement of account].
4. I request you not to proceed under section 13(4) while this representation is pending, and to provide the full computation of dues and consider my proposal as per the bank's recovery policy.

Enclosures: [repayment receipts / account statement / income proof / insurance correspondence]

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
Loan Account No.: [Loan Account No.]
Mobile: [Mobile Number]`,
    },
    sources: [
      { label: 'India Code — SARFAESI Act, 2002', url: 'https://www.indiacode.nic.in/' },
      { label: 'Reserve Bank of India — regulatory directions and recovery framework', url: 'https://www.rbi.org.in/' },
    ],
    verifyNote: 'This notice involves your secured asset. Do not rely on this plan alone. Send the representation with proof of dispatch and take a lawyer’s review early, especially if you dispute the amount or a possession notice follows.',
  },

  'rti-first-appeal': {
    id: 'rti-first-appeal',
    name: 'RTI First Appeal',
    short: 'When an RTI reply is incomplete, refused or late, the next step is a first appeal.',
    authority: 'First Appellate Authority (FAA), Public Authority',
    law: 'Section 19(1), Right to Information Act, 2005',
    keywords: [
      { pattern: 'right to information|\\bRTI\\b', weight: 6 },
      { pattern: 'first appeal|appellate authority', weight: 4 },
      { pattern: 'public information officer|\\bPIO\\b', weight: 2 },
      { pattern: 'information (is )?not (provided|maintained)|reply to (the )?(RTI|right to information)', weight: 2 },
    ],
    deadlineRule: {
      kind: 'statutory',
      days: 30,
      from: 'receivedDate',
      label: 'File the first appeal within 30 days of the reply',
      rule: '30 days from the date of receipt of the PIO’s reply',
      note: 'If the PIO did not reply within 30 days of your application, the refusal is deemed and you can file the first appeal without waiting for a reply. If the appeal is late, explain the delay in the appeal letter.',
    },
    whatItMeans: [
      'If the Public Information Officer (PIO) refused your RTI request, gave incomplete information, or did not reply within 30 days, you can file a First Appeal with the First Appellate Authority of the same public authority.',
      'A first appeal is not a fresh RTI application. It asks the appellate authority to review the PIO’s reply. The authority is expected to decide it within 30 days, extendable up to 45 days in special cases.',
    ],
    ifIgnored: [
      'If you miss the 30-day window from the reply, the appeal may be rejected as late unless you show good reason for the delay.',
      'Without an appeal, there is no record for a second appeal to the Information Commission later. A late or missing appeal weakens your right to get the information.',
    ],
    options: [
      {
        id: 'appeal',
        name: 'File a first appeal',
        summary: 'Write to the First Appellate Authority with the original application, the PIO’s reply, and the exact points you are contesting.',
        pros: ['No fee for a first appeal', 'A direct legal step under section 19(1)', 'Keeps the path open for a second appeal if needed'],
        cons: ['Can take 30–45 days for a decision', 'You must send it within 30 days of the reply'],
        recommended: true,
        timeline: 'Within 30 days of receiving the PIO’s reply',
      },
      {
        id: 'wait',
        name: 'Wait, if the 30-day reply period has not ended',
        summary: 'If your RTI application is less than 30 days old and there is no reply yet, wait until the 30-day period ends and then appeal as a deemed refusal.',
        pros: ['Might still get the reply', 'No harm if you wait within the window'],
        cons: ['Do not miss the 30-day window if a reply does arrive'],
        recommended: false,
      },
      {
        id: 'second',
        name: 'Plan a second appeal (after the FAA decision)',
        summary: 'If the first appeal fails or no decision comes in 45 days, a second appeal can be filed with the Central or State Information Commission within 90 days.',
        pros: ['Independent review by the Information Commission', 'No fee for a second appeal'],
        cons: ['Only after the first appeal is decided or undecided for 45 days', 'Takes longer and needs a written case'],
        recommended: false,
      },
    ],
    documents: [
      'Original RTI application and proof of payment of the fee',
      'Postal or portal acknowledgement of the application',
      'Copy of the PIO’s reply (if received)',
      'This first appeal letter, signed and dated',
      'ID proof and any postal acknowledgement',
    ],
    plan: [
      { title: 'Note the reply date and check the window', detail: 'Count 30 days from the date you received the PIO’s reply. If there is no reply and 30 days have passed since the application, treat it as a deemed refusal.', offsetDays: 0, priority: 'now' },
      { title: 'Find the First Appellate Authority', detail: 'The PIO’s reply or the public authority’s website names the First Appellate Authority and the address or portal for appeals.', offsetDays: 1, priority: 'soon' },
      { title: 'Prepare the first appeal letter', detail: 'Attach the RTI application, the reply and the fee or acknowledgement proof. Number the points you are contesting.', offsetDays: 2, priority: 'soon' },
      { title: 'Send the appeal and keep proof', detail: 'Send by registered post, speed post or the online RTI portal where available, and save the receipt.', offsetDays: 3, priority: 'soon' },
      { title: 'Follow up after 30 days', detail: 'If no order arrives in 45 days, keep the record and consider a second appeal to the Information Commission.', offsetDays: 35, priority: 'later' },
    ],
    draft: {
      label: 'First Appeal under Section 19(1), RTI Act 2005',
      kind: 'appeal',
      body: `To
The First Appellate Authority
[Public Authority]

Subject: First Appeal under section 19(1) of the Right to Information Act, 2005 against reply dated [Notice Date] — RTI Application No. [Application No.]

Sir/Madam,

1. I filed an RTI application before the Public Information Officer seeking [describe the information sought].
2. The Public Information Officer replied on [Notice Date]. The reply is [incomplete / incorrect / refused / not given within 30 days].
3. The information sought is not exempt under section 8 of the RTI Act, and the reply does not give reasons for rejection as required by section 7(8).
4. I request the First Appellate Authority to direct the Public Information Officer to provide the complete information within the time fixed by the Act.

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
RTI Application No.: [Application No.]
Mobile: [Mobile Number]`,
    },
    sources: [
      { label: 'RTI Online portal — Central public authorities and appeals', url: 'https://rtionline.gov.in/' },
      { label: 'Central Information Commission — appeal process and decisions', url: 'https://cic.gov.in/' },
      SOURCE_CODES,
    ],
    verifyNote: 'The appeal address and portal depend on the public authority (central or state). Confirm the First Appellate Authority from the PIO’s reply or the authority’s website before sending.',
  },

  unknown: {
    id: 'unknown',
    name: 'Official notice (not matched to a playbook)',
    short: 'Kaghaz could not match this to a verified playbook. Here is a safe general plan.',
    authority: 'Issuing authority (read from the notice)',
    law: 'General — check the notice and the reply window stated in it',
    keywords: [],
    deadlineRule: {
      kind: 'on-notice',
      fallbackDays: 14,
      from: 'receivedDate',
      label: 'Reply within the date on the notice',
      rule: 'Date stated in the notice (14-day working target if no date is found)',
      note: 'Kaghaz did not match this notice to a verified playbook. Use the date printed in the notice. If none is visible, act within 14 days and confirm the deadline with the issuing office.',
    },
    whatItMeans: [
      'Kaghaz could not match this notice to one of its verified playbooks. It may still be important, so the plan below helps you organise the facts and prepare a safe response.',
      'For anything involving a court, tax demand, arrest threat or property, confirm the position with a qualified professional before you respond.',
    ],
    ifIgnored: [
      'Ignoring an official notice can lead to missed deadlines, penalties or loss of your right to reply.',
      'Check the issuing authority, the date and the exact action the notice asks for.',
    ],
    options: [
      {
        id: 'reply',
        name: 'Reply to the notice as asked',
        summary: 'Send a written reply to the issuing authority within the date shown and ask for any missing details in writing.',
        pros: ['Creates a record that you responded', 'Buys time to get advice'],
        cons: ['You may not know the legal point', 'A wrong reply can be used against you'],
        recommended: true,
      },
      {
        id: 'clarify',
        name: 'Ask for a copy of the documents and an extension',
        summary: 'Request the documents relied on and a short extension if you need time to prepare.',
        pros: ['Gets you the details needed for a proper reply', 'Simple and low risk'],
        cons: ['The authority may refuse or grant a short time only'],
        recommended: false,
      },
      {
        id: 'review',
        name: 'Get a professional review first',
        summary: 'Take the notice to a CA, lawyer or the relevant authority’s help desk before you respond.',
        pros: ['Best for high-value or legal matters', 'Avoids an incorrect reply'],
        cons: ['May cost money', 'Takes time'],
        recommended: false,
      },
    ],
    documents: ['Copy of the notice and envelope', 'Any earlier letters on the same subject', 'Proof of identity and address', 'Proof of payment or compliance if already done'],
    plan: [
      { title: 'Note the authority, reference number and date', detail: 'Write down who sent the notice, the reference number, the date and the officer named.', offsetDays: 0, priority: 'now' },
      { title: 'Look for the action and the deadline', detail: 'Find what the notice asks you to do and the date by which it must reach the office.', offsetDays: 1, priority: 'soon' },
      { title: 'Collect the relevant documents', detail: 'Gather the papers the notice refers to and evidence of any payment or compliance already done.', offsetDays: 2, priority: 'soon' },
      { title: 'Send a written reply or seek clarification', detail: 'Reply on the portal or by registered post. Ask for extra time if you need to consult a professional.', offsetDays: 4, priority: 'soon' },
      { title: 'Keep proof and follow up', detail: 'Save the acknowledgement and write a reminder to check the matter.', offsetDays: 10, priority: 'later' },
    ],
    draft: {
      label: 'Request for clarification / extension',
      kind: 'clarification',
      body: `To
The Issuing Authority
[Authority Name]

Subject: Reply to notice dated [Notice Date] — Ref. [Reference No.]

Sir/Madam,

1. I have received your notice dated [Notice Date] with reference number [Reference No.].
2. I am reviewing the notice and request [a copy of the documents relied upon / a short extension of [number] days / clarification on the amount and the deadline] so that I can respond properly.
3. Please confirm the exact date by which my reply should reach you and the officer to whom it should be addressed.

Place: [City]
Date: [Date]

Yours faithfully,
[Name]
Mobile: [Mobile Number]`,
    },
    sources: [SOURCE_CODES],
    verifyNote: 'Kaghaz did not recognise this notice. Treat this as a checklist, not advice, and verify the position with the issuing authority or a qualified professional.',
  },
}

export const KNOWN_PLAYBOOKS: Playbook[] = (Object.keys(PLAYBOOKS) as NoticeType[])
  .filter((id) => id !== 'unknown')
  .map((id) => PLAYBOOKS[id])
