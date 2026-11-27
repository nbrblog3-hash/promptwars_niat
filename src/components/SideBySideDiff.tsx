import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  GitCompare,
  Link2,
  PencilLine,
  RotateCcw,
  ScanEye,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type {
  DetectedEntity,
  QIMatch,
  RedactionMode,
  Segment,
  SparedCandidate,
} from '../engine/types';
import { cx } from '../lib/cx';
import { AnnotatedText, type TextMark } from './AnnotatedText';
import { ENTITY_META } from './entityMeta';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialBadge, type BadgeTone } from './spatial/SpatialBadge';
import { ToggleSwitch } from './spatial/ToggleSwitch';
import { VolumetricButton } from './spatial/VolumetricButton';

const MODE_META: Record<
  RedactionMode,
  { label: string; tone: BadgeTone; icon: typeof ShieldCheck }
> = {
  full: { label: 'Full mask', tone: 'blue', icon: ShieldCheck },
  partial: { label: 'Partial mask', tone: 'amber', icon: Eye },
  pseudonym: { label: 'Pseudonym', tone: 'violet', icon: UserRound },
};

interface SideBySideDiffProps {
  inputText: string;
  outputText: string;
  outputSegments: Segment[];
  inputEntities: DetectedEntity[];
  inputSpared: SparedCandidate[];
  inputQi: QIMatch[];
  outputQi: QIMatch[];
  xray: boolean;
  generalized: boolean;
  canGeneralize: boolean;
  mode: RedactionMode;
  activeEntityId: string | null;
  activeSparedId: string | null;
  activeQiKey: string | null;
  editing: boolean;
  syncScroll?: boolean;
  filteredOutCount?: number;
  activeEntityIndex?: number;
  onPrevEntity?: () => void;
  onNextEntity?: () => void;
  onToggleSyncScroll?: (value: boolean) => void;
  onEditingChange: (editing: boolean) => void;
  onInputChange: (value: string) => void;
  onEntityClick: (entity: DetectedEntity) => void;
  onSparedClick: (spared: SparedCandidate) => void;
  onQiClick: (qi: QIMatch) => void;
  onToggleXray: (value: boolean) => void;
  onGeneralize: () => void;
}

function overlapsAny(start: number, end: number, ranges: Array<[number, number]>): boolean {
  return ranges.some(([rangeStart, rangeEnd]) => start < rangeEnd && end > rangeStart);
}

