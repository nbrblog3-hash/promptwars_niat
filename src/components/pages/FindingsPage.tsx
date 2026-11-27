import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Filter,
  Keyboard,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldOff,
  X,
} from 'lucide-react';
import type { EvaluatedSession } from '../../engine/sessionPipeline';
import { ENTITY_TYPES, type DetectedEntity, type EntityType, type SparedCandidate } from '../../engine/types';
import { cx } from '../../lib/cx';
import { formatTimestamp } from '../../lib/format';
import type { StudioSessionState } from '../../lib/sessionStore';
import { ENTITY_META } from '../entityMeta';
import { ForensicPopover, type ForensicTarget } from '../ForensicPopover';
import { GlassPanel } from '../spatial/GlassPanel';
import { SpatialBadge } from '../spatial/SpatialBadge';
import { VolumetricButton } from '../spatial/VolumetricButton';

type FilterKind = 'all' | EntityType | 'spared';

interface FindingsPageProps {
  session: StudioSessionState;
  evaluated: EvaluatedSession;
  onOpenStudio: () => void;
  onToggleCategory: (type: EntityType) => void;
  onResetCategories: () => void;
  onDownloadReceipt: () => void;
  receiptBusy: boolean;
  cspEnforced: boolean;
}

export const FindingsPage: React.FC<FindingsPageProps> = ({
  session,
  evaluated,
  onOpenStudio,
  onToggleCategory,
  onResetCategories,
  onDownloadReceipt,
  receiptBusy,
  cspEnforced,
}) => {
  const [query, setQuery] = useState('');
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [forensic, setForensic] = useState<ForensicTarget | null>(null);

  const hasData = session.rawText.trim().length > 0;
  const activeCategoriesCount = ENTITY_TYPES.filter((t) => session.enabledCategories[t]).length;

  const filteredEntities = useMemo(() => {
    if (filterKind === 'spared') return [];
    const q = query.trim().toLowerCase();
    return evaluated.allEntities.filter((entity) => {
      if (filterKind !== 'all' && entity.type !== filterKind) return false;
      if (!q) return true;
      const meta = ENTITY_META[entity.type];
      const cellText = entity.cell ? `row ${entity.cell.row + 2} ${entity.cell.header}` : '';
      return (
        entity.value.toLowerCase().includes(q) ||
        entity.normalized.toLowerCase().includes(q) ||
        meta.label.toLowerCase().includes(q) ||
        (entity.variant ?? '').toLowerCase().includes(q) ||
        entity.proof.join(' ').toLowerCase().includes(q) ||
        cellText.toLowerCase().includes(q)
      );
    });
  }, [evaluated.allEntities, filterKind, query]);

  const filteredSpared = useMemo(() => {
    if (filterKind !== 'all' && filterKind !== 'spared') return [];
    if (filterKind === 'all' && !query.trim()) return [];
    const q = query.trim().toLowerCase();
    return evaluated.spared.filter((candidate) => {
      if (!q) return true;
      return (
        candidate.value.toLowerCase().includes(q) ||
        candidate.candidateType.toLowerCase().includes(q) ||
        candidate.reason.toLowerCase().includes(q)
      );
    });
  }, [evaluated.spared, filterKind, query]);

  const activeEntityIdx =
    forensic?.kind === 'entity'
      ? filteredEntities.findIndex((e) => e.id === forensic.entity.id)
      : -1;

  const stepForensic = (dir: -1 | 1) => {
    if (filteredEntities.length === 0) return;
    const base = activeEntityIdx < 0 ? 0 : activeEntityIdx;
    const next = (base + dir + filteredEntities.length) % filteredEntities.length;
    setForensic({ kind: 'entity', entity: filteredEntities[next] });
  };

  return (
    <div className="px-4 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-5">
        <GlassPanel
          variant="panel"
          className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <SpatialBadge tone="blue" icon={Filter}>
                Findings &amp; Event Ledger
              </SpatialBadge>
              <SpatialBadge tone="slate">{session.fileName || 'No file'}</SpatialBadge>
              <SpatialBadge tone={cspEnforced ? 'green' : 'amber'}>
                {cspEnforced ? 'CSP Enforced' : 'Dev Mode'}
              </SpatialBadge>
            </div>
            <h1 className="text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-3xl dark:text-slate-50">
              PII Inventory &amp; Operational Stream
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Search verified identifiers, inspect rejected checksum lookalikes, toggle active
              detector categories, and trace every local processing event.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <VolumetricButton variant="ghost" size="sm" icon={ArrowLeft} onClick={onOpenStudio}>
              Back to Studio
            </VolumetricButton>
            <VolumetricButton
              variant="glass"
              size="sm"
              icon={Printer}
              onClick={() => window.print()}
              disabled={!hasData}
            >
              Audit PDF
            </VolumetricButton>
            <VolumetricButton
              variant="primary"
              size="sm"
              onClick={onDownloadReceipt}
              loading={receiptBusy}
              disabled={!hasData}
            >
              Export SHA-256 Receipt
            </VolumetricButton>
          </div>
        </GlassPanel>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <GlassPanel variant="panel" className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Verified PII
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50">
              {evaluated.allEntities.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {evaluated.entities.length} masked · {evaluated.filteredOutCount} paused
            </p>
          </GlassPanel>
          <GlassPanel variant="panel" className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Spared Traps
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700 dark:text-amber-300">
              {evaluated.spared.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Checksum or context rejected
            </p>
          </GlassPanel>
          <GlassPanel variant="panel" className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Active Detectors
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-sky-700 dark:text-sky-300">
              {activeCategoriesCount} / {ENTITY_TYPES.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Toggle filters in real time
            </p>
          </GlassPanel>
          <GlassPanel variant="panel" className="p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Utility Retained
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300">
              {hasData ? `${evaluated.utility.toFixed(1)}%` : '—'}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Mode: {session.mode}
            </p>
          </GlassPanel>
        </div>

        <GlassPanel variant="panel" className="space-y-4 p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <input
                id="findings-search"
                name="findingsSearch"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search detected values, variants, proof rules, or CSV coordinates..."
                aria-label="Search findings inventory"
                className="w-full rounded-full border border-slate-900/[0.12] bg-white/85 py-2 pl-10 pr-9 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-sky-500/60 dark:border-white/[0.1] dark:bg-black/40 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400/60"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilterKind('all')}
                className={cx(
                  'rounded-full px-3 py-1.5 text-[11px] font-semibold transition',
                  filterKind === 'all'
                    ? 'bg-sky-500/15 text-sky-800 ring-1 ring-sky-600/35 dark:bg-sky-500/20 dark:text-sky-200 dark:ring-sky-400/40'
                    : 'bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.09] hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-slate-200',
                )}
              >
                All ({evaluated.allEntities.length})
              </button>
              {ENTITY_TYPES.map((type) => {
                const meta = ENTITY_META[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFilterKind(type)}
                    className={cx(
                      'rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition',
                      filterKind === type
                        ? 'bg-sky-500/15 text-sky-800 ring-1 ring-sky-600/35 dark:bg-sky-500/20 dark:text-sky-200 dark:ring-sky-400/40'
                        : 'bg-slate-900/[0.05] text-slate-600 hover:bg-slate-900/[0.09] hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-slate-200',
                    )}
                  >
                    {meta.label} ({evaluated.allCounts[type]})
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setFilterKind('spared')}
                className={cx(
                  'rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition',
                  filterKind === 'spared'
                    ? 'bg-amber-500/15 text-amber-900 ring-1 ring-amber-600/35 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/40'
                    : 'bg-slate-900/[0.05] text-amber-700 hover:bg-amber-500/10 dark:bg-white/[0.04] dark:text-amber-300/80 dark:hover:bg-amber-500/10',
                )}
              >
                Spared ({evaluated.spared.length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3.5 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Active Redaction Mask:
              </span>
              {ENTITY_TYPES.map((type) => {
                const meta = ENTITY_META[type];
                const enabled = session.enabledCategories[type];
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={enabled}
                    onClick={() => onToggleCategory(type)}
                    className={cx(
                      'rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold transition',
                      enabled
                        ? 'border-emerald-600/30 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'border-slate-900/[0.1] bg-slate-900/[0.05] text-slate-400 line-through dark:border-white/[0.1] dark:bg-black/30 dark:text-slate-500',
                    )}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>
            {activeCategoriesCount < ENTITY_TYPES.length ? (
              <VolumetricButton
                variant="glass"
                size="sm"
                icon={RotateCcw}
                onClick={onResetCategories}
              >
                Enable all
              </VolumetricButton>
            ) : null}
          </div>

          {!hasData ? (
            <div className="glass-well flex flex-col items-center justify-center px-4 py-12 text-center">
              <FileText className="h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                Workspace is empty
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Load a sample or upload a document in Studio to inspect verified entities.
              </p>
              <VolumetricButton className="mt-4" size="sm" onClick={onOpenStudio}>
                Open Studio
              </VolumetricButton>
            </div>
          ) : filterKind === 'spared' ? (
            <div className="spatial-scroll overflow-x-auto rounded-2xl border border-slate-900/[0.08] bg-slate-50/90 dark:border-white/[0.08] dark:bg-[#080c15]">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-900/[0.08] bg-white/90 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:border-white/[0.08] dark:bg-[#0d1422] dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Value Preserved</th>
                    <th className="px-4 py-3">Coordinates</th>
                    <th className="px-4 py-3">Rejection Rationale</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.06]">
                  {filteredSpared.length > 0 ? (
                    filteredSpared.map((candidate: SparedCandidate) => (
                      <tr
                        key={candidate.id}
                        onClick={() => setForensic({ kind: 'spared', spared: candidate })}
                        className="cursor-pointer transition hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]"
                      >
                        <td className="px-4 py-3">
                          <SpatialBadge tone="amber">
                            {candidate.candidateType.toUpperCase()}
                          </SpatialBadge>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-amber-800 dark:text-amber-200">
                          {candidate.value}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {candidate.cell
                            ? `Row ${candidate.cell.row + 2} · ${candidate.cell.header}`
                            : `[${candidate.start} : ${candidate.end}]`}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {candidate.reason}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <SpatialBadge tone="green" icon={ShieldOff}>
                            Spared
                          </SpatialBadge>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                      >
                        No spared lookalike candidates match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="spatial-scroll overflow-x-auto rounded-2xl border border-slate-900/[0.08] bg-slate-50/90 dark:border-white/[0.08] dark:bg-[#080c15]">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b border-slate-900/[0.08] bg-white/90 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600 dark:border-white/[0.08] dark:bg-[#0d1422] dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Detected Value</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Deterministic Rule</th>
                    <th className="px-4 py-3 text-right">Masking</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/[0.06] dark:divide-white/[0.06]">
                  {filteredEntities.length > 0 ? (
                    filteredEntities.map((entity: DetectedEntity) => {
                      const meta = ENTITY_META[entity.type];
                      const active = session.enabledCategories[entity.type];
                      return (
                        <tr
                          key={entity.id}
                          onClick={() => setForensic({ kind: 'entity', entity })}
                          className="cursor-pointer transition hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04]"
                        >
                          <td className="px-4 py-3">
                            <SpatialBadge tone={meta.badgeTone} icon={meta.icon}>
                              {meta.label}
                            </SpatialBadge>
                          </td>
                          <td className="max-w-[220px] truncate px-4 py-3 font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {entity.value}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {entity.cell
                              ? `Row ${entity.cell.row + 2} · ${entity.cell.header}`
                              : `[${entity.start} : ${entity.end}]`}
                          </td>
                          <td className="max-w-[280px] truncate px-4 py-3 text-slate-700 dark:text-slate-300">
                            {entity.proof[0] ?? entity.variant ?? meta.label}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {active ? (
                              <SpatialBadge tone="green" icon={CheckCircle2}>
                                Masked ({session.mode})
                              </SpatialBadge>
                            ) : (
                              <SpatialBadge tone="amber" icon={AlertTriangle}>
                                Paused
                              </SpatialBadge>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                      >
                        No verified entities match your search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </GlassPanel>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <GlassPanel variant="panel" className="p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Operational event stream
                </h2>
              </div>
              <SpatialBadge tone="blue">{session.events.length} events</SpatialBadge>
            </div>
            <div className="spatial-scroll mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {session.events.map((event) => (
                <div
                  key={event.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cx(
                          'h-2 w-2 shrink-0 rounded-full',
                          event.tone === 'success'
                            ? 'bg-emerald-500 dark:bg-emerald-400'
                            : event.tone === 'warning'
                              ? 'bg-amber-500 dark:bg-amber-400'
                              : event.tone === 'danger'
                                ? 'bg-rose-500 dark:bg-rose-400'
                                : 'bg-sky-500 dark:bg-sky-400',
                        )}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {event.title}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      {event.detail}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {formatTimestamp(event.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel variant="panel" className="p-5 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Workstation shortcuts &amp; guarantees
              </h2>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
                <span className="text-slate-700 dark:text-slate-300">
                  Download sanitized artifact
                </span>
                <kbd className="rounded-md border border-slate-900/[0.14] bg-white px-2 py-0.5 font-mono text-[10.5px] text-sky-700 dark:border-white/[0.12] dark:bg-black/50 dark:text-sky-300">
                  Ctrl / Cmd + E
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
                <span className="text-slate-700 dark:text-slate-300">
                  Step through detected PII
                </span>
                <kbd className="rounded-md border border-slate-900/[0.14] bg-white px-2 py-0.5 font-mono text-[10.5px] text-sky-700 dark:border-white/[0.12] dark:bg-black/50 dark:text-sky-300">
                  [ / ]
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.03] px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
                <span className="text-slate-700 dark:text-slate-300">
                  Dismiss open proof inspector
                </span>
                <kbd className="rounded-md border border-slate-900/[0.14] bg-white px-2 py-0.5 font-mono text-[10.5px] text-sky-700 dark:border-white/[0.12] dark:bg-black/50 dark:text-sky-300">
                  Esc
                </kbd>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-emerald-600/20 bg-emerald-500/10 px-3 py-2.5 text-[11px] text-emerald-900 dark:border-emerald-400/20 dark:text-emerald-200">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
                Zero disk persistence: volatile RAM only, cleared atomically via Wipe memory.
              </div>
            </div>
          </GlassPanel>
        </div>
      </div>

      {forensic ? (
        <ForensicPopover
          target={forensic}
          onClose={() => setForensic(null)}
          onPrev={forensic.kind === 'entity' ? () => stepForensic(-1) : undefined}
          onNext={forensic.kind === 'entity' ? () => stepForensic(1) : undefined}
          positionLabel={
            forensic.kind === 'entity' && activeEntityIdx >= 0
              ? `${activeEntityIdx + 1} of ${filteredEntities.length}`
              : undefined
          }
        />
      ) : null}
    </div>
  );
};
