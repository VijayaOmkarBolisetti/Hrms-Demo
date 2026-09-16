import type { ReactNode } from 'react';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { cn } from '@/shared/utils/cn';

export function ProfileSection({
  title,
  subtitle,
  onEdit,
  editLabel = 'Edit',
  children,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  onEdit?: () => void;
  editLabel?: string;
  children: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-xl border border-surface-200/80 bg-white px-5 py-5 shadow-sm',
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-bold text-surface-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-surface-500">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 transition hover:underline"
              aria-label={`Edit ${title}`}
            >
              <EditOutlinedIcon className="!text-[14px]" />
              {editLabel}
            </button>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export function InfoField({
  label,
  value,
  accent = false,
}: {
  label: string;
  value?: string | null;
  accent?: boolean;
}) {
  const display = value?.trim() ? value : '—';
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-surface-400">{label}</p>
      <p
        className={cn(
          'mt-1 truncate text-sm font-semibold',
          accent ? 'text-brand-700' : 'text-surface-800',
          display === '—' && 'font-medium text-surface-400',
        )}
        title={display}
      >
        {display}
      </p>
    </div>
  );
}

export function InfoGrid({
  children,
  cols = 3,
}: {
  children: ReactNode;
  cols?: 2 | 3 | 4 | 5;
}) {
  const colClass =
    cols === 2
      ? 'sm:grid-cols-2'
      : cols === 4
        ? 'sm:grid-cols-2 lg:grid-cols-4'
        : cols === 5
          ? 'sm:grid-cols-2 lg:grid-cols-5'
          : 'sm:grid-cols-2 lg:grid-cols-3';
  return <div className={cn('grid gap-x-6 gap-y-5', colClass)}>{children}</div>;
}

export function EmptyBlock({ message = 'No Data Available' }: { message?: string }) {
  return (
    <p className="py-6 text-center text-sm text-surface-400">{message}</p>
  );
}

export function SectionSubheading({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1.5 text-sm font-semibold text-surface-800">{children}</p>
  );
}
