import { useMemo, useState } from 'react';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { Avatar, Card, CardContent } from '@/components/ui';
import {
  TEAM_CALENDAR_LEGEND,
  TEAM_CALENDAR_MARKER_LEGEND,
  getTeamCalendarDayMarker,
  getTeamCalendarDayStatus,
  myTeamMemberLabel,
  type TeamCalendarDayStatus,
} from '@/shared/data';
import type { Employee } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
} from 'date-fns';

const STATUS_CELL: Record<TeamCalendarDayStatus, string> = {
  working: 'text-surface-500',
  wfh: 'bg-violet-500 text-white',
  on_duty: 'bg-pink-400 text-white',
  paid_leave: 'bg-teal-500 text-white',
  unpaid_leave: 'bg-amber-200 text-amber-900',
  no_attendance_leave: 'bg-red-500 text-white',
  weekly_off: 'bg-amber-400 text-amber-950',
  holiday: 'bg-emerald-500 text-white',
};

export function TeamCalendar({
  members,
  initialMonth = '2026-07-01',
}: {
  members: Employee[];
  initialMonth?: string;
}) {
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(parseISO(initialMonth)));

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(monthCursor),
        end: endOfMonth(monthCursor),
      }),
    [monthCursor],
  );

  const rows = useMemo(() => members.slice(0, 12), [members]);

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-surface-900">Team calendar</h3>
          <div className="inline-flex items-center gap-1 rounded-xl border border-surface-200 bg-white px-1 py-1">
            <button
              type="button"
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-brand-700 hover:bg-brand-50"
              onClick={() => setMonthCursor((m) => addMonths(m, -1))}
            >
              <ChevronLeftIcon className="!text-[20px]" />
            </button>
            <span className="min-w-[5.5rem] text-center text-sm font-semibold text-surface-800">
              {format(monthCursor, 'MMM yyyy')}
            </span>
            <button
              type="button"
              aria-label="Next month"
              className="rounded-lg p-1.5 text-brand-700 hover:bg-brand-50"
              onClick={() => setMonthCursor((m) => addMonths(m, 1))}
            >
              <ChevronRightIcon className="!text-[20px]" />
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-surface-500">No team members to show.</p>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[920px]">
              {/* Header: weekday + date + markers */}
              <div className="grid grid-cols-[220px_1fr] border-b border-surface-100 pb-2">
                <div className="pr-3 text-xs font-semibold uppercase tracking-wide text-surface-400">
                  Employee
                </div>
                <div
                  className="grid gap-0.5"
                  style={{ gridTemplateColumns: `repeat(${days.length}, minmax(1.75rem, 1fr))` }}
                >
                  {days.map((d) => {
                    const key = format(d, 'yyyy-MM-dd');
                    const marker = getTeamCalendarDayMarker(rows, key);
                    return (
                      <div key={key} className="flex flex-col items-center gap-0.5">
                        <span className="h-1.5 w-1.5">
                          {marker ? (
                            <span
                              className={cn(
                                'block h-1.5 w-1.5 rounded-full',
                                marker === 'leave' && 'bg-sky-500',
                                marker === 'multi_leave' && 'bg-red-500',
                                marker === 'wfh_od' && 'bg-surface-400',
                              )}
                            />
                          ) : null}
                        </span>
                        <span className="text-[10px] font-medium text-surface-400">
                          {format(d, 'EEEEE')}
                        </span>
                        <span className="text-[11px] font-semibold tabular-nums text-surface-700">
                          {format(d, 'd')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-surface-50">
                {rows.map((emp) => {
                  const name = myTeamMemberLabel(emp);
                  return (
                    <div
                      key={emp.id}
                      className="grid grid-cols-[220px_1fr] items-center py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5 pr-3">
                        <Avatar name={name} src={emp.avatar} size="sm" />
                        <p className="truncate text-sm font-medium text-surface-800">{name}</p>
                      </div>
                      <div
                        className="grid gap-0.5"
                        style={{
                          gridTemplateColumns: `repeat(${days.length}, minmax(1.75rem, 1fr))`,
                        }}
                      >
                        {days.map((d) => {
                          const key = format(d, 'yyyy-MM-dd');
                          const status = getTeamCalendarDayStatus(emp.id, key);
                          const dayNum = format(d, 'd');
                          return (
                            <div key={key} className="flex justify-center">
                              {status === 'working' ? (
                                <span className="flex h-7 w-7 items-center justify-center text-[11px] tabular-nums text-surface-400">
                                  {dayNum}
                                </span>
                              ) : (
                                <span
                                  title={status.replace(/_/g, ' ')}
                                  className={cn(
                                    'flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums',
                                    STATUS_CELL[status],
                                  )}
                                >
                                  {dayNum}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-3 border-t border-surface-100 pt-4">
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {TEAM_CALENDAR_LEGEND.map((item) => (
              <div key={item.id} className="inline-flex items-center gap-2 text-xs text-surface-600">
                <span className={cn('h-3 w-3 rounded-full', item.swatchClass)} />
                {item.label}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {TEAM_CALENDAR_MARKER_LEGEND.map((item) => (
              <div key={item.id} className="inline-flex items-center gap-2 text-xs text-surface-600">
                <span className={cn('h-2 w-2 rounded-full', item.dotClass)} />
                {item.label}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
