import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { Card, CardContent, StatusChip } from '@/components/ui';
import type { TimesheetEntry, TimesheetSummary } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { TimesheetSummaryCards } from './TimesheetSummaryCards';

export function MyTimesheetsPanel({
  summary,
  entries,
}: {
  summary: TimesheetSummary;
  entries: TimesheetEntry[];
}) {
  return (
    <div className="space-y-4">
      <TimesheetSummaryCards
        summary={summary}
        filterSlot={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-white px-3 py-2 text-xs font-medium text-surface-600 hover:bg-surface-50"
          >
            <CalendarMonthOutlinedIcon className="!text-[16px]" />
            All Months
          </button>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-surface-900">
              Recent Timesheets
            </h2>
            <p className="mt-0.5 text-xs text-surface-500">
              View and manage your timesheet entries
            </p>
          </div>

          {entries.length === 0 ? (
            <p className="py-12 text-center text-sm text-surface-500">No timesheets found</p>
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
                        <p className="font-medium text-surface-800">{e.project}</p>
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
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-100 text-xs uppercase tracking-wide text-surface-400">
                    <th className="pb-2.5 font-medium">Date</th>
                    <th className="pb-2.5 font-medium">Employee</th>
                    <th className="pb-2.5 font-medium">Project</th>
                    <th className="pb-2.5 font-medium">Description</th>
                    <th className="pb-2.5 font-medium">Hours</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className="border-b border-surface-50 last:border-0">
                      <td className="py-3 text-surface-700">{formatDate(e.date)}</td>
                      <td className="py-3 font-medium text-surface-800">{e.employeeName}</td>
                      <td className="py-3 text-surface-700">{e.project}</td>
                      <td className="max-w-[220px] truncate py-3 text-surface-600">
                        {e.description}
                      </td>
                      <td className="py-3 tabular-nums text-surface-700">{e.hours}</td>
                      <td className="py-3">
                        <StatusChip status={e.status} />
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          className="rounded-lg p-1 text-surface-400 hover:bg-surface-50 hover:text-surface-700"
                          aria-label="Row actions"
                        >
                          <MoreHorizIcon className="!text-[18px]" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
