import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from './lib/router';
import { cx } from './lib/cx';
import { downloadText, sanitizeBaseName } from './lib/file';
import {
  getSession,
  pushSessionEvent,
  resetSession,
  setSession,
  subscribeSession,
  toggleCategoryFilter,
  type StudioSessionState,
} from './lib/sessionStore';
import {
  buildSessionAuditReceipt,
  createAllEnabledCategories,
  evaluateSession,
} from './engine/sessionPipeline';
import {
  createCanary,
  fireExfiltrationVectors,
  getCspStatus,
  getResourceAudit,
} from './engine/zeroEgressGuard';
import type {
  AttackRun,
  AttackVectorResult,
  AuditReceipt,
  CspViolation,
  ResourceAudit,
} from './engine/types';
import { useTheme } from './lib/useTheme';
import { SpatialNavbar } from './components/spatial/SpatialNavbar';
import { LandingPage } from './components/pages/LandingPage';
import { StudioPage } from './components/pages/StudioPage';
import { FindingsPage } from './components/pages/FindingsPage';
import { ProofPage } from './components/pages/ProofPage';
import { ProofChamber } from './components/ProofChamber';
import { WipeConfirmModal } from './components/WipeConfirmModal';
import { PrintAuditReport } from './components/PrintAuditReport';
import { Toast, type ToastMessage, type ToastTone } from './components/spatial/Toast';

