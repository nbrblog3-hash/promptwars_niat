import { ENTITY_TYPES, type EntityType } from '../engine/types';
import type { CategoryFilterMap } from '../engine/sessionPipeline';
import { cx } from '../lib/cx';
import { ENTITY_META } from './entityMeta';
import { SpatialBadge } from './spatial/SpatialBadge';

interface CountStripProps {
  counts: Record<EntityType, number>;
  allCounts: Record<EntityType, number>;
  enabledCategories: CategoryFilterMap;
  onToggleCategory: (type: EntityType) => void;
}

export function CountStrip({
  counts,
  allCounts,
  enabledCategories,
  onToggleCategory,
}: CountStripProps) {
  const activeFilterCount = ENTITY_TYPES.filter((t) => enabledCategories[t]).length;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:text-slate-400">
          Interactive Category Filters · Click to pause or resume masking per type
        </span>
        <SpatialBadge tone={activeFilterCount === 6 ? 'blue' : 'amber'}>
          {activeFilterCount} / 6 Active
        </SpatialBadge>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {ENTITY_TYPES.map((type) => {
          const meta = ENTITY_META[type];
          const Icon = meta.icon;
          const enabled = enabledCategories[type];
          const activeCount = counts[type];
          const totalCount = allCounts[type];
          return (
            <button
              key={type}
              type="button"
              onClick={() => onToggleCategory(type)}
              aria-pressed={enabled}
              title={
                enabled
                  ? `${meta.label}: ${activeCount} masked. Click to un-redact ${meta.label} temporarily.`
                  : `${meta.label} paused (${totalCount} un-masked). Click to re-enable masking.`
              }
              className={cx(
                'glass-subcard flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-all duration-200 hover:-translate-y-0.5',
                enabled
                  ? 'border-slate-900/[0.08] hover:border-sky-500/35 dark:border-white/[0.09] dark:hover:border-sky-400/30'
                  : 'border-amber-500/35 bg-amber-50/75 opacity-75 hover:opacity-95 dark:border-amber-400/25 dark:bg-amber-950/20 dark:opacity-65 dark:hover:opacity-90',
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cx(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-lg',
                    enabled ? meta.iconBg : 'bg-slate-900/[0.06] dark:bg-white/[0.06]',
                    enabled ? meta.iconText : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                    {meta.label}
                  </span>
                  {!enabled ? (
                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      Filtered out
                    </span>
                  ) : null}
                </div>
              </div>
              <span
                className={cx(
                  'font-mono text-[18px] font-semibold tabular-nums tracking-[-0.04em]',
                  !enabled
                    ? 'text-amber-700 line-through dark:text-amber-300'
                    : activeCount > 0
                      ? 'text-slate-900 dark:text-slate-50'
                      : 'text-slate-400 dark:text-slate-500',
                )}
              >
                {totalCount}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
