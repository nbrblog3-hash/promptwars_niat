import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  Fingerprint,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CSP_POLICY } from '../engine/zeroEgressGuard';
import type { AttackRun, AuditReceipt, CspViolation, ResourceAudit } from '../engine/types';
import { cx } from '../lib/cx';
import { formatBytes, formatNumber, formatTimestamp, truncateMiddle } from '../lib/format';
import { GlassPanel } from './spatial/GlassPanel';
import { SpatialBadge } from './spatial/SpatialBadge';
import { VolumetricButton } from './spatial/VolumetricButton';

interface ProofChamberProps {
  open: boolean;
  onClose: () => void;
  cspEnforced: boolean;
  cspPolicy: string | null;
  resourceAudit: ResourceAudit;
  attackRun: AttackRun | null;
  attackBusy: boolean;
  onAttack: () => void;
  violations: CspViolation[];
  receipt: AuditReceipt | null;
  receiptBusy: boolean;
  onDownloadReceipt: () => void;
  canReceipt: boolean;
}

function VectorStatus({
  status,
}: {
  status: 'blocked' | 'attempted' | 'pending';
}) {
  if (status === 'blocked') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Blocked by CSP
      </span>
    );
  }
  if (status === 'attempted') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        Attempted · dev
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
      Pending
    </span>
  );
}

function ResourceStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'green' | 'rose' | 'slate';
}) {
  return (
    <div className="glass-subcard px-2.5 py-2">
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={cx(
          'mt-0.5 truncate font-mono text-[15px] font-semibold tracking-[-0.03em]',
          tone === 'green'
            ? 'text-emerald-700 dark:text-emerald-300'
            : tone === 'rose'
              ? 'text-rose-700 dark:text-rose-300'
              : 'text-slate-900 dark:text-slate-100',
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function ProofChamber({
  open,
  onClose,
  cspEnforced,
  cspPolicy,
  resourceAudit,
  attackRun,
  attackBusy,
  onAttack,
  violations,
  receipt,
  receiptBusy,
  onDownloadReceipt,
  canReceipt,
}: ProofChamberProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open) return null;

  const policyText = cspPolicy ?? CSP_POLICY;
  const blockedCount = attackRun?.blockedCount ?? 0;

  return (
    <div className="fixed inset-0 z-[140]">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-y-0 right-0 flex w-full justify-end">
        <GlassPanel
          variant="popover"
          role="dialog"
          aria-modal="true"
          aria-labelledby="proof-title"
          className="drawer-enter h-full w-full max-w-[560px] overflow-y-auto rounded-none border-y-0 border-r-0 p-4 spatial-scroll sm:rounded-l-3xl sm:rounded-r-none"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-900/[0.08] pb-3 dark:border-white/[0.08]">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/12 text-emerald-700 ring-1 ring-inset ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="proof-title"
                    className="text-[15px] font-semibold tracking-[-0.025em] text-slate-900 dark:text-slate-100"
                  >
                    Zero-egress proof chamber
                  </h2>
                  <SpatialBadge tone="blue">Layer 3</SpatialBadge>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Falsifiable evidence from the browser kernel, not marketing copy.
                </p>
              </div>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close proof chamber"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-900/10 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.09] dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3 pt-3">
            <section className="glass-subcard p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {cspEnforced ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                  ) : (
                    <ShieldOff className="h-4 w-4 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                  )}
                  <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                    Content-Security-Policy
                  </span>
                </div>
                <SpatialBadge tone={cspEnforced ? 'green' : 'amber'}>
                  {cspEnforced ? 'Active' : 'Dev mode'}
                </SpatialBadge>
              </div>
              <code className="glass-well mt-2 block break-all px-2.5 py-2 font-mono text-[9.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                {policyText}
              </code>
              {cspEnforced ? (
                <p className="mt-1.5 text-[10px] leading-relaxed text-emerald-700 dark:text-emerald-300">
                  The production meta tag is active. connect-src &apos;none&apos; blocks every
                  outbound socket before DNS.
                </p>
              ) : (
                <p className="mt-1.5 text-[10px] leading-relaxed text-amber-700 dark:text-amber-300">
                  Strict CSP is injected only into production builds. Run{' '}
                  <span className="font-mono">npm run build</span> and preview to enforce it. Dev
                  mode reports attempts honestly.
                </p>
              )}
            </section>

            <section>
              <div className="mb-1.5 flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-sky-600 dark:text-sky-300" aria-hidden="true" />
                <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                  Live resource timing audit
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <ResourceStat
                  label="Outbound"
                  value={formatBytes(resourceAudit.externalBytes)}
                  tone={resourceAudit.externalBytes === 0 ? 'green' : 'rose'}
                />
                <ResourceStat
                  label="External"
                  value={String(resourceAudit.externalResources)}
                  tone={resourceAudit.externalResources === 0 ? 'green' : 'rose'}
                />
                <ResourceStat
                  label="Resources"
                  value={String(resourceAudit.totalResources)}
                  tone="slate"
                />
              </div>
              {resourceAudit.externalEntries.length > 0 ? (
                <div className="mt-1.5 space-y-1 rounded-xl border border-rose-600/25 bg-rose-500/10 p-2 dark:border-rose-400/25">
                  {resourceAudit.externalEntries.map((entry) => (
                    <p
                      key={entry.name}
                      className="break-all font-mono text-[9px] text-rose-800 dark:text-rose-200"
                    >
                      {entry.initiatorType} · {formatBytes(entry.transferSize)} · {entry.name}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[9.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  performance.getEntriesByType(&apos;resource&apos;) confirms no external transfer
                  since boot.
                </p>
              )}
            </section>

            <section className="rounded-xl border border-rose-600/25 bg-rose-500/[0.08] p-3 dark:border-rose-400/25 dark:bg-rose-500/[0.09]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                  <h3 className="text-[12px] font-semibold text-rose-950 dark:text-rose-100">
                    Simulate exfiltration attack
                  </h3>
                </div>
                <VolumetricButton
                  variant="danger"
                  size="sm"
                  icon={Zap}
                  onClick={onAttack}
                  loading={attackBusy}
                >
                  Run 3 vectors
                </VolumetricButton>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-rose-800/85 dark:text-rose-200/80">
                Real fetch, XHR and sendBeacon attempts with a synthetic canary to .invalid
                endpoints. Nothing sensitive is sent.
              </p>

              {attackRun ? (
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SpatialBadge tone={attackRun.blockedCount === 3 ? 'green' : 'amber'}>
                      {blockedCount}/3 blocked
                    </SpatialBadge>
                    <SpatialBadge tone="slate">{formatTimestamp(attackRun.timestamp)}</SpatialBadge>
                    <SpatialBadge tone={attackRun.cspEnforced ? 'green' : 'amber'}>
                      {attackRun.cspEnforced ? 'CSP enforced' : 'No CSP in dev'}
                    </SpatialBadge>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg border border-slate-900/[0.08] bg-white/75 px-2.5 py-1.5 dark:border-white/[0.08] dark:bg-black/40">
                    <Fingerprint
                      className="h-3 w-3 shrink-0 text-slate-500 dark:text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-all font-mono text-[9px] text-slate-700 dark:text-slate-300">
                      {attackRun.canary}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {attackRun.vectors.map((vector) => (
                      <div
                        key={vector.id}
                        className="rounded-lg border border-slate-900/[0.08] bg-white/75 px-2.5 py-2 dark:border-white/[0.08] dark:bg-black/35"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[10.5px] font-semibold text-slate-900 dark:text-slate-100">
                            {vector.label}
                          </span>
                          <VectorStatus status={vector.status} />
                        </div>
                        <p className="mt-0.5 break-all font-mono text-[9px] text-slate-500 dark:text-slate-400">
                          {vector.endpoint}
                        </p>
                        <p className="mt-0.5 text-[9px] text-slate-700 dark:text-slate-300">
                          {vector.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[9px] leading-relaxed text-rose-800/80 dark:text-rose-200/75">
                    In preview/production, Chrome emits blocked:csp for each vector. In dev, the
                    requests are attempted and the absence of CSP is shown honestly.
                  </p>
                </div>
              ) : (
                <p className="mt-2 rounded-lg border border-dashed border-rose-600/25 bg-white/50 px-2.5 py-2 text-[10px] text-rose-800 dark:border-rose-400/25 dark:bg-black/25 dark:text-rose-200/75">
                  No attack run yet. The result ledger will show each vector&apos;s disposition and
                  the live violation stream.
                </p>
              )}
            </section>

            <section>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600 dark:text-rose-300" aria-hidden="true" />
                  <h3 className="text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400">
                    Violation ledger
                  </h3>
                </div>
                <SpatialBadge tone={violations.length > 0 ? 'rose' : 'slate'}>
                  {violations.length}
                </SpatialBadge>
              </div>
              {violations.length > 0 ? (
                <div className="spatial-scroll max-h-44 space-y-1 overflow-y-auto pr-1">
                  {violations.map((violation) => (
                    <div
                      key={violation.id}
                      className="rounded-lg border border-rose-600/20 bg-rose-500/10 px-2.5 py-1.5 dark:border-rose-400/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono text-[9.5px] font-semibold text-rose-800 dark:text-rose-200">
                          {violation.directive}
                        </span>
                        <span className="text-[9px] text-slate-500 dark:text-slate-400">
                          {formatTimestamp(violation.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 break-all font-mono text-[9px] text-slate-700 dark:text-slate-300">
                        {violation.blockedURI || '(inline)'} · {violation.disposition}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-900/[0.12] bg-slate-900/[0.03] px-3 py-2 text-[10px] leading-relaxed text-slate-500 dark:border-white/[0.12] dark:bg-white/[0.03] dark:text-slate-400">
                  No securitypolicyviolation events captured. Production attacks populate this
                  ledger in real time.
                </p>
              )}
            </section>

            <section className="glass-subcard p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileJson className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" />
                  <h3 className="text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                    SHA-256 audit receipt
                  </h3>
                </div>
                <SpatialBadge tone={receipt ? 'green' : 'slate'}>
                  {receipt ? 'Generated' : 'Not generated'}
                </SpatialBadge>
              </div>
              {receipt ? (
                <div className="mt-2 space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="min-w-0 rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-black/30">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                        Input SHA-256
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[9px] text-slate-800 dark:text-slate-200">
                        {truncateMiddle(receipt.inputSha256, 14, 8)}
                      </p>
                    </div>
                    <div className="min-w-0 rounded-lg border border-slate-900/[0.08] bg-slate-900/[0.04] px-2.5 py-1.5 dark:border-white/[0.07] dark:bg-black/30">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
                        Output SHA-256
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[9px] text-slate-800 dark:text-slate-200">
                        {truncateMiddle(receipt.outputSha256, 14, 8)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <SpatialBadge tone="blue">{receipt.mode}</SpatialBadge>
                    <SpatialBadge tone="slate">{receipt.inputKind}</SpatialBadge>
                    <SpatialBadge tone="green">
                      {formatNumber(receipt.totalRedacted)} redacted
                    </SpatialBadge>
                    <SpatialBadge tone="amber">{receipt.sparedCount} spared</SpatialBadge>
                    <SpatialBadge tone={receipt.cspEnforced ? 'green' : 'amber'}>
                      CSP {receipt.cspEnforced ? 'active' : 'dev'}
                    </SpatialBadge>
                    <SpatialBadge tone="slate">
                      outbound {formatBytes(receipt.outboundBytes)}
                    </SpatialBadge>
                  </div>
                  <p className="text-[9.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {formatTimestamp(receipt.timestamp)} · PII-free JSON ·{' '}
                    {receipt.blockedAttackVectors.length} blocked vector
                    {receipt.blockedAttackVectors.length === 1 ? '' : 's'}
                  </p>
                </div>
              ) : (
                <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Generate a PII-free certificate with input/output hashes, counts, residual risk,
                  CSP status and outbound bytes.
                </p>
              )}
              <VolumetricButton
                full
                className="mt-2.5"
                variant="glass"
                size="sm"
                icon={Download}
                onClick={onDownloadReceipt}
                loading={receiptBusy}
                disabled={!canReceipt}
              >
                {receipt ? 'Download SHA-256 receipt' : 'Generate & download receipt'}
              </VolumetricButton>
            </section>

            <p className="border-t border-slate-900/[0.08] pt-2.5 text-[9.5px] leading-relaxed text-slate-500 dark:border-white/[0.08] dark:text-slate-400">
              This chamber is a live proof surface. It reports the browser&apos;s actual CSP
              disposition, resource timings and violation events; no network claim is simulated.
            </p>
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
