import { detectEntities } from './detector';
import { parseCsv } from './inputParser';
import {
  analyzeCsvAnonymity,
  detectQiColumns,
  detectSensitiveColumn,
  generalizeCsvRows,
} from './mosaicAuditor';
import { createPseudonymRegistry, transformText } from './transformer';
import type {
  CsvBaseAnalysis,
  CsvOutput,
  DetectedEntity,
  RedactionMode,
  SparedCandidate,
} from './types';

export function analyzeCsvInput(text: string): CsvBaseAnalysis {
  const parse = parseCsv(text);
  const headerNormalized = parse.headers.map((header) => header.trim().toLowerCase());
  const qiColumns = detectQiColumns(parse.headers);
  const sensitiveColumn = detectSensitiveColumn(parse.headers);
  const cellEntities: DetectedEntity[][][] = [];
  const cellSpared: SparedCandidate[][][] = [];
  const entities: DetectedEntity[] = [];
  const spared: SparedCandidate[] = [];

  parse.rows.forEach((row, rowIndex) => {
    const rowEntities: DetectedEntity[][] = [];
    const rowSpared: SparedCandidate[][] = [];
    row.forEach((cell, colIndex) => {
      const detection = detectEntities(cell);
      const localEntities = detection.entities.map((entity, index) => ({
        ...entity,
        id: `r${rowIndex}c${colIndex}e${index}`,
        cell: { row: rowIndex, col: colIndex, header: parse.headers[colIndex] ?? '' },
      }));
      const localSpared = detection.spared.map((candidate, index) => ({
        ...candidate,
        id: `r${rowIndex}c${colIndex}s${index}`,
        cell: { row: rowIndex, col: colIndex, header: parse.headers[colIndex] ?? '' },
      }));
      rowEntities.push(localEntities);
      rowSpared.push(localSpared);
      entities.push(...localEntities);
      spared.push(...localSpared);
    });
    cellEntities.push(rowEntities);
    cellSpared.push(rowSpared);
  });

  return {
    parse,
    headerNormalized,
    qiColumns,
    sensitiveColumn,
    cellEntities,
    cellSpared,
    entities,
    spared,
    registry: createPseudonymRegistry(entities),
  };
}

export function buildCsvOutput(
  base: CsvBaseAnalysis,
  mode: RedactionMode,
  typed: boolean,
  generalized: boolean,
): CsvOutput {
  const transforms = base.parse.rows.map((row, rowIndex) =>
    row.map((cell, colIndex) =>
      transformText(cell, base.cellEntities[rowIndex][colIndex], mode, {
        typed,
        registry: base.registry,
      }),
    ),
  );
  const sanitizedRows = transforms.map((row) => row.map((transform) => transform.text));
  const cellSegments = transforms.map((row) => row.map((transform) => transform.segments));
  const generalization = generalizeCsvRows(base.parse.headers, sanitizedRows);
  const anonymity = analyzeCsvAnonymity(
    base.parse.headers,
    sanitizedRows,
    base.qiColumns,
    base.sensitiveColumn,
  );
  const generalizedAnonymity = analyzeCsvAnonymity(
    base.parse.headers,
    generalization.rows,
    base.qiColumns,
    base.sensitiveColumn,
  );
  const generalizedCells = generalized
    ? generalization.changed
    : generalization.changed.map((row) => row.map(() => false));

  return {
    sanitizedRows,
    cellSegments,
    generalizedRows: generalization.rows,
    generalizedCells,
    anonymity,
    generalizedAnonymity,
    displayRows: generalized ? generalization.rows : sanitizedRows,
    displayAnonymity: generalized ? generalizedAnonymity : anonymity,
    generalizationChangedCount: generalization.changedCount,
    generalized,
  };
}
