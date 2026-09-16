import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui';
import type { TimesheetSummary } from '@/shared/types';
import { cn } from '@/shared/utils/cn';

const cards = [
  { key: 'submitted' as const, label: 'Submitted', tone: 'bg-warning-50 text-warning-700' },
  { key: 'approved' as const, label: 'Approved', tone: 'bg-success-50 text-success-700' },
  { key: 'revised' as const, label: 'Revised', tone: 'bg-danger-50 text-danger-700' },
  {
    key: 'pendingCount' as const,
    label: 'Pending Timesheets',
    tone: 'bg-info-50 text-info-700',
    showSub: true,
  },
];

export function TimesheetSummaryCards({
  summary,
  title = 'Timesheet Summary',
  filterSlot,
}: {
  summary: TimesheetSummary;
  title?: string;
  filterSlot?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-surface-900">{title}</h2>
          {filterSlot}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.key} className={cn('rounded-2xl px-4 py-3.5', c.tone)}>
              <p className="text-xs font-medium opacity-80">{c.label}</p>
              {'showSub' in c && c.showSub && (
                <p className="mt-0.5 text-[10px] opacity-70">{summary.pendingLabel}</p>
              )}
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
                {summary[c.key]}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
