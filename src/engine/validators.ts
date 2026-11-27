const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export interface ValidationResult {
  valid: boolean;
  reason: string;
}

export interface PanDecodeResult extends ValidationResult {
  entityCode?: string;
  entityType?: string;
  surnameInitial?: string;
}

export interface GstinDecodeResult extends ValidationResult {
  pan?: string;
  panDecoded?: PanDecodeResult;
  stateCode?: string;
  suffix?: string;
}

const PAN_ENTITY_TYPES: Record<string, string> = {
  P: 'Individual',
  C: 'Company',
  H: 'HUF',
  F: 'Firm',
  A: 'AOP',
  T: 'Trust',
  B: 'BOI',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
};

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'aol.com',
]);

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function validateVerhoeff(digits: string): ValidationResult {
  if (!/^\d+$/.test(digits)) {
    return { valid: false, reason: 'Non-digit characters present in Aadhaar candidate' };
  }
  if (digits.length !== 12) {
    return { valid: false, reason: `Expected 12 digits, received ${digits.length}` };
  }
  if (!/^[2-9]/.test(digits)) {
    return { valid: false, reason: 'Failed UIDAI leading-digit 2–9 rule' };
  }
  let c = 0;
  const rev = digits.split('').reverse().map(Number);
  for (let i = 0; i < rev.length; i += 1) {
    c = D[c][P[i % 8][rev[i]]];
  }
  return c === 0
    ? { valid: true, reason: 'Passed UIDAI 2–9 + Verhoeff D5 checksum' }
    : { valid: false, reason: 'Failed Verhoeff D5 checksum' };
}

export function luhnCheck(digits: string): { valid: boolean; sum: number } {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return { valid: sum % 10 === 0, sum };
}

export function validateLuhn(digits: string): boolean {
  return luhnCheck(digits).valid;
}

export function identifyCardNetwork(digits: string): string | null {
  if (/^(60|65|81|82|508|353|356)/.test(digits)) return 'RuPay';
  if (digits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  const first4 = Number(digits.slice(0, 4));
  if (first4 >= 2221 && first4 <= 2720) return 'Mastercard';
  if (/^(34|37)/.test(digits)) return 'Amex';
  if (/^(6011|64[4-9])/.test(digits)) return 'Discover';
  return null;
}

export function decodePan(pan: string): PanDecodeResult {
  const value = pan.trim().toUpperCase();
  if (!/^[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]$/.test(value)) {
    return { valid: false, reason: 'Failed official PAN positional syntax' };
  }
  const entityCode = value[3];
  return {
    valid: true,
    reason: 'Passed official PAN positional syntax',
    entityCode,
    entityType: PAN_ENTITY_TYPES[entityCode],
    surnameInitial: value[4],
  };
}

export function extractGstinPan(gstin: string): GstinDecodeResult {
  const value = gstin.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value)) {
    return { valid: false, reason: 'Failed 15-character GSTIN structure' };
  }
  const pan = value.slice(2, 12);
  const panDecoded = decodePan(pan);
  if (!panDecoded.valid) {
    return { valid: false, reason: 'Embedded PAN failed positional syntax' };
  }
  return {
    valid: true,
    reason: 'GSTIN structure matched; embedded PAN unpacked',
    pan,
    panDecoded,
    stateCode: value.slice(0, 2),
    suffix: value.slice(12),
  };
}

export function classifyIpv4(ip: string): 'private' | 'loopback' | 'link-local' | 'public' {
  const parts = ip.split('.').map(Number);
  if (parts[0] === 10) return 'private';
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return 'private';
  if (parts[0] === 192 && parts[1] === 168) return 'private';
  if (parts[0] === 127) return 'loopback';
  if (parts[0] === 169 && parts[1] === 254) return 'link-local';
  return 'public';
}

export function isPrivateIpv4(ip: string): boolean {
  return classifyIpv4(ip) !== 'public';
}

export function classifyIpv6(ip: string): 'loopback' | 'unique-local' | 'link-local' | 'public' {
  const lower = ip.toLowerCase();
  if (lower === '::1') return 'loopback';
  if (lower.startsWith('fc') || lower.startsWith('fd')) return 'unique-local';
  if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
    return 'link-local';
  }
  return 'public';
}

export function classifyEmailDomain(domain: string): 'personal' | 'corporate' {
  return PERSONAL_EMAIL_DOMAINS.has(domain.trim().toLowerCase()) ? 'personal' : 'corporate';
}

export function formatAadhaar(digits: string): string {
  return digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
}
