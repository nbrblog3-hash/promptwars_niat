import type {
  CsvAnonymityGroup,
  CsvAnonymityReport,
  MosaicReport,
  Population,
  PopulationId,
  QIKind,
  QIMatch,
} from './types';

export const POPULATIONS: Population[] = [
  { id: 'pune', label: 'Pune Metro', short: 'Pune', population: 7_000_000 },
  { id: 'national', label: 'India national', short: 'India', population: 1_400_000_000 },
  { id: 'org', label: 'Organisation cohort', short: 'Org', population: 5_000 },
];

const QI_PATTERNS: Array<{
  kind: QIKind;
  label: string;
  bits: number;
  regex: RegExp;
  normalize: (value: string) => string;
}> = [
  {
    kind: 'pin',
    label: 'PIN code',
    bits: 7.2,
    regex: /\b[1-8]\d{5}\b/g,
    normalize: (value) => value.replace(/\D/g, ''),
  },
  {
    kind: 'dob',
    label: 'Exact date of birth',
    bits: 14.6,
    regex: /\b\d{2}[/-]\d{2}[/-]\d{4}\b/g,
    normalize: (value) => value,
  },
  {
    kind: 'age',
    label: 'Explicit age',
    bits: 6.3,
    regex: /\bage\s*:?\s*\d{2}(?!\s*[–-]\s*\d{2})\b/gi,
    normalize: (value) => value.match(/\d{2}/)?.[0] ?? value,
  },
  {
    kind: 'gender',
    label: 'Gender term',
    bits: 1.0,
    regex: /\b(male|female|non-binary)\b/gi,
    normalize: (value) => value.toLowerCase(),
  },
  {
    kind: 'person',
    label: 'Unmasked individual name',
    bits: 8.5,
    regex: /\b(Rohan\s+Sharma|Priya\s+Nair|Ananya\s+Rao|Arjun\s+Desai|Meera\s+Iyer|Kabir\s+Singh|Sara\s+Khan|Vikram\s+Patil|Neha\s+Joshi|Aditya\s+Kulkarni|Isha\s+Mehta|Dev\s+Malhotra|Ritu\s+Verma|Omkar\s+Deshpande|Tara\s+Bose)\b/gi,
    normalize: (value) => value.toLowerCase(),
  },
  {
    kind: 'location',
    label: 'City / locality reference',
    bits: 5.5,
    regex: /\b(Kothrud,\s*Pune|Kothrud|Pune|Maharashtra|Baner|Hinjawadi|Shivajinagar|Viman\s*Nagar|Aundh|Hadapsar|Kalyani\s*Nagar)\b/gi,
    normalize: (value) => value.toLowerCase(),
  },
  {
    kind: 'pin_generalized',
    label: 'Generalized PIN prefix',
    bits: 2.0,
    regex: /\b[1-8]\d{2}xxx\b/gi,
    normalize: (value) => value.toLowerCase(),
  },
  {
    kind: 'age_band',
    label: 'Generalized age band',
    bits: 3.0,
    regex: /\bAge\s*:?\s*(\d{2})[–-](\d{2})\b/gi,
    normalize: (value) => value.replace(/\s+/g, ' ').toLowerCase(),
  },
];

export function getPopulation(id: PopulationId): Population {
  return POPULATIONS.find((population) => population.id === id) ?? POPULATIONS[0];
}

export function computeThresholdBits(population: number): number {
  return Math.log2(population);
}

export function computeCohortSize(population: number, bits: number): number {
  return Math.max(1, Math.floor(population / Math.pow(2, bits)));
}

export function scanQuasiIdentifiers(text: string): {
  matches: QIMatch[];
  distinct: QIMatch[];
  totalBits: number;
} {
  const matches: QIMatch[] = [];
  for (const pattern of QI_PATTERNS) {
    const regex = new RegExp(
      pattern.regex.source,
      pattern.regex.flags.includes('g') ? pattern.regex.flags : `${pattern.regex.flags}g`,
    );
    for (const match of text.matchAll(regex)) {
      const start = match.index ?? 0;
      const value = match[0];
      const normalized = pattern.normalize(value);
      matches.push({
        id: '',
        kind: pattern.kind,
        label: pattern.label,
        value,
        start,
        end: start + value.length,
        bits: pattern.bits,
        key: `${pattern.kind}:${normalized}`,
        occurrences: 1,
      });
    }
  }

  matches.sort((a, b) => a.start - b.start);
  const distinctMap = new Map<string, QIMatch>();
  for (const match of matches) {
    const existing = distinctMap.get(match.key);
    if (existing) existing.occurrences += 1;
    else distinctMap.set(match.key, { ...match });
  }
  const distinct = [...distinctMap.values()];
  const totalBits = distinct.reduce((sum, match) => sum + match.bits, 0);

  return {
    matches: matches.map((match, index) => ({ ...match, id: `q${index}` })),
    distinct: distinct.map((match, index) => ({ ...match, id: `d${index}` })),
    totalBits,
  };
}

