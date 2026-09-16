import { Card, CardContent, Tabs } from '@/components/ui';
import {
  defaultPayrollSettingsSubTab,
  payGroupsCopy,
  payrollSettingsSubTabs,
} from '@/shared/data';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import { PayGroupsPanel } from './PayGroupsListPanel';

const placeholders = payGroupsCopy.placeholderTabs;
const SUB_TAB_IDS = payrollSettingsSubTabs.map((t) => t.id);

export function PayrollSettingsPanel() {
  const [subTab, setSubTab] = useQueryTab(
    'settingsTab',
    SUB_TAB_IDS,
    defaultPayrollSettingsSubTab,
  );

  const subPanels: Record<string, React.ReactNode> = {
    'pay-groups': <PayGroupsPanel />,
    'leave-encashment': (
      <Card>
        <CardContent className="py-12 text-center text-sm text-surface-500">
          {placeholders.leaveEncashment}
        </CardContent>
      </Card>
    ),
    'notice-period-buyout': (
      <Card>
        <CardContent className="py-12 text-center text-sm text-surface-500">
          {placeholders.noticePeriodBuyout}
        </CardContent>
      </Card>
    ),
    'approval-workflow': (
      <Card>
        <CardContent className="py-12 text-center text-sm text-surface-500">
          {placeholders.approvalWorkflow}
        </CardContent>
      </Card>
    ),
  };

  return (
    <Tabs
      variant="pills"
      activeId={subTab}
      onChange={setSubTab}
      items={payrollSettingsSubTabs.map((item) => ({
        id: item.id,
        label: item.label,
        content: subPanels[item.id] ?? null,
      }))}
    />
  );
}
