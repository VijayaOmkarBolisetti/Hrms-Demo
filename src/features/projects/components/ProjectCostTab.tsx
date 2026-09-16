import { useMemo, useState, type ReactNode } from 'react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import {
  Button,
  Checkbox,
  Input,
  ProgressBar,
  Select,
} from '@/components/ui';
import {
  computeProjectCostTotals,
  formatProjectCurrency,
  projectCostCopy,
  type ProjectCostSnapshot,
  type ProjectTeamMember,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

function ExpandableSection({
  title,
  right,
  subtitle,
  defaultOpen = true,
  children,
}: {
  title: string;
  right?: ReactNode;
  subtitle?: string;
  defaultOpen?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-surface-200 bg-white dark:border-surface-200 dark:bg-surface-50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <div>
          <p className="text-sm font-semibold text-surface-900">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-surface-500">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {right}
          <ExpandMoreIcon
            className={cn(
              '!text-[22px] text-surface-400 transition',
              open && 'rotate-180',
            )}
          />
        </div>
      </button>
      {open && (
        <div className="border-t border-surface-100 px-4 py-3 dark:border-surface-200">
          {children}
        </div>
      )}
    </div>
  );
}

export function ProjectCostTab({
  cost,
  members,
}: {
  cost: ProjectCostSnapshot;
  members: ProjectTeamMember[];
}) {
  const copy = projectCostCopy;
  const [period, setPeriod] = useState(copy.periodOptions[0]?.value ?? 'current_month');
  const [adminCostPct, setAdminCostPct] = useState(String(cost.adminCostPct));
  const [seatingCost, setSeatingCost] = useState(String(cost.seatingCost));
  const [includeGst, setIncludeGst] = useState(cost.includeGst);

  const totals = useMemo(
    () =>
      computeProjectCostTotals(cost, {
        adminCostPct: Number(adminCostPct) || 0,
        seatingCost: Number(seatingCost) || 0,
        includeGst,
      }),
    [cost, adminCostPct, seatingCost, includeGst],
  );

  const cols = copy.allocationColumns;
  const salaryCols = copy.salaryColumns;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <div className="w-[160px]">
          <Select
            options={copy.periodOptions}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" leftIcon={<DownloadOutlinedIcon className="!text-[16px]" />}>
          {copy.downloadButton}
        </Button>
      </div>

      <ExpandableSection
        title={copy.salariesTitle}
        subtitle={`${copy.salariesEmployeesLabel}: ${members.length}`}
        right={
          <div className="text-right">
            <p className="text-xs text-surface-500">{copy.salariesTotalLabel}</p>
            <p className="text-sm font-semibold text-surface-900">
              {formatProjectCurrency(cost.totalSalary)}
            </p>
          </div>
        }
      >
        {members.length === 0 ? (
          <p className="py-4 text-center text-sm text-surface-500">{copy.salariesEmpty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-surface-500">
                <tr>
                  <th className="pb-2 pr-3 font-medium">{salaryCols.name}</th>
                  <th className="pb-2 pr-3 font-medium">{salaryCols.email}</th>
                  <th className="pb-2 font-medium">{salaryCols.ctc}</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.employeeId} className="border-t border-surface-50">
                    <td className="py-2.5 pr-3 font-medium text-surface-800">{m.name}</td>
                    <td className="py-2.5 pr-3 text-surface-600">{m.email}</td>
                    <td className="py-2.5 text-surface-700">{formatProjectCurrency(m.ctc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ExpandableSection>

      <ExpandableSection
        title={copy.expendituresTitle}
        right={
          <div className="text-right">
            <p className="text-xs text-surface-500">{copy.expendituresTotalLabel}</p>
            <p className="text-sm font-semibold text-surface-900">
              {formatProjectCurrency(cost.totalExpenditure)}
            </p>
          </div>
        }
      >
        <p className="py-4 text-center text-sm text-surface-500">{copy.expendituresEmpty}</p>
      </ExpandableSection>

      <ExpandableSection
        title={copy.allocationsTitle}
        right={
          <p className="text-sm text-surface-700">
            {copy.allocationsHoursLabel}{' '}
            <span className="font-semibold">
              {cost.totalActualHours.toFixed(1)} / {cost.totalExpectedHours.toFixed(1)}h
            </span>
          </p>
        }
      >
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-surface-500">
              <tr>
                <th className="pb-2 pr-3 font-medium">{cols.name}</th>
                <th className="pb-2 pr-3 font-medium">{cols.email}</th>
                <th className="pb-2 pr-3 font-medium">{cols.allocation}</th>
                <th className="pb-2 pr-3 font-medium">{cols.expectedHours}</th>
                <th className="pb-2 pr-3 font-medium">{cols.actualHours}</th>
                <th className="pb-2 font-medium">{cols.completion}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.employeeId} className="border-t border-surface-50">
                  <td className="py-2.5 pr-3 font-medium text-surface-800">{m.name}</td>
                  <td className="py-2.5 pr-3 text-surface-600">{m.email}</td>
                  <td className="py-2.5 pr-3 text-surface-700">{m.allocationPct}%</td>
                  <td className="py-2.5 pr-3 text-surface-700">{m.expectedHours.toFixed(1)}h</td>
                  <td className="py-2.5 pr-3 text-surface-700">{m.actualHours.toFixed(1)}h</td>
                  <td className="min-w-[140px] py-2.5">
                    <ProgressBar value={m.completionPct} showValue color="brand" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ExpandableSection>

      <div className="rounded-xl border border-surface-200 bg-white p-4 dark:bg-surface-50">
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label={copy.adminCostLabel}
            type="number"
            value={adminCostPct}
            onChange={(e) => setAdminCostPct(e.target.value)}
          />
          <Input
            label={copy.seatingCostLabel}
            type="number"
            value={seatingCost}
            onChange={(e) => setSeatingCost(e.target.value)}
          />
          <div className="flex items-end pb-2">
            <Checkbox
              label={copy.gstLabel}
              checked={includeGst}
              onCheckedChange={setIncludeGst}
              align="center"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              ['totalCtc', totals.totalCtc],
              ['totalExpenses', totals.totalExpenses],
              ['adminCost', totals.adminCost],
              ['gst', totals.gst],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="rounded-lg bg-surface-50 px-3 py-3 dark:bg-surface-100">
              <p className="text-xs text-surface-500">{copy.summary[key]}</p>
              <p className="mt-1 text-sm font-semibold text-surface-900">
                {formatProjectCurrency(value)}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end border-t border-surface-100 pt-4 dark:border-surface-200">
          <p className="text-sm text-surface-600">
            {copy.grandTotalLabel}{' '}
            <span className="ml-2 text-xl font-bold text-warning-600">
              {formatProjectCurrency(totals.grandTotal)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