export function SideBySideDiff({
  inputText,
  outputText,
  outputSegments,
  inputEntities,
  inputSpared,
  inputQi,
  outputQi,
  xray,
  generalized,
  canGeneralize,
  mode,
  activeEntityId,
  activeSparedId,
  activeQiKey,
  editing,
  syncScroll: syncScrollEnabled = true,
  filteredOutCount = 0,
  activeEntityIndex = -1,
  onPrevEntity,
  onNextEntity,
  onToggleSyncScroll,
  onEditingChange,
  onInputChange,
  onEntityClick,
  onSparedClick,
  onQiClick,
  onToggleXray,
  onGeneralize,
}: SideBySideDiffProps) {
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const syncingRef = useRef(false);
  const modeMeta = MODE_META[mode];
  const ModeIcon = modeMeta.icon;

  // Keep stepped tokens visible within the reading well without jolting the page viewport.
  useEffect(() => {
    if (!activeEntityId || editing) return;
    const container = leftScrollRef.current;
    if (!container) return;
    const paired = container.querySelector<HTMLElement>('.token.is-paired');
    if (!paired) return;
    const containerRect = container.getBoundingClientRect();
    const tokenRect = paired.getBoundingClientRect();
    if (tokenRect.top < containerRect.top + 16 || tokenRect.bottom > containerRect.bottom - 16) {
      const targetTop =
        container.scrollTop + (tokenRect.top - containerRect.top) - container.clientHeight * 0.35;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }
  }, [activeEntityId, editing]);

  const entityRanges: Array<[number, number]> = [
    ...inputEntities.map((entity) => [entity.start, entity.end] as [number, number]),
    ...inputSpared.map((candidate) => [candidate.start, candidate.end] as [number, number]),
  ];

  const inputMarks: TextMark[] = [];
  for (const entity of inputEntities) {
    const meta = ENTITY_META[entity.type];
    inputMarks.push({
      id: entity.id,
      start: entity.start,
      end: entity.end,
      className: cx('token', meta.token, activeEntityId === entity.id && 'is-paired'),
      title: `${meta.label} · ${entity.value} — click for deterministic proof`,
      ariaLabel: `${meta.label} ${entity.value}. Open forensic proof.`,
      onClick: () => onEntityClick(entity),
    });
  }
  for (const candidate of inputSpared) {
    inputMarks.push({
      id: candidate.id,
      start: candidate.start,
      end: candidate.end,
      className: cx('token token-spared', activeSparedId === candidate.id && 'is-paired'),
      title: `Spared ${candidate.candidateType} lookalike · ${candidate.value} — click for rejection proof`,
      ariaLabel: `Spared ${candidate.candidateType} lookalike ${candidate.value}. Open rejection proof.`,
      onClick: () => onSparedClick(candidate),
    });
  }
  if (xray) {
    for (const qi of inputQi) {
      if (overlapsAny(qi.start, qi.end, entityRanges)) continue;
      inputMarks.push({
        id: `in-qi-${qi.key}-${qi.start}`,
        start: qi.start,
        end: qi.end,
        className: cx(
          'token token-qi-critical',
          !generalized && 'qi-pulse',
          activeQiKey === qi.key && 'is-paired',
        ),
        title: `${qi.label} · ${qi.value} · ${qi.bits.toFixed(1)} bits — click for X-Ray proof`,
        ariaLabel: `${qi.label} ${qi.value}. ${qi.bits.toFixed(1)} bits. Open X-Ray proof.`,
        onClick: () => onQiClick(qi),
      });
    }
  }

  const entityById = new Map(inputEntities.map((entity) => [entity.id, entity]));
  const outputMarks: TextMark[] = [];
  const outputEntityRanges: Array<[number, number]> = [];

  if (!generalized) {
    let offset = 0;
    for (const segment of outputSegments) {
      const start = offset;
      const end = start + segment.text.length;
      offset = end;
      if (!segment.entityId) continue;
      const entity = entityById.get(segment.entityId);
      if (!entity) continue;
      outputEntityRanges.push([start, end]);
      const meta = ENTITY_META[entity.type];
      outputMarks.push({
        id: `out-${entity.id}`,
        start,
        end,
        className: cx('token', meta.token, activeEntityId === entity.id && 'is-paired'),
        title: `Replaced ${meta.label.toLowerCase()} · click for deterministic proof`,
        ariaLabel: `Replacement for ${meta.label}. Open forensic proof.`,
        onClick: () => onEntityClick(entity),
      });
    }
  }

  if (xray) {
    for (const qi of outputQi) {
      if (overlapsAny(qi.start, qi.end, outputEntityRanges)) continue;
      outputMarks.push({
        id: `out-qi-${qi.key}-${qi.start}`,
        start: qi.start,
        end: qi.end,
        className: cx(
          'token',
          generalized ? 'token-qi-generalized' : 'token-qi-critical qi-pulse',
          activeQiKey === qi.key && 'is-paired',
        ),
        title: `${qi.label} · ${qi.value} · ${qi.bits.toFixed(1)} bits — click for X-Ray proof`,
        ariaLabel: `${qi.label} ${qi.value}. ${qi.bits.toFixed(1)} bits. Open X-Ray proof.`,
        onClick: () => onQiClick(qi),
      });
    }
  }

  const syncScrollPositions = (source: HTMLElement | null, target: HTMLElement | null) => {
    if (!syncScrollEnabled || !source || !target || syncingRef.current) return;
    syncingRef.current = true;
    const sourceMax = source.scrollHeight - source.clientHeight;
    const targetMax = target.scrollHeight - target.clientHeight;
    const ratio = sourceMax > 0 ? source.scrollTop / sourceMax : 0;
    target.scrollTop = ratio * Math.max(0, targetMax);
    window.requestAnimationFrame(() => {
      syncingRef.current = false;
    });
  };

  const hasStepper = inputEntities.length > 0 && Boolean(onPrevEntity) && Boolean(onNextEntity);
  const currentStepLabel = activeEntityIndex >= 0 ? activeEntityIndex + 1 : 0;

  return (
    <GlassPanel className="overflow-hidden" role="region" aria-label="Synchronized redaction diff">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/[0.08] px-4 py-3 dark:border-white/[0.07]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-500/12 text-sky-700 ring-1 ring-inset ring-sky-600/25 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
              <GitCompare className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
              Post-redaction review
            </h2>
            {onToggleSyncScroll ? (
              <button
                type="button"
                onClick={() => onToggleSyncScroll(!syncScrollEnabled)}
                aria-pressed={syncScrollEnabled}
                title="Toggle synchronized dual-pane scrolling"
                className={cx(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset transition',
                  syncScrollEnabled
                    ? 'bg-sky-500/12 text-sky-700 ring-sky-600/25 hover:bg-sky-500/20 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25 dark:hover:bg-sky-500/25'
                    : 'bg-slate-900/[0.05] text-slate-600 ring-slate-900/10 hover:text-slate-900 dark:bg-white/[0.05] dark:text-slate-400 dark:ring-white/[0.1] dark:hover:text-slate-200',
                )}
              >
                <Link2 className="h-3 w-3" aria-hidden="true" />
                {syncScrollEnabled ? 'Sync on' : 'Sync off'}
              </button>
            ) : (
              <SpatialBadge tone="slate">Synchronized</SpatialBadge>
            )}
            {filteredOutCount > 0 ? (
              <SpatialBadge tone="amber" title="Paused categories remain visible in output">
                {filteredOutCount} paused
              </SpatialBadge>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
            Click any highlighted token for deterministic proof, or step through findings below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasStepper ? (
            <div
              className="inline-flex items-center gap-1 rounded-full border border-slate-900/[0.10] bg-slate-900/[0.05] px-1.5 py-1 dark:border-white/[0.1] dark:bg-black/35"
              role="group"
              aria-label="Entity stepper"
            >
              <button
                type="button"
                onClick={onPrevEntity}
                aria-label="Previous finding"
                title="Previous finding ([)"
                className="grid h-6 w-6 place-items-center rounded-full text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="min-w-[4.5rem] px-1 text-center font-mono text-[11px] font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {currentStepLabel} of {inputEntities.length}
              </span>
              <button
                type="button"
                onClick={onNextEntity}
                aria-label="Next finding"
                title="Next finding (])"
                className="grid h-6 w-6 place-items-center rounded-full text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <ToggleSwitch
            checked={xray}
            onChange={onToggleXray}
            label="X-Ray"
            icon={ScanEye}
            title="Reveal surviving quasi-identifiers and singling-out risk"
          />
          <VolumetricButton
            variant={generalized ? 'glass' : 'amber'}
            size="sm"
            icon={generalized ? RotateCcw : Sparkles}
            onClick={onGeneralize}
            disabled={!canGeneralize && !generalized}
            title="Generalize PIN codes and dates of birth in the sanitized output"
          >
            {generalized ? 'Restore exact QIs' : 'Break mosaic'}
          </VolumetricButton>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-900/[0.08] lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-white/[0.07]">
        <section className="min-w-0 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 dark:bg-rose-400" aria-hidden="true" />
              <h3 className="text-[12px] font-semibold text-slate-800 dark:text-slate-200">
                Original input
              </h3>
              <SpatialBadge tone="slate">{inputEntities.length} PII</SpatialBadge>
              {inputSpared.length > 0 ? (
                <SpatialBadge tone="amber">{inputSpared.length} spared</SpatialBadge>
              ) : null}
            </div>
            <VolumetricButton
              variant="ghost"
              size="sm"
              icon={editing ? Check : PencilLine}
              onClick={() => onEditingChange(!editing)}
              title={editing ? 'Finish editing and restore token highlights' : 'Edit the source text'}
            >
              {editing ? 'Done' : 'Edit source'}
            </VolumetricButton>
          </div>
          <div className="glass-well mt-2 overflow-hidden">
            {editing ? (
              <textarea
                ref={textareaRef}
                id="studio-source-editor"
                name="sourceText"
                value={inputText}
                onChange={(event) => onInputChange(event.target.value)}
                onScroll={() => syncScrollPositions(textareaRef.current, rightScrollRef.current)}
                spellCheck={false}
                aria-label="Original input text"
                className="spatial-scroll h-[clamp(300px,48vh,520px)] w-full resize-none bg-transparent p-4 font-mono text-[12.5px] leading-7 text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500"
              />
            ) : (
              <div
                ref={leftScrollRef}
                onScroll={() => syncScrollPositions(leftScrollRef.current, rightScrollRef.current)}
                className="spatial-scroll h-[clamp(300px,48vh,520px)] overflow-auto p-4"
              >
                <AnnotatedText
                  text={inputText}
                  marks={inputMarks}
                  className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-7 text-slate-800 dark:text-slate-200"
                />
              </div>
            )}
          </div>
        </section>

        <section className="min-w-0 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
              <h3 className="text-[12px] font-semibold text-slate-800 dark:text-slate-200">
                Sanitized output
              </h3>
              <SpatialBadge tone={modeMeta.tone} icon={ModeIcon}>
                {modeMeta.label}
              </SpatialBadge>
              {generalized ? (
                <SpatialBadge tone="green" icon={Sparkles}>
                  QI generalized
                </SpatialBadge>
              ) : null}
            </div>
            <span className="text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
              {inputEntities.length} replaced · {inputSpared.length} spared
            </span>
          </div>
          <div className="glass-well mt-2 overflow-hidden">
            <div
              ref={rightScrollRef}
              onScroll={() =>
                syncScrollPositions(
                  rightScrollRef.current,
                  editing ? textareaRef.current : leftScrollRef.current,
                )
              }
              className="spatial-scroll h-[clamp(300px,48vh,520px)] overflow-auto p-4"
            >
              <AnnotatedText
                text={outputText}
                marks={outputMarks}
                className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-7 text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-900/[0.08] px-4 py-2.5 text-[10.5px] font-medium text-slate-600 dark:border-white/[0.07] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" aria-hidden="true" />
          Direct PII
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" aria-hidden="true" />
          Spared false positive
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" aria-hidden="true" />
          X-Ray QI
        </span>
        <span className="ml-auto hidden sm:inline">
          {syncScrollEnabled ? 'Synchronized scroll' : 'Independent scroll'} · zero network proof
        </span>
      </div>
    </GlassPanel>
  );
}
