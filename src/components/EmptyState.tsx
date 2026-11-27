import {
  ArrowRight,
  ClipboardPaste,
  FileText,
  Fingerprint,
  LockKeyhole,
  ScanEye,
  ShieldCheck,
  Table2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { SAMPLES } from '../samples';
import { cx } from '../lib/cx';
import { formatNumber } from '../lib/format';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialBadge } from './spatial/SpatialBadge';
import { VolumetricButton } from './spatial/VolumetricButton';

interface EmptyStateProps {
  onSample: (id: string) => void;
  onPickFile: () => void;
  onStartTyping: (text: string) => void;
  dragActive: boolean;
}

const LAYERS = [
  {
    icon: ScanEye,
    title: 'Detect',
    body: 'Luhn + BIN, Verhoeff D5 + UIDAI, GSTIN-PAN unpacking, and a spared lookalike ledger.',
    tone: 'bg-blue-500/12 text-sky-700 dark:bg-blue-500/15 dark:text-sky-300',
  },
  {
    icon: Fingerprint,
    title: 'Audit',
    body: 'X-Ray residual QIs, Shannon bit scoring, CSV k-anonymity, and surgical generalization.',
    tone: 'bg-rose-500/12 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
  {
    icon: ShieldCheck,
    title: 'Prove',
    body: 'CSP connect-src none, live exfiltration vectors, violation ledger, and SHA-256 receipt.',
    tone: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
];

export function EmptyState({ onSample, onPickFile, onStartTyping, dragActive }: EmptyStateProps) {
  const [showPaste, setShowPaste] = useState(false);
  const [draft, setDraft] = useState('');
  const primarySample = SAMPLES[0];

  return (
    <div className="space-y-4">
      <GlassPanel
        className={cx(
          'relative overflow-hidden p-5 transition sm:p-7',
          dragActive && 'ring-2 ring-sky-500/50 dark:ring-sky-400/50',
        )}
      >
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <SpatialBadge tone="blue" icon={ScanEye}>
                Volatile Memory Ready
              </SpatialBadge>
              <SpatialBadge tone="green" icon={LockKeyhole}>
                100% In-Browser
              </SpatialBadge>
              <SpatialBadge tone="slate">Zero Persistence</SpatialBadge>
            </div>
            <h2 className="mt-3 max-w-[620px] text-[clamp(1.6rem,3vw,2.35rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-slate-900 dark:text-slate-50">
              Buffer purged.
              <span className="mt-1 block bg-gradient-to-r from-sky-600 via-cyan-600 to-emerald-600 bg-clip-text text-transparent dark:from-sky-400 dark:via-cyan-300 dark:to-emerald-400">
                Load a sample, drop a file, or paste text.
              </span>
            </h2>
            <p className="mt-2.5 max-w-[590px] text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              All prior text, pseudonym tables, and SHA-256 receipts were wiped from RAM. Choose a
              verified scenario or drop a{' '}
              <code className="font-mono text-slate-900 dark:text-slate-200">.txt</code> /{' '}
              <code className="font-mono text-slate-900 dark:text-slate-200">.csv</code> anywhere on
              this surface.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <VolumetricButton
                variant="primary"
                icon={ScanEye}
                iconRight={ArrowRight}
                onClick={() => onSample(primarySample.id)}
              >
                Load noisy sample
              </VolumetricButton>
              <VolumetricButton
                variant="glass"
                icon={ClipboardPaste}
                onClick={() => setShowPaste((value) => !value)}
              >
                Paste text
              </VolumetricButton>
              <VolumetricButton variant="soft" icon={Upload} onClick={onPickFile}>
                Upload .txt / .csv
              </VolumetricButton>
            </div>

            {showPaste ? (
              <div className="glass-well mt-4 p-3.5">
                <label
                  htmlFor="empty-paste"
                  className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400"
                >
                  Paste a support log or CSV
                </label>
                <textarea
                  id="empty-paste"
                  name="emptyPaste"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={5}
                  spellCheck={false}
                  placeholder="Paste text here. Zero bytes leave this browser."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-900/12 bg-white/90 px-3 py-2 font-mono text-[12px] leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-[#06090f] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:ring-sky-400"
                />
                <div className="mt-2.5 flex flex-wrap justify-end gap-2">
                  <VolumetricButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowPaste(false);
                      setDraft('');
                    }}
                  >
                    Cancel
                  </VolumetricButton>
                  <VolumetricButton
                    variant="primary"
                    size="sm"
                    icon={ScanEye}
                    disabled={!draft.trim()}
                    onClick={() => onStartTyping(draft)}
                  >
                    Analyze pasted text
                  </VolumetricButton>
                </div>
              </div>
            ) : null}
          </div>

          <div className="glass-well p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-md bg-rose-500/12 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <ScanEye className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-600 dark:text-slate-400">
                  Attacker&apos;s X-Ray
                </span>
              </div>
              <SpatialBadge tone="rose">22.80 bits</SpatialBadge>
            </div>
            <div className="mt-3 space-y-1.5">
              {[
                ['PIN 411045', '7.2b'],
                ['DOB 14/08/1991', '14.6b'],
                ['Gender Male', '1.0b'],
              ].map(([label, bits]) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded-lg bg-rose-500/10 px-2.5 py-1.5 ring-1 ring-inset ring-rose-600/20 dark:ring-rose-400/20"
                >
                  <span className="font-mono text-[11px] font-semibold text-rose-900 dark:text-rose-200">
                    {label}
                  </span>
                  <span className="font-mono text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                    {bits}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-emerald-500/10 px-2.5 py-1.5 ring-1 ring-inset ring-emerald-600/20 dark:ring-emerald-400/20">
              <span className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                Generalized cohort
              </span>
              <span className="font-mono text-[12px] font-semibold text-emerald-700 dark:text-emerald-300">
                {formatNumber(109_375)}
              </span>
            </div>
          </div>
        </div>
      </GlassPanel>

      <div className="grid gap-3 sm:grid-cols-3">
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          return (
            <div key={layer.title} className="glass-subcard flex items-start gap-3 p-4">
              <span
                className={cx(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                  layer.tone,
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                  {layer.title}
                </p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {layer.body}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {SAMPLES.map((sample) => {
          const isCsv = sample.kind === 'csv';
          const Icon = isCsv ? Table2 : FileText;
          return (
            <GlassPanel key={sample.id} variant="subcard" className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <span
                  className={cx(
                    'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                    isCsv
                      ? 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'bg-blue-500/12 text-sky-700 dark:bg-blue-500/15 dark:text-sky-300',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[13.5px] font-semibold text-slate-900 dark:text-slate-100">
                      {sample.title}
                    </h3>
                    <SpatialBadge tone={isCsv ? 'indigo' : 'blue'}>
                      {sample.kind.toUpperCase()}
                    </SpatialBadge>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {sample.description}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {sample.fileName}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-500">
                    {sample.meta}
                  </p>
                </div>
                <VolumetricButton
                  variant="soft"
                  size="sm"
                  iconRight={ArrowRight}
                  onClick={() => onSample(sample.id)}
                >
                  Load sample
                </VolumetricButton>
              </div>
            </GlassPanel>
          );
        })}
      </div>
    </div>
  );
}
