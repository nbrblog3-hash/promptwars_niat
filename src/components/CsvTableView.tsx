import {
  FileText,
  LockKeyhole,
  RotateCcw,
  ScanEye,
  Sparkles,
  Table2,
} from 'lucide-react';
import type {
  CsvAnonymityReport,
  DetectedEntity,
  Segment,
} from '../engine/types';
import { cx } from '../lib/cx';
import { AnnotatedText, type TextMark } from './AnnotatedText';
import { ENTITY_META } from './entityMeta';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialBadge } from './spatial/SpatialBadge';
import { ToggleSwitch } from './spatial/ToggleSwitch';
import { VolumetricButton } from './spatial/VolumetricButton';

interface CsvTableViewProps {
  fileName: string;
  headers: string[];
  rows: string[][];
  entities: DetectedEntity[];
  cellSegments: Segment[][][];
  generalizedCells: boolean[][];
  generalized: boolean;
  xray: boolean;
  qiColumns: { index: number; name: string }[];
  sensitiveColumn: { index: number; name: string } | null;
  anonymity: CsvAnonymityReport;
  baseline: CsvAnonymityReport;
  canGeneralize: boolean;
  generalizationChangedCount: number;
  activeEntityId: string | null;
  filteredOutCount?: number;
  onEntityClick: (entity: DetectedEntity) => void;
  onToggleXray: (value: boolean) => void;
  onGeneralize: () => void;
}

function buildCellMarks(
  segments: Segment[],
  entityById: Map<string, DetectedEntity>,
  activeEntityId: string | null,
  onEntityClick: (entity: DetectedEntity) => void,
): TextMark[] {
  const marks: TextMark[] = [];
  let offset = 0;
  for (const segment of segments) {
    const start = offset;
    const end = start + segment.text.length;
    offset = end;
    if (!segment.entityId) continue;
    const entity = entityById.get(segment.entityId);
    if (!entity) continue;
    const meta = ENTITY_META[entity.type];
    marks.push({
      id: `cell-${entity.id}`,
      start,
      end,
      className: cx('token', meta.token, activeEntityId === entity.id && 'is-paired'),
      title: `${meta.label} · click for deterministic proof`,
      ariaLabel: `${meta.label} token. Open forensic proof.`,
      onClick: () => onEntityClick(entity),
    });
  }
  return marks;
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: 'green' | 'amber' | 'rose' | 'slate';
}) {
  const valueClass =
    tone === 'green'
      ? 'text-emerald-700 dark:text-emerald-300'
      : tone === 'amber'
        ? 'text-amber-700 dark:text-amber-300'
        : tone === 'rose'
          ? 'text-rose-700 dark:text-rose-300'
          : 'text-slate-700 dark:text-slate-300';
  return (
    <div className="glass-subcard px-3 py-2">
      <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={cx('mt-0.5 font-mono text-[22px] font-semibold tracking-[-0.04em]', valueClass)}>
        {value}
      </p>
      <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-400">{hint}</p>
    </div>
  );
}

