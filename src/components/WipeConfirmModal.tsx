import { ShieldAlert, Trash2, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { GlassPanel } from './spatial/GlassPanel';
import { VolumetricButton } from './spatial/VolumetricButton';

interface WipeConfirmModalProps {
  open: boolean;
  fileName: string;
  entityCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function WipeConfirmModal({
  open,
  fileName,
  entityCount,
  onCancel,
  onConfirm,
}: WipeConfirmModalProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm dark:bg-black/65"
        onClick={onCancel}
        aria-hidden="true"
      />
      <GlassPanel
        variant="popover"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wipe-modal-title"
        className="popover-enter relative z-10 w-full max-w-md p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/12 text-rose-700 ring-1 ring-inset ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="wipe-modal-title"
                className="text-[16px] font-bold text-slate-900 dark:text-slate-50"
              >
                Purge Workspace Memory?
              </h2>
              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                Irreversible volatile memory wipe
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-900/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="glass-well mt-4 space-y-1.5 p-3.5 text-[12px] text-slate-700 dark:text-slate-300">
          <p>
            Active document:{' '}
            <strong className="font-mono text-slate-900 dark:text-slate-100">
              {fileName || 'scratchpad'}
            </strong>
          </p>
          <p>
            This immediately purges all raw text,{' '}
            <strong className="text-slate-900 dark:text-slate-100">{entityCount}</strong> detected
            PII mappings, pseudonym registries, attack telemetry, and generated SHA-256 receipts
            from RAM.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <VolumetricButton ref={cancelRef} variant="glass" size="sm" onClick={onCancel}>
            Cancel
          </VolumetricButton>
          <VolumetricButton variant="danger" size="sm" icon={Trash2} onClick={onConfirm}>
            Flush Workspace
          </VolumetricButton>
        </div>
      </GlassPanel>
    </div>
  );
}
