import type { Employee } from '@/shared/types';
import { getTimesheetEntries, getTimesheetSummary } from '@/shared/data';
import { formatDate, fullName } from '@/shared/utils/cn';
import { Card, CardContent, StatusChip } from '@/components/ui';
import { EmptyBlock, ProfileSection } from './ProfileShared';

export function TimesheetTab({ employee }: { employee: Employee }) {
  const name = fullName(employee.firstName, employee.lastName);
  const summary = getTimesheetSummary(employee.id);
  const entries = getTimesheetEntries(employee.id);

  const stats = [
    { label: 'Submitted', value: summary.submitted, tone: 'bg-warning-50 text-warning-700' },
    { label: 'Approved', value: summary.approved, tone: 'bg-success-50 text-success-700' },
    { label: 'Revised', value: summary.revised, tone: 'bg-danger-50 text-danger-700' },
    {
      label: 'Pending Timesheets',
      value: summary.pendingCount,
      sub: summary.pendingLabel,
      tone: 'bg-info-50 text-info-700',
    },
  ];

  return (
    <div className="space-y-4">
      <ProfileSection title={`${name}'s Timesheet Summary`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="border-surface-100 shadow-none">
              <CardContent className={`pt-4 ${s.tone}`}>
                <p className="text-xs font-medium opacity-80">{s.label}</p>
                {s.sub && <p className="mt-0.5 text-[10px] opacity-70">{s.sub}</p>}
                <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </ProfileSection>

      <ProfileSection
        title="Recent Timesheets"
        subtitle="View and manage timesheet entries"
      >
        {entries.length === 0 ? (
          <EmptyBlock message="No timesheets found" />
        ) : (
          <>
            <div className="space-y-3 md:hidden">
              {entries.map((e) => (
                <div
                  key={e.id}
                  className="rounded-xl border border-surface-200 bg-white p-4"
                >
                  <div className="mb-3 flex items-start justify-between gap-2 border-b border-surface-100 pb-3">
                    <div>
                      <p className="font-medium text-surface-800">
                        {employee.department || e.project}
                      </p>
                      <p className="text-xs text-surface-500">{formatDate(e.date)}</p>
                    </div>
                    <StatusChip status={e.status} />
                  </div>
                  <dl className="space-y-2 text-sm">
                    <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                      <dt className="text-surface-500">Employee</dt>
                      <dd className="text-right text-surface-700">{e.employeeName}</dd>
                    </div>
                    <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                      <dt className="text-surface-500">Hours</dt>
                      <dd className="text-right tabular-nums text-surface-700">{e.hours}</dd>
                    </div>
                    <div>
                      <dt className="mb-1 text-surface-500">Description</dt>
                      <dd className="text-surface-600">{e.description}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-surface-100 text-xs uppercase tracking-wide text-surface-400">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Employee</th>
                  <th className="pb-2 font-medium">Department</th>
                  <th className="pb-2 font-medium">Description</th>
                  <th className="pb-2 font-medium">Hours</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b border-surface-50 last:border-0">
                    <td className="py-2.5 text-surface-700">{formatDate(e.date)}</td>
                    <td className="py-2.5 text-surface-700">{e.employeeName}</td>
                    <td className="py-2.5 text-surface-700">{employee.department || e.project}</td>
                    <td className="py-2.5 text-surface-600">{e.description}</td>
                    <td className="py-2.5 tabular-nums text-surface-700">{e.hours}</td>
                    <td className="py-2.5">
                      <StatusChip status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </ProfileSection>
    </div>
  );
}
