import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: ReactNode;
  helper?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Align checkbox with multi-line labels */
  align?: 'start' | 'center';
}

/**
 * Theme-aware checkbox — checked color follows the active brand theme
 * via CSS `--brand-600` (no hardcoded palette).
 */
export function Checkbox({
  label,
  helper,
  checked,
  onCheckedChange,
  disabled,
  className,
  id,
  align = 'start',
  ...props
}: CheckboxProps) {
  const inputId =
    id || (typeof label === 'string' ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  const input = (
    <input
      id={inputId}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      className={cn(
        'h-4 w-4 shrink-0 rounded border-surface-300',
        'accent-[var(--brand-600)]',
        'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-500)] focus-visible:ring-offset-1',
        align === 'start' && label ? 'mt-0.5' : '',
        className,
      )}
      {...props}
    />
  );

  if (!label && !helper) return input;

  return (
    <div className={cn(disabled && 'opacity-70')}>
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex gap-2 text-sm text-surface-700',
          align === 'center' ? 'items-center' : 'items-start',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        )}
      >
        {input}
        {label ? <span className="min-w-0 leading-snug">{label}</span> : null}
      </label>
      {helper ? <p className="mt-1 pl-6 text-xs text-surface-500">{helper}</p> : null}
    </div>
  );
}
