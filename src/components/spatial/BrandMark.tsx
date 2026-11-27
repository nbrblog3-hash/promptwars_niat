import { useId } from 'react';
import { cx } from '../../lib/cx';

export function BrandMark({ className }: { className?: string }) {
  const rawId = useId();
  const suffix = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const blue = `mz-blue-${suffix}`;
  const indigo = `mz-indigo-${suffix}`;
  const mint = `mz-mint-${suffix}`;
  return (
    <svg
      viewBox="0 0 40 40"
      className={cx('brand-mark h-9 w-9', className)}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={blue} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#60a5fa" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id={indigo} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#a5b4fc" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
        <linearGradient id={mint} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="17" height="17" rx="5.5" fill={`url(#${blue})`} />
      <rect x="21" y="2" width="17" height="17" rx="5.5" fill={`url(#${indigo})`} opacity="0.92" />
      <rect x="2" y="21" width="17" height="17" rx="5.5" fill={`url(#${mint})`} opacity="0.92" />
      <rect
        x="21"
        y="21"
        width="17"
        height="17"
        rx="5.5"
        fill="#ffffff"
        opacity="0.72"
        stroke="#ffffff"
        strokeWidth="1"
      />
      <path d="M6 7h6" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M25 26h6" stroke="#0f172a" strokeOpacity="0.14" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
