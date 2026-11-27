import {
  Activity,
  AlertTriangle,
  BarChart3,
  ChevronRight,
  CreditCard,
  Fingerprint,
  Gauge,
  Landmark,
  Radar,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Table2,
  Users,
} from 'lucide-react';
import type {
  CsvAnonymityReport,
  EntityType,
  InputKind,
  MosaicReport,
  PopulationId,
  QIMatch,
  SessionEvent,
  SessionEventTone,
  SparedCandidate,
} from '../engine/types';
import { ENTITY_TYPES } from '../engine/types';
import { POPULATIONS } from '../engine/mosaicAuditor';
import { cx } from '../lib/cx';
import { formatBits, formatNumber, formatTimestamp } from '../lib/format';
import { ENTITY_META } from './entityMeta';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialBadge, type BadgeTone } from './spatial/SpatialBadge';
import { VolumetricButton } from './spatial/VolumetricButton';

export type AuditTab = 'counts' | 'mosaic' | 'spared' | 'events';

interface AuditRailProps {
  activeTab: AuditTab;
  onTabChange: (tab: AuditTab) => void;
  inputKind: InputKind;
  counts: Record<EntityType, number>;
  totalRedacted: number;
  spared: SparedCandidate[];
  utilityRetained: number;
  qiReport: MosaicReport | null;
  csvReport: CsvAnonymityReport | null;
  csvGeneralizationChangedCount: number;
  generalized: boolean;
  canGeneralize: boolean;
  generalizationChangedCount: number;
  populationId: PopulationId;
  onPopulationChange: (population: PopulationId) => void;
  onQiClick: (qi: QIMatch) => void;
  onSparedClick: (spared: SparedCandidate) => void;
  onGeneralize: () => void;
  activeQiKey: string | null;
  activeSparedId: string | null;
  events?: SessionEvent[];
}

const TAB_OPTIONS: Array<{ id: AuditTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'counts', label: 'Counts', icon: BarChart3 },
  { id: 'mosaic', label: 'Mosaic', icon: Radar },
  { id: 'spared', label: 'Spared', icon: ShieldOff },
  { id: 'events', label: 'Events', icon: Activity },
];

const EVENT_TONE_DOT: Record<SessionEventTone, string> = {
  info: 'bg-sky-500 dark:bg-sky-400',
  success: 'bg-emerald-500 dark:bg-emerald-400',
  warning: 'bg-amber-500 dark:bg-amber-400',
  danger: 'bg-rose-500 dark:bg-rose-400',
};

function riskTone(risk: MosaicReport['risk']): BadgeTone {
  return risk === 'critical' ? 'rose' : risk === 'elevated' ? 'amber' : 'green';
}

function riskLabel(risk: MosaicReport['risk']): string {
  return risk === 'critical' ? 'Critical' : risk === 'elevated' ? 'Elevated' : 'Safe';
}

function csvRisk(minK: number): MosaicReport['risk'] {
  return minK <= 1 ? 'critical' : minK < 3 ? 'elevated' : 'safe';
}

function csvRiskLabel(minK: number): string {
  return minK <= 1 ? 'k=1 singled out' : minK < 3 ? 'Below k=3' : 'k≥3 protected';
}

function SparedIcon({ type }: { type: SparedCandidate['candidateType'] }) {
  if (type === 'aadhaar') return <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />;
  if (type === 'card') return <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />;
  return <Landmark className="h-3.5 w-3.5" aria-hidden="true" />;
}

