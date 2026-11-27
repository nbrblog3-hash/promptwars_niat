import {
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileJson,
  FlaskConical,
  Printer,
  ShieldCheck,
  Type,
  Upload,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import type { RedactionMode } from '../engine/types';
import { SAMPLES } from '../samples';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialSegmented, type SegmentedOption } from './spatial/SpatialSegmented';
import { ToggleSwitch } from './spatial/ToggleSwitch';
import { VolumetricButton } from './spatial/VolumetricButton';

const MODE_OPTIONS: SegmentedOption<RedactionMode>[] = [
  {
    value: 'full',
    label: 'Full',
    icon: ShieldCheck,
    hint: 'Replace every verified PII span with [REDACTED] or typed [REDACTED_TYPE] labels.',
  },
  {
    value: 'partial',
    label: 'Partial',
    icon: Eye,
    hint: 'Leak-aware masks: UIDAI last-4 Aadhaar, entity-safe PAN, last-4 card and phone.',
  },
  {
    value: 'pseudonym',
    label: 'Pseudonym',
    icon: UserRound,
    hint: 'Deterministic per-session USER_01, PHONE_01, AADHAAR_01, PAN_01 and CARD_01 aliases.',
  },
];

const MODE_HINT: Record<RedactionMode, string> = {
  full: 'Typed labels available',
  partial: 'Leak-safe last-4 masks',
  pseudonym: 'Consistent session aliases',
};

interface ControlRibbonProps {
  mode: RedactionMode;
  typed: boolean;
  fileName?: string;
  onModeChange: (mode: RedactionMode) => void;
  onTypedChange: (typed: boolean) => void;
  onPickFile: () => void;
  onSample: (id: string) => void;
  onCopyOutput: () => void;
  onPrintAuditPdf: () => void;
  onDownloadSanitized: () => void;
  onDownloadReceipt: () => void;
  canDownload: boolean;
  receiptBusy: boolean;
}

export function ControlRibbon({
  mode,
  typed,
  fileName,
  onModeChange,
  onTypedChange,
  onPickFile,
  onSample,
  onCopyOutput,
  onPrintAuditPdf,
  onDownloadSanitized,
  onDownloadReceipt,
  canDownload,
  receiptBusy,
}: ControlRibbonProps) {
  const [copied, setCopied] = useState(false);
  const activeSampleId = SAMPLES.find((s) => s.fileName === fileName)?.id ?? '';

  const handleCopy = () => {
    onCopyOutput();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <GlassPanel
      variant="ribbon"
      className="no-print flex flex-wrap items-center justify-between gap-3 p-3"
    >
      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto">
        <VolumetricButton
          variant="glass"
          size="sm"
          icon={Upload}
          onClick={onPickFile}
          title="Upload a .txt or .csv file. Parsed locally with FileReader; 2 MB maximum."
        >
          Upload .txt / .csv
        </VolumetricButton>

        <div className="relative min-w-0 max-w-full flex-1 sm:flex-initial">
          <FlaskConical
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-600 dark:text-sky-400"
            aria-hidden="true"
          />
          <select
            id="studio-sample-select"
            name="sample"
            value={activeSampleId}
            onChange={(event) => {
              if (event.target.value) onSample(event.target.value);
            }}
            aria-label="Load a curated sample"
            title="Load a curated sample — synthetic data only"
            className="h-9 w-full min-w-0 sm:w-auto sm:max-w-[240px] appearance-none rounded-full border border-slate-900/12 bg-white/85 pl-8 pr-8 text-[12px] font-semibold text-slate-800 outline-none transition hover:border-sky-500/40 hover:bg-white focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-white/10 dark:bg-[#0d1422] dark:text-slate-200 dark:hover:border-sky-400/35 dark:hover:bg-[#131d30] dark:focus-visible:ring-sky-400"
          >
            <option
              value=""
              disabled
              className="bg-white text-slate-400 dark:bg-[#0d1422] dark:text-slate-400"
            >
              Load noisy sample
            </option>
            {SAMPLES.map((sample) => (
              <option
                key={sample.id}
                value={sample.id}
                className="bg-white text-slate-900 dark:bg-[#0d1422] dark:text-slate-100"
              >
                {sample.title}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
        </div>
      </div>

      <div className="flex min-w-0 max-w-full flex-wrap items-end gap-2.5">
        <div className="min-w-0 max-w-full">
          <div className="mb-1 flex items-center justify-between gap-3 px-1">
            <span className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">
              Redaction mode
            </span>
            <span className="whitespace-nowrap text-[10px] font-medium text-sky-700 dark:text-sky-300/85">
              {MODE_HINT[mode]}
            </span>
          </div>
          <SpatialSegmented
            options={MODE_OPTIONS}
            value={mode}
            onChange={onModeChange}
            ariaLabel="Redaction mode"
            className="max-w-full"
          />
        </div>

        <ToggleSwitch
          checked={typed}
          onChange={onTypedChange}
          label="Typed tags"
          icon={Type}
          disabled={mode !== 'full'}
          className="h-9 shrink-0"
          title={
            mode === 'full'
              ? 'Replace PII with [REDACTED_EMAIL], [REDACTED_PAN], [REDACTED_GSTIN], etc.'
              : 'Typed tags apply to full mask mode only.'
          }
        />
      </div>

      <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
        <VolumetricButton
          variant="glass"
          size="sm"
          icon={copied ? Check : Copy}
          onClick={handleCopy}
          disabled={!canDownload}
          title="Copy sanitized output directly to clipboard"
        >
          {copied ? 'Copied' : 'Copy'}
        </VolumetricButton>

        <VolumetricButton
          variant="glass"
          size="sm"
          icon={Printer}
          onClick={onPrintAuditPdf}
          disabled={!canDownload}
          title="Open printable zero-PII Executive Audit Summary PDF"
        >
          Audit PDF
        </VolumetricButton>

        <VolumetricButton
          variant="soft"
          size="sm"
          icon={FileJson}
          onClick={onDownloadReceipt}
          disabled={!canDownload}
          loading={receiptBusy}
          title="Generate and download a zero-PII SHA-256 audit receipt"
        >
          SHA-256
        </VolumetricButton>

        <VolumetricButton
          variant="primary"
          size="sm"
          icon={Download}
          onClick={onDownloadSanitized}
          disabled={!canDownload}
          title="Download sanitized output from memory (Ctrl/Cmd + E)"
        >
          Download
        </VolumetricButton>
      </div>
    </GlassPanel>
  );
}
