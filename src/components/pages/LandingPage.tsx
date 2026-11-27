import React, { useState, type DragEvent } from 'react';
import {
  ArrowRight,
  Binary,
  ClipboardPaste,
  FileText,
  Layers,
  Lock,
  ScanEye,
  ShieldCheck,
  Table2,
  Upload,
} from 'lucide-react';
import { SAMPLES, type Sample } from '../../samples';
import type { AppRoute } from '../../lib/router';
import { pushSessionEvent, setSession } from '../../lib/sessionStore';
import { readFileAsText } from '../../lib/file';
import { cx } from '../../lib/cx';
import {
  MAX_FILE_BYTES,
  detectInputKind,
  isSupportedFile,
} from '../../engine/inputParser';
import { createAllEnabledCategories } from '../../engine/sessionPipeline';
import { GlassPanel } from '../spatial/GlassPanel';
import { VolumetricButton } from '../spatial/VolumetricButton';
import { SpatialBadge } from '../spatial/SpatialBadge';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
  onShowToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onShowToast }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [showPaste, setShowPaste] = useState(false);
  const [draft, setDraft] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleLaunchSample = (sample: Sample) => {
    setSession({
      rawText: sample.text,
      fileName: sample.fileName,
      inputKind: sample.kind,
      mode: 'full',
      typed: true,
      xray: true,
      generalized: false,
      enabledCategories: createAllEnabledCategories(),
    });
    pushSessionEvent(
      'success',
      'Sample launched',
      `Mounted "${sample.fileName}" (${sample.kind.toUpperCase()}) in Studio.`,
    );
    onShowToast(`Loaded ${sample.title} into Studio`, 'success');
    onNavigate('/studio');
  };

  const ingestFile = async (file: File) => {
    if (!isSupportedFile(file)) {
      onShowToast('Only .txt and .csv files are supported.', 'warning');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      onShowToast('File exceeds the 2 MB local memory cap.', 'warning');
      return;
    }
    try {
      const text = await readFileAsText(file);
      const kind = detectInputKind(text, file.name);
      setSession({
        rawText: text,
        fileName: file.name,
        inputKind: kind,
        mode: 'full',
        typed: true,
        xray: true,
        generalized: false,
        enabledCategories: createAllEnabledCategories(),
      });
      pushSessionEvent(
        'success',
        kind === 'csv' ? 'CSV document mounted' : 'Text document mounted',
        `Loaded "${file.name}" strictly in volatile memory.`,
      );
      onShowToast(`Loaded ${file.name} (${kind.toUpperCase()}) locally`, 'success');
      onNavigate('/studio');
    } catch {
      onShowToast('Failed to read file locally.', 'danger');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await ingestFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await ingestFile(file);
  };

  const handleAnalyzePaste = () => {
    if (!draft.trim()) return;
    const kind = detectInputKind(draft);
    const fileName = kind === 'csv' ? 'pasted-table.csv' : 'pasted-input.txt';
    setSession({
      rawText: draft,
      fileName,
      inputKind: kind,
      mode: 'full',
      typed: true,
      xray: true,
      generalized: false,
      enabledCategories: createAllEnabledCategories(),
    });
    pushSessionEvent(
      'success',
      'Pasted text analyzed',
      `Detected ${kind.toUpperCase()} buffer "${fileName}" locally.`,
    );
    onShowToast('Analyzing pasted input locally', 'success');
    onNavigate('/studio');
  };

  return (
    <div
      className="px-4 py-8 sm:px-6 lg:px-10"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Spatial Hero Bento */}
        <GlassPanel
          variant="panel"
          className={cx(
            'p-6 transition sm:p-9',
            dragActive && 'ring-2 ring-sky-500/55 ring-offset-2 ring-offset-transparent dark:ring-sky-400/55',
          )}
        >
          <div className="grid gap-8 lg:grid-cols-[1.22fr_0.78fr] lg:items-center">
            <div className="min-w-0 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <SpatialBadge tone="blue" icon={ShieldCheck} size="md">
                  PromptWars × NIAT Pune 2026
                </SpatialBadge>
                <SpatialBadge tone="green" icon={Lock} size="md">
                  100% Zero-Egress
                </SpatialBadge>
              </div>

              <h1 className="text-[clamp(2rem,4.2vw,3.35rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-slate-900 dark:text-slate-50">
                Redaction is not privacy.
                <span className="mt-1 block bg-gradient-to-r from-sky-600 via-blue-600 to-emerald-600 bg-clip-text text-transparent dark:from-sky-300 dark:via-blue-400 dark:to-emerald-300">
                  Break the mosaic before you export.
                </span>
              </h1>

              <p className="max-w-2xl text-[14.5px] leading-relaxed text-slate-600 sm:text-[15.5px] dark:text-slate-300">
                Conventional scrubbers stop once direct PII turns into{' '}
                <code className="rounded border border-slate-900/[0.1] bg-slate-900/[0.05] px-1.5 py-0.5 font-mono text-[12.5px] text-sky-700 dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-sky-200">
                  [REDACTED]
                </code>
                . MosaicZero audits surviving Shannon singling-out bits, detects CSV{' '}
                <span className="font-mono font-semibold text-rose-600 dark:text-rose-300">k=1</span>{' '}
                rows, unpacks PANs hidden inside GSTINs, and proves at the browser kernel that zero
                bytes leave your device.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <VolumetricButton
                  variant="primary"
                  size="lg"
                  iconRight={ArrowRight}
                  onClick={() => handleLaunchSample(SAMPLES[0])}
                >
                  Open Studio with Sample
                </VolumetricButton>

                <VolumetricButton
                  variant="glass"
                  size="lg"
                  icon={Upload}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload .txt / .csv
                </VolumetricButton>

                <VolumetricButton
                  variant="soft"
                  size="lg"
                  icon={ClipboardPaste}
                  onClick={() => setShowPaste((v) => !v)}
                >
                  Paste text
                </VolumetricButton>

                <input
                  ref={fileInputRef}
                  id="landing-file-input"
                  name="landingFile"
                  aria-label="Upload text or CSV file"
                  type="file"
                  accept=".txt,.csv"
                  className="hidden"
                  onChange={handleFileUpload}
                />
              </div>

              {showPaste ? (
                <div className="glass-well p-3.5">
                  <label
                    htmlFor="landing-paste"
                    className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400"
                  >
                    Paste raw log, resume, or CSV (stays in volatile memory)
                  </label>
                  <textarea
                    id="landing-paste"
                    name="landingPaste"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={5}
                    spellCheck={false}
                    placeholder="Paste text or CSV here — zero network requests, zero storage."
                    className="mt-2 w-full resize-y rounded-xl border border-slate-900/[0.12] bg-white/90 px-3 py-2 font-mono text-[12px] leading-6 text-slate-900 outline-none placeholder:text-slate-400 focus:border-sky-500/60 dark:border-white/[0.1] dark:bg-black/50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400/60"
                  />
                  <div className="mt-2.5 flex justify-end gap-2">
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
                      onClick={handleAnalyzePaste}
                    >
                      Analyze in Studio
                    </VolumetricButton>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Interactive Spatial X-Ray Preview Card */}
            <div className="glass-well space-y-3 p-5">
              <div className="flex items-center justify-between gap-2 border-b border-slate-900/[0.08] pb-3 dark:border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-rose-500/12 text-rose-700 ring-1 ring-inset ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
                    <Binary className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200">
                    Attacker&apos;s X-Ray
                  </span>
                </div>
                <SpatialBadge tone="rose" className="font-mono tabular-numbers">
                  22.80 &gt; 22.74 bits
                </SpatialBadge>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-3 py-2 dark:border-emerald-400/25">
                  <span className="text-[11.5px] font-semibold text-emerald-900 dark:text-emerald-200">
                    Direct PII Masked
                  </span>
                  <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    0 leaks left
                  </span>
                </div>

                <div className="space-y-1.5 rounded-xl border border-rose-600/25 bg-rose-500/10 p-3 dark:border-rose-400/25">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-rose-700 dark:text-rose-300">
                    Surviving Quasi-Identifiers
                  </p>
                  <div className="flex items-center justify-between font-mono text-[11.5px] text-rose-950 dark:text-rose-100">
                    <span>PIN 411045</span>
                    <span className="font-semibold text-rose-700 dark:text-rose-300">7.2b</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11.5px] text-rose-950 dark:text-rose-100">
                    <span>DOB 14/08/1991</span>
                    <span className="font-semibold text-rose-700 dark:text-rose-300">14.6b</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11.5px] text-rose-950 dark:text-rose-100">
                    <span>Gender: Male</span>
                    <span className="font-semibold text-rose-700 dark:text-rose-300">1.0b</span>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-sky-600/25 bg-sky-500/10 px-3 py-2.5 dark:border-sky-400/25">
                  <div>
                    <p className="text-[11px] font-semibold text-sky-950 dark:text-sky-100">
                      After Break Mosaic Risk
                    </p>
                    <p className="font-mono text-[10px] text-sky-700 dark:text-sky-300">
                      411xxx · Age 30–39
                    </p>
                  </div>
                  <span className="font-mono text-[13px] font-bold tabular-numbers text-sky-800 dark:text-sky-200">
                    ≈ 109,375
                  </span>
                </div>
              </div>
            </div>
          </div>
        </GlassPanel>

        {/* 3 Core Architectural Pillars */}
        <section className="grid gap-5 sm:grid-cols-3">
          <GlassPanel variant="panel" className="space-y-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-700 ring-1 ring-inset ring-sky-600/25 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
              1. Detect with Mathematical Proof
            </h2>
            <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Verhoeff D5 + UIDAI 2–9 for Aadhaar, Luhn + RuPay/Global BIN tables sparing Order IDs,
              and automatic PAN extraction from 15-character GSTINs.
            </p>
          </GlassPanel>

          <GlassPanel variant="panel" className="space-y-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-700 ring-1 ring-inset ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
              <Binary className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
              2. Audit Residual Mosaic Risk
            </h2>
            <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Shannon self-information bit scoring on sanitized prose, live CSV{' '}
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-300">k=1</span>{' '}
              equivalence-class analysis, and 1-click surgical generalization.
            </p>
          </GlassPanel>

          <GlassPanel variant="panel" className="space-y-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700 ring-1 ring-inset ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-[15.5px] font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-50">
              3. Prove Zero Network Egress
            </h2>
            <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Production{' '}
              <code className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                connect-src &apos;none&apos;
              </code>{' '}
              CSP lockdown, 3-vector exfiltration self-attack console, and Web Crypto SHA-256 receipts.
            </p>
          </GlassPanel>
        </section>

        {/* Direct Sample Launch Cards */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400">
              Curated Benchmark Scenarios
            </h2>
            <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
              Drop any .txt / .csv file anywhere or launch a sample into /studio
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {SAMPLES.map((sample) => {
              const isCsv = sample.kind === 'csv';
              const Icon = isCsv ? Table2 : FileText;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLaunchSample(sample)}
                  className="glass-panel group flex flex-col justify-between space-y-4 p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.005] hover:ring-1 hover:ring-sky-500/35 dark:hover:ring-sky-400/35"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cx(
                            'grid h-8 w-8 place-items-center rounded-xl',
                            isCsv
                              ? 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                              : 'bg-sky-500/12 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {sample.fileName}
                        </span>
                      </div>
                      <SpatialBadge tone={isCsv ? 'indigo' : 'blue'}>{sample.meta}</SpatialBadge>
                    </div>

                    <div>
                      <h3 className="text-[17px] font-bold tracking-[-0.02em] text-slate-900 transition group-hover:text-sky-700 dark:text-slate-50 dark:group-hover:text-sky-300">
                        {sample.title}
                      </h3>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {sample.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 font-mono text-[12px] font-semibold text-sky-700 dark:text-sky-300">
                    <span>Launch in Studio</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
