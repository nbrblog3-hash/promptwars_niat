import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Fingerprint,
  ScanEye,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { DetectedEntity, QIMatch, SparedCandidate } from '../engine/types';
import { cx } from '../lib/cx';
import { formatBits } from '../lib/format';
import { ENTITY_META } from './entityMeta';
import { GlassPanel } from './spatial/GlassPanel';

export type ForensicTarget =
  | { kind: 'entity'; entity: DetectedEntity }
  | { kind: 'spared'; spared: SparedCandidate }
  | { kind: 'qi'; qi: QIMatch };

interface ForensicPopoverProps {
  target: ForensicTarget;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}

function humanizeKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (character) => character.toUpperCase());
}

function ProofList({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-1.5 space-y-1.5">
      {steps.map((step, index) => (
        <li key={`${index}-${step}`} className="flex items-start gap-2">
          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-slate-900/[0.12] bg-slate-900/[0.06] font-mono text-[8.5px] font-semibold text-slate-700 dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-slate-300">
            {index + 1}
          </span>
          <span className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
            {step}
          </span>
        </li>
      ))}
    </ol>
  );
}

function DetailGrid({ details }: { details: Record<string, string> }) {
  const entries = Object.entries(details).filter(([, value]) => value);
  if (entries.length === 0) return null;
  return (
    <dl className="mt-2.5 grid grid-cols-2 gap-1.5">
      {entries.map(([key, value]) => (
        <div
          key={key}
          className="min-w-0 rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-white/[0.04]"
        >
          <dt className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
            {humanizeKey(key)}
          </dt>
          <dd className="mt-0.5 break-words font-mono text-[10px] leading-relaxed text-slate-800 dark:text-slate-200">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PopoverShell({
  tone,
  icon,
  kicker,
  title,
  children,
  onClose,
  onPrev,
  onNext,
  positionLabel,
}: {
  tone: string;
  icon: ReactNode;
  kicker: string;
  title: string;
  children: ReactNode;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-3 z-[120] flex justify-end sm:inset-x-auto sm:right-4 sm:bottom-4">
      <GlassPanel
        ref={panelRef}
        variant="popover"
        role="dialog"
        aria-labelledby="forensic-title"
        tabIndex={-1}
        className="popover-enter pointer-events-auto max-h-[calc(100vh-1.5rem)] w-full max-w-[440px] overflow-y-auto rounded-2xl p-4 outline-none spatial-scroll sm:max-h-[calc(100vh-2rem)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={cx(
                'grid h-9 w-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset',
                tone,
              )}
            >
              {icon}
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
                {kicker}
              </p>
              <h2
                id="forensic-title"
                className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100"
              >
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onPrev && onNext ? (
              <div className="mr-1 inline-flex items-center gap-0.5 rounded-full border border-slate-900/[0.1] bg-slate-900/[0.05] px-1 py-0.5 dark:border-white/[0.1] dark:bg-black/40">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous entity proof"
                  className="grid h-6 w-6 place-items-center rounded-full text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {positionLabel ? (
                  <span className="px-1 font-mono text-[10px] font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                    {positionLabel}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next entity proof"
                  className="grid h-6 w-6 place-items-center rounded-full text-slate-600 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.1] dark:hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close forensic proof"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.09] dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        {children}
        <div className="mt-3 flex items-center gap-1.5 border-t border-slate-900/[0.08] pt-2 text-[9.5px] font-medium text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
          <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          All checks run in-browser. No PII leaves this tab.
        </div>
      </GlassPanel>
    </div>
  );
}

export function ForensicPopover({
  target,
  onClose,
  onPrev,
  onNext,
  positionLabel,
}: ForensicPopoverProps) {
  if (target.kind === 'entity') {
    const { entity } = target;
    const meta = ENTITY_META[entity.type];
    const Icon = meta.icon;
    return (
      <PopoverShell
        tone={cx(meta.iconBg, meta.iconText, 'ring-slate-900/10 dark:ring-white/[0.1]')}
        icon={<Icon className="h-4 w-4" aria-hidden="true" />}
        kicker={`Verified ${meta.label} · ${entity.variant ?? meta.short}`}
        title="Deterministic proof"
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
        positionLabel={positionLabel}
      >
        <div className="glass-well mt-3 px-3 py-2.5">
          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
            Detected value
          </p>
          <p className="mt-0.5 break-all font-mono text-[13px] font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
            {entity.value}
          </p>
          {entity.cell ? (
            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
              CSV row {entity.cell.row + 2} · column “{entity.cell.header}”
            </p>
          ) : (
            <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
              Stream offset [{entity.start} : {entity.end}]
            </p>
          )}
        </div>

        <div className="mt-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
            Proof chain
          </p>
          <ProofList steps={entity.proof} />
        </div>

        <DetailGrid details={entity.details} />

        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-white/[0.04]">
          <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
            Normalized key
          </span>
          <span className="max-w-[65%] truncate font-mono text-[10px] text-slate-800 dark:text-slate-200">
            {entity.normalized}
          </span>
        </div>

        <p className="mt-2 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          Verified span is masked by the current mode. The normalized key drives consistent session
          pseudonyms.
        </p>
      </PopoverShell>
    );
  }

  if (target.kind === 'spared') {
    const { spared } = target;
    return (
      <PopoverShell
        tone="bg-amber-500/12 text-amber-700 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25"
        icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
        kicker={`Spared false positive · ${spared.candidateType.toUpperCase()}`}
        title="Rejection proof"
        onClose={onClose}
      >
        <div className="mt-3 rounded-xl border border-amber-600/25 bg-amber-500/10 px-3 py-2.5 dark:border-amber-400/25">
          <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-amber-800 dark:text-amber-300">
            Preserved value
          </p>
          <p className="mt-0.5 break-all font-mono text-[13px] font-semibold leading-relaxed text-amber-950 dark:text-amber-100">
            {spared.value}
          </p>
          {spared.cell ? (
            <p className="mt-1 text-[10px] text-amber-800/80 dark:text-amber-300/80">
              CSV row {spared.cell.row + 2} · column “{spared.cell.header}”
            </p>
          ) : null}
        </div>

        <div className="mt-3 rounded-xl border border-slate-900/[0.08] bg-slate-900/[0.04] px-3 py-2 dark:border-white/[0.07] dark:bg-white/[0.04]">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
            Why it was spared
          </p>
          <p className="mt-1 text-[11px] font-medium leading-relaxed text-slate-800 dark:text-slate-200">
            {spared.reason}
          </p>
        </div>

        <div className="mt-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
            Proof chain
          </p>
          <ProofList steps={spared.proof} />
        </div>

        <DetailGrid details={spared.details} />

        <p className="mt-2.5 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          Action: preserved verbatim. Masking this lookalike would destroy a legitimate reference
          without improving privacy.
        </p>
      </PopoverShell>
    );
  }

  const { qi } = target;
  const generalizedQi = qi.kind === 'pin_generalized' || qi.kind === 'age_band';
  return (
    <PopoverShell
      tone={
        generalizedQi
          ? 'bg-emerald-500/12 text-emerald-700 ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
          : 'bg-rose-500/12 text-rose-700 ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
      }
      icon={
        generalizedQi ? (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ScanEye className="h-4 w-4" aria-hidden="true" />
        )
      }
      kicker={generalizedQi ? 'Generalized quasi-identifier' : 'Surviving quasi-identifier'}
      title={qi.label}
      onClose={onClose}
    >
      <div
        className={cx(
          'mt-3 rounded-xl border px-3 py-2.5',
          generalizedQi
            ? 'border-emerald-600/25 bg-emerald-500/10 dark:border-emerald-400/25'
            : 'border-rose-600/25 bg-rose-500/10 dark:border-rose-400/25',
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-slate-600 dark:text-slate-300">
              Residual value
            </p>
            <p className="mt-0.5 break-all font-mono text-[13px] font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
              {qi.value}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-mono text-[22px] font-semibold leading-none tracking-[-0.04em] text-slate-900 dark:text-slate-100">
              {formatBits(qi.bits, 1)}
            </p>
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-300">
              bits
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
          Why it survives
        </p>
        <ProofList
          steps={[
            'This span is a quasi-identifier, not a direct identifier, so PII masking leaves it intact.',
            `Self-information contribution: ${formatBits(qi.bits, 1)} bits (${qi.label.toLowerCase()}).`,
            `Occurs ${qi.occurrences} time${qi.occurrences === 1 ? '' : 's'} in the audited output.`,
            generalizedQi
              ? 'Generalization has replaced the exact value with a coarser form; its contribution is reduced.'
              : 'Combining this with other QIs can single out a person even after direct PII is removed.',
          ]}
        />
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
        <div className="rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-white/[0.04]">
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
            Kind
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-800 dark:text-slate-200">
            {qi.kind}
          </p>
        </div>
        <div className="rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-white/[0.04]">
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
            Occurrences
          </p>
          <p className="mt-0.5 font-mono text-[10px] text-slate-800 dark:text-slate-200">
            {qi.occurrences}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-white/[0.04]">
        <Fingerprint
          className="mt-0.5 h-3 w-3 shrink-0 text-slate-500 dark:text-slate-400"
          aria-hidden="true"
        />
        <span className="break-all font-mono text-[9px] leading-relaxed text-slate-700 dark:text-slate-300">
          key: {qi.key}
        </span>
      </div>

      <p className="mt-2 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
        Use Break mosaic to coarsen PIN and DOB values, expanding the estimated cohort.
      </p>
    </PopoverShell>
  );
}
