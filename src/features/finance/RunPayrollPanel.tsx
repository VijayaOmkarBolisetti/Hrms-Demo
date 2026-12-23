import { useMemo, useState } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { formatInrPlain } from '@/features/finance/payrollFormatters';
import {
  getEmployeesByOrganization,
  getPayrollCycles,
  getPayrollRunSummary,
  useSession,
  type PayrollCycle,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import { ProcessPayrollWizard, computePayslips, payrollTotals } from '@/features/finance/ProcessPayrollWizard';

export function RunPayrollPanel() {
  const { session } = useSession();
  const cycles = useMemo(() => getPayrollCycles(), []);
  const [cycleId, setCycleId] = useState(
    () => cycles.find((c) => c.status === 'current')?.id ?? cycles[0]?.id ?? '',
  );
  const cycle = cycles.find((c) => c.id === cycleId) ?? cycles[0]!;
  const orgPeople = useMemo(
    () => getEmployeesByOrganization(session.organization.id),
    [session.organization.id],
  );
  const baseSummary = useMemo(
    () => getPayrollRunSummary(orgPeople.length, cycle),
    [orgPeople.length, cycle],
  );
  const [wizardOpen, setWizardOpen] = useState(false);
  const [startStage, setStartStage] = useState<number | undefined>();
  const [processedIds, setProcessedIds] = useState<string[]>([]);
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const processed = processedIds.includes(cycle.id);
  const locked = lockedIds.includes(cycle.id);
  const summary = useMemo(() => {
    if (!processed) return baseSummary;
    const t = payrollTotals(computePayslips(orgPeople, cycle.calendarDays));
    return {
      ...baseSummary,
      stepsCompleted: baseSummary.steps.length,
      processedLabel: `${orgPeople.length}/${orgPeople.length} Employees`,
      totalPayrollCost: t.cost,
      totalDeductions: t.deductions,
      totalContributions: t.contributions,
      employeeDeposit: t.net,
      steps: baseSummary.steps.map((st) => ({ ...st, done: true })),
    };
  }, [processed, baseSummary, orgPeople, cycle.calendarDays]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto rounded-xl border border-surface-200 bg-white p-2">
        {cycles.map((c: PayrollCycle) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCycleId(c.id)}
            className={cn(
              'min-w-[88px] shrink-0 rounded-lg px-3 py-2 text-center transition',
              c.id === cycle.id
                ? 'bg-brand-600 text-white'
                : 'bg-surface-50 text-surface-700 hover:bg-surface-100',
            )}
          >
            <p className="text-xs font-semibold">{c.label}</p>
            <p
              className={cn(
                'mt-1 text-[10px] font-medium uppercase',
                c.id === cycle.id
                  ? 'text-white/90'
                  : c.status === 'completed'
                    ? 'text-emerald-600'
                    : 'text-surface-400',
              )}
            >
              {c.status === 'completed' ? 'Completed' : c.status === 'current' ? 'Current' : 'Upcoming'}
            </p>
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase text-surface-800">
                {cycle.label} ({cycle.rangeLabel})
              </p>
              <div className="mt-3 flex flex-wrap gap-6 text-sm">
                <div>
                  <p className="text-[11px] uppercase text-surface-400">Total employees</p>
                  <p className="font-semibold text-surface-900">{summary.totalEmployees}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-surface-400">Calendar days</p>
                  <p className="font-semibold text-surface-900">{summary.calendarDays}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-surface-400">Payroll processed</p>
                  <p className="font-semibold text-surface-900">{summary.processedLabel}</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-right text-sm sm:grid-cols-4">
              <div>
                <p className="text-[11px] uppercase text-surface-400">Total payroll cost</p>
                <p className="font-semibold tabular-nums">{formatInrPlain(summary.totalPayrollCost)}</p>
                <p className="text-[10px] text-danger-600">Jun {formatInrPlain(summary.prevMonthCost)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-surface-400">Employee deposit</p>
                <p className="font-semibold tabular-nums">{formatInrPlain(summary.employeeDeposit)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-surface-400">Total deductions</p>
                <p className="font-semibold tabular-nums">{formatInrPlain(summary.totalDeductions)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase text-surface-400">Total contributions</p>
                <p className="font-semibold tabular-nums">
                  {formatInrPlain(summary.totalContributions)}
                </p>
              </div>
            </div>
          </div>

          {cycle.status === 'current' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              There are changes in payroll inputs after the last payroll process. To apply the
              changes and lock payroll, save the respective run payroll steps and process payroll
              again.{' '}
              <button type="button" className="font-semibold underline">
                View changes
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_240px]">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Run Payroll ({summary.stepsCompleted} of {summary.steps.length} steps completed)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-100">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{
                  width: `${(summary.stepsCompleted / summary.steps.length) * 100}%`,
                }}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {summary.steps.map((step, idx) => (
                <div
                  key={step.id}
                  className="rounded-xl border border-surface-200 bg-surface-50/50 px-3 py-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                      {step.done ? (
                        <CheckCircleIcon className="!text-[16px] text-emerald-600" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-surface-800">{step.title}</p>
                      {step.lastChange ? (
                        <p className="mt-1 text-[11px] text-surface-500">
                          Last changes: {step.lastChange}
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-surface-400">No recent changes</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button size="sm" disabled={locked} onClick={() => { setStartStage(undefined); setWizardOpen(true); }}>
                {locked ? 'Payroll Locked' : processed ? 'Continue Payroll' : 'Process Payroll'}
              </Button>
              <Button size="sm" variant="outline" disabled={!processed} onClick={() => { setStartStage(3); setWizardOpen(true); }}>
                Review all employees
              </Button>
              <Button size="sm" variant="outline" disabled={!processed || locked} onClick={() => { setStartStage(3); setWizardOpen(true); }}>
                {locked ? 'Locked' : 'Lock Payroll'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <HelpOutlineIcon className="!text-[18px] text-surface-400" />
              <CardTitle className="text-base">Help Resources</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {summary.helpLinks.map((link) => (
                <li key={link}>
                  <button
                    type="button"
                    className="text-left text-xs font-medium text-brand-700 hover:underline"
                  >
                    {link}
                  </button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      <ProcessPayrollWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        cycleLabel={cycle.label}
        rangeLabel={cycle.rangeLabel}
        calendarDays={cycle.calendarDays}
        employees={orgPeople}
        steps={baseSummary.steps}
        initialStage={startStage}
        processed={processed}
        locked={locked}
        onProcessed={() => setProcessedIds((ids) => (ids.includes(cycle.id) ? ids : [...ids, cycle.id]))}
        onLocked={() => setLockedIds((ids) => (ids.includes(cycle.id) ? ids : [...ids, cycle.id]))}
      />
    </div>
  );
}
