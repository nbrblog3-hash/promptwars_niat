import { Loader2, type LucideIcon } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../../lib/cx';

type ButtonVariant = 'primary' | 'danger' | 'glass' | 'ghost' | 'soft' | 'amber';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'iconSm';

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-[12px]',
  md: 'min-h-10 px-4 text-[13px]',
  lg: 'min-h-12 px-5 text-sm',
  icon: 'h-10 w-10 p-0',
  iconSm: 'h-8 w-8 p-0',
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'vol-primary',
  danger: 'vol-danger',
  glass: 'vol-glass',
  ghost: 'vol-ghost',
  soft: 'vol-soft',
  amber: 'vol-amber',
};

interface VolumetricButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  full?: boolean;
  children?: ReactNode;
}

export const VolumetricButton = forwardRef<HTMLButtonElement, VolumetricButtonProps>(
  function VolumetricButton(
    {
      variant = 'glass',
      size = 'md',
      icon: Icon,
      iconRight: IconRight,
      loading = false,
      full = false,
      className,
      children,
      disabled,
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        className={cx(
          'vol-btn',
          VARIANTS[variant],
          SIZES[size],
          full && 'w-full',
          className,
        )}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...rest}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : Icon ? (
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : null}
        {children ? <span className="truncate">{children}</span> : null}
        {IconRight ? <IconRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
      </button>
    );
  },
);
