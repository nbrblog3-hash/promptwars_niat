export const ENTITY_TYPES = ['email', 'phone', 'ip', 'pan', 'aadhaar', 'card'] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];
export type RedactionMode = 'full' | 'partial' | 'pseudonym';
export type InputKind = 'text' | 'csv';
export type PopulationId = 'pune' | 'national' | 'org';

export interface CellRef {
  row: number;
  col: number;
  header: string;
}

export interface DetectedEntity {
  id: string;
  type: EntityType;
  value: string;
  normalized: string;
  start: number;
  end: number;
  proof: string[];
  details: Record<string, string>;
  variant?: 'PAN' | 'GSTIN';
  cell?: CellRef;
}

export interface SparedCandidate {
  id: string;
  value: string;
  candidateType: 'aadhaar' | 'card' | 'gstin' | 'pan';
  start: number;
  end: number;
  reason: string;
  proof: string[];
  details: Record<string, string>;
  cell?: CellRef;
}

export interface DetectionResult {
  entities: DetectedEntity[];
  spared: SparedCandidate[];
}

export interface Segment {
  text: string;
  entityId?: string;
}

export interface TransformResult {
  text: string;
  segments: Segment[];
}

export interface PseudonymRegistry {
  map: Map<string, string>;
  counters: Record<EntityType, number>;
  next: (type: EntityType, normalized: string) => string;
}

export type QIKind =
  | 'pin'
  | 'dob'
  | 'age'
  | 'gender'
  | 'person'
  | 'location'
  | 'pin_generalized'
  | 'age_band';

export interface QIMatch {
  id: string;
  kind: QIKind;
  label: string;
  value: string;
  start: number;
  end: number;
  bits: number;
  key: string;
  occurrences: number;
}

export interface MosaicReport {
  matches: QIMatch[];
  distinct: QIMatch[];
  totalBits: number;
  populationId: PopulationId;
  populationLabel: string;
  population: number;
  thresholdBits: number;
  cohortSize: number;
  risk: 'safe' | 'elevated' | 'critical';
  formula: string;
  generalizedCount: number;
}

export interface Population {
  id: PopulationId;
  label: string;
  short: string;
  population: number;
}

export interface CsvParseResult {
  headers: string[];
  rows: string[][];
  delimiter: ',';
  hadBom: boolean;
}

export interface CsvAnonymityGroup {
  key: string;
  values: string[];
  rowIndices: number[];
  count: number;
  sensitiveValues: string[];
  lDiversity: number;
}

export interface CsvAnonymityReport {
  qiColumns: { index: number; name: string }[];
  sensitiveColumn: { index: number; name: string } | null;
  groups: CsvAnonymityGroup[];
  minK: number;
  uniqueRowIndices: number[];
  minLDiversity: number;
  homogeneousGroups: number;
  rowGroupSize: number[];
  rowIsUnique: boolean[];
}

export interface CsvBaseAnalysis {
  parse: CsvParseResult;
  headerNormalized: string[];
  qiColumns: { index: number; name: string }[];
  sensitiveColumn: { index: number; name: string } | null;
  cellEntities: DetectedEntity[][][];
  cellSpared: SparedCandidate[][][];
  entities: DetectedEntity[];
  spared: SparedCandidate[];
  registry: PseudonymRegistry;
}

export interface CsvOutput {
  sanitizedRows: string[][];
  cellSegments: Segment[][][];
  generalizedRows: string[][];
  generalizedCells: boolean[][];
  anonymity: CsvAnonymityReport;
  generalizedAnonymity: CsvAnonymityReport;
  displayRows: string[][];
  displayAnonymity: CsvAnonymityReport;
  generalizationChangedCount: number;
  generalized: boolean;
}

export interface AttackVectorResult {
  id: 'fetch' | 'xhr' | 'beacon';
  label: string;
  endpoint: string;
  status: 'blocked' | 'attempted' | 'pending';
  directive?: string;
  detail: string;
}

export interface AttackRun {
  id: string;
  timestamp: string;
  canary: string;
  cspEnforced: boolean;
  vectors: AttackVectorResult[];
  blockedCount: number;
}

export interface CspViolation {
  id: string;
  timestamp: string;
  directive: string;
  blockedURI: string;
  disposition: string;
  sourceFile?: string;
  lineNumber?: number;
}

export interface ResourceAudit {
  totalResources: number;
  externalResources: number;
  externalBytes: number;
  externalEntries: { name: string; initiatorType: string; transferSize: number }[];
  cspEnforced: boolean;
  cspPolicy: string | null;
}

export interface AuditReceipt {
  app: string;
  version: string;
  timestamp: string;
  inputSha256: string;
  outputSha256: string;
  mode: RedactionMode;
  typedLabels: boolean;
  generalized: boolean;
  inputKind: InputKind;
  entityCounts: Record<EntityType, number>;
  totalRedacted: number;
  sparedCount: number;
  residualBits: number | null;
  cohortSize: number | null;
  csvMinK: number | null;
  csvUniqueRows: number | null;
  cspPolicy: string;
  cspEnforced: boolean;
  outboundBytes: number;
  externalResourceCount: number;
  blockedAttackVectors: string[];
}

export type SessionEventTone = 'info' | 'success' | 'warning' | 'danger';

export interface SessionEvent {
  id: string;
  timestamp: string;
  tone: SessionEventTone;
  title: string;
  detail: string;
}
