import {
  classifyEmailDomain,
  classifyIpv4,
  classifyIpv6,
  decodePan,
  extractGstinPan,
  identifyCardNetwork,
  luhnCheck,
  normalizeDigits,
  validateVerhoeff,
} from './validators';
import { ENTITY_TYPES } from './types';
import type {
  DetectedEntity,
  DetectionResult,
  EntityType,
  SparedCandidate,
} from './types';

const CARD_RE = /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g;
const GSTIN_RE = /\b\d{2}[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g;
const AADHAAR_RE = /(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/g;
const PAN_RE = /\b[A-Z]{3}[PCHFATBLJG][A-Z]\d{4}[A-Z]\b/g;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const IPV4_RE =
  /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?![\d.])/g;
const IPV6_RE =
  /(?<![\w:])(?:(?:[0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}|(?:[0-9A-Fa-f]{1,4}:){1,7}:|(?:[0-9A-Fa-f]{1,4}:){1,6}:[0-9A-Fa-f]{1,4}|(?:[0-9A-Fa-f]{1,4}:){1,5}(?::[0-9A-Fa-f]{1,4}){1,2}|(?:[0-9A-Fa-f]{1,4}:){1,4}(?::[0-9A-Fa-f]{1,4}){1,3}|(?:[0-9A-Fa-f]{1,4}:){1,3}(?::[0-9A-Fa-f]{1,4}){1,4}|(?:[0-9A-Fa-f]{1,4}:){1,2}(?::[0-9A-Fa-f]{1,4}){1,5}|[0-9A-Fa-f]{1,4}:(?:(?::[0-9A-Fa-f]{1,4}){1,6})|:(?:(?::[0-9A-Fa-f]{1,4}){1,7}|:))(?![0-9A-Za-z:])/g;
const INDIAN_PHONE_RE =
  /(?<!\d)(?:(?:\+|00)?91[\s-]?|0[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g;
const E164_RE = /(?<!\d)(?:\+|00)\d{1,3}[\s-]?\d{6,14}(?!\d)/g;

interface Match {
  value: string;
  start: number;
  end: number;
}

interface Candidate extends Match {
  type: EntityType;
  variant?: 'PAN' | 'GSTIN';
  priority: number;
  order: number;
  phoneKind?: 'indian' | 'international';
  validate: (text: string) => CandidateValidation;
}

type CandidateValidation =
  | { valid: true; entity: Omit<DetectedEntity, 'id'> }
  | { valid: false; spared: Omit<SparedCandidate, 'id'> };

function collect(text: string, regex: RegExp): Match[] {
  const re = new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`);
  return Array.from(text.matchAll(re), (m) => {
    const start = m.index ?? 0;
    return { value: m[0], start, end: start + m[0].length };
  });
}

function lastKeyword(context: string, keywords: string[]): { index: number; keyword: string } | null {
  let best: { index: number; keyword: string } | null = null;
  for (const keyword of keywords) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'gi');
    for (const match of context.matchAll(re)) {
      const index = match.index ?? -1;
      if (index > (best?.index ?? -1)) best = { index, keyword };
    }
  }
  return best;
}

function scanCardContext(text: string, start: number) {
  const context = text.slice(Math.max(0, start - 25), start).toLowerCase();
  const negativeKeywords = [
    'order',
    'invoice',
    'imei',
    'tracking',
    'txn',
    'ref',
    'receipt',
    'ticket',
    'batch',
    'serial',
    'account',
    'acct',
  ];
  const positiveKeywords = [
    'card',
    'credit card',
    'debit card',
    'visa',
    'mastercard',
    'master card',
    'rupay',
    'amex',
    'american express',
    'discover',
    'cvv',
  ];
  const negative = lastKeyword(context, negativeKeywords);
  const positive = lastKeyword(context, positiveKeywords);
  const rejected = negative !== null && (positive === null || negative.index > positive.index);
  return { context, negative, positive, rejected };
}

function cardCandidate(match: Match): Candidate | null {
  const digits = normalizeDigits(match.value);
  if (digits.length < 13 || digits.length > 19) return null;
  return {
    ...match,
    type: 'card',
    priority: 1,
    order: 0,
    validate: (text) => {
      const luhn = luhnCheck(digits);
      const network = identifyCardNetwork(digits);
      const context = scanCardContext(text, match.start);
      const bin = digits.slice(0, 6);
      const details: Record<string, string> = {
        digits: String(digits.length),
        binPrefix: bin,
        luhn: luhn.valid ? 'Passed mod-10' : `Failed mod-10 (sum ${luhn.sum})`,
        network: network ?? 'Unknown / non-card IIN',
        context: context.rejected
          ? `Rejected by “${context.negative?.keyword}” context`
          : context.positive
            ? `Card context “${context.positive.keyword}”`
            : 'No negative context',
      };
      if (!luhn.valid) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'card',
            start: match.start,
            end: match.end,
            reason: `Failed Luhn mod-10 checksum (sum ${luhn.sum})`,
            proof: [
              `Length ${digits.length} digits (13–19 supported)`,
              `Luhn mod-10 failed with weighted sum ${luhn.sum}`,
              network ? `BIN ${bin} resembles ${network}` : `Prefix ${digits.slice(0, 4)} is not a supported card IIN`,
            ],
            details,
          },
        };
      }
      if (!network) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'card',
            start: match.start,
            end: match.end,
            reason: `Passed Luhn mod-10 but prefix ${digits.slice(0, 4)} matches no supported IIN/BIN${
              context.rejected ? `; negative context “${context.negative?.keyword}” also present` : ''
            }`,
            proof: [
              `Length ${digits.length} digits`,
              `Luhn mod-10 passed with weighted sum ${luhn.sum}`,
              `Prefix ${bin} does not belong to Visa, Mastercard, Amex, Discover or RuPay`,
              context.rejected
                ? `Negative keyword “${context.negative?.keyword}” appears closer than any card keyword`
                : 'No card-context keyword required for rejection',
            ],
            details,
          },
        };
      }
      if (context.rejected) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'card',
            start: match.start,
            end: match.end,
            reason: `Negative context “${context.negative?.keyword}” is closer than any card keyword`,
            proof: [
              `Length ${digits.length} digits`,
              `Luhn mod-10 passed`,
              `BIN ${bin} → ${network}`,
              `Negative keyword “${context.negative?.keyword}” overrides the BIN match`,
            ],
            details,
          },
        };
      }
      return {
        valid: true,
        entity: {
          type: 'card',
          value: match.value,
          normalized: digits,
          start: match.start,
          end: match.end,
          proof: [
            `Length ${digits.length} digits (13–19 supported)`,
            `Luhn mod-10 passed with weighted sum ${luhn.sum}`,
            `IIN/BIN prefix ${bin} → ${network}`,
            context.positive
              ? `Card context “${context.positive.keyword}” supports the match`
              : 'Negative-context scan found no order, invoice, IMEI, tracking, txn or ref keyword',
          ],
          details: {
            ...details,
            network,
            ...(digits.startsWith('65')
              ? { networkNote: '65 overlaps Discover; resolved to RuPay in Indian card context' }
              : {}),
          },
        },
      };
    },
  };
}

function aadhaarCandidate(match: Match): Candidate {
  return {
    ...match,
    type: 'aadhaar',
    priority: 2,
    order: 0,
    validate: () => {
      const digits = normalizeDigits(match.value);
      const check = validateVerhoeff(digits);
      const leading = digits[0] ?? '—';
      if (!check.valid) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'aadhaar',
            start: match.start,
            end: match.end,
            reason: check.reason,
            proof: [
              `Candidate contains ${digits.length} digits`,
              `Leading digit ${leading}${/^[2-9]/.test(digits) ? ' satisfies' : ' violates'} the UIDAI 2–9 rule`,
              check.reason.includes('Verhoeff')
                ? 'Verhoeff D5 checksum failed'
                : 'Checksum not evaluated beyond the leading-digit failure',
            ],
            details: {
              leadingDigit: leading,
              checksum: check.reason.includes('Verhoeff') ? 'Failed' : 'Not evaluated',
              normalized: digits,
            },
          },
        };
      }
      return {
        valid: true,
        entity: {
          type: 'aadhaar',
          value: match.value,
          normalized: digits,
          start: match.start,
          end: match.end,
          proof: [
            '12-digit structural candidate extracted',
            `UIDAI leading digit ${leading} is within 2–9`,
            'Verhoeff D5 dihedral-group checksum passed',
          ],
          details: {
            leadingDigit: leading,
            checksum: 'Verhoeff D5 passed',
            formatted: digits.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3'),
          },
        },
      };
    },
  };
}

function gstinCandidate(match: Match): Candidate {
  return {
    ...match,
    type: 'pan',
    variant: 'GSTIN',
    priority: 2,
    order: 1,
    validate: () => {
      const decoded = extractGstinPan(match.value);
      if (!decoded.valid || !decoded.pan || !decoded.panDecoded) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'gstin',
            start: match.start,
            end: match.end,
            reason: decoded.reason,
            proof: ['15-character GSTIN structure matched', decoded.reason],
            details: {},
          },
        };
      }
      return {
        valid: true,
        entity: {
          type: 'pan',
          variant: 'GSTIN',
          value: match.value,
          normalized: decoded.pan,
          start: match.start,
          end: match.end,
          proof: [
            '15-character GSTIN structure matched',
            `Embedded PAN ${decoded.pan} unpacked from positions 3–12`,
            `PAN entity code ${decoded.panDecoded.entityCode} → ${decoded.panDecoded.entityType}`,
            `5th character ${decoded.panDecoded.surnameInitial} is the surname/entity initial`,
          ],
          details: {
            stateCode: decoded.stateCode ?? '',
            innerPan: decoded.pan,
            entityCode: decoded.panDecoded.entityCode ?? '',
            entityType: decoded.panDecoded.entityType ?? '',
            surnameInitial: decoded.panDecoded.surnameInitial ?? '',
            suffix: decoded.suffix ?? '',
          },
        },
      };
    },
  };
}

function panCandidate(match: Match): Candidate {
  return {
    ...match,
    type: 'pan',
    variant: 'PAN',
    priority: 3,
    order: 0,
    validate: () => {
      const decoded = decodePan(match.value);
      if (!decoded.valid) {
        return {
          valid: false,
          spared: {
            value: match.value,
            candidateType: 'pan',
            start: match.start,
            end: match.end,
            reason: decoded.reason,
            proof: ['10-character PAN shape matched', decoded.reason],
            details: {},
          },
        };
      }
      return {
        valid: true,
        entity: {
          type: 'pan',
          variant: 'PAN',
          value: match.value,
          normalized: match.value.toUpperCase(),
          start: match.start,
          end: match.end,
          proof: [
            'Official PAN positional syntax matched',
            `4th character ${decoded.entityCode} → ${decoded.entityType}`,
            `5th character ${decoded.surnameInitial} is the surname/entity initial`,
            'No unverified Mod-36 10th-character claim is made',
          ],
          details: {
            entityCode: decoded.entityCode ?? '',
            entityType: decoded.entityType ?? '',
            surnameInitial: decoded.surnameInitial ?? '',
          },
        },
      };
    },
  };
}

function emailCandidate(match: Match): Candidate {
  return {
    ...match,
    type: 'email',
    priority: 4,
    order: 0,
    validate: () => {
      const at = match.value.lastIndexOf('@');
      const domain = at >= 0 ? match.value.slice(at + 1) : '';
      const domainClass = classifyEmailDomain(domain);
      return {
        valid: true,
        entity: {
          type: 'email',
          value: match.value,
          normalized: match.value.trim().toLowerCase(),
          start: match.start,
          end: match.end,
          proof: [
            'RFC-style local@domain shape matched',
            `Domain ${domain} classified as ${domainClass}`,
            'Normalized to lowercase for deterministic pseudonymization',
          ],
          details: {
            domain,
            domainClass,
            normalized: match.value.trim().toLowerCase(),
          },
        },
      };
    },
  };
}

function ipv6Candidate(match: Match): Candidate {
  return {
    ...match,
    type: 'ip',
    priority: 4,
    order: 1,
    validate: () => {
      const scope = classifyIpv6(match.value);
      return {
        valid: true,
        entity: {
          type: 'ip',
          value: match.value,
          normalized: match.value.trim().toLowerCase(),
          start: match.start,
          end: match.end,
          proof: [
            'Full or compressed IPv6 structure matched',
            `Address scope classified as ${scope}`,
            'Masked by default; scope shown in the forensic inspector',
          ],
          details: { version: 'IPv6', scope },
        },
      };
    },
  };
}

function ipv4Candidate(match: Match): Candidate {
  return {
    ...match,
    type: 'ip',
    priority: 4,
    order: 2,
    validate: () => {
      const scope = classifyIpv4(match.value);
      return {
        valid: true,
        entity: {
          type: 'ip',
          value: match.value,
          normalized: match.value.trim(),
          start: match.start,
          end: match.end,
          proof: [
            'Four octets validated in the 0–255 range',
            `Scope classified as ${scope}`,
            scope === 'private'
              ? 'RFC 1918 private address range'
              : scope === 'public'
                ? 'Publicly routable address'
                : `${scope} address range`,
          ],
          details: { version: 'IPv4', scope },
        },
      };
    },
  };
}

function phoneCandidate(match: Match, kind: 'indian' | 'international'): Candidate {
  return {
    ...match,
    type: 'phone',
    priority: 5,
    order: kind === 'indian' ? 0 : 1,
    phoneKind: kind,
    validate: () => {
      const digits = normalizeDigits(match.value);
      const countryCode =
        kind === 'indian'
          ? '91'
          : (match.value.replace(/^00/, '+').match(/^\+(\d{1,3})/)?.[1] ?? '');
      return {
        valid: true,
        entity: {
          type: 'phone',
          value: match.value,
          normalized: digits,
          start: match.start,
          end: match.end,
          proof: [
            'Strict (?<!\\d) … (?!\\d) digit boundaries passed',
            kind === 'indian'
              ? 'Indian mobile prefix 6–9 matched'
              : `E.164 international shape matched${countryCode ? ` (country code +${countryCode})` : ''}`,
            `Normalized to ${digits.length} digits for pseudonymization`,
          ],
          details: {
            kind: kind === 'indian' ? 'Indian mobile' : 'E.164 international',
            countryCode,
            digits,
          },
        },
      };
    },
  };
}

function buildCandidates(text: string): Candidate[] {
  const candidates: Candidate[] = [];

  for (const match of collect(text, CARD_RE)) {
    const candidate = cardCandidate(match);
    if (candidate) candidates.push(candidate);
  }
  for (const match of collect(text, GSTIN_RE)) candidates.push(gstinCandidate(match));
  for (const match of collect(text, AADHAAR_RE)) candidates.push(aadhaarCandidate(match));
  for (const match of collect(text, PAN_RE)) candidates.push(panCandidate(match));
  for (const match of collect(text, EMAIL_RE)) candidates.push(emailCandidate(match));
  for (const match of collect(text, IPV6_RE)) candidates.push(ipv6Candidate(match));
  for (const match of collect(text, IPV4_RE)) candidates.push(ipv4Candidate(match));
  for (const match of collect(text, INDIAN_PHONE_RE)) candidates.push(phoneCandidate(match, 'indian'));
  for (const match of collect(text, E164_RE)) candidates.push(phoneCandidate(match, 'international'));

  return candidates.sort(
    (a, b) =>
      a.priority - b.priority ||
      b.end - b.start - (a.end - a.start) ||
      a.order - b.order ||
      a.start - b.start,
  );
}

function overlaps(ranges: Array<[number, number]>, start: number, end: number): boolean {
  return ranges.some(([s, e]) => start < e && end > s);
}

export function detectEntities(text: string): DetectionResult {
  const candidates = buildCandidates(text);
  const blocked: Array<[number, number]> = [];
  const entities: DetectedEntity[] = [];
  const spared: SparedCandidate[] = [];

  for (const candidate of candidates) {
    if (overlaps(blocked, candidate.start, candidate.end)) continue;
    const validation = candidate.validate(text);
    blocked.push([candidate.start, candidate.end]);
    if (validation.valid) {
      entities.push({ ...validation.entity, id: '' });
    } else {
      spared.push({ ...validation.spared, id: '' });
    }
  }

  const sortedEntities = entities
    .sort((a, b) => a.start - b.start)
    .map((entity, index) => ({ ...entity, id: `e${index}` }));
  const sortedSpared = spared
    .sort((a, b) => a.start - b.start)
    .map((candidate, index) => ({ ...candidate, id: `s${index}` }));

  return { entities: sortedEntities, spared: sortedSpared };
}

export function countEntities(entities: DetectedEntity[]): Record<EntityType, number> {
  const counts = Object.fromEntries(ENTITY_TYPES.map((type) => [type, 0])) as Record<
    EntityType,
    number
  >;
  for (const entity of entities) counts[entity.type] += 1;
  return counts;
}
