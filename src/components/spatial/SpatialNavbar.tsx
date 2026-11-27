import React from 'react';
import {
  Compass,
  Crosshair,
  ListFilter,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { AppRoute } from '../../lib/router';
import type { Theme } from '../../lib/useTheme';
import { cx } from '../../lib/cx';
import { formatBytes } from '../../lib/format';
import { BrandMark } from './BrandMark';
import { SpatialBadge } from './SpatialBadge';
import { VolumetricButton } from './VolumetricButton';

interface SpatialNavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  cspEnforced: boolean;
  cspPolicy: string | null;
  outboundBytes: number;
  attackBusy: boolean;
  onAttack: () => void;
  onOpenProofDrawer: () => void;
  onWipe: () => void;
  hasActiveData: boolean;
  entityCount?: number;
  theme: Theme;
  onToggleTheme: () => void;
}

export const SpatialNavbar: React.FC<SpatialNavbarProps> = ({
  currentRoute,
  onNavigate,
  cspEnforced,
  cspPolicy,
  outboundBytes,
  attackBusy,
  onAttack,
  onOpenProofDrawer,
  onWipe,
  hasActiveData,
  entityCount = 0,
  theme,
  onToggleTheme,
}) => {
  return (
    <div className="no-print sticky top-3 z-40 px-3 sm:px-6 lg:px-10">
      <header className="glass-dock mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 md:rounded-full md:px-4 lg:flex-nowrap lg:px-5">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          aria-label="MosaicZero Home"
          className="group flex shrink-0 items-center gap-2 text-left transition hover:opacity-90"
        >
          <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold tracking-[-0.03em] text-slate-900 dark:text-slate-50">
                MosaicZero
              </span>
              <SpatialBadge tone="blue">v1.0</SpatialBadge>
            </div>
            <p className="hidden truncate text-[10px] font-medium text-slate-500 dark:text-slate-400 2xl:block">
              Post-Redaction Privacy Verification Studio
            </p>
          </div>
        </button>

        {/* MPA Route Switcher + Live CSP Air-Gap Seal */}
        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-0.5 rounded-full border border-slate-900/[0.08] bg-slate-900/[0.06] p-1 shadow-inner dark:border-white/[0.08] dark:bg-black/45"
          >
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="Overview"
              aria-current={currentRoute === '/' ? 'page' : undefined}
              className={cx(
                'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-200 lg:px-3',
                currentRoute === '/'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.08] dark:bg-white/[0.12] dark:text-white dark:ring-white/[0.16]'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Overview</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/studio')}
              aria-label="Studio"
              aria-current={currentRoute === '/studio' ? 'page' : undefined}
              className={cx(
                'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-200 lg:px-3',
                currentRoute === '/studio'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-sky-500/30 dark:bg-white/[0.12] dark:text-white dark:ring-sky-400/35'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Studio</span>
              {hasActiveData && entityCount > 0 ? (
                <span className="rounded-full bg-sky-500/15 px-1.5 py-0.2 font-mono text-[10px] text-sky-700 tabular-nums dark:bg-sky-500/20 dark:text-sky-300">
                  {entityCount}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/findings')}
              aria-label="Findings"
              aria-current={currentRoute === '/findings' ? 'page' : undefined}
              className={cx(
                'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-200 lg:px-3',
                currentRoute === '/findings'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.08] dark:bg-white/[0.12] dark:text-white dark:ring-white/[0.16]'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Findings</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/proof')}
              aria-label="Proof Chamber"
              aria-current={currentRoute === '/proof' ? 'page' : undefined}
              className={cx(
                'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-all duration-200 lg:px-3',
                currentRoute === '/proof'
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/[0.08] dark:bg-white/[0.12] dark:text-white dark:ring-white/[0.16]'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100',
              )}
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Proof Chamber</span>
              <span className="lg:hidden">Proof</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={currentRoute === '/proof' ? () => onNavigate('/proof') : onOpenProofDrawer}
            aria-haspopup="dialog"
            title={
              cspPolicy
                ? `Open Kernel Block Console drawer. Policy: ${cspPolicy}`
                : 'Open Kernel Block Console drawer. Strict CSP is injected on production builds.'
            }
            className={cx(
              'hidden min-h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-semibold ring-1 ring-inset transition lg:inline-flex',
              cspEnforced
                ? 'bg-emerald-500/12 text-emerald-700 ring-emerald-600/25 hover:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/25'
                : 'bg-amber-500/12 text-amber-800 ring-amber-600/25 hover:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/25',
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>CSP &apos;none&apos;</span>
            <span
              className={cx(
                'h-1.5 w-1.5 rounded-full',
                cspEnforced ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-amber-500 dark:bg-amber-400',
              )}
            />
            <span className="font-mono tabular-nums">{formatBytes(outboundBytes)}</span>
          </button>
        </div>

        {/* Right: Theme Toggle + Self-Attack Trigger + Wipe Memory */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-900/[0.08] bg-slate-900/[0.05] text-slate-600 transition hover:bg-slate-900/[0.10] hover:text-slate-900 dark:border-white/[0.1] dark:bg-white/[0.06] dark:text-slate-300 dark:hover:bg-white/15 dark:hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <VolumetricButton
            variant="danger"
            size="sm"
            icon={Crosshair}
            loading={attackBusy}
            onClick={onAttack}
            title="Simulate Exfiltration Attack — fire real fetch, XHR, and sendBeacon canary requests"
          >
            <span className="hidden xl:inline">Simulate attack</span>
            <span className="xl:hidden">Attack</span>
          </VolumetricButton>

          <VolumetricButton
            variant="ghost"
            size="sm"
            icon={Trash2}
            disabled={!hasActiveData}
            onClick={onWipe}
            aria-label="Wipe memory"
            className="text-slate-600 hover:bg-rose-500/12 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-200"
            title="Confirm & wipe all input, output, and pseudonym state from volatile memory"
          >
            <span className="hidden sm:inline">Wipe memory</span>
          </VolumetricButton>
        </div>
      </header>
    </div>
  );
};
