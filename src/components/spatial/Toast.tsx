import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { GlassPanel } from './GlassPanel';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface ToastMessage {
  id: number;
  message: string;
  tone: ToastTone;
}

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  danger: ShieldAlert,
};

const TONES = {
  success: 'text-emerald-600 dark:text-emerald-400',
  info: 'text-sky-600 dark:text-sky-400',
  warning: 'text-amber-600 dark:text-amber-400',
  danger: 'text-rose-600 dark:text-rose-400',
};

interface ToastProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export function Toast({ toast, onClose }: ToastProps) {
  if (!toast) return null;
  const Icon = ICONS[toast.tone];
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-[200] flex justify-center px-4">
      <GlassPanel
        variant="popover"
        role="status"
        aria-live="polite"
        className="toast-enter pointer-events-auto flex max-w-[92vw] items-center gap-3 rounded-full px-4 py-2.5"
      >
        <Icon className={`h-4 w-4 shrink-0 ${TONES[toast.tone]}`} aria-hidden="true" />
        <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100">
          {toast.message}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ml-1 rounded-full p-1 text-slate-500 transition hover:bg-slate-900/10 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </GlassPanel>
    </div>
  );
}