export function buildMosaicReport(text: string, populationId: PopulationId = 'pune'): MosaicReport {
  const scan = scanQuasiIdentifiers(text);
  const population = getPopulation(populationId);
  const thresholdBits = computeThresholdBits(population.population);
  const cohortSize = computeCohortSize(population.population, scan.totalBits);
  const risk =
    scan.totalBits >= thresholdBits
      ? 'critical'
      : scan.totalBits >= thresholdBits * 0.8
        ? 'elevated'
        : 'safe';
  const formula =
    scan.distinct.length > 0
      ? scan.distinct.map((match) => match.bits.toFixed(1)).join(' + ')
      : '0.0';
  const generalizedCount = scan.distinct.filter(
    (match) => match.kind === 'pin_generalized' || match.kind === 'age_band',
  ).length;

  return {
    matches: scan.matches,
    distinct: scan.distinct,
    totalBits: scan.totalBits,
    populationId,
    populationLabel: population.label,
    population: population.population,
    thresholdBits,
    cohortSize,
    risk,
    formula,
    generalizedCount,
  };
}

function dobToAgeBand(value: string, restrictIsoToAdults: boolean): string | null {
  let year: number;
  let month: number;
  let day: number;
  const dayFirst = value.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (dayFirst) {
    day = Number(dayFirst[1]);
    month = Number(dayFirst[2]);
    year = Number(dayFirst[3]);
  } else {
    const yearFirst = value.match(/^(\d{4})[/-](\d{2})[/-](\d{2})$/);
    if (!yearFirst) return null;
    year = Number(yearFirst[1]);
    month = Number(yearFirst[2]);
    day = Number(yearFirst[3]);
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) {
    age -= 1;
  }
  if (age < 0 || age > 120) return null;
  if (restrictIsoToAdults && age < 10) return null;
  const band = Math.floor(age / 10) * 10;
  return `Age ${band}–${band + 9}`;
}

export function generalizeQuasiIdentifiers(text: string): { text: string; changed: number } {
  let changed = 0;
  let output = text.replace(/\b\d{2}[/-]\d{2}[/-]\d{4}\b/g, (match) => {
    const band = dobToAgeBand(match, false);
    if (!band) return match;
    changed += 1;
    return band;
  });
  output = output.replace(/\b\d{4}[/-]\d{2}[/-]\d{2}\b/g, (match) => {
    const band = dobToAgeBand(match, true);
    if (!band) return match;
    changed += 1;
    return band;
  });
  output = output.replace(/\bage\s*:?\s*(\d{2})(?!\s*[–-]\s*\d{2})\b/gi, (match, age) => {
    const numeric = Number(age);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 120) return match;
    changed += 1;
    const band = Math.floor(numeric / 10) * 10;
    return `Age ${band}–${band + 9}`;
  });
  output = output.replace(/\b([1-8]\d{2})\d{3}\b/g, (_match, prefix: string) => {
    changed += 1;
    return `${prefix}xxx`;
  });
  // Generalize specific Pune locations to broader region
  output = output.replace(/\b(Kothrud,\s*Pune|Kothrud|Baner|Hinjawadi|Shivajinagar|Viman\s*Nagar|Aundh|Hadapsar|Kalyani\s*Nagar)\b/gi, () => {
    changed += 1;
    return 'Western Metro Region';
  });
  // Generalize unmasked prominent person names to role tokens if surviving
  output = output.replace(/\b(Rohan\s+Sharma|Priya\s+Nair|Ananya\s+Rao|Arjun\s+Desai|Meera\s+Iyer|Kabir\s+Singh|Sara\s+Khan|Vikram\s+Patil|Neha\s+Joshi|Aditya\s+Kulkarni|Isha\s+Mehta|Dev\s+Malhotra|Ritu\s+Verma|Omkar\s+Deshpande|Tara\s+Bose)\b/gi, () => {
    changed += 1;
    return '[PERSON_COHORT]';
  });
  return { text: output, changed };
}

const QI_TOKENS = new Set([
  'pin',
  'zip',
  'zipcode',
  'postal',
  'dob',
  'birth',
  'birthdate',
  'age',
  'gender',
  'sex',
  'city',
  'dept',
  'department',
]);

function headerTokens(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function isQiHeader(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    headerTokens(name).some((token) => QI_TOKENS.has(token)) ||
    lower.includes('birth') ||
    lower.includes('zip')
  );
}

export function detectQiColumns(headers: string[]): { index: number; name: string }[] {
  return headers
    .map((name, index) => ({ name, index }))
    .filter(({ name }) => isQiHeader(name));
}

export function detectSensitiveColumn(headers: string[]): { index: number; name: string } | null {
  const keys = [
    'diagnosis',
    'condition',
    'disease',
    'ailment',
    'treatment',
    'medication',
    'prescription',
  ];
  for (let index = 0; index < headers.length; index += 1) {
    const lower = headers[index].toLowerCase();
    if (keys.some((key) => lower.includes(key))) return { index, name: headers[index] };
  }
  return null;
}