export function CsvTableView({
  fileName,
  headers,
  rows,
  entities,
  cellSegments,
  generalizedCells,
  generalized,
  xray,
  qiColumns,
  sensitiveColumn,
  anonymity,
  baseline,
  canGeneralize,
  generalizationChangedCount,
  activeEntityId,
  filteredOutCount = 0,
  onEntityClick,
  onToggleXray,
  onGeneralize,
}: CsvTableViewProps) {
  const entityById = new Map(entities.map((entity) => [entity.id, entity]));
  const qiSet = new Set(qiColumns.map((column) => column.index));
  const sensitiveIndex = sensitiveColumn?.index ?? -1;
  const qiNames = anonymity.qiColumns.map((column) => column.name).join(' · ') || 'none';
  const minKClass =
    anonymity.minK <= 1 ? 'rose' : anonymity.minK < 3 ? 'amber' : 'green';
  const uniqueClass = anonymity.uniqueRowIndices.length > 0 ? 'rose' : 'green';
  const minLClass =
    !anonymity.sensitiveColumn ? 'slate' : anonymity.minLDiversity <= 1 ? 'amber' : 'green';
  const homogeneousClass = anonymity.homogeneousGroups > 0 ? 'amber' : 'green';

  return (
    <GlassPanel className="overflow-hidden" role="region" aria-label="CSV k-anonymity review">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.08] px-4 py-3 dark:border-white/[0.07]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-500/12 text-sky-700 ring-1 ring-inset ring-sky-600/25 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
              <Table2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
              Structured CSV review
            </h2>
            <SpatialBadge tone="slate">
              {rows.length} rows × {headers.length} cols
            </SpatialBadge>
            {generalized ? (
              <SpatialBadge tone="green" icon={Sparkles}>
                QI generalized
              </SpatialBadge>
            ) : null}
            {filteredOutCount > 0 ? (
              <SpatialBadge tone="amber">{filteredOutCount} paused</SpatialBadge>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
            RFC-4180 quotes preserved. Quasi-identifier columns are auto-detected; k=1 rows glow
            under X-Ray.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleSwitch
            checked={xray}
            onChange={onToggleXray}
            label="X-Ray"
            icon={ScanEye}
            title="Highlight k=1 rows and exposed quasi-identifier cells"
          />
          <VolumetricButton
            variant={generalized ? 'glass' : 'amber'}
            size="sm"
            icon={generalized ? RotateCcw : Sparkles}
            onClick={onGeneralize}
            disabled={!canGeneralize && !generalized}
            title="Generalize PIN codes and dates of birth in the CSV output"
          >
            {generalized ? 'Restore exact QIs' : 'Generalize QIs'}
          </VolumetricButton>
        </div>
      </div>

      <div className="border-b border-slate-900/[0.08] px-4 py-3 dark:border-white/[0.07]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            k-anonymity on {anonymity.qiColumns.length} QI columns · {qiNames}
          </p>
          <span className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-slate-400">
            <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="max-w-[220px] truncate font-mono text-slate-700 dark:text-slate-300">
              {fileName}
            </span>
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard
            label="min k"
            value={String(anonymity.minK)}
            hint="smallest equivalence class"
            tone={minKClass}
          />
          <StatCard
            label="unique rows"
            value={String(anonymity.uniqueRowIndices.length)}
            hint="singled out on QIs"
            tone={uniqueClass}
          />
          <StatCard
            label="min l"
            value={anonymity.sensitiveColumn ? String(anonymity.minLDiversity) : '—'}
            hint={
              anonymity.sensitiveColumn
                ? `variety in ${anonymity.sensitiveColumn.name}`
                : 'no sensitive column'
            }
            tone={minLClass}
          />
          <StatCard
            label="l = 1 groups"
            value={String(anonymity.homogeneousGroups)}
            hint="homogeneous sensitive values"
            tone={homogeneousClass}
          />
        </div>
        {generalized ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-800 dark:border-emerald-400/25 dark:text-emerald-200">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            <span className="font-semibold">{generalizationChangedCount} cells generalized</span>
            <span className="text-emerald-600/60 dark:text-emerald-400/60">·</span>
            <span>
              was k={baseline.minK} / {baseline.uniqueRowIndices.length} unique
            </span>
            <span className="text-emerald-600/60 dark:text-emerald-400/60">→</span>
            <span className="font-semibold">
              now k={anonymity.minK} / {anonymity.uniqueRowIndices.length} unique
            </span>
          </div>
        ) : null}
      </div>

      <div className="spatial-scroll max-h-[600px] overflow-auto bg-slate-50/90 dark:bg-[#080c15]">
        <table
          aria-label="Sanitized CSV rows with quasi-identifier flags"
          className="w-full min-w-[1040px] border-separate border-spacing-0 text-left"
        >
          <caption className="sr-only">
            Sanitized CSV rows. k is the equivalence-class size after grouping by quasi-identifier
            columns. Only clicked PII cells open proof.
          </caption>
          <thead>
            <tr>
              {headers.map((header, columnIndex) => {
                const isQi = qiSet.has(columnIndex);
                const isSensitive = columnIndex === sensitiveIndex;
                return (
                  <th
                    key={`${header}-${columnIndex}`}
                    scope="col"
                    className={cx(
                      'sticky top-0 z-20 border-b border-slate-900/[0.1] bg-white/95 px-3 py-2.5 text-[9.5px] font-semibold uppercase tracking-[0.11em] backdrop-blur-md dark:border-white/[0.1] dark:bg-[#0d1422]/95',
                      columnIndex === 0 && 'left-0 z-30',
                      isQi
                        ? 'text-amber-700 dark:text-amber-300'
                        : isSensitive
                          ? 'text-violet-700 dark:text-violet-300'
                          : 'text-slate-600 dark:text-slate-400',
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      {header}
                      {isQi ? (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400"
                          title="Quasi-identifier column"
                        />
                      ) : null}
                      {isSensitive ? (
                        <LockKeyhole className="h-3 w-3" aria-label="Sensitive attribute" />
                      ) : null}
                    </span>
                  </th>
                );
              })}
              <th
                scope="col"
                title="Equivalence-class size after quasi-identifier grouping"
                className="sticky right-0 top-0 z-30 border-b border-l border-slate-900/[0.1] bg-white/95 px-3 py-2.5 text-right text-[9.5px] font-semibold uppercase tracking-[0.11em] text-slate-700 backdrop-blur-md dark:border-white/[0.1] dark:bg-[#0d1422]/95 dark:text-slate-300"
              >
                k
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => {
              const groupSize = anonymity.rowGroupSize[rowIndex] ?? 1;
              const unique = anonymity.rowIsUnique[rowIndex] ?? false;
              const rowRisk = xray && unique;
              return (
                <tr
                  key={rowIndex}
                  className={cx(
                    'transition-colors',
                    rowRisk
                      ? 'bg-rose-500/[0.06] dark:bg-rose-500/[0.07]'
                      : 'hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03]',
                  )}
                >
                  {row.map((cell, columnIndex) => {
                    const isQi = qiSet.has(columnIndex);
                    const isSensitive = columnIndex === sensitiveIndex;
                    const generalizedCell =
                      generalized && (generalizedCells[rowIndex]?.[columnIndex] ?? false);
                    const segments = cellSegments[rowIndex]?.[columnIndex] ?? [{ text: cell }];
                    const cellText = segments.map((segment) => segment.text).join('');
                    const marks = generalizedCell
                      ? []
                      : buildCellMarks(segments, entityById, activeEntityId, onEntityClick);
                    return (
                      <td
                        key={columnIndex}
                        className={cx(
                          'border-b border-slate-900/[0.06] px-3 py-2.5 align-top font-mono text-[11.5px] text-slate-700 dark:border-white/[0.06] dark:text-slate-300',
                          columnIndex === 0 &&
                            'sticky left-0 z-10 font-sans font-semibold text-slate-900 dark:text-slate-100',
                          columnIndex === 0 &&
                            (rowRisk
                              ? 'bg-rose-50 dark:bg-[#1a1019]'
                              : 'bg-slate-50 dark:bg-[#090e18]'),
                          isQi && 'cell-qi',
                          isQi && rowRisk && !generalizedCell && 'cell-qi-exposed',
                          generalizedCell && 'cell-qi-generalized',
                          isSensitive && 'bg-violet-500/[0.06] dark:bg-violet-500/[0.07]',
                        )}
                      >
                        {generalizedCell ? (
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            {cell}
                          </span>
                        ) : (
                          <AnnotatedText text={cellText} marks={marks} className="whitespace-nowrap" />
                        )}
                      </td>
                    );
                  })}
                  <td
                    className={cx(
                      'sticky right-0 z-10 border-b border-l border-slate-900/[0.06] px-3 py-2.5 text-right dark:border-white/[0.06]',
                      rowRisk
                        ? 'bg-rose-50 dark:bg-[#1a1019]'
                        : 'bg-slate-50 dark:bg-[#090e18]',
                    )}
                  >
                    <SpatialBadge tone={groupSize <= 1 ? 'rose' : 'green'}>{groupSize}</SpatialBadge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-900/[0.08] px-4 py-2.5 text-[10.5px] font-medium text-slate-600 dark:border-white/[0.07] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" aria-hidden="true" />
          QI column
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" aria-hidden="true" />
          k=1 singled out
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
          Generalized
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-violet-500 dark:bg-violet-400" aria-hidden="true" />
          Sensitive attribute
        </span>
        <span className="ml-auto hidden sm:inline">Click any PII token for proof</span>
      </div>
    </GlassPanel>
  );
}
