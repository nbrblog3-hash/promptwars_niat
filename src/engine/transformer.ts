import { normalizeDigits } from './validators';
import type {
  DetectedEntity,
  EntityType,
  PseudonymRegistry,
  RedactionMode,
  Segment,
  TransformResult,
} from './types';

const PREFIX: Record<EntityType, string> = {
  email: 'USER',
  phone: 'PHONE',
  ip: 'IP',
  pan: 'PAN',
  aadhaar: 'AADHAAR',
  card: 'CARD',
};

const TYPE_LABEL: Record<EntityType, string> = {
  email: 'EMAIL',
  phone: 'PHONE',
  ip: 'IP',
  pan: 'PAN',
  aadhaar: 'AADHAAR',
  card: 'CARD',
};

export function createPseudonymRegistry(entities: DetectedEntity[] = []): PseudonymRegistry {
  const map = new Map<string, string>();
  const counters: Record<EntityType, number> = {
    email: 0,
    phone: 0,
    ip: 0,
    pan: 0,
    aadhaar: 0,
    card: 0,
  };
  const next = (type: EntityType, normalized: string) => {
    const key = `${type}::${normalized}`;
    const existing = map.get(key);
    if (existing) return existing;
    counters[type] += 1;
    const id = `${PREFIX[type]}_${String(counters[type]).padStart(2, '0')}`;
    map.set(key, id);
    return id;
  };
  const registry: PseudonymRegistry = { map, counters, next };
  for (const entity of entities) next(entity.type, entity.normalized);
  return registry;
}

function maskEmail(value: string): string {
  const at = value.lastIndexOf('@');
  const local = at >= 0 ? value.slice(0, at) : value;
  const domain = at >= 0 ? value.slice(at + 1) : '';
  const domainParts = domain.split('.');
  const tld = domainParts.length > 1 ? domainParts[domainParts.length - 1] : '';
  const domainFirst = domainParts[0] ?? '';
  const first = local[0] ?? '';
  const last = local.length > 1 ? local[local.length - 1] : first;
  return `${first}***${last}@${domainFirst}***.${tld}`;
}

function maskPhone(value: string): string {
  const digits = normalizeDigits(value);
  const last4 = digits.slice(-4);
  const trimmed = value.trim();
  let prefix = '';
  if (trimmed.startsWith('+')) {
    const match = trimmed.match(/^\+(\d{1,3})/);
    prefix = match ? `+${match[1]}-` : '+';
  } else if (trimmed.startsWith('00')) {
    const match = trimmed.match(/^00(\d{1,3})/);
    prefix = match ? `+${match[1]}-` : '+';
  } else if (trimmed.startsWith('0')) {
    prefix = '0-';
  } else if (/^91\d{10}$/.test(digits)) {
    prefix = '+91-';
  }
  return `${prefix}XXXXXX${last4}`;
}

function maskIp(value: string): string {
  if (value.includes('.')) {
    const octets = value.split('.');
    return `${octets[0]}.${octets[1]}.*.*`;
  }
  const parts = value.split(':');
  return `${parts.slice(0, 2).join(':')}:****:****`;
}

function maskPan(entity: DetectedEntity): string {
  if (entity.variant === 'GSTIN') {
    const inner = entity.details.innerPan || entity.normalized;
    const state = entity.value.slice(0, 2);
    const suffix = entity.value.slice(12);
    return `${state}XXXXX${inner.slice(5, 9)}X${suffix}`;
  }
  return `XXXXX${entity.value.slice(5, 9)}X`;
}

function maskAadhaar(value: string): string {
  const digits = normalizeDigits(value);
  return `XXXX XXXX ${digits.slice(-4)}`;
}

function maskCard(value: string): string {
  const digits = normalizeDigits(value);
  return `**** **** **** ${digits.slice(-4)}`;
}

export function getPartialMask(entity: DetectedEntity): string {
  switch (entity.type) {
    case 'email':
      return maskEmail(entity.value);
    case 'phone':
      return maskPhone(entity.value);
    case 'ip':
      return maskIp(entity.value);
    case 'pan':
      return maskPan(entity);
    case 'aadhaar':
      return maskAadhaar(entity.value);
    case 'card':
      return maskCard(entity.value);
  }
}

export function getFullMask(entity: DetectedEntity, typed: boolean): string {
  if (!typed) return '[REDACTED]';
  if (entity.variant === 'GSTIN') return '[REDACTED_GSTIN]';
  return `[REDACTED_${TYPE_LABEL[entity.type]}]`;
}

export interface TransformOptions {
  typed?: boolean;
  registry?: PseudonymRegistry;
}

export function transformText(
  text: string,
  entities: DetectedEntity[],
  mode: RedactionMode,
  options: TransformOptions = {},
): TransformResult {
  const registry = options.registry ?? createPseudonymRegistry(entities);
  const sorted = [...entities].sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let cursor = 0;

  for (const entity of sorted) {
    if (entity.start < cursor || entity.end > text.length) continue;
    if (entity.start > cursor) segments.push({ text: text.slice(cursor, entity.start) });
    const replacement =
      mode === 'full'
        ? getFullMask(entity, Boolean(options.typed))
        : mode === 'partial'
          ? getPartialMask(entity)
          : registry.next(entity.type, entity.normalized);
    segments.push({ text: replacement, entityId: entity.id });
    cursor = entity.end;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  if (segments.length === 0) segments.push({ text });

  return { text: segments.map((segment) => segment.text).join(''), segments };
}

export function computeUtilityRetained(inputLength: number, entities: DetectedEntity[]): number {
  if (inputLength <= 0) return 100;
  const piiCharacters = entities.reduce((sum, entity) => sum + (entity.end - entity.start), 0);
  return Math.max(0, Math.min(100, 100 * (1 - piiCharacters / inputLength)));
}
