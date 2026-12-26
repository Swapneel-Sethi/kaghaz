import type { NoticeType } from './types'

/*
  Synthetic sample notices for the demo. Every name, number and amount is
  fictional and each document is marked as a sample. They cover all five
  launch playbooks so judges can test the agent in one click.
*/

export type Sample = {
  id: string
  playbookId: NoticeType
  label: string
  from: string
  blurb: string
  text: string
}

export const SAMPLES: Sample[] = [
  {
    id: 'itr',
    playbookId: 'itr-143-1',
    label: 'Income tax intimation',
    from: 'Income Tax Department · CPC Bengaluru',
    blurb: 'Demand of ₹18,450 from a TDS credit mismatch. 30-day response window.',
    text: `SAMPLE NOTICE — synthetic document for demonstration only

INCOME TAX DEPARTMENT
CENTRALISED PROCESSING CENTRE (CPC), BENGALURU
Intimation under section 143(1) of the Income-tax Act, 1961

PAN: ABCPS1234F
Name: ROHAN SHARMA
Assessment Year: 2025-26
Intimation No.: CPC/2025-26/1431/90873421
Date of Intimation: 18/12/2026

Subject: Intimation u/s 143(1) — demand raised

Your return of income for AY 2025-26 was processed on 18/12/2026. The total income assessed is Rs. 11,42,500 and the tax payable is computed at Rs. 1,18,450 after allowing TDS credit of Rs. 1,00,000. A demand of Rs. 18,450 is raised on account of:
(a) TDS credit claimed under section 194A not reflected in Form 26AS: Rs. 18,450.

You are requested to respond within 30 days from the date of receipt of this intimation. If you agree with the demand, pay the same to avoid interest under section 220(2). No response will be treated as acceptance of the demand.`,
  },
  {
    id: 'gst',
    playbookId: 'gst-asmt-10',
    label: 'GST scrutiny notice',
    from: 'GST Department · FORM GST ASMT-10',
    blurb: 'Excess input tax credit of ₹1,12,300 flagged for Apr–Sep 2026.',
    text: `SAMPLE NOTICE — synthetic document for demonstration only

FORM GST ASMT-10
[See rule 99(1)]
Notice for intimating discrepancies in the return after scrutiny

Reference No.: ASMT/2026-27/00421
Date: 12/12/2026

GSTIN: 27ABCDE1234F1Z5
Legal Name: SHREE TRADERS
Period: April 2026 to September 2026

The discrepancies noticed in your returns are as under:
1. ITC claimed in GSTR-3B: Rs. 8,40,000
2. ITC available in GSTR-2B: Rs. 7,27,700
3. Excess ITC claimed: Rs. 1,12,300

You are hereby directed to explain the discrepancies or pay the amount of tax along with interest. Reply in FORM GST ASMT-11 within a period of thirty days from the date of service of this notice.`,
  },
  {
    id: 'challan',
    playbookId: 'traffic-challan',
    label: 'Traffic e-Challan',
    from: 'Parivahan · State Traffic Police',
    blurb: '₹2,000 over-speeding challan with a court hearing date.',
    text: `SAMPLE NOTICE — synthetic document for demonstration only

e-CHALLAN :: PARIVAHAN
State Traffic Police — Bengaluru City

Challan No.: KA0120261216004789
Vehicle No.: KA 05 MJ 4821
Owner: ROHAN SHARMA
Offence: Over-speeding — 78 km/h in a 50 km/h zone
Location: Outer Ring Road, near Marathahalli
Date & Time of Offence: 20/12/2026, 11:42 AM
Fine Amount: Rs. 2,000

Court: Bengaluru Traffic Court (Virtual Court)
Date of Hearing: 12/02/2027

Pay the challan online at echallan.parivahan.gov.in or appear before the court on the date of hearing. If you do not pay or contest the challan before the hearing date, the case may be referred to the court for further action.`,
  },
  {
    id: 'sarfaesi',
    playbookId: 'sarfaesi-13-2',
    label: 'Bank demand notice',
    from: 'HDFC Bank · Section 13(2) SARFAESI',
    blurb: 'Home loan NPA notice for ₹4,28,650 with a 60-day window.',
    text: `SAMPLE NOTICE — synthetic document for demonstration only

HDFC BANK LIMITED
Recovery & Legal Department

DEMAND NOTICE UNDER SECTION 13(2) OF THE SECURITISATION AND RECONSTRUCTION OF FINANCIAL ASSETS AND ENFORCEMENT OF SECURITY INTEREST ACT, 2002

Date: 10/12/2026
Loan Account No.: HL-44219087
Borrower: ROHAN SHARMA
Secured Asset: Flat No. 402, Green Residency, Pune

Your loan account has been classified as a Non-Performing Asset (NPA). The total overdue amount as on 30/11/2026 is Rs. 4,28,650 (including interest and charges).
This notice requires you to clear the full overdue amount within 60 days from the date of this notice. If you fail to do so, the Bank shall be entitled to take possession of the secured asset under section 13(4) of the SARFAESI Act, 2002, without the intervention of the court.`,
  },
  {
    id: 'rti',
    playbookId: 'rti-first-appeal',
    label: 'RTI reply',
    from: 'Municipal Corporation · RTI reply',
    blurb: 'Incomplete reply to an RTI application. 30 days to file a first appeal.',
    text: `SAMPLE NOTICE — synthetic document for demonstration only

Ward Office, Municipal Corporation
Reply to Right to Information Application

To: Rohan Sharma
RTI Application No.: MUN/RTI/2026/1187
Date of Application: 20/11/2026
Date of Reply: 22/12/2026

With reference to your RTI application seeking details of road repair expenditure in Ward 14, the following information is provided:

Point 1: The work was awarded as per rules.
Point 2: Details are not maintained.

The above reply is complete. No further information can be provided. If you are not satisfied with this reply, you may file a First Appeal before the First Appellate Authority within 30 days.`,
  },
]

export function sampleById(id: string | null | undefined): Sample | undefined {
  return SAMPLES.find((s) => s.id === id)
}