export function analyzeCsvAnonymity(
  _headers: string[],
  rows: string[][],
  qiColumns: { index: number; name: string }[],
  sensitiveColumn: { index: number; name: string } | null,
): CsvAnonymityReport {
  const rowGroupSize = new Array(rows.length).fill(0);
  const rowIsUnique = new Array(rows.length).fill(false);

  if (rows.length === 0) {
    return {
      qiColumns,
      sensitiveColumn,
      groups: [],
      minK: 0,
      uniqueRowIndices: [],
      minLDiversity: 0,
      homogeneousGroups: 0,
      rowGroupSize,
      rowIsUnique,
    };
  }

  const groupsMap = new Map<string, CsvAnonymityGroup>();
  rows.forEach((row, rowIndex) => {
    const values = qiColumns.map((column) => (row[column.index] ?? '').trim().toLowerCase());
    const key = values.join('␟');
    const existing = groupsMap.get(key);
    const sensitiveValue = sensitiveColumn ? (row[sensitiveColumn.index] ?? '').trim() : '';
    if (existing) {
      existing.rowIndices.push(rowIndex);
      existing.count += 1;
      if (sensitiveValue && !existing.sensitiveValues.includes(sensitiveValue)) {
        existing.sensitiveValues.push(sensitiveValue);
      }
    } else {
      groupsMap.set(key, {
        key,
        values,
        rowIndices: [rowIndex],
        count: 1,
        sensitiveValues: sensitiveValue ? [sensitiveValue] : [],
        lDiversity: 0,
      });
    }
  });

  const groups = [...groupsMap.values()].sort((a, b) => a.rowIndices[0] - b.rowIndices[0]);
  for (const group of groups) {
    group.lDiversity = group.sensitiveValues.length;
    for (const rowIndex of group.rowIndices) {
      rowGroupSize[rowIndex] = group.count;
      rowIsUnique[rowIndex] = group.count === 1;
    }
  }

  const uniqueRowIndices = groups
    .filter((group) => group.count === 1)
    .flatMap((group) => group.rowIndices)
    .sort((a, b) => a - b);
  const minK = groups.reduce((min, group) => Math.min(min, group.count), groups[0]?.count ?? 0);
  const groupsWithSensitive = groups.filter((group) => group.sensitiveValues.length > 0);
  const minLDiversity =
    groupsWithSensitive.length > 0
      ? groupsWithSensitive.reduce((min, group) => Math.min(min, group.lDiversity), Infinity)
      : 0;
  const homogeneousGroups = groups.filter(
    (group) => group.sensitiveValues.length > 0 && group.lDiversity === 1,
  ).length;

  return {
    qiColumns,
    sensitiveColumn,
    groups,
    minK,
    uniqueRowIndices,
    minLDiversity,
    homogeneousGroups,
    rowGroupSize,
    rowIsUnique,
  };
}

function generalizePinCell(value: string): { value: string; changed: boolean } {
  const trimmed = value.trim();
  if (/^[1-8]\d{2}xxx$/i.test(trimmed)) return { value: trimmed, changed: false };
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 6 && /^[1-8]/.test(digits)) {
    return { value: `${digits.slice(0, 3)}xxx`, changed: true };
  }
  return { value, changed: false };
}

function generalizeDobCell(value: string): { value: string; changed: boolean } {
  const trimmed = value.trim();
  const band = dobToAgeBand(trimmed, true);
  if (!band) return { value, changed: false };
  return { value: band, changed: true };
}

function generalizeAgeCell(value: string): { value: string; changed: boolean } {
  const trimmed = value.trim();
  if (/^Age\s*:?\s*\d{2}[–-]\d{2}$/i.test(trimmed)) return { value: trimmed, changed: false };
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric >= 0 && numeric <= 120) {
    const band = Math.floor(numeric / 10) * 10;
    return { value: `Age ${band}–${band + 9}`, changed: true };
  }
  return { value, changed: false };
}

export function isGeneralizableHeader(name: string): boolean {
  const lower = name.toLowerCase();
  const tokens = headerTokens(name);
  return (
    lower.includes('pin') ||
    lower.includes('zip') ||
    lower.includes('postal') ||
    lower.includes('dob') ||
    lower.includes('birth') ||
    tokens.includes('age')
  );
}

export function generalizeCsvRows(
  headers: string[],
  rows: string[][],
): { rows: string[][]; changed: boolean[][]; changedCount: number } {
  let changedCount = 0;
  const changed: boolean[][] = [];
  const generalizedRows = rows.map((row) =>
    row.map((cell, columnIndex) => {
      const header = headers[columnIndex] ?? '';
      const lower = header.toLowerCase();
      const tokens = headerTokens(header);
      let result = { value: cell, changed: false };
      if (lower.includes('pin') || lower.includes('zip') || lower.includes('postal')) {
        result = generalizePinCell(cell);
      } else if (lower.includes('dob') || lower.includes('birth')) {
        result = generalizeDobCell(cell);
      } else if (tokens.includes('age')) {
        result = generalizeAgeCell(cell);
      }
      if (result.changed) changedCount += 1;
      return result;
    }),
  );
  for (const row of generalizedRows) changed.push(row.map((entry) => entry.changed));
  return {
    rows: generalizedRows.map((row) => row.map((entry) => entry.value)),
    changed,
    changedCount,
  };
}
