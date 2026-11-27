import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';

interface SpatialDockProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SpatialDock({ className, children, ...rest }: SpatialDockProps) {
  return (
    <div className={cx('glass-dock flex items-center gap-3', className)} {...rest}>
      {children}
    </div>
  );
}
