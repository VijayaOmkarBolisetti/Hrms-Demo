import type { ReactNode } from 'react';
import { useEffect } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import { cn } from '@/shared/utils/cn';
import { Button } from './Button';
import { Link } from 'react-router-dom';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

/* ——— Drawer ——— */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <aside
        className={cn(
          'relative z-10 flex h-full w-full flex-col bg-white shadow-[var(--shadow-drawer)] animate-in',
          width,
        )}
      >
        <header className="flex items-start justify-between gap-4 border-b border-surface-100 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-surface-900">{title}</h2>
            {description && <p className="mt-1 text-sm text-surface-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
          >
            <CloseIcon className="!text-[20px]" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin">{children}</div>
        {footer && (
          <footer className="border-t border-surface-100 bg-surface-50/80 px-5 py-4">{footer}</footer>
        )}
      </aside>
    </div>
  );
}

/* ——— Modal ——— */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  bodyClassName,
  footerClassName,
  compact,
  headerRight,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  bodyClassName?: string;
  footerClassName?: string;
  /** Tighter padding for content-heavy detail views */
  compact?: boolean;
  /** Extra controls next to the close button (e.g. year switcher) */
  headerRight?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn(
          'relative z-10 flex max-h-[min(92vh,900px)] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-modal)] sm:max-h-[90vh]',
          sizes[size],
        )}
      >
        <header
          className={cn(
            'flex shrink-0 items-start justify-between gap-3 border-b border-surface-100',
            compact ? 'px-4 py-3' : 'px-4 py-4 sm:px-5',
          )}
        >
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-surface-900">{title}</h2>
            {description && <p className="mt-1 text-sm text-surface-500">{description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
            >
              <CloseIcon className="!text-[20px]" />
            </button>
          </div>
        </header>
        <div
          className={cn(
            'min-h-0 flex-1 overflow-y-auto scrollbar-thin',
            compact ? 'p-4' : 'p-4 sm:p-5',
            bodyClassName,
          )}
        >
          {children}
        </div>
        {footer && (
          <footer
            className={cn(
              'flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-surface-100 bg-surface-50/80',
              compact ? 'px-4 py-3' : 'px-4 py-4 sm:px-5',
              footerClassName,
            )}
          >
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}

/* ——— Tabs ——— */
export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
  icon?: ReactNode;
}

export function Tabs({
  items,
  activeId,
  onChange,
  className,
  variant = 'underline',
}: {
  items: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  variant?: 'underline' | 'pills';
}) {
  const active = items.find((i) => i.id === activeId) ?? items[0];
  return (
    <div className={className}>
      <div
        className={cn(
          'flex overflow-x-auto scrollbar-thin',
          variant === 'underline' && 'gap-1 border-b border-surface-200',
          variant === 'pills' && 'gap-3 rounded-2xl bg-surface-100 p-2',
        )}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 text-sm font-medium transition-colors duration-200',
              variant === 'underline' &&
                'border-b-2 px-4 py-3',
              variant === 'underline' &&
                (item.id === active.id
                  ? 'border-brand-600 text-brand-800'
                  : 'border-transparent text-surface-500 hover:text-surface-700'),
              variant === 'pills' && 'rounded-xl px-6 py-2.5',
              variant === 'pills' &&
                (item.id === active.id
                  ? 'bg-white text-surface-900 shadow-sm'
                  : 'text-surface-500 hover:bg-white/60 hover:text-surface-700'),
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
      <div className="pt-5">{active?.content}</div>
    </div>
  );
}

/* ——— Accordion ——— */
export function Accordion({
  items,
  openIds,
  onToggle,
}: {
  items: { id: string; title: string; content: ReactNode }[];
  openIds: string[];
  onToggle: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {items.map((item) => {
        const open = openIds.includes(item.id);
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-xl border border-surface-200 bg-white"
          >
            <button
              type="button"
              onClick={() => onToggle(item.id)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <span className="text-sm font-semibold text-surface-800">{item.title}</span>
              <ChevronRightIcon
                className={cn(
                  'text-surface-400 !text-[20px] transition-transform duration-200',
                  open && 'rotate-90',
                )}
              />
            </button>
            {open && (
              <div className="border-t border-surface-100 px-4 py-4 text-sm text-surface-600">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ——— Breadcrumb & Page Header ——— */
export function Breadcrumb({
  items,
}: {
  items: { label: string; to?: string }[];
}) {
  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRightIcon className="text-surface-300 !text-[16px]" />}
          {item.to ? (
            <Link
              to={item.to}
              className="text-surface-500 transition hover:text-brand-700"
            >
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-surface-800">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: { label: string; to?: string }[];
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-2">
        {breadcrumbs && <Breadcrumb items={breadcrumbs} />}
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-surface-900">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-surface-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function FilterPanel({
  children,
  onApply,
  onReset,
  open = true,
}: {
  children: ReactNode;
  onApply?: () => void;
  onReset?: () => void;
  open?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="mb-5 rounded-2xl border border-surface-200 bg-white p-4 shadow-[var(--shadow-card)]">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
      <div className="mt-4 flex justify-end gap-2">
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            Reset
          </Button>
        )}
        {onApply && (
          <Button variant="primary" size="sm" onClick={onApply}>
            Apply Filters
          </Button>
        )}
      </div>
    </div>
  );
}
