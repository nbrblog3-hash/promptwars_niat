import React, { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { FileText, Radar, Table2 } from 'lucide-react';
import {
  getSession,
  pushSessionEvent,
  setSession,
  toggleCategoryFilter,
  type StudioSessionState,
} from '../../lib/sessionStore';
import {
  MAX_FILE_BYTES,
  detectInputKind,
  isSupportedFile,
} from '../../engine/inputParser';
import {
  createAllEnabledCategories,
  evaluateSession,
  type EvaluatedSession,
} from '../../engine/sessionPipeline';
import { downloadText, readFileAsText, sanitizeBaseName } from '../../lib/file';
import { cx } from '../../lib/cx';
import { SAMPLES } from '../../samples';
import { ControlRibbon } from '../ControlRibbon';
import { CountStrip } from '../CountStrip';
import { CsvTableView } from '../CsvTableView';
import { EmptyState } from '../EmptyState';
import { SideBySideDiff } from '../SideBySideDiff';
import { AuditRail, type AuditTab } from '../AuditRail';
import { ForensicPopover, type ForensicTarget } from '../ForensicPopover';
import { SpatialSegmented, type SegmentedOption } from '../spatial/SpatialSegmented';
import { SpatialBadge } from '../spatial/SpatialBadge';
import type {
  DetectedEntity,
  PopulationId,
  QIMatch,
  RedactionMode,
  SparedCandidate,
} from '../../engine/types';

type MobilePane = 'review' | 'audit';

const MOBILE_PANE_OPTIONS: SegmentedOption<MobilePane>[] = [
  { value: 'review', label: 'Review', icon: FileText },
  { value: 'audit', label: 'X-Ray & Audit', icon: Radar },
];

interface StudioPageProps {
  session: StudioSessionState;
  evaluated: EvaluatedSession;
  receiptBusy: boolean;
  onDownloadReceipt: () => void;
  onShowToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

export const StudioPage: React.FC<StudioPageProps> = ({
  session,
  evaluated,
  receiptBusy,
  onDownloadReceipt,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<AuditTab>('mosaic');
  const [mobilePane, setMobilePane] = useState<MobilePane>('review');
  const [editing, setEditing] = useState(false);
  const [csvRawView, setCsvRawView] = useState(false);
  const [forensic, setForensic] = useState<ForensicTarget | null>(null);
  const [forensicKey, setForensicKey] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);

  const hasData = session.rawText.trim().length > 0;

  const openForensic = useCallback((target: ForensicTarget) => {
    setForensic(target);
    setForensicKey((k) => k + 1);
  }, []);

  const handleSample = useCallback(
    (sampleId: string) => {
      const sample = SAMPLES.find((item) => item.id === sampleId);
      if (!sample) return;
      setSession({
        rawText: sample.text,
        fileName: sample.fileName,
        inputKind: sample.kind,
        generalized: false,
        enabledCategories: createAllEnabledCategories(),
      });
      pushSessionEvent(
        'success',
        'Sample mounted',
        `Loaded "${sample.fileName}" (${sample.kind.toUpperCase()}) into Studio.`,
      );
      setEditing(false);
      setCsvRawView(false);
      setForensic(null);
      setActiveTab('mosaic');
      onShowToast(`Loaded ${sample.title}`, 'success');
    },
    [onShowToast],
  );

  const ingestFile = useCallback(
    async (file: File) => {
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
          generalized: false,
          enabledCategories: createAllEnabledCategories(),
        });
        pushSessionEvent(
          'success',
          kind === 'csv' ? 'CSV document mounted' : 'Document mounted',
          `Loaded "${file.name}" (${kind.toUpperCase()}) locally.`,
        );
        setEditing(false);
        setCsvRawView(false);
        setForensic(null);
        setActiveTab('mosaic');
        onShowToast(`Loaded ${file.name} (${kind.toUpperCase()}) locally`, 'success');
      } catch {
        onShowToast('Unable to read file locally.', 'danger');
      }
    },
    [onShowToast],
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await ingestFile(file);
  };

  const handleStartTyping = useCallback(
    (text: string) => {
      const kind = detectInputKind(text);
      const fileName = kind === 'csv' ? 'pasted-table.csv' : 'pasted-log.txt';
      setSession({
        rawText: text,
        fileName,
        inputKind: kind,
        generalized: false,
        enabledCategories: createAllEnabledCategories(),
      });
      pushSessionEvent(
        'info',
        'Buffer created',
        `Mounted pasted ${kind.toUpperCase()} buffer "${fileName}".`,
      );
      setEditing(false);
      setCsvRawView(false);
      setForensic(null);
      onShowToast('Analyzed pasted text locally', 'success');
    },
    [onShowToast],
  );

  const handleModeChange = useCallback((mode: RedactionMode) => {
    setSession({ mode });
    pushSessionEvent('info', 'Redaction mode switched', `Strategy updated to "${mode}".`);
  }, []);

  const handleTypedChange = useCallback((typed: boolean) => {
    setSession({ typed });
    pushSessionEvent(
      'info',
      'Typed tags updated',
      `Typed bracket labels set to ${typed ? 'enabled' : 'generic [REDACTED]'}.`,
    );
  }, []);

  const handleToggleXray = useCallback((xray: boolean) => {
    setSession({ xray });
  }, []);

  const handleToggleSyncScroll = useCallback((syncScroll: boolean) => {
    setSession({ syncScroll });
  }, []);

  const handlePopulationChange = useCallback((populationId: PopulationId) => {
    setSession({ populationId });
  }, []);

  const handleInputChange = useCallback((rawText: string) => {
    const current = getSession();
    const detected = detectInputKind(rawText, current.fileName);
    setSession({
      rawText,
      inputKind: detected,
      generalized: false,
    });
  }, []);

  const handleBreakMosaic = useCallback(() => {
    const current = getSession();
    const next = !current.generalized;
    setSession({ generalized: next });
    pushSessionEvent(
      next ? 'success' : 'info',
      next ? 'Quasi-identifiers generalized' : 'Exact QIs restored',
      next
        ? 'Coarsened ZIP/PIN codes and dates of birth into broad cohorts.'
        : 'Reverted output to ungeneralized quasi-identifier spans.',
    );
    onShowToast(
      next
        ? 'Quasi-identifiers generalized to safe cohorts'
        : 'Restored exact quasi-identifiers',
      next ? 'success' : 'info',
    );
  }, [onShowToast]);

  const handleCopyOutput = useCallback(async () => {
    if (!hasData) {
      onShowToast('Load or paste text before copying.', 'warning');
      return;
    }
    try {
      await navigator.clipboard.writeText(evaluated.sanitizedText);
      pushSessionEvent('success', 'Copied sanitized output', 'Wrote masked text to system clipboard.');
      onShowToast('Copied sanitized output to clipboard', 'success');
    } catch {
      onShowToast('Clipboard access blocked; use Download sanitized instead.', 'warning');
    }
  }, [hasData, evaluated.sanitizedText, onShowToast]);

  const handlePrintAuditPdf = useCallback(() => {
    if (!hasData) {
      onShowToast('Load or paste text before printing an audit summary.', 'warning');
      return;
    }
    pushSessionEvent('info', 'Audit PDF opened', 'Triggered local print preview for zero-PII audit summary.');
    window.print();
  }, [hasData, onShowToast]);

  const handleDownloadSanitized = useCallback(() => {
    if (!hasData) {
      onShowToast('Load or paste text before exporting.', 'warning');
      return;
    }
    const ext = session.inputKind === 'csv' ? 'csv' : 'txt';
    const mime = session.inputKind === 'csv' ? 'text/csv' : 'text/plain';
    const base = sanitizeBaseName(session.fileName || 'mosaiczero');
    const filename = `${base}-sanitized.${ext}`;
    downloadText(filename, evaluated.sanitizedText, mime);
    pushSessionEvent('success', 'Sanitized file exported', `Saved "${filename}" directly from memory.`);
    onShowToast(`Downloaded ${filename} directly from browser memory`, 'success');
  }, [hasData, session.inputKind, session.fileName, evaluated.sanitizedText, onShowToast]);

  const canGeneralize = useMemo(() => {
    if (!hasData) return false;
    if (session.inputKind === 'csv') {
      return (evaluated.csvOutput?.generalizationChangedCount ?? 0) > 0;
    }
    return (
      (evaluated.inputMosaic?.distinct.some(
        (q) =>
          q.kind === 'pin' ||
          q.kind === 'dob' ||
          q.kind === 'age' ||
          q.kind === 'person' ||
          q.kind === 'location',
      ) ??
        false) ||
      (evaluated.outputMosaic?.distinct.some(
        (q) =>
          q.kind === 'pin' ||
          q.kind === 'dob' ||
          q.kind === 'age' ||
          q.kind === 'person' ||
          q.kind === 'location',
      ) ??
        false)
    );
  }, [hasData, session.inputKind, evaluated]);

  // If user inspects raw CSV diff, compute prose evaluation for the viewer
  const rawTextEval = useMemo(
    () =>
      session.inputKind === 'csv' && csvRawView
        ? evaluateSession({ ...session, inputKind: 'text' })
        : null,
    [session, csvRawView],
  );

  const visibleEntities = rawTextEval ? rawTextEval.entities : evaluated.entities;
  const activeEntityId = forensic?.kind === 'entity' ? forensic.entity.id : null;
  const activeSparedId = forensic?.kind === 'spared' ? forensic.spared.id : null;
  const activeQiKey = forensic?.kind === 'qi' ? forensic.qi.key : null;

  const activeEntityIndex = useMemo(() => {
    if (!activeEntityId) return -1;
    return visibleEntities.findIndex((entity) => entity.id === activeEntityId);
  }, [activeEntityId, visibleEntities]);

  const stepEntity = useCallback(
    (direction: -1 | 1) => {
      if (visibleEntities.length === 0) return;
      const current =
        activeEntityIndex >= 0
          ? activeEntityIndex
          : direction > 0
            ? -1
            : 0;
      const nextIndex = (current + direction + visibleEntities.length) % visibleEntities.length;
      openForensic({ kind: 'entity', entity: visibleEntities[nextIndex] });
    },
    [visibleEntities, activeEntityIndex, openForensic],
  );

  // Bracket shortcuts `[` / `]` step through findings when not typing in an input/textarea
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === '[') {
        e.preventDefault();
        stepEntity(-1);
      } else if (e.key === ']') {
        e.preventDefault();
        stepEntity(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepEntity]);

  const onDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setDragActive(true);
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragActive(false);
  };

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await ingestFile(file);
  };

  return (
    <div
      className="px-4 py-5 sm:px-6 lg:px-10"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={fileInputRef}
        id="studio-file-input"
        name="studioFile"
        aria-label="Upload text or CSV file"
        type="file"
        accept=".txt,.csv"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="mx-auto max-w-7xl space-y-5">
        {/* Spatial Control Ribbon */}
        <ControlRibbon
          mode={session.mode}
          typed={session.typed}
          fileName={session.fileName}
          onModeChange={handleModeChange}
          onTypedChange={handleTypedChange}
          onPickFile={() => fileInputRef.current?.click()}
          onSample={handleSample}
          onCopyOutput={() => void handleCopyOutput()}
          onPrintAuditPdf={handlePrintAuditPdf}
          onDownloadSanitized={handleDownloadSanitized}
          onDownloadReceipt={onDownloadReceipt}
          canDownload={hasData}
          receiptBusy={receiptBusy}
        />

        {!hasData ? (
          <EmptyState
            onSample={handleSample}
            onPickFile={() => fileInputRef.current?.click()}
            onStartTyping={handleStartTyping}
            dragActive={dragActive}
          />
        ) : (
          <>
            {/* Interactive 6-Category Count & Filter Bento Strip */}
            <CountStrip
              counts={evaluated.counts}
              allCounts={evaluated.allCounts}
              enabledCategories={session.enabledCategories}
              onToggleCategory={toggleCategoryFilter}
            />

            {/* Mobile/Tablet View Switcher (390px-1023px) */}
            <div className="flex items-center justify-between gap-2 lg:hidden">
              <SpatialSegmented
                options={MOBILE_PANE_OPTIONS}
                value={mobilePane}
                onChange={setMobilePane}
                ariaLabel="Mobile workspace section"
                className="w-full"
              />
            </div>

            {/* Asymmetric Spatial Bento Grid (8 / 4 cols) */}
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div
                className={cx(
                  'min-w-0 space-y-3 lg:col-span-8',
                  mobilePane !== 'review' && 'hidden lg:block',
                )}
              >
                {session.inputKind === 'csv' ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <SpatialBadge tone="indigo" icon={Table2}>
                        RFC-4180 CSV Mode
                      </SpatialBadge>
                      <span className="text-[11.5px] text-slate-500 dark:text-slate-400">
                        Cell-scoped masking preserves quotes &amp; commas
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCsvRawView((v) => !v)}
                      className="rounded-full border border-slate-900/[0.12] bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-800 transition hover:bg-white dark:border-white/[0.12] dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.12]"
                    >
                      {csvRawView ? 'Switch to k-Anonymity Table' : 'Inspect Raw CSV Diff'}
                    </button>
                  </div>
                ) : null}

                {session.inputKind === 'csv' && !csvRawView && evaluated.csvBase && evaluated.csvOutput ? (
                  <CsvTableView
                    fileName={session.fileName || 'export.csv'}
                    headers={evaluated.csvBase.parse.headers}
                    rows={evaluated.csvOutput.displayRows}
                    entities={evaluated.csvBase.entities}
                    cellSegments={evaluated.csvOutput.cellSegments}
                    generalizedCells={evaluated.csvOutput.generalizedCells}
                    generalized={session.generalized}
                    xray={session.xray}
                    qiColumns={evaluated.csvBase.qiColumns}
                    sensitiveColumn={evaluated.csvBase.sensitiveColumn}
                    anonymity={evaluated.csvOutput.displayAnonymity}
                    baseline={evaluated.csvOutput.anonymity}
                    canGeneralize={canGeneralize}
                    generalizationChangedCount={evaluated.csvOutput.generalizationChangedCount}
                    activeEntityId={activeEntityId}
                    filteredOutCount={evaluated.filteredOutCount}
                    onEntityClick={(entity: DetectedEntity) =>
                      openForensic({ kind: 'entity', entity })
                    }
                    onToggleXray={handleToggleXray}
                    onGeneralize={handleBreakMosaic}
                  />
                ) : (
                  <SideBySideDiff
                    inputText={session.rawText}
                    outputText={rawTextEval ? rawTextEval.sanitizedText : evaluated.sanitizedText}
                    outputSegments={rawTextEval ? rawTextEval.segments : evaluated.segments}
                    inputEntities={visibleEntities}
                    inputSpared={rawTextEval ? rawTextEval.spared : evaluated.spared}
                    inputQi={
                      (rawTextEval
                        ? rawTextEval.inputMosaic?.matches
                        : evaluated.inputMosaic?.matches) ?? []
                    }
                    outputQi={
                      (rawTextEval
                        ? rawTextEval.outputMosaic?.matches
                        : evaluated.outputMosaic?.matches) ?? []
                    }
                    xray={session.xray}
                    generalized={session.generalized}
                    canGeneralize={canGeneralize}
                    mode={session.mode}
                    activeEntityId={activeEntityId}
                    activeSparedId={activeSparedId}
                    activeQiKey={activeQiKey}
                    editing={editing}
                    syncScroll={session.syncScroll}
                    filteredOutCount={evaluated.filteredOutCount}
                    activeEntityIndex={activeEntityIndex}
                    onPrevEntity={() => stepEntity(-1)}
                    onNextEntity={() => stepEntity(1)}
                    onToggleSyncScroll={handleToggleSyncScroll}
                    onEditingChange={setEditing}
                    onInputChange={handleInputChange}
                    onEntityClick={(entity: DetectedEntity) =>
                      openForensic({ kind: 'entity', entity })
                    }
                    onSparedClick={(spared: SparedCandidate) =>
                      openForensic({ kind: 'spared', spared })
                    }
                    onQiClick={(qi: QIMatch) => openForensic({ kind: 'qi', qi })}
                    onToggleXray={handleToggleXray}
                    onGeneralize={handleBreakMosaic}
                  />
                )}
              </div>

              <div
                className={cx(
                  'min-w-0 lg:col-span-4',
                  mobilePane !== 'audit' && 'hidden lg:block',
                )}
              >
                <AuditRail
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  inputKind={session.inputKind}
                  counts={evaluated.counts}
                  totalRedacted={evaluated.entities.length}
                  spared={evaluated.spared}
                  utilityRetained={evaluated.utility}
                  qiReport={evaluated.outputMosaic}
                  csvReport={evaluated.csvOutput?.displayAnonymity ?? null}
                  csvGeneralizationChangedCount={evaluated.csvOutput?.generalizationChangedCount ?? 0}
                  generalized={session.generalized}
                  canGeneralize={canGeneralize}
                  generalizationChangedCount={evaluated.generalizationChangedCount}
                  populationId={session.populationId}
                  onPopulationChange={handlePopulationChange}
                  onQiClick={(qi: QIMatch) => openForensic({ kind: 'qi', qi })}
                  onSparedClick={(spared: SparedCandidate) =>
                    openForensic({ kind: 'spared', spared })
                  }
                  onGeneralize={handleBreakMosaic}
                  activeQiKey={activeQiKey}
                  activeSparedId={activeSparedId}
                  events={session.events}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {/* Elevated Z-Layer 3 Forensic Proof Popover */}
      {forensic ? (
        <ForensicPopover
          key={forensicKey}
          target={forensic}
          onClose={() => setForensic(null)}
          onPrev={forensic.kind === 'entity' ? () => stepEntity(-1) : undefined}
          onNext={forensic.kind === 'entity' ? () => stepEntity(1) : undefined}
          positionLabel={
            forensic.kind === 'entity' && activeEntityIndex >= 0
              ? `${activeEntityIndex + 1} of ${visibleEntities.length}`
              : undefined
          }
        />
      ) : null}
    </div>
  );
};
