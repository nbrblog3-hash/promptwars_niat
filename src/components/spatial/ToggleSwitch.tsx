import type { LucideIcon } from 'lucide-react';
import { cx } from '../../lib/cx';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  title?: string;
  className?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  icon: Icon,
  disabled = false,
  title,
  className,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx('toggle-chip', className)}
    >
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-knob" />
      </span>
      {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden="true" /> : null}
      <span>{label}</span>
    </button>
  );
}
