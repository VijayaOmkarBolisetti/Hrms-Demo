import AddIcon from '@mui/icons-material/Add';
import HistoryIcon from '@mui/icons-material/History';
import type { Employee } from '@/shared/types';
import { getAllocations } from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { Button, ProgressBar, StatusChip } from '@/components/ui';
import { EmptyBlock, ProfileSection } from './ProfileShared';

export function AllocationTab({ employee }: { employee: Employee }) {
  const allocations = getAllocations(employee.id);
  const active = allocations.filter((a) => a.status === 'Active');
  const currentAllocation = Math.min(
    100,
    active.reduce((sum, a) => sum + a.allocationPercent, 0),
  );
  const available = Math.max(0, 100 - currentAllocation);

  return (
    <ProfileSection
      title="Project Allocations"
      subtitle="View and manage project allocations"
      actions={
        <>
          <Button variant="outline" size="sm" leftIcon={<HistoryIcon className="!text-[16px]" />}>
            Show History
          </Button>
          <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />}>
            Add Allocation
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-xl border border-surface-100 p-4">
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-surface-500">Current Allocation</p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums text-surface-900">
              {currentAllocation}%
            </p>
          </div>
          <div>
            <p className="text-xs text-surface-500">Available Capacity</p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums text-surface-900">
              {available}%
            </p>
          </div>
          <div>
            <p className="text-xs text-surface-500">Active Projects</p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums text-surface-900">
              {active.length}
            </p>
          </div>
        </div>
        <ProgressBar
          label="Overall Allocation"
          value={currentAllocation}
          color={currentAllocation === 0 ? 'danger' : currentAllocation > 90 ? 'warning' : 'brand'}
        />
      </div>

      {allocations.length === 0 ? (
        <EmptyBlock message="No project allocations found." />
      ) : (
        <div className="space-y-2">
          {allocations.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-100 px-3 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-surface-800">{a.projectName}</p>
                <p className="text-xs text-surface-500">
                  {a.role || 'Contributor'} · {a.allocationPercent}%
                  {' · '}
                  {formatDate(a.startDate)}
                  {a.endDate ? ` – ${formatDate(a.endDate)}` : ''}
                </p>
              </div>
              <StatusChip status={a.status} />
            </div>
          ))}
        </div>
      )}
    </ProfileSection>
  );
}