export function AuditRail({
  activeTab,
  onTabChange,
  inputKind,
  counts,
  totalRedacted,
  spared,
  utilityRetained,
  qiReport,
  csvReport,
  csvGeneralizationChangedCount,
  generalized,
  canGeneralize,
  generalizationChangedCount,
  populationId,
  onPopulationChange,
  onQiClick,
  onSparedClick,
  onGeneralize,
  activeQiKey,
  activeSparedId,
  events = [],
}: AuditRailProps) {
  const maxCount = Math.max(1, ...ENTITY_TYPES.map((type) => counts[type]));
  const csvRiskLevel = csvReport ? csvRisk(csvReport.minK) : 'safe';
  const csvGeneralizable = canGeneralize || generalized;
  const showGeneralize = Boolean(canGeneralize || generalized);
  const markerPct = qiReport
    ? Math.max(2, Math.min(100, (qiReport.totalBits / Math.max(0.01, qiReport.thresholdBits)) * 100))
    : 0;

  return (
    <GlassPanel
      className="overflow-hidden xl:sticky xl:top-4"
      role="region"
      aria-label="Privacy audit rail"
    >
      <div className="border-b border-slate-900/[0.08] px-4 py-3 dark:border-white/[0.08]">
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-500/12 text-emerald-700 ring-1 ring-inset ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Privacy audit
          </h2>
          <SpatialBadge tone="green">Live</SpatialBadge>
        </div>
        <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
          Deterministic, in-memory evidence. Nothing is persisted.
        </p>
      </div>

      <div
        className="border-b border-slate-900/[0.08] bg-slate-900/[0.04] p-1.5 dark:border-white/[0.08] dark:bg-black/20"
        role="tablist"
        aria-label="Audit views"
      >
        <div className="grid grid-cols-4 gap-1">
          {TAB_OPTIONS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const badge =
              tab.id === 'spared'
                ? spared.length
                : tab.id === 'mosaic'
                  ? inputKind === 'csv'
                    ? csvReport?.uniqueRowIndices.length ?? 0
                    : qiReport?.distinct.length ?? 0
                  : tab.id === 'events'
                    ? events.length
                    : totalRedacted;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`audit-panel-${tab.id}`}
                id={`audit-tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                className={cx(
                  'flex min-h-9 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-semibold transition sm:flex-row sm:gap-1',
                  active
                    ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.08] dark:bg-white/[0.1] dark:text-white dark:ring-white/[0.16]'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-slate-200',
                )}
              >
                <span className="flex items-center gap-1">
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </span>
                <span
                  className={cx(
                    'rounded-full px-1.5 py-0.5 font-mono text-[9px] tabular-nums',
                    active
                      ? 'bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-200'
                      : 'bg-slate-900/[0.06] text-slate-600 dark:bg-white/[0.06] dark:text-slate-400',
                  )}
                >
                  {badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        id={`audit-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`audit-tab-${activeTab}`}
        className="p-3 sm:p-4"
      >
        {activeTab === 'counts' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="glass-subcard p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Total redacted
                </p>
                <p className="mt-0.5 font-mono text-[30px] font-semibold leading-none tracking-[-0.05em] text-slate-900 dark:text-slate-50">
                  {totalRedacted}
                </p>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  verified PII spans
                </p>
              </div>
              <div className="glass-subcard p-3">
                <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Spared traps
                </p>
                <p className="mt-0.5 font-mono text-[30px] font-semibold leading-none tracking-[-0.05em] text-amber-700 dark:text-amber-300">
                  {spared.length}
                </p>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  lookalikes preserved
                </p>
              </div>
            </div>

            <div className="glass-subcard p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                    Utility retained
                  </span>
                </div>
                <span className="font-mono text-[16px] font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {utilityRetained.toFixed(1)}%
                </span>
              </div>
              <div
                className="meter-track mt-2"
                role="img"
                aria-label={`${utilityRetained.toFixed(1)} percent utility retained`}
              >
                <div className="meter-fill" style={{ width: `${utilityRetained}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                Share of non-PII characters retained in the sanitized output.
              </p>
            </div>

            <div className="space-y-1">
              {ENTITY_TYPES.map((type) => {
                const meta = ENTITY_META[type];
                const Icon = meta.icon;
                const count = counts[type];
                return (
                  <div key={type} className="flex items-center gap-2 rounded-xl px-1 py-1">
                    <span
                      className={cx(
                        'grid h-6 w-6 shrink-0 place-items-center rounded-md',
                        meta.iconBg,
                        meta.iconText,
                      )}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span className="w-[70px] shrink-0 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      {meta.label}
                    </span>
                    <div className="meter-track flex-1">
                      <div
                        className={cx('h-full rounded-full', meta.bar)}
                        style={{ width: `${(count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="w-5 shrink-0 text-right font-mono text-[11.5px] font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-sky-600/20 bg-sky-500/10 px-3 py-2 text-[10.5px] leading-relaxed text-sky-900 dark:border-sky-400/20 dark:text-sky-200">
              Recurring values reuse the same session pseudonym. The registry is destroyed on Wipe
              memory.
            </div>
          </div>
        ) : null}

        {activeTab === 'mosaic' && inputKind === 'csv' && csvReport ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-100">
                  CSV k-anonymity
                </h3>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Equivalence classes over auto-detected quasi-identifiers.
                </p>
              </div>
              <SpatialBadge
                tone={csvRiskLevel === 'critical' ? 'rose' : csvRiskLevel === 'elevated' ? 'amber' : 'green'}
                icon={csvRiskLevel === 'safe' ? ShieldCheck : AlertTriangle}
              >
                {csvRiskLabel(csvReport.minK)}
              </SpatialBadge>
            </div>

            <div className="glass-subcard p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Minimum k
                </span>
                <span
                  className={cx(
                    'font-mono text-[32px] font-semibold leading-none tracking-[-0.05em]',
                    csvReport.minK <= 1
                      ? 'text-rose-700 dark:text-rose-300'
                      : csvReport.minK < 3
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300',
                  )}
                >
                  {csvReport.minK}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    Unique rows
                  </p>
                  <p className="mt-0.5 font-mono text-[18px] font-semibold text-rose-700 dark:text-rose-300">
                    {csvReport.uniqueRowIndices.length}
                  </p>
                </div>
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    Min l
                  </p>
                  <p className="mt-0.5 font-mono text-[18px] font-semibold text-slate-900 dark:text-slate-100">
                    {csvReport.sensitiveColumn ? csvReport.minLDiversity : '—'}
                  </p>
                </div>
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    l=1 groups
                  </p>
                  <p className="mt-0.5 font-mono text-[18px] font-semibold text-amber-700 dark:text-amber-300">
                    {csvReport.homogeneousGroups}
                  </p>
                </div>
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    Groups
                  </p>
                  <p className="mt-0.5 font-mono text-[18px] font-semibold text-slate-900 dark:text-slate-100">
                    {csvReport.groups.length}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {csvReport.qiColumns.map((column) => (
                <SpatialBadge key={column.index} tone="amber">
                  {column.name}
                </SpatialBadge>
              ))}
              {csvReport.sensitiveColumn ? (
                <SpatialBadge tone="violet" icon={Table2}>
                  {csvReport.sensitiveColumn.name}
                </SpatialBadge>
              ) : null}
            </div>

            {generalized ? (
              <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-3 py-2 text-[10.5px] leading-relaxed text-emerald-900 dark:border-emerald-400/25 dark:text-emerald-200">
                <span className="font-semibold">
                  {csvGeneralizationChangedCount} cells generalized.
                </span>{' '}
                PIN prefixes and DOB decade bands recomputed the groups; k is now {csvReport.minK}.
              </div>
            ) : (
              <div className="rounded-xl border border-rose-600/25 bg-rose-500/10 px-3 py-2 text-[10.5px] leading-relaxed text-rose-900 dark:border-rose-400/25 dark:text-rose-200">
                <span className="font-semibold">
                  {csvReport.uniqueRowIndices.length} rows are k=1.
                </span>{' '}
                Break mosaic generalizes PIN and DOB cells, then recomputes k.
              </div>
            )}

            <VolumetricButton
              full
              variant={generalized ? 'glass' : 'amber'}
              icon={generalized ? RotateCcw : Sparkles}
              onClick={onGeneralize}
              disabled={!csvGeneralizable}
            >
              {generalized ? 'Restore exact QIs' : 'Generalize CSV QIs'}
            </VolumetricButton>

            <p className="text-[9.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              k-anonymity is computed on the current sanitized rows. Click any PII token in the
              table for its detection proof.
            </p>
          </div>
        ) : null}

        {activeTab === 'mosaic' && inputKind !== 'csv' && qiReport ? (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-slate-900 dark:text-slate-100">
                  Attacker&apos;s X-Ray
                </h3>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Residual singling-out risk after direct PII removal.
                </p>
              </div>
              <SpatialBadge
                tone={riskTone(qiReport.risk)}
                icon={qiReport.risk === 'safe' ? ShieldCheck : AlertTriangle}
              >
                {riskLabel(qiReport.risk)}
              </SpatialBadge>
            </div>

            <div
              role="radiogroup"
              aria-label="Reference population"
              className="grid grid-cols-3 gap-1 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.05] p-1 dark:border-white/[0.08] dark:bg-black/40"
            >
              {POPULATIONS.map((population) => {
                const active = population.id === populationId;
                return (
                  <button
                    key={population.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onPopulationChange(population.id)}
                    title={`${population.label}: ${formatNumber(population.population)} residents`}
                    className={cx(
                      'rounded-lg px-1.5 py-1.5 text-center transition',
                      active
                        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-sky-500/35 dark:bg-white/[0.12] dark:text-white dark:ring-sky-400/35'
                        : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200',
                    )}
                  >
                    <span className="block text-[10px] font-semibold">{population.short}</span>
                    <span className="mt-0.5 block font-mono text-[8.5px] tabular-nums opacity-75">
                      {formatNumber(population.population)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="glass-subcard p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Estimated bits
                </span>
                <span className="font-mono text-[28px] font-semibold leading-none tracking-[-0.05em] text-slate-900 dark:text-slate-50">
                  {formatBits(qiReport.totalBits)}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {qiReport.formula} = {formatBits(qiReport.totalBits)} bits
              </p>

              <div className="relative mt-4">
                <div className="threshold-track" aria-hidden="true" />
                <span
                  className="threshold-marker"
                  style={{ left: `${markerPct}%` }}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px] font-medium text-slate-500 dark:text-slate-400">
                <span>0 bits</span>
                <span>threshold {formatBits(qiReport.thresholdBits)}</span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    Cohort
                  </p>
                  <p className="mt-0.5 font-mono text-[18px] font-semibold leading-tight text-slate-900 dark:text-slate-100">
                    ≈ {formatNumber(qiReport.cohortSize)}
                  </p>
                  <p className="text-[9px] text-slate-500 dark:text-slate-400">
                    people with this tuple
                  </p>
                </div>
                <div className="glass-well p-2">
                  <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                    Reference
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                    {qiReport.populationLabel}
                  </p>
                  <p className="text-[9px] text-slate-500 dark:text-slate-400">
                    {formatNumber(qiReport.population)} residents
                  </p>
                </div>
              </div>

              <p className="mt-2 text-[9px] leading-relaxed text-slate-500 dark:text-slate-400">
                Information-theoretic estimate, not a legal certification.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Residual QIs
                </p>
                <SpatialBadge tone="slate">{qiReport.distinct.length}</SpatialBadge>
              </div>
              <div className="mt-1.5 space-y-1.5">
                {qiReport.distinct.length > 0 ? (
                  qiReport.distinct.map((qi) => {
                    const generalizedQi =
                      qi.kind === 'pin_generalized' || qi.kind === 'age_band';
                    return (
                      <button
                        key={qi.key}
                        type="button"
                        onClick={() => onQiClick(qi)}
                        className={cx(
                          'group flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition',
                          activeQiKey === qi.key
                            ? 'border-rose-500/45 bg-rose-500/12 dark:border-rose-400/45 dark:bg-rose-500/15'
                            : 'border-slate-900/[0.08] bg-slate-900/[0.03] hover:bg-slate-900/[0.06] dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]',
                        )}
                        title={`${qi.label}: ${qi.value} — open X-Ray proof`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                            {qi.label}
                          </span>
                          <span className="block truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {qi.value}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          <SpatialBadge tone={generalizedQi ? 'green' : 'rose'}>
                            {qi.bits.toFixed(1)}b
                          </SpatialBadge>
                          <ChevronRight
                            className="h-3 w-3 text-slate-500 transition group-hover:translate-x-0.5 dark:text-slate-400"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-3 py-2.5 text-[10.5px] text-emerald-800 dark:border-emerald-400/25 dark:text-emerald-200">
                    No residual quasi-identifiers detected in this output.
                  </div>
                )}
              </div>
            </div>

            {showGeneralize ? (
              <VolumetricButton
                full
                variant={generalized ? 'glass' : 'amber'}
                icon={generalized ? RotateCcw : Sparkles}
                onClick={onGeneralize}
              >
                {generalized ? 'Restore exact QIs' : 'Break mosaic risk'}
              </VolumetricButton>
            ) : null}

            {generalized ? (
              <p className="text-[10px] leading-relaxed text-emerald-700 dark:text-emerald-300">
                {generalizationChangedCount} values generalized. X-Ray now scores the reduced
                residual tuple.
              </p>
            ) : null}

            <p className="text-[9.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              Estimated with conservative QI priors. Population choice changes the threshold, not
              the observed values.
            </p>
          </div>
        ) : null}

        {activeTab === 'spared' ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-xl border border-amber-600/25 bg-amber-500/10 px-3 py-2 dark:border-amber-400/25">
              <Users className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <p className="text-[10.5px] leading-relaxed text-amber-900 dark:text-amber-100">
                <span className="font-semibold">{spared.length} lookalikes spared.</span> These
                candidates failed a checksum or matched negative context.
              </p>
            </div>
            {spared.length > 0 ? (
              <div className="space-y-1.5">
                {spared.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => onSparedClick(candidate)}
                    className={cx(
                      'group flex w-full items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition',
                      activeSparedId === candidate.id
                        ? 'border-amber-500/45 bg-amber-500/12 dark:border-amber-400/45 dark:bg-amber-500/15'
                        : 'border-slate-900/[0.08] bg-slate-900/[0.03] hover:bg-slate-900/[0.06] dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white/[0.08]',
                    )}
                    title={`${candidate.value} — open rejection proof`}
                  >
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-slate-900/[0.08] bg-slate-900/[0.05] text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-slate-300">
                      <SparedIcon type={candidate.candidateType} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                          {candidate.value}
                        </span>
                        <SpatialBadge tone="slate">
                          {candidate.candidateType.toUpperCase()}
                        </SpatialBadge>
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {candidate.reason}
                      </span>
                    </span>
                    <ChevronRight
                      className="mt-1 h-3 w-3 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 dark:text-slate-400"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <div className="glass-well px-3 py-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
                No false positives were spared in this input.
              </div>
            )}
            <p className="px-1 text-[9.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              Click a spared token for the exact checksum or context proof. Spared values are never
              masked.
            </p>
          </div>
        ) : null}

        {activeTab === 'events' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.04] px-3 py-2 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
                <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  Operational event stream
                </span>
              </div>
              <SpatialBadge tone="blue">{events.length}</SpatialBadge>
            </div>
            {events.length > 0 ? (
              <div className="spatial-scroll max-h-[420px] space-y-1.5 overflow-y-auto pr-0.5">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 dark:border-white/[0.08] dark:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={cx('h-2 w-2 shrink-0 rounded-full', EVENT_TONE_DOT[event.tone])}
                          aria-hidden="true"
                        />
                        <span className="truncate text-[11px] font-semibold text-slate-900 dark:text-slate-100">
                          {event.title}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                        {formatTimestamp(event.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {event.detail}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-well px-3 py-6 text-center text-[11px] text-slate-500 dark:text-slate-400">
                No operational events recorded yet in this session.
              </div>
            )}
          </div>
        ) : null}
      </div>
    </GlassPanel>
  );
}
