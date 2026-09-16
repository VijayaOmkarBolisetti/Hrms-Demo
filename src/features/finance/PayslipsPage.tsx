import type { ReactNode } from 'react';
import { PageHeader, Tabs } from '@/components/ui';
import { PayrollSettingsPanel } from '@/features/finance/PayrollSettingsPanel';
import { PayrollAnalyticsPanel } from '@/features/finance/PayrollAnalyticsCharts';
import { RunPayrollPanel } from '@/features/finance/RunPayrollPanel';
import { LoansPanel } from '@/features/finance/LoansPanel';
import { PageLayout } from '@/layouts';
import { defaultPayslipsTab, payslipsPageTabs } from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';

export { MyPayslipsPanel } from '@/features/finance/MyPayslipsPanel';

export function PayslipsPage() {
  const tabIds = payslipsPageTabs.map((t) => t.id);
  const [tab, setTab] = usePathTab({
    basePath: '/payslips',
    validIds: tabIds,
    defaultId: defaultPayslipsTab,
  });

  const tabPanels: Record<string, ReactNode> = {
    'payroll-analytics': <PayrollAnalyticsPanel />,
    'run-payroll': <RunPayrollPanel />,
    loans: <LoansPanel />,
    settings: <PayrollSettingsPanel />,
  };

  return (
    <PageLayout>
      <PageHeader
        title="Payroll"
        subtitle="Pay slips, run payroll, and employee loans"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Payroll' }]}
      />

      <Tabs
        variant="underline"
        activeId={tab}
        onChange={setTab}
        items={payslipsPageTabs.map((t) => ({
          id: t.id,
          label: t.label,
          content: tabPanels[t.id] ?? null,
        }))}
      />
    </PageLayout>
  );
}
