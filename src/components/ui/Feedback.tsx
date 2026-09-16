import type { ReactNode } from 'react';
import CheckIcon from '@mui/icons-material/Check';
import { cn } from '@/shared/utils/cn';
import type { TimelineEvent } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { Avatar } from './Display';
import type { Employee } from '@/shared/types';
import { fullName } from '@/shared/utils/cn';

/* ——— Timeline ——— */
export function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative space-y-0 border-l border-surface-200 ml-3">
      {events.map((event, i) => (
        <li key={event.id} className="relative pb-6 pl-6 last:pb-0">
          <span
            className={cn(
              'absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white',
              i === 0 ? 'bg-brand-600' : 'bg-surface-300',
            )}
          />
          <p className="text-sm font-semibold text-surface-800">{event.title}</p>
          <p className="mt-0.5 text-sm text-surface-500">{event.description}</p>
          <p className="mt-1 text-xs text-surface-400">{formatDate(event.date)}</p>
        </li>
      ))}
    </ol>
  );
}

/* ——— Stepper ——— */
export function Stepper({
  steps,
  current,
}: {
  steps: { id: string; label: string; description?: string }[];
  current: number;
}) {
  return (
    <ol className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-0">
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={step.id} className="relative flex flex-1 items-start gap-3 sm:flex-col sm:items-center sm:text-center">
            {index < steps.length - 1 && (
              <span
                className={cn(
                  'absolute left-4 top-8 hidden h-[calc(100%-2rem)] w-px sm:left-[calc(50%+20px)] sm:top-4 sm:block sm:h-px sm:w-[calc(100%-40px)]',
                  done ? 'bg-brand-500' : 'bg-surface-200',
                )}
              />
            )}
            <span
              className={cn(
                'relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                done && 'bg-brand-600 text-white',
                active && 'bg-brand-50 text-brand-800 ring-2 ring-brand-600',
                !done && !active && 'bg-surface-100 text-surface-500',
              )}
            >
              {done ? <CheckIcon className="!text-[16px]" /> : index + 1}
            </span>
            <div className="sm:mt-2 sm:px-2">
              <p
                className={cn(
                  'text-sm font-medium',
                  active || done ? 'text-surface-900' : 'text-surface-500',
                )}
              >
                {step.label}
              </p>
              {step.description && (
                <p className="mt-0.5 hidden text-xs text-surface-400 lg:block">
                  {step.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ——— Progress ——— */
export function ProgressBar({
  value,
  label,
  showValue = true,
  color = 'brand',
  className,
}: {
  value: number;
  label?: string;
  showValue?: boolean;
  color?: 'brand' | 'success' | 'warning' | 'danger';
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  const colors = {
    brand: 'bg-brand-600',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    danger: 'bg-danger-500',
  };
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          {label && <span className="font-medium text-surface-600">{label}</span>}
          {showValue && <span className="text-surface-500">{clamped}%</span>}
        </div>
      )}
      <div className="h-2 overflow-hidden rounded-full bg-surface-100">
        <div
          className={cn('h-full rounded-full transition-all duration-500', colors[color])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

/* ——— Empty & Skeleton ——— */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 text-center', className)}>
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-100 text-surface-400 [&>svg]:text-[24px]">
          {icon}
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-surface-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-surface-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-xl bg-surface-100', className)} />
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-10 w-64" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

/* ——— Employee Card ——— */
export function EmployeeCard({
  employee,
  onClick,
  selected,
}: {
  employee: Employee;
  onClick?: () => void;
  selected?: boolean;
}) {
  const name = fullName(employee.firstName, employee.lastName);
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full flex-col items-center rounded-2xl border bg-white px-4 py-6 text-center shadow-[var(--shadow-card)] transition-all duration-200',
        'hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]',
        selected
          ? 'border-brand-300 ring-2 ring-brand-100'
          : 'border-surface-200/80 hover:border-brand-200',
      )}
    >
      <Avatar name={name} src={employee.avatar} size="lg" />
      <p className="mt-3 w-full truncate font-display text-sm font-semibold text-surface-900">
        {name}
      </p>
      <p className="mt-0.5 w-full truncate text-xs text-surface-500">{employee.designation}</p>
      {(employee.department || employee.branch) && (
        <p className="mt-1 w-full truncate text-[11px] text-surface-400">
          {[employee.department, employee.branch].filter(Boolean).join(' · ')}
        </p>
      )}
      <p className="mt-2 text-xs text-surface-400">{employee.employeeId}</p>
    </button>
  );
}
