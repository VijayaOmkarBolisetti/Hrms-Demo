import { useMemo } from 'react';
import type { Employee } from '@/shared/types';
import { getVisibleAttendance } from '@/shared/data';
import { useSession } from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { StatusChip } from '@/components/ui';
import { EmptyBlock, ProfileSection } from './ProfileShared';

export function AttendanceTab({ employee }: { employee: Employee }) {
  const { session } = useSession();
  const records = useMemo(() => {
    return getVisibleAttendance(session)
      .filter((r) => r.employeeId === employee.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .slice(0, 20);
  }, [session, employee.id]);

  return (
    <ProfileSection
      title="Attendance"
      subtitle="Recent attendance records for this employee"
    >
      {records.length === 0 ? (
        <EmptyBlock message="No attendance records found." />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {records.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-surface-200 bg-white p-4"
              >
                <div className="mb-3 flex items-start justify-between gap-2 border-b border-surface-100 pb-3">
                  <p className="font-medium text-surface-800">{formatDate(r.date)}</p>
                  <StatusChip status={r.status} />
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                    <dt className="text-surface-500">Check in</dt>
                    <dd className="text-right text-surface-600">{r.checkIn || '—'}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                    <dt className="text-surface-500">Check out</dt>
                    <dd className="text-right text-surface-600">{r.checkOut || '—'}</dd>
                  </div>
                  <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                    <dt className="text-surface-500">Hours</dt>
                    <dd className="text-right tabular-nums text-surface-600">{r.workHours || '—'}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-surface-100 text-xs uppercase tracking-wide text-surface-400">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Check In</th>
                  <th className="pb-2 font-medium">Check Out</th>
                  <th className="pb-2 font-medium">Hours</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-b border-surface-50 last:border-0">
                    <td className="py-2.5 font-medium text-surface-800">{formatDate(r.date)}</td>
                    <td className="py-2.5 text-surface-600">{r.checkIn || '—'}</td>
                    <td className="py-2.5 text-surface-600">{r.checkOut || '—'}</td>
                    <td className="py-2.5 tabular-nums text-surface-600">
                      {r.workHours || '—'}
                    </td>
                    <td className="py-2.5">
                      <StatusChip status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ProfileSection>
  );
}
