import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SyncOutlinedIcon from '@mui/icons-material/SyncOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import { MyPayslipsPanel } from '@/features/finance/PayslipsPage';
import { ManageTaxPanel } from '@/features/finance/ManageTaxPanel';
import {
  formatAmount,
  formatCurrencyAmount,
  getFinanceOverview,
  getMyPayTimeline,
  useSession,
  defaultFinanceTab,
  financePageTabs,
  type SalaryTimelineEntry,
} from '@/shared/data';
import { cn, fullName, formatDate } from '@/shared/utils/cn';
import { usePathTab } from '@/shared/hooks/useRoutedTab';

function inr(amount: number) {
  return formatCurrencyAmount(amount, formatAmount(amount));
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-surface-400">{label}</p>
      <p className="mt-1 text-sm font-medium text-surface-800">{value || '—'}</p>
    </div>
  );
}

function StatusBadge({
  tone,
  children,
}: {
  tone: 'success' | 'neutral' | 'warning';
  children: string;
}) {
  const cls =
    tone === 'success'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-surface-100 text-surface-600 border-surface-200';
  return (
    <span
      className={cn(
        'rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        cls,
      )}
    >
      {children}
    </span>
  );
}

function SummaryPanel({ data }: { data: ReturnType<typeof getFinanceOverview> }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-6 rounded-xl border border-surface-200 bg-white px-5 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">
            Last processed cycle
          </p>
          <p className="mt-1 text-sm font-semibold text-surface-900">
            {data.payroll.lastProcessedCycle}
          </p>
        </div>
        <div className="hidden h-8 w-px bg-surface-200 sm:block" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">
            Working days
          </p>
          <p className="mt-1 text-sm font-semibold text-surface-900">{data.payroll.workingDays}</p>
        </div>
        <div className="hidden h-8 w-px bg-surface-200 sm:block" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">
            Loss of pay
          </p>
          <p className="mt-1 text-sm font-semibold text-surface-900">{data.payroll.lossOfPay}</p>
        </div>
        <Link
          to="/finance/payslips"
          className="ml-auto text-sm font-medium text-brand-700 hover:underline"
        >
          View payslip
        </Link>
      </div>

      {data.compensation ? (
        <div className="grid gap-3 rounded-xl border border-surface-200 bg-white px-5 py-4 sm:grid-cols-3">
          <Field label="Annual CTC" value={inr(data.compensation.annualCtc)} />
          <Field label="Salary Structure" value={data.compensation.structureName} />
          <Field
            label="PF / ESI"
            value={`${data.compensation.pfEligible ? 'PF enabled' : 'PF off'} · ${
              data.compensation.esiEligible ? 'ESI eligible' : 'ESI not eligible'
            }`}
          />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <div className="flex items-center gap-2">
                <SyncOutlinedIcon className="!text-[18px] text-surface-400" />
                <CardTitle className="text-base">Payment Information</CardTitle>
              </div>
              <StatusBadge tone="neutral">{data.payment.status}</StatusBadge>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Salary Payment Mode" value={data.payment.mode} />
              <div className="rounded-lg border border-surface-100 bg-surface-50/60 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <AccountBalanceOutlinedIcon className="!text-[18px] text-brand-600" />
                  <p className="text-sm font-semibold text-surface-800">Bank Information</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Bank Name" value={data.payment.bankName} />
                  <Field label="Account Number" value={data.payment.accountNumber} />
                  <Field label="IFSC Code" value={data.payment.ifsc} />
                  <Field label="Branch" value={data.payment.branch} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Statutory Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-surface-800">PF Account Information</p>
                  <StatusBadge
                    tone={data.statutory.pf.status === 'Enabled' ? 'success' : 'neutral'}
                  >
                    {data.statutory.pf.status}
                  </StatusBadge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="PF Number" value={data.statutory.pf.pfNumber} />
                  <Field label="UAN" value={data.statutory.pf.uan} />
                  <Field label="PF Join Date" value={data.statutory.pf.joinDate} />
                  <Field label="Name as per PF Account" value={data.statutory.pf.nameOnAccount} />
                  {data.statutory.pf.pfMonthly > 0 ? (
                    <Field label="PF Contribution (Monthly)" value={inr(data.statutory.pf.pfMonthly)} />
                  ) : null}
                </div>
              </div>
              <div className="border-t border-surface-100 pt-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-surface-800">ESI Account Information</p>
                  <StatusBadge
                    tone={data.statutory.esi.status === 'Eligible' ? 'success' : 'neutral'}
                  >
                    {data.statutory.esi.status}
                  </StatusBadge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="ESI Number" value={data.statutory.esi.esiNumber} />
                  <Field label="Status" value={data.statutory.esi.status} />
                </div>
              </div>
              <div className="border-t border-surface-100 pt-4">
                <p className="mb-3 text-sm font-semibold text-surface-800">PT Details</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="State" value={data.statutory.pt.state} />
                  <Field label="Registered Location" value={data.statutory.pt.registeredLocation} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <BadgeOutlinedIcon className="!text-[18px] text-surface-400" />
              <CardTitle className="text-base">Identity Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <DescriptionOutlinedIcon className="!text-[16px] text-brand-600" />
                  <p className="text-sm font-semibold text-surface-800">PAN Card</p>
                </div>
                <StatusBadge tone={data.identity.pan.status === 'Verified' ? 'success' : 'warning'}>
                  {data.identity.pan.status}
                </StatusBadge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Permanent Account Number" value={data.identity.pan.number} />
                <Field label="Name" value={data.identity.pan.name} />
                <Field label="Date of Birth" value={data.identity.pan.dob} />
                <Field label="Parent's Name" value={data.identity.pan.parentName} />
              </div>
            </div>
            <div className="border-t border-surface-100 pt-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <DescriptionOutlinedIcon className="!text-[16px] text-brand-600" />
                  <p className="text-sm font-semibold text-surface-800">Photo ID (Aadhaar Card)</p>
                </div>
                <StatusBadge
                  tone={data.identity.aadhaar.status === 'Verified' ? 'success' : 'warning'}
                >
                  {data.identity.aadhaar.status}
                </StatusBadge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Aadhaar Number" value={data.identity.aadhaar.number} />
                <Field label="Enrollment Number" value={data.identity.aadhaar.enrollmentNumber} />
                <Field label="Date of Birth" value={data.identity.aadhaar.dob} />
                <Field label="Name" value={data.identity.aadhaar.name} />
                <Field label="Gender" value={data.identity.aadhaar.gender} />
                <div className="sm:col-span-2">
                  <Field label="Address" value={data.identity.aadhaar.address} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SalaryRevisionCard({
  entry,
  open,
  onToggle,
}: {
  entry: SalaryTimelineEntry;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-col gap-3 px-4 py-3.5 text-left sm:flex-row sm:items-center"
      >
        <ExpandMoreIcon
          className={cn(
            '!text-[22px] shrink-0 text-surface-400 transition-transform',
            open ? 'rotate-0' : '-rotate-90',
          )}
        />
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700">
          <TrendingUpIcon className="!text-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-surface-900">Salary Revision</p>
            <p className="text-xs text-surface-500">Effective {entry.effectiveLabel}</p>
            {entry.isCurrent && (
              <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-700">
                Current
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-end gap-x-3 gap-y-1 text-xs">
            <MoneyPart label="Regular salary" value={entry.regularAnnual} />
            <span className="pb-0.5 text-surface-300">+</span>
            <MoneyPart label="Other" value={entry.otherAnnual} />
            {entry.bonus > 0 ? (
              <>
                <span className="pb-0.5 text-surface-300">+</span>
                <MoneyPart label="Bonus" value={entry.bonus} />
              </>
            ) : null}
            <span className="pb-0.5 text-surface-300">=</span>
            <MoneyPart label="Total" value={entry.totalAnnual} strong />
          </div>
        </div>
        <span className="text-sm font-medium text-brand-700 sm:ml-auto">View Salary breakup</span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-surface-100 bg-surface-50/80 px-4 py-4">
          <BreakupBand title="Regular Salary" amount={entry.regularAnnual}>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <Field label="Salary per month" value={inr(Math.round(entry.regularAnnual / 12))} />
              <Field label="Effective from" value={entry.effectiveLabel} />
            </div>
          </BreakupBand>
          <BreakupBand title="Other" amount={entry.otherAnnual}>
            <div className="mt-2">
              {entry.otherMonthly > 0 ? (
                <Field
                  label={entry.otherLabel || 'PF Employee / Month'}
                  value={inr(entry.otherMonthly)}
                />
              ) : (
                <p className="text-xs text-surface-500">No PF / ESI contribution for this structure.</p>
              )}
              {entry.otherAnnual > 0 ? (
                <p className="mt-2 text-xs text-surface-500">
                  Yearly: {inr(entry.otherMonthly)} × 12 = {inr(entry.otherAnnual)}
                </p>
              ) : null}
            </div>
          </BreakupBand>
          {entry.bonus > 0 ? (
            <BreakupBand title="Bonus" amount={entry.bonus}>
              <p className="mt-1 text-xs text-surface-600">{entry.bonusNote}</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-4">
                <Field label="Type" value={entry.bonusType || '—'} />
                <Field label="Status" value={entry.bonusStatus || '—'} />
                <Field label="Amount" value={inr(entry.bonus)} />
                <Field
                  label="Due"
                  value={entry.bonusDue ? formatDate(entry.bonusDue) : '—'}
                />
              </div>
            </BreakupBand>
          ) : null}
          {entry.note && (
            <p className="text-xs text-surface-500">
              <span className="font-semibold text-surface-700">Note: </span>
              {entry.note}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function MoneyPart({
  label,
  value,
  strong,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-surface-400">{label}</p>
      <p className={cn('tabular-nums text-surface-800', strong ? 'font-bold' : 'font-medium')}>
        {inr(value)}
      </p>
    </div>
  );
}

function BreakupBand({
  title,
  amount,
  children,
}: {
  title: string;
  amount: number;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-surface-200 bg-white px-3 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-surface-800">{title}</p>
        <p className="text-sm font-semibold tabular-nums text-surface-900">
          {inr(amount)} <span className="text-xs font-normal text-surface-400">/ Annum</span>
        </p>
      </div>
      {children}
    </div>
  );
}

function MyPayPanel() {
  const { session } = useSession();
  const pay = useMemo(() => getMyPayTimeline(session.user), [session.user]);
  const [openId, setOpenId] = useState(pay.entries[0]?.id ?? '');

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-surface-400">
              Current compensation
            </p>
            <p className="mt-2 text-xl font-bold tabular-nums text-surface-900">
              {inr(pay.currentCompensation)}
              <span className="ml-1 text-sm font-medium text-surface-400">/ Annum</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm font-semibold text-surface-800">Payroll</p>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-surface-400">
              Pay cycle: {pay.payCycle}
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h3 className="mb-3 text-base font-semibold text-surface-900">Salary Timeline</h3>
        <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Your income and tax liability is being computed as per New Tax Regime. To learn more and
          switch to Old Tax Regime,{' '}
          <button type="button" className="font-semibold underline">
            Click Here
          </button>
          .
        </div>
        <div className="space-y-3">
          {pay.entries.map((entry) => (
            <SalaryRevisionCard
              key={entry.id}
              entry={entry}
              open={openId === entry.id}
              onToggle={() => setOpenId((id) => (id === entry.id ? '' : entry.id))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function FinancePage() {
  const { session } = useSession();
  const tabIds = financePageTabs.map((t) => t.id);
  const [tab, setTab] = usePathTab({
    basePath: '/finance',
    validIds: tabIds,
    defaultId: defaultFinanceTab,
  });
  const employee = session.user;
  const data = useMemo(() => getFinanceOverview(employee), [employee]);
  const name = fullName(employee.firstName, employee.lastName);

  const tabPanels: Record<string, ReactNode> = {
    summary: <SummaryPanel data={data} />,
    'my-pay': <MyPayPanel />,
    payslips: <MyPayslipsPanel />,
    tax: <ManageTaxPanel />,
  };

  return (
    <PageLayout>
      <PageHeader
        title="Finance"
        subtitle={`Payroll, compensation & tax for ${name}`}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Finance' }]}
      />

      <Tabs
        variant="underline"
        activeId={tab}
        onChange={setTab}
        items={financePageTabs.map((t) => ({
          id: t.id,
          label: t.label,
          content: tabPanels[t.id] ?? null,
        }))}
      />
    </PageLayout>
  );
}