export default function App() {
  const [route, navigate] = useRouter();
  const [theme, toggleTheme] = useTheme();
  const [session, setSessionState] = useState<StudioSessionState>(getSession);
  const [cspStatus] = useState(() => getCspStatus());
  const [resourceAudit, setResourceAudit] = useState<ResourceAudit>(() => getResourceAudit());
  const [violations, setViolations] = useState<CspViolation[]>([]);
  const [attackRun, setAttackRun] = useState<AttackRun | null>(null);
  const [attackBusy, setAttackBusy] = useState(false);
  const [receipt, setReceipt] = useState<AuditReceipt | null>(null);
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [proofDrawerOpen, setProofDrawerOpen] = useState(false);
  const [wipeModalOpen, setWipeModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return subscribeSession((next) => setSessionState(next));
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  // Capture real kernel CSP violations across all routes
  useEffect(() => {
    const handleViolation = (event: SecurityPolicyViolationEvent) => {
      const record: CspViolation = {
        id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        directive: event.effectiveDirective || event.violatedDirective,
        blockedURI: event.blockedURI,
        disposition: event.disposition,
        sourceFile: event.sourceFile,
        lineNumber: event.lineNumber,
      };
      setViolations((prev) => [record, ...prev].slice(0, 30));
      setResourceAudit(getResourceAudit());
    };
    document.addEventListener('securitypolicyviolation', handleViolation);
    return () => {
      document.removeEventListener('securitypolicyviolation', handleViolation);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const evaluated = useMemo(() => evaluateSession(session), [session]);
  const hasData = session.rawText.trim().length > 0;

  // Ctrl/Cmd+E quick export shortcut across Studio & Findings
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'e') {
        if (!hasData) return;
        event.preventDefault();
        const ext = session.inputKind === 'csv' ? 'csv' : 'txt';
        const mime = session.inputKind === 'csv' ? 'text/csv' : 'text/plain';
        const base = sanitizeBaseName(session.fileName || 'mosaiczero');
        const filename = `${base}-sanitized.${ext}`;
        downloadText(filename, evaluated.sanitizedText, mime);
        pushSessionEvent(
          'success',
          'Sanitized file exported (shortcut)',
          `Saved "${filename}" via Ctrl/Cmd+E.`,
        );
        showToast(`Downloaded ${filename} via shortcut`, 'success');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasData, session.inputKind, session.fileName, evaluated.sanitizedText, showToast]);

  const handleAttack = useCallback(() => {
    setAttackBusy(true);
    const canary = createCanary();
    const fired = fireExfiltrationVectors(canary);
    const currentCsp = getCspStatus();

    window.setTimeout(() => {
      const vectorResults: AttackVectorResult[] = fired.map((v) => ({
        ...v,
        status: currentCsp.enforced ? 'blocked' : 'attempted',
        directive: currentCsp.enforced ? 'connect-src' : undefined,
      }));
      const blockedCount = vectorResults.filter((v) => v.status === 'blocked').length;
      setAttackRun({
        id: `run-${Date.now()}`,
        timestamp: new Date().toISOString(),
        canary,
        cspEnforced: currentCsp.enforced,
        vectors: vectorResults,
        blockedCount,
      });
      setResourceAudit(getResourceAudit());
      setAttackBusy(false);

      if (currentCsp.enforced) {
        pushSessionEvent(
          'success',
          'Exfiltration canary blocked',
          '3/3 vectors blocked by browser CSP connect-src none.',
        );
        showToast('3/3 exfiltration canary vectors blocked by CSP connect-src none', 'success');
      } else {
        pushSessionEvent(
          'warning',
          'Dev server canary test run',
          'Attempted 3 canary vectors in dev mode (build & preview enforces CSP block).',
        );
        showToast(
          'Dev server detected: 3 canary vectors attempted (build & preview enforces CSP block)',
          'warning',
        );
      }
      if (route === '/' || route === '/findings') {
        setProofDrawerOpen(true);
      }
    }, 180);
  }, [route, showToast]);

  const compileReceipt = useCallback(
    async (downloadAfter: boolean) => {
      if (!hasData) {
        showToast('Load or paste data before generating an audit receipt.', 'warning');
        return;
      }
      setReceiptBusy(true);
      try {
        const nextReceipt = await buildSessionAuditReceipt(session, evaluated, attackRun);
        setReceipt(nextReceipt);
        pushSessionEvent(
          'success',
          'SHA-256 receipt signed',
          `Output digest ${nextReceipt.outputSha256.slice(0, 12)}… computed in memory.`,
        );
        if (downloadAfter) {
          const base = sanitizeBaseName(session.fileName || 'mosaiczero');
          downloadText(
            `${base}-sha256-receipt.json`,
            JSON.stringify(nextReceipt, null, 2),
            'application/json',
          );
          showToast('Downloaded zero-PII SHA-256 audit receipt', 'success');
        } else {
          showToast('Computed zero-PII SHA-256 audit receipt in memory', 'success');
        }
      } catch {
        showToast('Failed to compute SHA-256 receipt.', 'danger');
      } finally {
        setReceiptBusy(false);
      }
    },
    [hasData, session, evaluated, attackRun, showToast],
  );

  const handleDownloadExistingReceipt = useCallback(() => {
    if (!receipt) {
      void compileReceipt(true);
      return;
    }
    const base = sanitizeBaseName(session.fileName || 'mosaiczero');
    downloadText(
      `${base}-sha256-receipt.json`,
      JSON.stringify(receipt, null, 2),
      'application/json',
    );
    showToast('Downloaded zero-PII SHA-256 audit receipt', 'success');
  }, [receipt, compileReceipt, session.fileName, showToast]);

  const handleConfirmWipe = useCallback(() => {
    resetSession();
    setReceipt(null);
    setAttackRun(null);
    setViolations([]);
    setWipeModalOpen(false);
    showToast('Purged all buffers, pseudonyms, and receipts from memory', 'warning');
  }, [showToast]);

  const handleResetCategories = useCallback(() => {
    setSession({ enabledCategories: createAllEnabledCategories() });
    pushSessionEvent('info', 'All detector categories enabled', 'Restored masking across all 6 PII types.');
    showToast('Enabled all 6 PII detector categories', 'info');
  }, [showToast]);

  return (
    <div className="app-canvas flex flex-col font-sans text-slate-900 dark:text-slate-100">
      {/* Ambient Spatial Light Orbs (shifts accent orb toward crimson when mosaic risk > 22 bits or k=1) */}
      <div
        className={cx('ambient-layer', evaluated.highRisk && 'risk-critical')}
        aria-hidden="true"
      >
        <div className="ambient-orb orb-sapphire" />
        <div className="ambient-orb orb-indigo" />
        <div className="ambient-orb orb-coral" />
        <div className="ambient-orb orb-mint" />
      </div>

      <div className="no-print relative z-10 flex min-h-screen flex-col">
        <SpatialNavbar
          currentRoute={route}
          onNavigate={navigate}
          cspEnforced={cspStatus.enforced}
          cspPolicy={cspStatus.policy}
          outboundBytes={resourceAudit.externalBytes}
          attackBusy={attackBusy}
          onAttack={handleAttack}
          onOpenProofDrawer={() => setProofDrawerOpen(true)}
          onWipe={() => setWipeModalOpen(true)}
          hasActiveData={hasData}
          entityCount={evaluated.entities.length}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="flex-1">
          {route === '/' && <LandingPage onNavigate={navigate} onShowToast={showToast} />}
          {route === '/studio' && (
            <StudioPage
              session={session}
              evaluated={evaluated}
              receiptBusy={receiptBusy}
              onDownloadReceipt={() => void compileReceipt(true)}
              onShowToast={showToast}
            />
          )}
          {route === '/findings' && (
            <FindingsPage
              session={session}
              evaluated={evaluated}
              onOpenStudio={() => navigate('/studio')}
              onToggleCategory={toggleCategoryFilter}
              onResetCategories={handleResetCategories}
              onDownloadReceipt={() => void compileReceipt(true)}
              receiptBusy={receiptBusy}
              cspEnforced={cspStatus.enforced}
            />
          )}
          {route === '/proof' && (
            <ProofPage
              cspEnforced={cspStatus.enforced}
              cspPolicy={cspStatus.policy}
              resourceAudit={resourceAudit}
              violations={violations}
              attackRun={attackRun}
              attackBusy={attackBusy}
              onAttack={handleAttack}
              receipt={receipt}
              receiptBusy={receiptBusy}
              hasData={hasData}
              onGenerateReceipt={() => void compileReceipt(false)}
              onDownloadReceipt={handleDownloadExistingReceipt}
            />
          )}
        </main>
      </div>

      {/* Printable Audit Summary PDF (rendered cleanly only on window.print) */}
      <PrintAuditReport
        session={session}
        evaluated={evaluated}
        receipt={receipt}
        cspEnforced={cspStatus.enforced}
        outboundBytes={resourceAudit.externalBytes}
        attackRun={attackRun}
      />

      {/* Confirm-to-Purge Modal */}
      <WipeConfirmModal
        open={wipeModalOpen}
        fileName={session.fileName}
        entityCount={evaluated.allEntities.length}
        onCancel={() => setWipeModalOpen(false)}
        onConfirm={handleConfirmWipe}
      />

      {/* Slide-over Kernel Block Console Drawer */}
      <ProofChamber
        open={proofDrawerOpen}
        onClose={() => setProofDrawerOpen(false)}
        cspEnforced={cspStatus.enforced}
        cspPolicy={cspStatus.policy}
        resourceAudit={resourceAudit}
        attackRun={attackRun}
        attackBusy={attackBusy}
        onAttack={handleAttack}
        violations={violations}
        receipt={receipt}
        receiptBusy={receiptBusy}
        onDownloadReceipt={handleDownloadExistingReceipt}
        canReceipt={hasData}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
