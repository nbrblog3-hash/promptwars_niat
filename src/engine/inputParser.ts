import type { CsvParseResult, InputKind } from './types';

export const MAX_FILE_BYTES = 2_000_000;

export function parseCsv(input: string): CsvParseResult {
  const hadBom = input.charCodeAt(0) === 0xfeff;
  const text = hadBom ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let i = 0;

  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  while (i < text.length) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ',') {
      pushField();
      i += 1;
      continue;
    }
    if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      pushRow();
      i += 1;
      continue;
    }
    if (ch === '\n') {
      pushRow();
      i += 1;
      continue;
    }
    field += ch;
    i += 1;
  }

  if (field.length > 0 || row.length > 0) pushRow();
  while (rows.length > 0 && rows[rows.length - 1].every((cell) => cell === '')) rows.pop();

  const width = rows.reduce((max, current) => Math.max(max, current.length), 0);
  const normalized = rows.map((current) =>
    current.length < width ? [...current, ...Array(width - current.length).fill('')] : current,
  );
  const headers = normalized.shift() ?? [];

  return { headers, rows: normalized, delimiter: ',', hadBom };
}

export function serializeCsv(headers: string[], rows: string[][]): string {
  const escape = (value: string) =>
    /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
}

export function countTopLevelCommas(line: string): number {
  let inQuotes = false;
  let count = 0;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') i += 1;
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      count += 1;
    }
  }
  return count;
}

export function detectInputKind(text: string, fileName?: string): InputKind {
  const lower = fileName?.toLowerCase() ?? '';
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.txt')) return 'text';
  const lines = text
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(0, 6);
  if (lines.length >= 2) {
    const counts = lines.map(countTopLevelCommas);
    const first = counts[0];
    if (first > 0 && counts.every((count) => count === first)) return 'csv';
  }
  return 'text';
}

export function isSupportedFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  return (
    name.endsWith('.txt') ||
    name.endsWith('.csv') ||
    mime === 'text/plain' ||
    mime === 'text/csv' ||
    mime === 'application/csv' ||
    mime === 'application/vnd.ms-excel'
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
