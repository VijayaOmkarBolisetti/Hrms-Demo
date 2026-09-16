import { cn, getInitials } from '@/shared/utils/cn';

export function ChatAvatar({
  name,
  src,
  size = 'md',
  online,
}: {
  name: string;
  src?: string;
  size?: 'sm' | 'md';
  online?: boolean;
}) {
  const dim = size === 'sm' ? 'h-8 w-8 text-[10px]' : 'h-10 w-10 text-xs';
  return (
    <div className="relative inline-flex shrink-0">
      {src ? (
        <img src={src} alt={name} className={cn('rounded-full object-cover', dim)} />
      ) : (
        <div
          className={cn(
            'flex items-center justify-center rounded-full bg-brand-600 font-semibold text-white',
            dim,
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {typeof online === 'boolean' ? (
        <span
          className={cn(
            'absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--db-sidebar,#fff)]',
            online ? 'bg-emerald-500' : 'bg-surface-400',
          )}
        />
      ) : null}
    </div>
  );
}
