import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../lib/cx';

type GlassVariant = 'panel' | 'dock' | 'ribbon' | 'popover' | 'well' | 'subcard';

const VARIANTS: Record<GlassVariant, string> = {
  panel: 'glass-panel',
  dock: 'glass-dock',
  ribbon: 'glass-ribbon',
  popover: 'glass-popover',
  well: 'glass-well',
  subcard: 'glass-subcard',
};

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  children: ReactNode;
}

export const GlassPanel = forwardRef<HTMLDivElement, GlassPanelProps>(function GlassPanel(
  { variant = 'panel', className, children, ...rest },
  ref,
) {
  return (
    <div ref={ref} className={cx(VARIANTS[variant], className)} {...rest}>
      {children}
    </div>
  );
});
