import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import {
  Button,
  Card,
  CardContent,
  DataTable,
  Input,
  Select,
} from '@/components/ui';
import { formatInrPlain } from '@/features/finance/payrollFormatters';
import {
  currencyPrefix,
  defaultLoanCategory,
  defaultLoanStatusFilter,
  getEmployeesByOrganization,
  getLoanSummary,
  getOrgLoansMock,
  loanCategoryOptions,
  loanStatusFilterOptions,
  payslipCurrencyOptions,
  useSession,
  type OrgLoan,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { cn, formatDate } from '@/shared/utils/cn';

export function LoansPanel() {
  const { session } = useSession();
  const people = useMemo(
    () => getEmployeesByOrganization(session.organization.id),
    [session.organization.id],
  );
  const loans = useMemo(() => getOrgLoansMock(people), [people]);
  const summary = useMemo(() => getLoanSummary(loans), [loans]);
  const [filter, setFilter] = useState(defaultLoanStatusFilter);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(defaultLoanCategory);

  const filtered = useMemo(() => {
    return loans.filter((l) => {
      if (filter === 'outstanding' && l.status !== 'Ongoing') return false;
      if (filter === 'cleared' && l.status !== 'Cleared') return false;
      if (filter === 'requested' && l.status !== 'Requested') return false;
      if (category !== 'all' && l.category !== category) return false;
      if (search && !l.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [loans, filter, search, category]);

  const columns: TableColumn<OrgLoan>[] = [
    { key: 'name', header: 'Name', render: (r) => <span className="font-medium">{r.name}</span> },
    {
      key: 'loanAmount',
      header: 'Loan amount',
      render: (r) => formatInrPlain(r.loanAmount),
    },
    {
      key: 'outstandingAmount',
      header: 'Outstanding amount',
      render: (r) => formatInrPlain(r.outstandingAmount),
    },
    { key: 'disbursalMode', header: 'Disbursal mode' },
    {
      key: 'emiAmount',
      header: 'EMI amount',
      render: (r) => formatInrPlain(r.emiAmount),
    },
    { key: 'remainingEmiTerms', header: 'Remaining EMI terms' },
    {
      key: 'emiDeductionStarts',
      header: 'EMI deduction starts',
      render: (r) => formatDate(r.emiDeductionStarts),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <span
          className={cn(
            'rounded-md px-2 py-0.5 text-[11px] font-semibold',
            r.status === 'Ongoing' && 'bg-sky-50 text-sky-700',
            r.status === 'Cleared' && 'bg-emerald-50 text-emerald-700',
            r.status === 'Requested' && 'bg-amber-50 text-amber-700',
          )}
        >
          {r.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: () => (
        <button type="button" className="text-xs font-medium text-brand-700 hover:underline">
          View
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-surface-900">Loans</h3>
          <p className="text-sm text-surface-500">Below is the summary for your loans</p>
        </div>
        <Select
          value={payslipCurrencyOptions[0]?.value ?? currencyPrefix}
          onChange={() => undefined}
          options={payslipCurrencyOptions}
          className="w-48"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              Outstanding principal balance
            </p>
            <p className="mt-2 text-lg font-semibold tabular-nums">
              {formatInrPlain(summary.outstandingPrincipal)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              Total ongoing EMI
            </p>
            <p className="mt-2 text-lg font-semibold tabular-nums">
              {formatInrPlain(summary.totalOngoingEmi)}
              <span className="ml-1 text-xs font-medium text-surface-400">/ per month</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] font-semibold uppercase text-surface-400">Ongoing loans</p>
            <p className="mt-2 text-lg font-semibold">{summary.ongoingCount}</p>
            <p className="text-[11px] text-surface-500">
              Total loan(s) issued: {summary.totalIssuedCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-[11px] font-semibold uppercase text-surface-400">
              Total loan amount issued
            </p>
            <p className="mt-2 text-lg font-semibold tabular-nums">
              {formatInrPlain(summary.totalLoanAmountIssued)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {loanStatusFilterOptions.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition',
              filter === id
                ? 'bg-brand-600 text-white'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {label}
          </button>
        ))}
        <div className="ml-auto">
          <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />}>
            Add New Loan
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={loanCategoryOptions}
          className="w-40"
        />
        <Input
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-48"
        />
      </div>

      <Card>
        <CardContent className="pt-4">
          <DataTable columns={columns} data={filtered} emptyTitle="No records found" />
        </CardContent>
      </Card>
    </div>
  );
}
