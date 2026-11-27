import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Download,
  FileJson,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { CSP_POLICY } from '../../engine/zeroEgressGuard';
import type {
  AttackRun,
  AttackVectorResult,
  AuditReceipt,
  CspViolation,
  ResourceAudit,
} from '../../engine/types';
import { formatBytes, formatNumber, formatTimestamp } from '../../lib/format';
import { GlassPanel } from '../spatial/GlassPanel';
import { VolumetricButton } from '../spatial/VolumetricButton';
import { SpatialBadge } from '../spatial/SpatialBadge';

interface ProofPageProps {
  cspEnforced: boolean;
  cspPolicy: string | null;
  resourceAudit: ResourceAudit;
  violations: CspViolation[];
  attackRun: AttackRun | null;
  attackBusy: boolean;
  onAttack: () => void;
  receipt: AuditReceipt | null;
  receiptBusy: boolean;
  hasData: boolean;
  onGenerateReceipt: () => void;
  onDownloadReceipt: () => void;
}

export const ProofPage: React.FC<ProofPageProps> = ({
  cspEnforced,
  cspPolicy,
  resourceAudit,
  violations,
  attackRun,
  attackBusy,
  onAttack,
  receipt,
  receiptBusy,
  hasData,
  onGenerateReceipt,
  onDownloadReceipt,
}) => {
  const vectors: AttackVectorResult[] = attackRun?.vectors ?? [
    {
      id: 'fetch',
      label: 'fetch() POST',
      endpoint: 'https://exfil-canary.invalid/collect',
      status: 'pending',
      detail: 'Async fetch with a synthetic canary body',
    },
    {
      id: 'xhr',
      label: 'XMLHttpRequest POST',
      endpoint: 'https://exfil-canary.invalid/xhr',
      status: 'pending',
      detail: 'Classic XHR send carrying the same canary',
    },
    {
      id: 'beacon',
      label: 'navigator.sendBeacon()',
      endpoint: 'https://exfil-canary.invalid/beacon',
      status: 'pending',
      detail: 'Fire-and-forget browser beacon',
    },
  ];

  const policyText = cspPolicy ?? CSP_POLICY;

  return (
    <div className="px-4 py-7 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header Bento Panel */}
        <GlassPanel
          variant="panel"
          className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <SpatialBadge tone="green" icon={ShieldCheck}>
                Layer 3 Execution Proof
              </SpatialBadge>
              <SpatialBadge tone={cspEnforced ? 'green' : 'amber'}>
                {cspEnforced ? 'Production CSP Enforced' : 'Dev Mode (Run preview to enforce)'}
              </SpatialBadge>
            </div>
            <h1 className="text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-3xl dark:text-slate-50">
              Zero-Egress Proof Chamber
            </h1>
            <p className="max-w-2xl text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
              Falsifiable browser-kernel evidence: real Content-Security-Policy enforcement, live
              canary exfiltration vector testing, and Web Crypto SHA-256 attestation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <VolumetricButton
              variant="danger"
              size="md"
              icon={Crosshair}
              loading={attackBusy}
              onClick={onAttack}
            >
              Simulate Exfiltration Attack
            </VolumetricButton>

            <VolumetricButton
              variant="primary"
              size="md"
              icon={RefreshCw}
              loading={receiptBusy}
              disabled={!hasData}
              onClick={onGenerateReceipt}
            >
              Compute SHA-256 Receipt
            </VolumetricButton>
          </div>
        </GlassPanel>

        {/* 3 Telemetry Status Cards */}
        <div className="grid gap-5 sm:grid-cols-3">
          <GlassPanel variant="panel" className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                CSP Policy Directive
              </span>
              {cspEnforced ? (
                <CheckCircle2
                  className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-300"
                  aria-hidden="true"
                />
              ) : (
                <ShieldOff
                  className="h-4.5 w-4.5 text-amber-600 dark:text-amber-300"
                  aria-hidden="true"
                />
              )}
            </div>
            <p className="mt-2 font-mono text-xl font-bold text-slate-900 dark:text-slate-50">
              connect-src &apos;none&apos;
            </p>
            <code className="glass-well mt-2 block break-all px-2.5 py-2 font-mono text-[9.5px] leading-relaxed text-slate-700 dark:text-slate-300">
              {policyText}
            </code>
          </GlassPanel>

          <GlassPanel variant="panel" className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Performance Resource Audit
              </span>
              <Activity className="h-4.5 w-4.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
            </div>
            <p
              className={`mt-2 font-mono text-xl font-bold tabular-numbers ${
                resourceAudit.externalBytes === 0
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-rose-700 dark:text-rose-300'
              }`}
            >
              Outbound {formatBytes(resourceAudit.externalBytes)}
            </p>
            <p className="mt-1.5 text-[12px] text-slate-600 dark:text-slate-300">
              {resourceAudit.externalResources} external requests · {resourceAudit.totalResources}{' '}
              local resources inspected via{' '}
              <code className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                PerformanceResourceTiming
              </code>
              .
            </p>
          </GlassPanel>

          <GlassPanel variant="panel" className="p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Kernel Violation Blocks
              </span>
              <AlertTriangle
                className="h-4.5 w-4.5 text-amber-600 dark:text-amber-300"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 font-mono text-xl font-bold tabular-numbers text-amber-700 dark:text-amber-300">
              {violations.length} Events Captured
            </p>
            <p className="mt-1.5 text-[12px] text-slate-600 dark:text-slate-300">
              {attackRun
                ? `Last run: ${attackRun.blockedCount}/3 vectors blocked at ${formatTimestamp(attackRun.timestamp)}.`
                : 'Click Simulate Exfiltration Attack to observe real browser kernel blocks.'}
            </p>
          </GlassPanel>
        </div>

        {/* Canary Exfiltration Console & Kernel Violation Stream */}
        <div className="grid gap-5 lg:grid-cols-2">
          <GlassPanel variant="panel" className="space-y-4 p-6">
            <div className="flex items-center justify-between border-b border-slate-900/[0.08] pb-3 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                <h2 className="font-mono text-[12px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  3-Vector Exfiltration Self-Test
                </h2>
              </div>
              <SpatialBadge tone={attackRun?.blockedCount === 3 ? 'green' : 'slate'}>
                {attackRun ? `${attackRun.blockedCount}/3 blocked` : 'Armed'}
              </SpatialBadge>
            </div>

            <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Dispatches real{' '}
              <code className="font-mono text-[11.5px] font-semibold text-sky-700 dark:text-sky-200">
                fetch()
              </code>
              ,{' '}
              <code className="font-mono text-[11.5px] font-semibold text-sky-700 dark:text-sky-200">
                XMLHttpRequest
              </code>
              , and{' '}
              <code className="font-mono text-[11.5px] font-semibold text-sky-700 dark:text-sky-200">
                navigator.sendBeacon()
              </code>{' '}
              calls carrying a synthetic canary token. No real PII is ever included.
            </p>

            <div className="space-y-2.5">
              {vectors.map((vec) => (
                <div
                  key={vec.id}
                  className="glass-well flex items-center justify-between gap-3 p-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] font-bold text-slate-900 dark:text-slate-100">
                        {vec.label}
                      </span>
                      <span className="max-w-[210px] truncate font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                        {vec.endpoint}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-400">{vec.detail}</p>
                  </div>

                  <SpatialBadge
                    tone={
                      vec.status === 'blocked'
                        ? 'green'
                        : vec.status === 'attempted'
                          ? 'amber'
                          : 'slate'
                    }
                  >
                    {vec.status === 'blocked'
                      ? 'BLOCKED:CSP'
                      : vec.status === 'attempted'
                        ? 'DEV ATTEMPTED'
                        : 'ARMED'}
                  </SpatialBadge>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel variant="panel" className="space-y-4 p-6">
            <div className="flex items-center justify-between border-b border-slate-900/[0.08] pb-3 dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                <h2 className="font-mono text-[12px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  securitypolicyviolation Stream
                </h2>
              </div>
              <SpatialBadge tone={violations.length > 0 ? 'rose' : 'slate'}>
                {violations.length} logged
              </SpatialBadge>
            </div>

            {violations.length === 0 ? (
              <div className="glass-well flex h-56 flex-col items-center justify-center p-6 text-center">
                <Lock className="mb-2 h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                <p className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">
                  No kernel violations captured yet.
                </p>
                <p className="mt-1 max-w-xs text-[11.5px] text-slate-500 dark:text-slate-400">
                  In production preview (<code className="font-mono">npm run preview</code>),
                  clicking Simulate Exfiltration Attack populates native{' '}
                  <code className="font-mono">blocked:csp</code> events here live.
                </p>
              </div>
            ) : (
              <div className="spatial-scroll max-h-64 space-y-2 overflow-y-auto pr-1">
                {violations.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-rose-600/25 bg-rose-500/10 p-3 font-mono text-[11px] dark:border-rose-400/25"
                  >
                    <div className="flex items-center justify-between font-semibold text-rose-800 dark:text-rose-200">
                      <span>{v.directive}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatTimestamp(v.timestamp)}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-slate-700 dark:text-slate-300">
                      {v.blockedURI || '(inline)'} · {v.disposition}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassPanel>
        </div>

        {/* Cryptographic SHA-256 Audit Receipt Viewer */}
        <GlassPanel variant="panel" className="space-y-4 p-6">
          <div className="flex flex-col gap-3 border-b border-slate-900/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-500/12 text-sky-700 ring-1 ring-inset ring-sky-600/25 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
                <FileJson className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">
                  Web Crypto SHA-256 Audit Receipt
                </h2>
                <p className="text-[12px] text-slate-600 dark:text-slate-400">
                  Zero-PII JSON certificate hashed client-side with{' '}
                  <code className="font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    crypto.subtle.digest(&apos;SHA-256&apos;)
                  </code>
                  .
                </p>
              </div>
            </div>

            {receipt ? (
              <VolumetricButton
                variant="soft"
                size="sm"
                icon={Download}
                onClick={onDownloadReceipt}
              >
                Download Receipt JSON
              </VolumetricButton>
            ) : null}
          </div>

          {receipt ? (
            <div className="glass-well space-y-3 overflow-x-auto p-4 font-mono text-[12px] text-slate-800 dark:text-slate-200">
              <div className="grid gap-4 border-b border-slate-900/[0.08] pb-3 sm:grid-cols-2 dark:border-white/[0.08]">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Raw Input SHA-256
                  </span>
                  <p className="mt-1 break-all text-sky-700 dark:text-sky-300">
                    {receipt.inputSha256}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Sanitized Output SHA-256
                  </span>
                  <p className="mt-1 break-all text-emerald-700 dark:text-emerald-300">
                    {receipt.outputSha256}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <SpatialBadge tone="blue">Mode: {receipt.mode}</SpatialBadge>
                <SpatialBadge tone="slate">Kind: {receipt.inputKind}</SpatialBadge>
                <SpatialBadge tone="green">
                  {formatNumber(receipt.totalRedacted)} PII redacted
                </SpatialBadge>
                <SpatialBadge tone="amber">{receipt.sparedCount} spared traps</SpatialBadge>
                {receipt.residualBits !== null ? (
                  <SpatialBadge tone={receipt.residualBits > 22.74 ? 'rose' : 'green'}>
                    {receipt.residualBits.toFixed(2)} bits residual
                  </SpatialBadge>
                ) : null}
                {receipt.csvMinK !== null ? (
                  <SpatialBadge tone={receipt.csvMinK <= 1 ? 'rose' : 'green'}>
                    min k = {receipt.csvMinK} ({receipt.csvUniqueRows} unique)
                  </SpatialBadge>
                ) : null}
                <SpatialBadge tone="green">Outbound {formatBytes(receipt.outboundBytes)}</SpatialBadge>
              </div>
            </div>
          ) : (
            <div className="glass-well py-8 text-center text-[12.5px] text-slate-500 dark:text-slate-400">
              {hasData
                ? 'Click "Compute SHA-256 Receipt" above to hash your active input and sanitized buffers strictly in browser memory.'
                : 'Load a sample or upload a file in Studio first to compute a cryptographic sanitization receipt.'}
            </div>
          )}
        </GlassPanel>
      </div>
    </div>
  );
};
