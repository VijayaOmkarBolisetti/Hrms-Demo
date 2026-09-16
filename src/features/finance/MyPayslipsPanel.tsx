import { useEffect, useMemo, useState } from 'react';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { Button } from '@/components/ui';
import { OrganizationLogo } from '@/components/navigation';
import {
  appToday,
  bankAccountPrefix,
  currencyPrefix,
  formatAmount,
  getFinanceOverview,
  getPayslipBankAccount,
  getPayslipsForEmployee,
  useSession,
  type EmployeePayslip,
} from '@/shared/data';
import { cn, fullName, formatDate } from '@/shared/utils/cn';

const demoYear = Number(appToday.slice(0, 4));

function PayslipDocument({
  slip,
  employeeName,
  employeeNumber,
  designation,
  joiningDate,
  bankAccount,
  uan,
  pan,
  orgName,
  orgLegal,
  orgId,
  orgCode,
  orgAddress,
}: {
  slip: EmployeePayslip;
  employeeName: string;
  employeeNumber: string;
  designation: string;
  joiningDate: string;
  bankAccount: string;
  uan: string;
  pan: string;
  orgName: string;
  orgLegal: string;
  orgId: string;
  orgCode: string;
  orgAddress: string;
}) {
  return (
    <div className="mx-auto w-full max-w-[820px] bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <h2 className="text-lg font-bold tracking-wide text-surface-900 uppercase">
            Payslip {slip.monthLabel} {slip.year}
          </h2>
          <p className="mt-2 text-xs font-semibold uppercase text-surface-700">{orgLegal}</p>
          <p className="mt-0.5 max-w-sm text-xs text-surface-500">{orgAddress}</p>
        </div>
        <OrganizationLogo
          organizationId={orgId}
          name={orgName}
          code={orgCode}
          className="h-10 max-w-[160px]"
        />
      </div>

      <div className="mt-5 grid gap-3 border-b border-surface-200 pb-4 text-xs sm:grid-cols-3">
        <div>
          <p className="text-surface-400">Name</p>
          <p className="font-semibold uppercase text-surface-800">{employeeName}</p>
        </div>
        <div>
          <p className="text-surface-400">Employee Number</p>
          <p className="font-semibold text-surface-800">{employeeNumber}</p>
        </div>
        <div>
          <p className="text-surface-400">Date Joined</p>
          <p className="font-semibold text-surface-800">{joiningDate}</p>
        </div>
        <div>
          <p className="text-surface-400">Designation</p>
          <p className="font-semibold uppercase text-surface-800">{designation}</p>
        </div>
        <div>
          <p className="text-surface-400">Bank Account</p>
          <p className="font-semibold text-surface-800">{bankAccount}</p>
        </div>
        <div>
          <p className="text-surface-400">UAN</p>
          <p className="font-semibold text-surface-800">{uan}</p>
        </div>
        <div>
          <p className="text-surface-400">PAN Number</p>
          <p className="font-semibold text-surface-800">{pan}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-b border-surface-200 pb-4 text-xs sm:grid-cols-4">
        <div>
          <p className="text-surface-400">Actual Payable Days</p>
          <p className="font-semibold text-surface-800">{slip.payableDays}</p>
        </div>
        <div>
          <p className="text-surface-400">Total Working Days</p>
          <p className="font-semibold text-surface-800">{slip.workingDays}</p>
        </div>
        <div>
          <p className="text-surface-400">Loss Of Pay Days</p>
          <p className="font-semibold text-surface-800">{slip.lossOfPayDays}</p>
        </div>
        <div>
          <p className="text-surface-400">Days Payable</p>
          <p className="font-semibold text-surface-800">{slip.payableDays}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 border-b border-surface-200 pb-4 text-xs sm:grid-cols-3">
        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">Earnings</p>
          <ul className="space-y-1.5">
            {slip.earnings.map((row) => (
              <li key={row.label} className="flex justify-between gap-3">
                <span className="text-surface-600">{row.label}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(row.amount)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>Total Earnings (A)</span>
            <span className="tabular-nums">{formatAmount(slip.totalEarnings)}</span>
          </div>
        </div>
        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">Contributions</p>
          <ul className="space-y-1.5">
            {slip.contributions.map((row) => (
              <li key={row.label} className="flex justify-between gap-3">
                <span className="text-surface-600">{row.label}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(row.amount)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>Total Contributions (B)</span>
            <span className="tabular-nums">{formatAmount(slip.totalContributions)}</span>
          </div>
        </div>
        <div>
          <p className="mb-2 font-bold uppercase tracking-wide text-surface-700">
            Taxes &amp; Deductions
          </p>
          <ul className="space-y-1.5">
            {slip.deductions.map((row) => (
              <li key={row.label} className="flex justify-between gap-3">
                <span className="text-surface-600">{row.label}</span>
                <span className="font-medium tabular-nums text-surface-800">
                  {formatAmount(row.amount)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-surface-100 pt-2 font-semibold">
            <span>Total Taxes &amp; Deductions (C)</span>
            <span className="tabular-nums">{formatAmount(slip.totalDeductions)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2 font-semibold text-surface-900">
          <span>Net Salary Payable (A − B − C)</span>
          <span className="tabular-nums text-base">{formatAmount(slip.netPay)}</span>
        </div>
        <p className="text-xs text-surface-600">
          <span className="font-medium text-surface-700">Net Salary in Words: </span>
          {slip.netPayWords}
        </p>
        <p className="pt-3 text-[11px] leading-relaxed text-surface-400">
          * All amounts are in {currencyPrefix}. This is a system-generated payslip and does not require a
          signature.
        </p>
      </div>
    </div>
  );
}

export function MyPayslipsPanel() {
  const { session } = useSession();
  const employee = session.user;
  const org = session.organization;
  const finance = useMemo(() => getFinanceOverview(employee), [employee]);
  const slips = useMemo(() => getPayslipsForEmployee(employee, demoYear), [employee]);
  const years = useMemo(() => [...new Set(slips.map((s) => s.year))], [slips]);
  const [year, setYear] = useState(years[0] ?? demoYear);
  const yearSlips = useMemo(() => slips.filter((s) => s.year === year), [slips, year]);
  const [selectedId, setSelectedId] = useState(yearSlips[0]?.id ?? '');

  useEffect(() => {
    if (!yearSlips.some((s) => s.id === selectedId)) {
      setSelectedId(yearSlips[0]?.id ?? '');
    }
  }, [yearSlips, selectedId]);

  const selected = yearSlips.find((s) => s.id === selectedId) ?? yearSlips[0];
  const name = fullName(employee.firstName, employee.lastName);
  const orgAddress = [org.headquarters, org.country].filter(Boolean).join(', ');
  const bankAccount = getPayslipBankAccount(employee, bankAccountPrefix);

  if (yearSlips.length === 0 || !selected) {
    return (
      <div className="rounded-xl border border-surface-200 bg-white px-6 py-16 text-center text-sm text-surface-500">
        No payslips available yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          size="sm"
          leftIcon={<DownloadOutlinedIcon className="!text-[16px]" />}
          onClick={() => window.print()}
        >
          {selected.monthLabel} {selected.year} Pay Slip
        </Button>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row">
        <aside className="w-full shrink-0 rounded-xl border border-surface-200 bg-white lg:w-56">
          <div className="border-b border-surface-100 px-3 py-3">
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-surface-400">
              Year
            </label>
            <select
              className="w-full rounded-lg border border-surface-200 bg-white px-2.5 py-2 text-sm text-surface-800"
              value={year}
              onChange={(e) => {
                const nextYear = Number(e.target.value);
                setYear(nextYear);
                const next = slips.find((s) => s.year === nextYear);
                if (next) setSelectedId(next.id);
              }}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </div>
          <ul className="max-h-[60vh] overflow-y-auto py-1">
            {yearSlips.map((slip) => (
              <li key={slip.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(slip.id)}
                  className={cn(
                    'w-full border-l-4 px-3 py-2.5 text-left text-sm transition',
                    selected.id === slip.id
                      ? 'border-brand-600 bg-brand-50 font-semibold text-brand-800'
                      : 'border-transparent text-surface-700 hover:bg-surface-50',
                  )}
                >
                  {slip.monthLabel} {slip.year}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 flex-1 rounded-xl bg-surface-200/80 p-3 sm:p-5 print:bg-white print:p-0">
          <PayslipDocument
            slip={selected}
            employeeName={name}
            employeeNumber={employee.employeeId}
            designation={employee.designation}
            joiningDate={employee.joiningDate ? formatDate(employee.joiningDate) : '—'}
            bankAccount={bankAccount}
            uan={finance.statutory.pf.uan}
            pan={finance.identity.pan.number}
            orgName={org.name}
            orgLegal={org.legalName}
            orgId={org.id}
            orgCode={org.code}
            orgAddress={orgAddress}
          />
        </div>
      </div>
    </div>
  );
}
