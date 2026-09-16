import type { ReactNode, HTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';
import type { StatusVariant } from '@/shared/types';
import { getInitials, avatarColor, statusToVariant } from '@/shared/utils/cn';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

/* ——— Card ——— */
export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-surface-200/80 bg-white shadow-[var(--shadow-card)]',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-start justify-between gap-4 px-5 pt-5 pb-3', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('font-display text-base font-semibold text-surface-900', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardDescription({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('mt-0.5 text-sm text-surface-500', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('px-5 pb-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center gap-3 border-t border-surface-100 px-5 py-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

/* ——— Stat Card ——— */
export interface StatCardProps {
  label: string;
  value: string | number;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, change, changeType = 'neutral', icon, className }: StatCardProps) {
  return (
    <Card className={cn('p-5 transition-shadow duration-200 hover:shadow-[var(--shadow-elevated)]', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-surface-500">{label}</p>
          <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-surface-900">
            {value}
          </p>
          {change && (
            <p
              className={cn(
                'mt-2 inline-flex items-center gap-1 text-xs font-medium',
                changeType === 'up' && 'text-success-600',
                changeType === 'down' && 'text-danger-600',
                changeType === 'neutral' && 'text-surface-500',
              )}
            >
              {changeType === 'up' && <TrendingUpIcon className="!text-[14px]" />}
              {changeType === 'down' && <TrendingDownIcon className="!text-[14px]" />}
              {change}
            </p>
          )}
        </div>
        {icon && (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 [&>svg]:text-[22px]">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

/* ——— Badge & Status ——— */
const badgeStyles: Record<StatusVariant | 'default', string> = {
  success: 'bg-success-50 text-success-700 border-success-100',
  warning: 'bg-warning-50 text-warning-700 border-warning-100',
  danger: 'bg-danger-50 text-danger-700 border-danger-100',
  info: 'bg-info-50 text-info-600 border-info-100',
  brand: 'bg-brand-50 text-brand-800 border-brand-100',
  neutral: 'bg-surface-100 text-surface-600 border-surface-200',
  default: 'bg-surface-100 text-surface-600 border-surface-200',
};

export function Badge({
  children,
  variant = 'default',
  className,
}: {
  children: ReactNode;
  variant?: StatusVariant | 'default';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-medium',
        badgeStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusChip({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const variant = statusToVariant(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
        badgeStyles[variant],
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          variant === 'success' && 'bg-success-500',
          variant === 'warning' && 'bg-warning-500',
          variant === 'danger' && 'bg-danger-500',
          variant === 'info' && 'bg-info-500',
          variant === 'brand' && 'bg-brand-600',
          variant === 'neutral' && 'bg-surface-400',
        )}
      />
      {status}
    </span>
  );
}

/* ——— Avatar ——— */
type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';
const avatarSizes: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

export function Avatar({
  name,
  src,
  size = 'md',
  online,
  className,
}: {
  name: string;
  src?: string;
  size?: AvatarSize;
  online?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('relative inline-flex shrink-0', className)}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={cn('rounded-full object-cover ring-2 ring-white', avatarSizes[size])}
        />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white',
            avatarSizes[size],
            avatarColor(name),
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white',
            online ? 'bg-success-500' : 'bg-surface-300',
          )}
        />
      )}
    </div>
  );
}
