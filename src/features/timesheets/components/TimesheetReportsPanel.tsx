import { Card, CardContent } from '@/components/ui';
import type { TimesheetReportStat } from '@/shared/types';

export function TimesheetReportsPanel({ stats }: { stats: TimesheetReportStat[] }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="pt-5">
          <h2 className="font-display text-base font-semibold text-surface-900">
            Timesheet Reports
          </h2>
          <p className="mt-0.5 text-xs text-surface-500">
            High-level utilization and submission health
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-surface-100 bg-surface-50/60 px-4 py-4"
              >
                <p className="text-xs font-medium text-surface-500">{s.label}</p>
                <p className="mt-2 font-display text-2xl font-semibold text-surface-900">
                  {s.value}
                </p>
                {s.hint && <p className="mt-1 text-[11px] text-surface-400">{s.hint}</p>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-5">
          <h3 className="text-sm font-semibold text-surface-800">Notes</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-surface-600">
            <li>Reports refresh from mock timesheet submissions in this UI build.</li>
            <li>Team timesheets and approvals are under My Team → Timesheets.</li>
            <li>Export connectors can be wired later without changing this layout.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
