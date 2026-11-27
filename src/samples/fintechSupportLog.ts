import type { InputKind } from '../engine/types';

export interface Sample {
  id: string;
  title: string;
  description: string;
  meta: string;
  fileName: string;
  kind: InputKind;
  text: string;
}

export const FINTECH_SUPPORT_LOG: Sample = {
  id: 'fintech-prose',
  title: 'Noisy fintech support log',
  description: 'Prose escalation with all six PII types, three spared traps and surviving quasi-identifiers.',
  meta: 'Prose · 6 categories · 3 traps',
  fileName: 'finpay-support-escalation.txt',
  kind: 'text',
  text: `FINPAY SUPPORT ESCALATION — TICKET #MZ-4417
Ticket opened: 2026-11-12 | Channel: Priority chat

Customer: Rohan Sharma <rohan.sharma@finpay.in>
Contact: +91-9820112233
Location: Kothrud, Pune, PIN 411045
DOB: 14/08/1991 | Gender: Male
Last login IP: 103.21.58.192

Payment note: RuPay card 6521 4800 9312 4585 was declined twice.
Order ID: 9102483756192049 (Luhn-passing order reference — do not mask)
Aadhaar KYC: 4829 3104 7561
Trap record (leading zero): 0829 3104 7567
Invoice reference: 4829 3104 7568
GSTIN on merchant invoice: 27BKGPS4821M1Z5
Merchant PAN on file: BKGPS4821M
Escalation owner: Priya Nair <priya.nair@gmail.com>

Internal note: The same customer email rohan.sharma@finpay.in appears on two tickets.
Resolution: Verify card BIN, re-run KYC checksum, and avoid over-masking the order reference.
`,
};
