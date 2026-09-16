import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import type { NotificationItem } from '@/shared/types';
import { cn } from '@/shared/utils/cn';

export function NotificationDropdown({
  notifications,
  onClose,
}: {
  notifications: NotificationItem[];
  onClose: () => void;
}) {
  return (
    <div className="absolute right-0 top-full z-40 mt-2 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-surface-200 bg-white shadow-[var(--shadow-elevated)]">
      <div className="flex items-center justify-between border-b border-surface-100 px-4 py-3">
        <h3 className="font-display text-sm font-semibold text-surface-900">Notifications</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-brand-700 hover:text-brand-800"
        >
          Mark all read
        </button>
      </div>
      <ul className="max-h-80 overflow-y-auto scrollbar-thin">
        {notifications.map((n) => (
          <li
            key={n.id}
            className={cn(
              'border-b border-surface-50 px-4 py-3 transition hover:bg-surface-50 last:border-0',
              !n.read && 'bg-brand-50/40',
            )}
          >
            <div className="flex items-start gap-2">
              {!n.read && (
                <FiberManualRecordIcon className="mt-1 !text-[10px] text-brand-600" />
              )}
              <div className={cn('min-w-0', n.read && 'pl-4')}>
                <p className="text-sm font-medium text-surface-800">{n.title}</p>
                <p className="mt-0.5 text-xs text-surface-500">{n.message}</p>
                <p className="mt-1 text-[11px] text-surface-400">{n.time}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t border-surface-100 px-4 py-2.5 text-center">
        <button type="button" className="text-xs font-medium text-brand-700">
          View all notifications
        </button>
      </div>
    </div>
  );
}
