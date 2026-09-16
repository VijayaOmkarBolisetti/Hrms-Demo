import type { AttendanceRecord } from '@/shared/types';

function SoftPresenceCard({
  title,
  emptyText,
  onViewAll,
}: {
  title: string;
  emptyText: string;
  onViewAll?: () => void;
}) {
  return (
    <div className="dashboard-soft-card flex min-h-[96px] flex-col rounded-xl border px-4 py-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-brand-800">{title}</p>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-surface-500 hover:text-brand-700 hover:underline"
          >
            View All
          </button>
        )}
      </div>
      <p className="mt-3 flex flex-1 items-center text-sm text-surface-500">{emptyText}</p>
    </div>
  );
}

export function PresenceSnapshotCards({
  wfhToday,
  leaveToday,
  onViewWfh,
  onViewLeave,
}: {
  wfhToday: AttendanceRecord[];
  leaveToday: AttendanceRecord[];
  onViewWfh?: () => void;
  onViewLeave?: () => void;
}) {
  return (
    <div className="space-y-3">
      <SoftPresenceCard
        title="Working Remotely"
        emptyText={
          wfhToday.length === 0
            ? 'No one is working remotely today'
            : `${wfhToday.length} team member(s) on WFH today`
        }
        onViewAll={onViewWfh}
      />
      <SoftPresenceCard
        title="On Leave Today"
        emptyText={
          leaveToday.length === 0
            ? 'No one is on leave today'
            : `${leaveToday.length} team member(s) on leave today`
        }
        onViewAll={onViewLeave}
      />
    </div>
  );
}
