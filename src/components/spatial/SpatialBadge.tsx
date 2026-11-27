import type { LucideIcon } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';

export type BadgeTone =
  | 'green'
  | 'blue'
  | 'indigo'
  | 'teal'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'slate';

const TONES: Record<BadgeTone, string> = {
  green:
    'bg-emerald-500/12 text-emerald-700 ring-emerald-600/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25',
  blue:
    'bg-sky-500/12 text-sky-700 ring-sky-600/25 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25',
  indigo:
    'bg-indigo-500/12 text-indigo-700 ring-indigo-600/25 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25',
  teal:
    'bg-teal-500/12 text-teal-700 ring-teal-600/25 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25',
  amber:
    'bg-amber-500/12 text-amber-800 ring-amber-600/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
  rose:
    'bg-rose-500/12 text-rose-700 ring-rose-600/25 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
  violet:
    'bg-violet-500/12 text-violet-700 ring-violet-600/25 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25',
  slate:
    'bg-slate-900/[0.06] text-slate-700 ring-slate-900/12 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/[0.12]',
};

interface SpatialBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function SpatialBadge({
  tone = 'slate',
  icon: Icon,
  size = 'sm',
  className,
  children,
  ...rest
}: SpatialBadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-inset',
        size === 'sm' ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11.5px]',
        TONES[tone],
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}
