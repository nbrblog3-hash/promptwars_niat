import type { EvaluatedSession } from '../engine/sessionPipeline';
import { ENTITY_TYPES, type AttackRun, type AuditReceipt } from '../engine/types';
import { CSP_POLICY } from '../engine/zeroEgressGuard';
import type { StudioSessionState } from '../lib/sessionStore';
import { ENTITY_META } from './entityMeta';

interface PrintAuditReportProps {
  session: StudioSessionState;
  evaluated: EvaluatedSession;
  receipt: AuditReceipt | null;
  cspEnforced: boolean;
  outboundBytes: number;
  attackRun: AttackRun | null;
}

/**
 * Clean printable audit summary rendered only under @media print (Audit PDF).
 * Never echoes raw source PII; reports only aggregate counts, QI metrics, and SHA-256 digests.
 */
export function PrintAuditReport({
  session,
  evaluated,
  receipt,
  cspEnforced,
  outboundBytes,
  attackRun,
}: PrintAuditReportProps) {
  const generatedAt = new Date().toISOString();

  return (
    <section
      aria-label="Printable privacy audit report"
      className="print-only hidden bg-white p-8 text-slate-900"
    >
      <header className="border-b border-slate-300 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">
          MosaicZero · Post-Redaction Privacy Verification Studio
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">
          Privacy Verification &amp; Zero-Egress Audit Summary
        </h1>
        <p className="mt-1 text-xs text-slate-600">
          Generated locally in-browser at {generatedAt}. No raw source PII is included in this
          certificate.
        </p>
      </header>

      <div className="mt-5 grid grid-cols-3 gap-4 border-b border-slate-200 pb-5 text-xs">
        <div>
          <p className="font-semibold uppercase tracking-wider text-slate-500">Document</p>
          <p className="mt-1 font-mono font-semibold">{session.fileName || 'Untitled buffer'}</p>
          <p className="text-slate-600">Format: {session.inputKind.toUpperCase()}</p>
        </div>
        <div>
          <p className="font-semibold uppercase tracking-wider text-slate-500">Redaction Policy</p>
          <p className="mt-1 font-semibold">Mode: {session.mode}</p>
          <p className="text-slate-600">
            Typed tags: {session.typed ? 'On' : 'Off'} · QIs generalized:{' '}
            {session.generalized ? 'Yes' : 'No'}
          </p>
        </div>
        <div>
          <p className="font-semibold uppercase tracking-wider text-slate-500">Utility &amp; Coverage</p>
          <p className="mt-1 font-mono font-semibold">{evaluated.utility.toFixed(1)}% retained</p>
          <p className="text-slate-600">
            {evaluated.entities.length} masked · {evaluated.spared.length} lookalikes spared
          </p>
        </div>
      </div>

      <div className="mt-5 border-b border-slate-200 pb-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Verified PII Breakdown
        </h2>
        <table className="mt-2 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 text-slate-600">
              <th className="py-1.5">Category</th>
              <th className="py-1.5">Detector Filter</th>
              <th className="py-1.5 text-right">Verified</th>
              <th className="py-1.5 text-right">Masked in Output</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {ENTITY_TYPES.map((type) => (
              <tr key={type}>
                <td className="py-1.5 font-semibold">{ENTITY_META[type].label}</td>
                <td className="py-1.5">
                  {session.enabledCategories[type] ? 'Active' : 'Paused (filtered out)'}
                </td>
                <td className="py-1.5 text-right font-mono">{evaluated.allCounts[type]}</td>
                <td className="py-1.5 text-right font-mono">{evaluated.counts[type]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 border-b border-slate-200 pb-5 text-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Residual Singling-Out / Mosaic Analysis
        </h2>
        {session.inputKind === 'csv' && evaluated.csvOutput ? (
          <div className="mt-2 grid grid-cols-4 gap-3">
            <div>
              <p className="text-slate-500">Minimum k</p>
              <p className="font-mono text-base font-bold">
                {evaluated.csvOutput.displayAnonymity.minK}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Unique k=1 rows</p>
              <p className="font-mono text-base font-bold">
                {evaluated.csvOutput.displayAnonymity.uniqueRowIndices.length}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Min l-diversity</p>
              <p className="font-mono text-base font-bold">
                {evaluated.csvOutput.displayAnonymity.sensitiveColumn
                  ? evaluated.csvOutput.displayAnonymity.minLDiversity
                  : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">QI Columns</p>
              <p className="font-mono text-xs font-semibold">
                {evaluated.csvOutput.displayAnonymity.qiColumns.map((c) => c.name).join(', ')}
              </p>
            </div>
          </div>
        ) : evaluated.outputMosaic ? (
          <div className="mt-2 space-y-1.5">
            <p>
              Population reference: <strong>{evaluated.outputMosaic.populationLabel}</strong> ·
              Residual entropy: <strong>{evaluated.outputMosaic.totalBits.toFixed(1)} bits</strong>{' '}
              (Threshold: {evaluated.outputMosaic.thresholdBits.toFixed(1)} bits) · Risk:{' '}
              <strong className="uppercase">{evaluated.outputMosaic.risk}</strong>
            </p>
            <p>
              Estimated cohort size:{' '}
              <strong className="font-mono">
                ≈ {evaluated.outputMosaic.cohortSize.toLocaleString()}
              </strong>{' '}
              people sharing the detected quasi-identifier tuple ({evaluated.outputMosaic.distinct.length}{' '}
              distinct QI attributes).
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-5 text-xs">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Zero-Egress &amp; Cryptographic Receipt
        </h2>
        <div className="mt-2 space-y-1 font-mono text-[11px] text-slate-700">
          <p>
            CSP connect-src &apos;none&apos;: {cspEnforced ? 'ENFORCED (Production)' : 'DEV MODE'} ·
            Outbound transfer: {outboundBytes} bytes
          </p>
          <p>Policy: {CSP_POLICY}</p>
          {attackRun ? (
            <p>
              Last Exfiltration Simulation: {attackRun.blockedCount}/3 vectors blocked (
              {attackRun.timestamp})
            </p>
          ) : null}
          {receipt ? (
            <>
              <p>Input SHA-256 : {receipt.inputSha256}</p>
              <p>Output SHA-256: {receipt.outputSha256}</p>
            </>
          ) : (
            <p>Note: Generate a JSON receipt in Studio or Proof Chamber to bind SHA-256 digests.</p>
          )}
        </div>
      </div>
    </section>
  );
}
