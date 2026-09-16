import { useEffect, useState } from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import StarIcon from '@mui/icons-material/Star';
import { Button, Tabs } from '@/components/ui';
import {
  defaultPayGroupConfigureTab,
  payGroupConfigureTabs,
  payGroupsCopy,
  type PayGroup,
  type PayGroupConfig,
  type PayGroupContributionsConfig,
  type PayGroupPayScheduleConfig,
} from '@/shared/data';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import { ContributionsTabContent } from './ContributionsSettings';
import { PayScheduleTabContent } from './PayScheduleSettings';
import { SalaryComponentsPanel } from './SalaryComponentsPanel';
import { SalaryStructuresPanel } from './SalaryStructuresPanel';
import { TaxesDeductionsTab } from './TaxesDeductionsSettings';
import { FilingDetailsTab } from './FilingDetailsSettings';
import { OtherSettingsTab } from './OtherSettingsTab';
import { ConfigStatus, OverrideBadge, SummarySection } from './payGroupUiShared';

const common = payGroupsCopy.common;
const summary = payGroupsCopy.summary;

function PayGroupSummaryTab({ config }: { config: PayGroupConfig }) {
  const schedule = config.paySchedule;
  return (
    <div className="space-y-4">
      <SummarySection title={summary.payScheduleTitle}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-[11px] uppercase text-surface-400">{summary.runningSince}</p>
            <p className="text-sm text-surface-800">{schedule.runningPayrollSince}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-surface-400">{summary.payScheduleEndDate}</p>
            <p className="text-sm text-surface-800">{schedule.payScheduleEndDate}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-surface-400">{summary.payDaysInMonth}</p>
            <p className="text-sm text-surface-800">{schedule.payDaysInMonth}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [summary.weeklyOffsPaid, schedule.weeklyOffsPaid],
            [summary.holidaysPaid, schedule.holidaysPaid],
            [summary.annualRemuneration, schedule.annualRemuneration],
            [summary.monthlyRemuneration, schedule.monthlyRemuneration],
            [summary.dailyRemuneration, schedule.dailyRemuneration],
            [summary.hourlyRemuneration, schedule.hourlyRemuneration],
            [summary.pieceRemuneration, schedule.pieceRemuneration],
          ].map(([label, enabled]) => (
            <div key={String(label)} className="flex items-center justify-between gap-2 text-sm">
              <span className="text-surface-700">{label}</span>
              <ConfigStatus enabled={Boolean(enabled)} />
            </div>
          ))}
        </div>
      </SummarySection>

      <SummarySection title={summary.contributionsTitle}>
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-surface-700">
              {summary.pfLabel}
              <OverrideBadge active={config.contributions.pf.overridden} />
            </span>
            <ConfigStatus enabled={config.contributions.pf.enabled} />
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 text-surface-700">
              {summary.esiLabel}
            </span>
            <ConfigStatus enabled={config.contributions.esi.enabled} />
          </div>
        </div>
      </SummarySection>

      <SummarySection title={summary.salaryStructuresTitle}>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-surface-700">{summary.rangeBasedStructure}</span>
            <span className="font-medium text-surface-500">
              {config.salaryStructures.rangeBased ? common.configured : common.notConfigured}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-surface-700">{summary.customStructure}</span>
            <span className="font-medium text-emerald-600">
              {config.salaryStructures.custom ? common.configured : common.notConfigured}
            </span>
          </div>
        </div>
      </SummarySection>

      <SummarySection title={summary.taxesTitle}>
        <div className="space-y-2">
          {[
            [summary.itDeclarations, config.taxesDeductions.itDeclarations],
            [summary.taxRegimeChanges, config.taxesDeductions.taxRegimeChanges],
            [summary.professionalTax, config.taxesDeductions.professionalTax],
          ].map(([label, enabled]) => (
            <div key={String(label)} className="flex items-center justify-between gap-2 text-sm">
              <span className="text-surface-700">{label}</span>
              <ConfigStatus enabled={Boolean(enabled)} />
            </div>
          ))}
        </div>
      </SummarySection>

      <SummarySection title={summary.filingTitle}>
        <p className="text-sm text-surface-600">
          {[
            config.filingDetails.it && summary.filingLabels.it,
            config.filingDetails.pf && summary.filingLabels.pf,
            config.filingDetails.esi && summary.filingLabels.esi,
            config.filingDetails.pt && summary.filingLabels.pt,
          ]
            .filter(Boolean)
            .join(', ')}{' '}
          {summary.filingDetailsSuffix}
        </p>
      </SummarySection>
    </div>
  );
}

export function PayGroupConfigureView({
  group,
  onBack,
  onSaveConfig,
}: {
  group: PayGroup;
  onBack: () => void;
  onSaveConfig: (config: PayGroupConfig) => void;
}) {
  const [tab, setTab] = useQueryTab(
    'configTab',
    payGroupConfigureTabs.map((t) => t.id),
    defaultPayGroupConfigureTab,
  );
  const [config, setConfig] = useState(group.config);

  useEffect(() => {
    setConfig(group.config);
  }, [group]);

  const saveSchedule = (nextSchedule: PayGroupPayScheduleConfig) => {
    const nextConfig = { ...config, paySchedule: nextSchedule };
    setConfig(nextConfig);
    onSaveConfig(nextConfig);
  };

  const saveContributions = (nextContributions: PayGroupContributionsConfig) => {
    const nextConfig = { ...config, contributions: nextContributions };
    setConfig(nextConfig);
    onSaveConfig(nextConfig);
  };

  const tabPanels: Record<string, React.ReactNode> = {
    summary: <PayGroupSummaryTab config={config} />,
    'pay-schedule': (
      <PayScheduleTabContent schedule={config.paySchedule} onSaveSchedule={saveSchedule} />
    ),
    contributions: (
      <ContributionsTabContent contributions={config.contributions} onSave={saveContributions} />
    ),
    'salary-components': <SalaryComponentsPanel />,
    'salary-structures': <SalaryStructuresPanel />,
    'taxes-deductions': <TaxesDeductionsTab />,
    'filing-details': <FilingDetailsTab />,
    'other-settings': <OtherSettingsTab />,
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
      >
        <ArrowBackIcon className="!text-[16px]" />
        {common.backToPayGroups}
      </button>

      <div className="rounded-xl border border-surface-200 bg-white px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-surface-900">{group.name}</h3>
              {group.isDefault && <StarIcon className="!text-[18px] text-amber-500" />}
            </div>
          </div>
          <div className="grid gap-x-8 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-surface-400">{common.legalEntity}</p>
              <p className="font-medium text-surface-800">{group.legalEntity}</p>
            </div>
            <div>
              <p className="text-surface-400">{common.payrollProvider}</p>
              <p className="font-medium text-surface-800">{group.payrollProvider}</p>
            </div>
            <div>
              <p className="text-surface-400">{common.payFrequency}</p>
              <p className="font-medium text-surface-800">{group.payCycle}</p>
            </div>
            <div>
              <p className="text-surface-400">{common.currency}</p>
              <p className="font-medium text-surface-800">{group.currency}</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs
        variant="underline"
        activeId={tab}
        onChange={setTab}
        items={payGroupConfigureTabs.map((item) => ({
          id: item.id,
          label: item.label,
          content: tabPanels[item.id] ?? null,
        }))}
      />

      <div className="flex justify-end">
        <Button onClick={() => onSaveConfig(config)}>{common.saveConfiguration}</Button>
      </div>
    </div>
  );
}
