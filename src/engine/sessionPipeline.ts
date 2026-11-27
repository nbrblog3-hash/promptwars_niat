import { analyzeCsvInput, buildCsvOutput } from './csvAnalyzer';
import { countEntities, detectEntities } from './detector';
import { serializeCsv } from './inputParser';
import { buildMosaicReport, generalizeQuasiIdentifiers } from './mosaicAuditor';
import { computeUtilityRetained, transformText } from './transformer';
import { createAuditReceipt, getResourceAudit, sha256 } from './zeroEgressGuard';
import {
  ENTITY_TYPES,
  type AttackRun,
  type AuditReceipt,
  type CsvBaseAnalysis,
  type CsvOutput,
  type DetectedEntity,
  type EntityType,
  type InputKind,
  type MosaicReport,
  type PopulationId,
  type RedactionMode,
  type Segment,
  type SparedCandidate,
} from './types';

export type CategoryFilterMap = Record<EntityType, boolean>;

export function createAllEnabledCategories(): CategoryFilterMap {
  return Object.fromEntries(ENTITY_TYPES.map((type) => [type, true])) as CategoryFilterMap;
}

export interface SessionInputs {
  rawText: string;
  fileName: string;
  inputKind: InputKind;
  mode: RedactionMode;
  typed: boolean;
  xray: boolean;
  generalized: boolean;
  populationId: PopulationId;
  enabledCategories?: CategoryFilterMap;
}

export interface EvaluatedSession {
  allEntities: DetectedEntity[];
  entities: DetectedEntity[];
  filteredOutCount: number;
  spared: SparedCandidate[];
  allCounts: Record<EntityType, number>;
  counts: Record<EntityType, number>;
  utility: number;
  sanitizedText: string;
  segments: Segment[];
  inputMosaic: MosaicReport | null;
  outputMosaic: MosaicReport | null;
  generalizationChangedCount: number;
  csvBase: CsvBaseAnalysis | null;
  csvOutput: CsvOutput | null;
  highRisk: boolean;
}

/** Evaluates either prose or CSV inputs synchronously through detection, category filtering, redaction, and mosaic auditing. */
export function evaluateSession(session: SessionInputs): EvaluatedSession {
  const { rawText, inputKind, mode, typed, generalized, populationId } = session;
  const activeFilter = session.enabledCategories ?? createAllEnabledCategories();

  if (inputKind === 'csv') {
    const baseRaw = analyzeCsvInput(rawText);
    const allEntities = baseRaw.entities;
    const filteredEntities = allEntities.filter((e) => activeFilter[e.type]);
    const filteredCellEntities = baseRaw.cellEntities.map((row) =>
      row.map((cell) => cell.filter((e) => activeFilter[e.type])),
    );
    const csvBase: CsvBaseAnalysis = {
      ...baseRaw,
      entities: filteredEntities,
      cellEntities: filteredCellEntities,
    };
    const csvOutput = buildCsvOutput(csvBase, mode, typed, generalized);
    const sanitizedText = rawText.trim()
      ? serializeCsv(csvBase.parse.headers, csvOutput.displayRows)
      : '';
    const allCounts = countEntities(allEntities);
    const counts = countEntities(filteredEntities);
    const utility = computeUtilityRetained(rawText.length, filteredEntities);
    const hasRows = csvBase.parse.rows.length > 0;
    const highRisk = hasRows && csvOutput.displayAnonymity.uniqueRowIndices.length > 0;

    return {
      allEntities,
      entities: filteredEntities,
      filteredOutCount: allEntities.length - filteredEntities.length,
      spared: baseRaw.spared,
      allCounts,
      counts,
      utility,
      sanitizedText,
      segments: [],
      inputMosaic: null,
      outputMosaic: null,
      generalizationChangedCount: csvOutput.generalizationChangedCount,
      csvBase,
      csvOutput,
      highRisk,
    };
  }

  const detection = detectEntities(rawText);
  const allEntities = detection.entities;
  const activeEntities = allEntities.filter((e) => activeFilter[e.type]);
  const transformed = transformText(rawText, activeEntities, mode, { typed });
  const generalizedResult = generalized
    ? generalizeQuasiIdentifiers(transformed.text)
    : { text: transformed.text, changed: 0 };
  const sanitizedText = generalized ? generalizedResult.text : transformed.text;
  const inputMosaic = buildMosaicReport(rawText, populationId);
  const outputMosaic = buildMosaicReport(sanitizedText, populationId);
  const allCounts = countEntities(allEntities);
  const counts = countEntities(activeEntities);
  const utility = computeUtilityRetained(rawText.length, activeEntities);
  const highRisk =
    rawText.trim().length > 0 &&
    (outputMosaic.totalBits > 22 || outputMosaic.risk === 'critical');

  return {
    allEntities,
    entities: activeEntities,
    filteredOutCount: allEntities.length - activeEntities.length,
    spared: detection.spared,
    allCounts,
    counts,
    utility,
    sanitizedText,
    segments: transformed.segments,
    inputMosaic,
    outputMosaic,
    generalizationChangedCount: generalizedResult.changed,
    csvBase: null,
    csvOutput: null,
    highRisk,
  };
}

/** Computes a real Web Crypto SHA-256 zero-PII audit receipt for the active session. */
export async function buildSessionAuditReceipt(
  session: SessionInputs,
  evaluated: EvaluatedSession,
  attackRun: AttackRun | null,
): Promise<AuditReceipt> {
  const [inputSha256, outputSha256] = await Promise.all([
    sha256(session.rawText),
    sha256(evaluated.sanitizedText),
  ]);

  const resourceAudit = getResourceAudit();
  const blockedAttackVectors = attackRun
    ? attackRun.vectors.filter((v) => v.status === 'blocked').map((v) => v.id)
    : [];

  return createAuditReceipt({
    timestamp: new Date().toISOString(),
    inputSha256,
    outputSha256,
    mode: session.mode,
    typedLabels: session.typed,
    generalized: session.generalized,
    inputKind: session.inputKind,
    entityCounts: evaluated.counts,
    totalRedacted: evaluated.entities.length,
    sparedCount: evaluated.spared.length,
    residualBits: evaluated.outputMosaic ? evaluated.outputMosaic.totalBits : null,
    cohortSize: evaluated.outputMosaic ? evaluated.outputMosaic.cohortSize : null,
    csvMinK: evaluated.csvOutput ? evaluated.csvOutput.displayAnonymity.minK : null,
    csvUniqueRows: evaluated.csvOutput
      ? evaluated.csvOutput.displayAnonymity.uniqueRowIndices.length
      : null,
    resourceAudit,
    blockedAttackVectors,
  });
}
