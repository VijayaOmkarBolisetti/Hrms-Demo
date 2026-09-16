import { Button, Card, CardContent, StatusChip } from '@/components/ui';
import type { TimesheetApprovalItem } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';

export function MyApprovalsPanel({
  items,
  onApprove,
  onReject,
}: {
  items: TimesheetApprovalItem[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const pending = items.filter((i) => i.status === 'Pending');

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-surface-900">My Approvals</h2>
          <p className="mt-0.5 text-xs text-surface-500">
            Review and approve team timesheet submissions
          </p>
        </div>

        {pending.length === 0 ? (
          <p className="py-12 text-center text-sm text-surface-500">
            No pending timesheet approvals
          </p>
        ) : (
          <div className="space-y-3">
            {pending.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl border border-surface-100 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-surface-900">{item.employeeName}</p>
                  <p className="mt-0.5 text-xs text-surface-500">
                    {item.project} · {item.period}
                  </p>
                  <p className="mt-1 text-xs text-surface-400">
                    Submitted {formatDate(item.submittedOn)} · {item.hours}h
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip status={item.status} />
                  <Button variant="outline" size="sm" onClick={() => onReject(item.id)}>
                    Reject
                  </Button>
                  <Button size="sm" onClick={() => onApprove(item.id)}>
                    Approve
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
