import { useMemo, useState } from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import ViewListOutlinedIcon from '@mui/icons-material/ViewListOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import { Card, CardContent, SearchBox } from '@/components/ui';
import type { TeamTimesheetRow, TimesheetSummary } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { TimesheetSummaryCards } from './TimesheetSummaryCards';

export function MyTeamPanel({
  summary,
  rows,
}: {
  summary: TimesheetSummary;
  rows: TeamTimesheetRow[];
}) {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'list' | 'grid'>('list');

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.employeeName.toLowerCase().includes(q) ||
        r.projects.toLowerCase().includes(q),
    );
  }, [rows, search]);

  return (
    <div className="space-y-4">
      <TimesheetSummaryCards
        title="All Employees Timesheet Summary"
        summary={summary}
        filterSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-white px-3 py-2 text-xs font-medium text-surface-600 hover:bg-surface-50"
            >
              <CalendarMonthOutlinedIcon className="!text-[16px]" />
              All Months
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-white px-3 py-2 text-xs font-medium text-surface-600 hover:bg-surface-50"
            >
              All Projects
            </button>
            <div className="flex rounded-xl border border-surface-200 p-0.5">
              <button
                type="button"
                onClick={() => setView('list')}
                className={cn(
                  'rounded-lg p-1.5',
                  view === 'list' ? 'bg-brand-50 text-brand-700' : 'text-surface-400',
                )}
              >
                <ViewListOutlinedIcon className="!text-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setView('grid')}
                className={cn(
                  'rounded-lg p-1.5',
                  view === 'grid' ? 'bg-brand-50 text-brand-700' : 'text-surface-400',
                )}
              >
                <GridViewOutlinedIcon className="!text-[18px]" />
              </button>
            </div>
          </div>
        }
      />

      <Card>
        <CardContent className="pt-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-surface-900">Timesheets</h2>
              <p className="mt-0.5 text-xs text-surface-500">
                View and manage timesheet entries
              </p>
            </div>
            <div className="w-full sm:w-64">
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Search employee..."
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-surface-500">No timesheets found</p>
          ) : view === 'list' ? (
            <div className="divide-y divide-surface-50">
              {filtered.map((r) => (
                <button
                  key={r.employeeId}
                  type="button"
                  className="flex w-full items-center justify-between gap-3 py-3.5 text-left transition hover:bg-surface-50/80"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-surface-900">
                      {r.employeeName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-surface-500">
                      Projects: {r.projects}
                    </p>
                    {r.pendingDays > 0 && (
                      <p className="mt-1 text-xs font-medium text-brand-700">
                        {r.pendingDays} pending
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums text-surface-800">
                        {r.hours}h
                      </p>
                      <p className="text-[11px] text-surface-500">
                        {r.approved} approved · {r.submitted} submitted
                      </p>
                    </div>
                    <ChevronRightIcon className="!text-[20px] text-surface-400" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((r) => (
                <div
                  key={r.employeeId}
                  className="rounded-2xl border border-surface-100 p-4 transition hover:border-brand-200"
                >
                  <p className="font-semibold text-surface-900">{r.employeeName}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-surface-500">{r.projects}</p>
                  <div className="mt-3 flex items-end justify-between">
                    <p className="font-display text-xl font-semibold tabular-nums text-surface-800">
                      {r.hours}h
                    </p>
                    <p className="text-[11px] text-brand-700">{r.pendingDays} pending</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-4 text-xs text-surface-400">
            Showing employees 1 to {filtered.length} of {filtered.length}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
