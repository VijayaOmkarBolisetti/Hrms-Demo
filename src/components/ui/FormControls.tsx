import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { useState } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckIcon from '@mui/icons-material/Check';
import { cn } from '@/shared/utils/cn';
import type { SelectOption } from '@/shared/types';

const fieldBase =
  'w-full rounded-xl border border-surface-200 bg-white text-sm text-surface-800 placeholder:text-surface-400 transition-all duration-200 hover:border-surface-300 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 focus:outline-none disabled:bg-surface-50 disabled:text-surface-400';

function FieldLabel({
  label,
  required,
  htmlFor,
}: {
  label?: string;
  required?: boolean;
  htmlFor?: string;
}) {
  if (!label) return null;
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-surface-700">
      {label}
      {required && <span className="ml-0.5 text-danger-500">*</span>}
    </label>
  );
}

function FieldHint({ error, helper }: { error?: string; helper?: string }) {
  if (error) return <p className="mt-1.5 text-xs text-danger-600">{error}</p>;
  if (helper) return <p className="mt-1.5 text-xs text-surface-500">{helper}</p>;
  return null;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function Input({
  label,
  helper,
  error,
  leftIcon,
  rightIcon,
  className,
  id,
  required,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={inputId} />
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 [&>svg]:text-[18px]">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          className={cn(
            fieldBase,
            'h-10 px-3',
            leftIcon && 'pl-10',
            rightIcon && 'pr-10',
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-100',
            className,
          )}
          {...props}
        />
        {rightIcon && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 [&>svg]:text-[18px]">
            {rightIcon}
          </span>
        )}
      </div>
      <FieldHint error={error} helper={helper} />
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helper?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({
  label,
  helper,
  error,
  options,
  placeholder = 'Select…',
  className,
  id,
  required,
  ...props
}: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={selectId} />
      <div className="relative">
        <select
          id={selectId}
          required={required}
          className={cn(
            fieldBase,
            'h-10 appearance-none px-3 pr-10',
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-100',
            className,
          )}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        <ExpandMoreIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 !text-[20px]" />
      </div>
      <FieldHint error={error} helper={helper} />
    </div>
  );
}

export interface MultiSelectProps {
  label?: string;
  options: SelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  error?: string;
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder = 'Select options…',
  error,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = options.filter((o) => value.includes(o.value));

  const toggle = (v: string) => {
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };

  return (
    <div className="relative w-full">
      <FieldLabel label={label} />
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          fieldBase,
          'flex min-h-10 items-center justify-between gap-2 px-3 py-2 text-left',
          error && 'border-danger-500',
        )}
      >
        <div className="flex flex-wrap gap-1.5">
          {selected.length === 0 && (
            <span className="text-surface-400">{placeholder}</span>
          )}
          {selected.map((s) => (
            <span
              key={s.value}
              className="inline-flex items-center rounded-lg bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-800"
            >
              {s.label}
            </span>
          ))}
        </div>
        <ExpandMoreIcon className="shrink-0 text-surface-400 !text-[20px]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute z-20 mt-2 max-h-56 w-full overflow-auto rounded-xl border border-surface-200 bg-white p-1.5 shadow-[var(--shadow-elevated)] scrollbar-thin">
            {options.map((opt) => {
              const active = value.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={opt.disabled}
                  onClick={() => toggle(opt.value)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                    active ? 'bg-brand-50 text-brand-800' : 'text-surface-700 hover:bg-surface-50',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-4 w-4 items-center justify-center rounded border',
                      active
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-surface-300 bg-white',
                    )}
                  >
                    {active && <CheckIcon className="!text-[12px]" />}
                  </span>
                  {opt.label}
                </button>
              );
            })}
          </div>
        </>
      )}
      <FieldHint error={error} />
    </div>
  );
}

export interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  roundedFull?: boolean;
  /** Unique id so browser autofill does not sync with other search fields */
  inputId?: string;
  inputName?: string;
  autoComplete?: string;
  'aria-label'?: string;
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search…',
  className,
  roundedFull = false,
  inputId,
  inputName,
  autoComplete = 'off',
  'aria-label': ariaLabel,
}: SearchBoxProps) {
  return (
    <div className={cn('relative', className)}>
      <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-surface-400 !text-[20px]" />
      <input
        id={inputId}
        name={inputName ?? inputId}
        type="search"
        role="searchbox"
        aria-label={ariaLabel ?? placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          fieldBase,
          'h-10 pl-10 pr-9',
          roundedFull && 'rounded-full border-surface-200 bg-surface-50/80',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-surface-400 hover:bg-surface-100 hover:text-surface-600"
        >
          <ClearIcon className="!text-[16px]" />
        </button>
      )}
    </div>
  );
}

export interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  helper?: string;
  error?: string;
}

export function DatePicker({ label, helper, error, className, id, required, ...props }: DatePickerProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={inputId} />
      <div className="relative">
        <input
          id={inputId}
          type="date"
          required={required}
          className={cn(
            fieldBase,
            'h-10 px-3 pr-10 [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer',
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-100',
            className,
          )}
          {...props}
        />
        <CalendarMonthOutlinedIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 !text-[18px]" />
      </div>
      <FieldHint error={error} helper={helper} />
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string;
  error?: string;
  maxLength?: number;
  showCount?: boolean;
}

export function Textarea({
  label,
  helper,
  error,
  className,
  id,
  required,
  maxLength,
  showCount,
  value,
  ...props
}: TextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const length = typeof value === 'string' ? value.length : 0;

  return (
    <div className="w-full">
      <FieldLabel label={label} required={required} htmlFor={inputId} />
      <div className="relative">
        <textarea
          id={inputId}
          required={required}
          maxLength={maxLength}
          value={value}
          className={cn(
            fieldBase,
            'min-h-[96px] resize-y px-3 py-2.5',
            showCount && maxLength != null && 'pb-7',
            error && 'border-danger-500 focus:border-danger-500 focus:ring-danger-100',
            className,
          )}
          {...props}
        />
        {showCount && maxLength != null && (
          <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] tabular-nums text-surface-400">
            {length}/{maxLength}
          </span>
        )}
      </div>
      <FieldHint error={error} helper={helper} />
    </div>
  );
}

export function ToggleCard({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-surface-800">{label}</p>
        {description && <p className="mt-0.5 text-xs text-surface-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition',
          checked ? 'bg-brand-600' : 'bg-surface-200',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  );
}

