import {
  ChevronRight,
  Crosshair,
  FileText,
  Fingerprint,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { cx } from '../lib/cx';
import { formatBytes } from '../lib/format';
import type { InputKind } from '../engine/types';
import { BrandMark } from './spatial/BrandMark';
import { SpatialBadge } from './spatial/SpatialBadge';
import { SpatialDock } from './spatial/SpatialDock';
import { VolumetricButton } from './spatial/VolumetricButton';

interface AirGapSealBarProps {
  fileName: string;
  inputKind: InputKind;
  entityCount: number;
  sparedCount: number;
  cspEnforced: boolean;
  cspPolicy: string | null;
  outboundBytes: number;
  onOpenProof: () => void;
  onAttack: () => void;
  attackBusy: boolean;
  onWipe: () => void;
  hasData: boolean;
}

export function AirGapSealBar({
  fileName,
  inputKind,
  entityCount,
  sparedCount,
  cspEnforced,
  cspPolicy,
  outboundBytes,
  onOpenProof,
  onAttack,
  attackBusy,
  onWipe,
  hasData,
}: AirGapSealBarProps) {
  return (
    <header className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <SpatialDock className="gap-3 px-3.5 py-2.5">
        <BrandMark />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[17px] font-semibold tracking-[-0.035em] text-slate-950">
              MosaicZero
            </h1>
            <SpatialBadge tone="blue">v1.0</SpatialBadge>
          </div>
          <p className="truncate text-[11px] font-medium text-slate-500">
            Post-redaction privacy verification studio
          </p>
        </div>
        <div className="hidden h-8 w-px bg-slate-900/10 sm:block" />
        <SpatialBadge tone="slate" icon={Sparkles} className="hidden sm:inline-flex">
          PromptWars × NIAT Pune 2026
        </SpatialBadge>
      </SpatialDock>

      <SpatialDock className="min-w-0 flex-wrap justify-between gap-2 px-2 py-2 xl:justify-end">
        <button
          type="button"
          onClick={onOpenProof}
          aria-haspopup="dialog"
          title={
            cspPolicy
              ? `Open the zero-egress proof chamber. Policy: ${cspPolicy}`
              : 'Open the zero-egress proof chamber. The strict CSP is attached only to production builds.'
          }
          className={cx(
            'flex min-h-9 items-center gap-2 rounded-full px-3 text-[11.5px] font-semibold ring-1 ring-inset transition',
            cspEnforced
              ? 'bg-emerald-50/85 text-emerald-800 ring-emerald-600/20 hover:bg-emerald-50'
              : 'bg-amber-50/85 text-amber-800 ring-amber-600/25 hover:bg-amber-50',
          )}
        >
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">CSP connect-src &apos;none&apos;</span>
          <span className="sm:hidden">CSP</span>
          <span
            className={cx(
              'h-1.5 w-1.5 rounded-full',
              cspEnforced ? 'bg-emerald-500' : 'bg-amber-500',
            )}
          />
          <span>{cspEnforced ? 'Active' : 'Dev mode'}</span>
          <span className="h-3 w-px bg-current/20" aria-hidden="true" />
          <span className="font-mono tabular-nums">Outbound {formatBytes(outboundBytes)}</span>
          <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-1.5 rounded-full bg-white/45 px-2.5 py-1.5 text-[11px] ring-1 ring-inset ring-slate-900/5">
          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
          <span className="max-w-[150px] truncate font-medium text-slate-700">{fileName}</span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            {inputKind}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <SpatialBadge tone="blue" icon={Fingerprint}>
            {entityCount} PII
          </SpatialBadge>
          <SpatialBadge tone="slate" icon={ShieldOff}>
            {sparedCount} spared
          </SpatialBadge>
        </div>

        <div className="flex items-center gap-1.5">
          <VolumetricButton
            variant="danger"
            size="sm"
            icon={Crosshair}
            onClick={onAttack}
            loading={attackBusy}
            title="Simulate Exfiltration Attack — three real browser network attempts carrying a synthetic canary"
          >
            <span className="hidden xl:inline">Simulate exfiltration attack</span>
            <span className="xl:hidden">Simulate attack</span>
          </VolumetricButton>
          <VolumetricButton
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={onWipe}
            disabled={!hasData}
            title="Wipe all input, output and pseudonym state from React memory"
          >
            Wipe memory
          </VolumetricButton>
        </div>
      </SpatialDock>
    </header>
  );
}
