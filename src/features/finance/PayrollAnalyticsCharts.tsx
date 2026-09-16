import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
} from 'recharts';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  Tabs,
} from '@/components/ui';
import { CompensationDomainsPanel } from '@/features/finance/CompensationDomainsPanel';
import {
  formatInrPlain,
  formatPayrollDisplay,
  type PayrollCurrencyId,
} from '@/features/finance/payrollFormatters';
import {
  defaultPayrollAnalyticsSubTab,
  getPayrollAnalytics,
  payrollAnalyticsSubTabs,
  payrollCurrencyTabs,
  useSession,
  type PayrollAnalyticsSlice,
} from '@/shared/data';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import { cn } from '@/shared/utils/cn';

function PayrollCurrencyToggle({
  value,
  onChange,
}: {
  value: PayrollCurrencyId;
  onChange: (next: PayrollCurrencyId) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-surface-200 bg-surface-50 p-0.5">
      {payrollCurrencyTabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id as PayrollCurrencyId)}
          className={cn(
            'rounded-full px-3.5 py-1 text-xs font-semibold transition',
            value === tab.id
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-surface-500 hover:text-surface-800',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function PayrollHighlightCard({
  title,
  periodLabel,
  amountInr,
  hint,
  currency,
  exchangeRate,
  onCurrencyChange,
  accent = 'brand',
}: {
  title: string;
  periodLabel: string;
  amountInr: number;
  hint: string;
  currency: PayrollCurrencyId;
  exchangeRate: number;
  onCurrencyChange: (next: PayrollCurrencyId) => void;
  accent?: 'brand' | 'violet';
}) {
  const accentBar = accent === 'violet' ? 'from-violet-500 to-fuchsia-500' : 'from-brand-500 to-cyan-500';
  const badgeClass =
    accent === 'violet'
      ? 'bg-violet-50 text-violet-700 ring-violet-100'
      : 'bg-brand-50 text-brand-700 ring-brand-100';

  return (
    <Card className="relative overflow-hidden border-surface-200/80 shadow-sm">
      <div className={cn('absolute inset-x-0 top-0 h-1 bg-gradient-to-r', accentBar)} />
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-surface-600">{title}</p>
          <span
            className={cn(
              'shrink-0 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset',
              badgeClass,
            )}
          >
            {periodLabel}
          </span>
        </div>
        <div className="mt-5">
          <PayrollCurrencyToggle value={currency} onChange={onCurrencyChange} />
        </div>
        <p className="mt-5 font-display text-[2rem] font-bold leading-none tabular-nums tracking-tight text-surface-900">
          {formatPayrollDisplay(amountInr, currency, exchangeRate)}
        </p>
        <p className="mt-2 text-xs text-surface-500">{hint}</p>
      </CardContent>
    </Card>
  );
}

function slicePct(slice: PayrollAnalyticsSlice, total: number) {
  return total > 0 ? Math.round((slice.amountInr / total) * 100) : 0;
}

function PayrollPieLegend({
  slices,
  activeName,
  onHover,
  currency,
  exchangeRate,
}: {
  slices: PayrollAnalyticsSlice[];
  activeName?: string | null;
  onHover?: (name: string | null) => void;
  currency?: PayrollCurrencyId;
  exchangeRate?: number;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.amountInr, 0);
  const formatSliceAmount = (amountInr: number) => {
    if (currency && exchangeRate) {
      return formatPayrollDisplay(amountInr, currency, exchangeRate);
    }
    return formatInrPlain(amountInr);
  };
  return (
    <ul className="space-y-1.5">
      {slices.map((slice) => {
        const pct = slicePct(slice, total);
        const active = activeName === slice.name;
        return (
          <li key={slice.name}>
            <button
              type="button"
              onMouseEnter={() => onHover?.(slice.name)}
              onMouseLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(slice.name)}
              onBlur={() => onHover?.(null)}
              className={cn(
                'group flex w-full items-start justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left transition',
                active ? 'bg-brand-50 ring-1 ring-brand-100' : 'hover:bg-surface-50',
              )}
            >
              <span className="flex min-w-0 items-start gap-2.5">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug text-surface-800">
                    {slice.name}
                  </span>
                  <span className="mt-0.5 block text-xs tabular-nums text-surface-500">
                    {formatSliceAmount(slice.amountInr)}
                  </span>
                </span>
              </span>
              <span className="shrink-0 pt-0.5 text-sm font-bold tabular-nums text-surface-800">
                {pct}%
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PayrollBreakdownChart({
  slices,
  centerLabel,
  currency,
  exchangeRate,
}: {
  slices: PayrollAnalyticsSlice[];
  centerLabel?: string;
  currency?: PayrollCurrencyId;
  exchangeRate?: number;
}) {
  const [activeName, setActiveName] = useState<string | null>(null);
  const total = useMemo(
    () => slices.reduce((sum, slice) => sum + slice.amountInr, 0),
    [slices],
  );
  const activeSlice = slices.find((s) => s.name === activeName);

  const formatCenterAmount = (amountInr: number) => {
    if (currency && exchangeRate) {
      return formatPayrollDisplay(amountInr, currency, exchangeRate);
    }
    return formatInrPlain(amountInr);
  };

  if (slices.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-surface-500">No payroll data for this view.</p>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,200px)_1fr] items-center gap-4 sm:gap-6">
      <div className="relative aspect-square w-full max-w-[200px] shrink-0 justify-self-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={slices}
              dataKey="amountInr"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="58%"
              outerRadius="82%"
              paddingAngle={2}
              stroke="none"
              animationDuration={450}
              onMouseEnter={(_, index) => setActiveName(slices[index]?.name ?? null)}
              onMouseLeave={() => setActiveName(null)}
            >
              {slices.map((slice) => (
                <Cell
                  key={slice.name}
                  fill={slice.color}
                  opacity={activeName && activeName !== slice.name ? 0.4 : 1}
                  stroke={activeName === slice.name ? '#fff' : 'none'}
                  strokeWidth={activeName === slice.name ? 2 : 0}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          {activeSlice ? (
            <>
              <span
                className="mb-1.5 h-2 w-2 rounded-full"
                style={{ backgroundColor: activeSlice.color }}
              />
              <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-surface-800">
                {activeSlice.name}
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums text-surface-900">
                {formatCenterAmount(activeSlice.amountInr)}
              </p>
              <p className="mt-0.5 text-[10px] text-surface-500">
                {slicePct(activeSlice, total)}% of total
              </p>
            </>
          ) : (
            <>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-surface-400">
                {centerLabel ?? 'Total'}
              </p>
              <p className="mt-1 text-sm font-bold tabular-nums leading-tight text-surface-900">
                {formatCenterAmount(total)}
              </p>
            </>
          )}
        </div>
      </div>
      <PayrollPieLegend
        slices={slices}
        activeName={activeName}
        onHover={setActiveName}
        currency={currency}
        exchangeRate={exchangeRate}
      />
    </div>
  );
}

function PayrollSelectedTotalBar({
  label,
  hint,
  projectLabel,
  amountInr,
  currency,
  exchangeRate,
  onCurrencyChange,
}: {
  label: string;
  hint: string;
  projectLabel: string;
  amountInr: number;
  currency: PayrollCurrencyId;
  exchangeRate: number;
  onCurrencyChange: (next: PayrollCurrencyId) => void;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-surface-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-surface-600">{label}</p>
        <p className="mt-0.5 truncate text-xs text-surface-500">
          {projectLabel} · {hint}
        </p>
      </div>
      <div className="flex flex-col items-start gap-3 sm:items-end">
        <PayrollCurrencyToggle value={currency} onChange={onCurrencyChange} />
        <p className="font-display text-2xl font-bold tabular-nums text-surface-900">
          {formatPayrollDisplay(amountInr, currency, exchangeRate)}
        </p>
      </div>
    </div>
  );
}

function PayrollAnalyticsChartsView() {
  const { session } = useSession();
  const analytics = useMemo(() => getPayrollAnalytics(session), [session]);
  const [lastCurrency, setLastCurrency] = useState<PayrollCurrencyId>('inr');
  const [upcomingCurrency, setUpcomingCurrency] = useState<PayrollCurrencyId>('inr');
  const [summaryCurrency, setSummaryCurrency] = useState<PayrollCurrencyId>('inr');
  const [projectId, setProjectId] = useState('all');
  const [branchId, setBranchId] = useState(analytics.defaultBranchId);

  const effectiveBranchId = analytics.lockBranchFilter ? analytics.defaultBranchId : branchId;
  const projectOptions =
    analytics.projectOptionsByBranch[effectiveBranchId] ?? analytics.projectOptions;

  useEffect(() => {
    if (!projectOptions.some((option) => option.value === projectId)) {
      setProjectId('all');
    }
  }, [effectiveBranchId, projectId, projectOptions]);

  const selectedBranch = analytics.branchOptions.find(
    (option) => option.value === effectiveBranchId,
  );

  const projectBelongsToBranch =
    effectiveBranchId === 'all' ||
    projectId === 'all' ||
    projectOptions.some((option) => option.value === projectId);

  const projectSlices = useMemo(() => {
    if (projectId !== 'all') {
      if (!projectBelongsToBranch) return [];
      return analytics.projectBreakdown[projectId] ?? [];
    }
    if (effectiveBranchId !== 'all') {
      return analytics.projectBreakdownByBranch[effectiveBranchId] ?? [];
    }
    return analytics.projectBreakdown.all ?? [];
  }, [analytics, effectiveBranchId, projectBelongsToBranch, projectId]);

  const branchSlices = useMemo(() => {
    const base =
      analytics.branchBreakdownByProject[projectId] ??
      analytics.branchBreakdownByProject.all ??
      analytics.branchBreakdown;
    if (effectiveBranchId === 'all') return base;
    const branchLabel = selectedBranch?.label;
    return base.filter((slice) => slice.name === branchLabel);
  }, [analytics, effectiveBranchId, projectId, selectedBranch?.label]);

  const selectedProjectLabel =
    projectOptions.find((option) => option.value === projectId)?.label ??
    analytics.copy.allProjectsLabel;

  const selectedBranchLabel =
    selectedBranch?.label ?? analytics.copy.allBranchesLabel;

  const filterLabel = `${selectedBranchLabel} · ${selectedProjectLabel}`;

  const selectedTotalInr = useMemo(
    () => projectSlices.reduce((sum, slice) => sum + slice.amountInr, 0),
    [projectSlices],
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 lg:grid-cols-2">
        <PayrollHighlightCard
          title={analytics.copy.lastReleasedLabel}
          periodLabel={analytics.lastReleased.periodLabel}
          amountInr={analytics.lastReleased.amountInr}
          hint={analytics.copy.netPayrollHint}
          currency={lastCurrency}
          exchangeRate={analytics.exchangeRate}
          onCurrencyChange={setLastCurrency}
        />
        <PayrollHighlightCard
          title={analytics.copy.upcomingLabel}
          periodLabel={analytics.upcoming.periodLabel}
          amountInr={analytics.upcoming.amountInr}
          hint={analytics.copy.netPayrollHint}
          currency={upcomingCurrency}
          exchangeRate={analytics.exchangeRate}
          onCurrencyChange={setUpcomingCurrency}
          accent="violet"
        />
      </div>

      <div className="rounded-2xl border border-surface-200/80 bg-surface-50/40 p-4 sm:p-5">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-surface-900">
              {analytics.copy.summaryHeading}
            </h3>
            <p className="mt-0.5 text-sm text-surface-500">{analytics.currentMonthLabel}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <div className="w-full sm:w-56">
              <Select
                label={analytics.copy.branchPlaceholder}
                value={effectiveBranchId}
                onChange={(e) => setBranchId(e.target.value)}
                options={analytics.branchOptions}
                disabled={analytics.lockBranchFilter}
              />
            </div>
            <div className="w-full sm:w-56">
              <Select
                label={analytics.copy.projectPlaceholder}
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                options={projectOptions}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-surface-200/80 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{analytics.copy.currentMonthTitle}</CardTitle>
              <p className="text-xs text-surface-500">{filterLabel}</p>
            </CardHeader>
            <CardContent>
              <PayrollBreakdownChart
                key={`project-${projectId}-${effectiveBranchId}-${summaryCurrency}`}
                slices={projectSlices}
                centerLabel="Payroll"
                currency={summaryCurrency}
                exchangeRate={analytics.exchangeRate}
              />
            </CardContent>
          </Card>

          <Card className="border-surface-200/80 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{analytics.copy.branchWiseTitle}</CardTitle>
              <p className="text-xs text-surface-500">{filterLabel}</p>
            </CardHeader>
            <CardContent>
              <PayrollBreakdownChart
                key={`branch-${projectId}-${effectiveBranchId}-${summaryCurrency}`}
                slices={branchSlices}
                centerLabel="Branches"
                currency={summaryCurrency}
                exchangeRate={analytics.exchangeRate}
              />
            </CardContent>
          </Card>
        </div>

        <div className="mt-5">
          <PayrollSelectedTotalBar
            label={analytics.copy.selectedTotalLabel}
            hint={analytics.copy.selectedTotalHint}
            projectLabel={filterLabel}
            amountInr={selectedTotalInr}
            currency={summaryCurrency}
            exchangeRate={analytics.exchangeRate}
            onCurrencyChange={setSummaryCurrency}
          />
        </div>
      </div>
    </div>
  );
}

export function PayrollAnalyticsPanel() {
  const [subTab, setSubTab] = useQueryTab(
    'analyticsTab',
    payrollAnalyticsSubTabs.map((t) => t.id),
    defaultPayrollAnalyticsSubTab,
  );

  const subPanels: Record<string, ReactNode> = {
    analytics: <PayrollAnalyticsChartsView />,
    'compensation-domains': <CompensationDomainsPanel />,
  };

  return (
    <Tabs
      variant="pills"
      activeId={subTab}
      onChange={setSubTab}
      items={payrollAnalyticsSubTabs.map((t) => ({
        id: t.id,
        label: t.label,
        content: subPanels[t.id] ?? null,
      }))}
    />
  );
}
