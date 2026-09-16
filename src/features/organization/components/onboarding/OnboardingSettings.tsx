import { useEffect, useState } from 'react';
import { Tabs, ToggleCard } from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useOnboardingSettingsQuery,
  useSession,
  type OnboardingSetting,
} from '@/shared/data';
import { useQueryTab } from '@/shared/hooks/useRoutedTab';
import {
  DepartmentsSettingsPanel,
  JobTitlesSettingsPanel,
  LegalEntitySettingsPanel,
} from './OnboardingCatalogSettings';
import { NumberSeriesSettings } from './NumberSeriesSettings';
import { OnboardingDocumentsSettingsPanel } from './OnboardingDocumentsSettingsPanel';
import {
  LeavePlansAdminPanel,
  ShiftsAdminPanel,
} from '@/features/time-attend/TimeAttendPage';
import { timeAttendCopy } from '@/shared/data';

const SETTINGS_SUB_TABS = [
  'onboarding',
  'documents',
  'legalEntity',
  'jobTitles',
  'departments',
  'numberSeries',
  'shifts',
  'leavePlans',
] as const;

export function OnboardingSettings() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const settingsCopy = copy.onboardingSettings;
  const { data, isLoading } = useOnboardingSettingsQuery(session);
  const [settings, setSettings] = useState<OnboardingSetting[]>([]);
  const [subTab, setSubTab] = useQueryTab(
    'settingsTab',
    [...SETTINGS_SUB_TABS],
    'onboarding',
  );

  useEffect(() => {
    if (data) setSettings(data);
  }, [data]);

  if (isLoading) {
    return <p className="text-sm text-surface-500">{settingsCopy.loading}</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-base font-semibold text-surface-900">
          {settingsCopy.title}
        </h3>
        <p className="text-sm text-surface-500">{settingsCopy.description}</p>
      </div>

      <Tabs
        variant="underline"
        activeId={subTab}
        onChange={setSubTab}
        items={[
          {
            id: 'onboarding',
            label: settingsCopy.subTabs.onboarding,
            content: (
              <div className="space-y-3 pt-2">
                <p className="text-sm text-surface-500">{settingsCopy.onboardingTabHint}</p>
                {settings.map((s) => (
                  <ToggleCard
                    key={s.id}
                    label={s.label}
                    description={s.description}
                    checked={s.enabled}
                    onChange={(next) =>
                      setSettings((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, enabled: next } : item,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            ),
          },
          {
            id: 'documents',
            label: settingsCopy.subTabs.documents,
            content: <OnboardingDocumentsSettingsPanel />,
          },
          {
            id: 'legalEntity',
            label: settingsCopy.subTabs.legalEntity,
            content: (
              <div className="pt-2">
                <LegalEntitySettingsPanel />
              </div>
            ),
          },
          {
            id: 'jobTitles',
            label: settingsCopy.subTabs.jobTitles,
            content: (
              <div className="pt-2">
                <JobTitlesSettingsPanel />
              </div>
            ),
          },
          {
            id: 'departments',
            label: settingsCopy.subTabs.departments,
            content: (
              <div className="pt-2">
                <DepartmentsSettingsPanel />
              </div>
            ),
          },
          {
            id: 'numberSeries',
            label: settingsCopy.subTabs.numberSeries,
            content: (
              <div className="pt-2">
                <NumberSeriesSettings />
              </div>
            ),
          },
          {
            id: 'shifts',
            label: 'Shifts',
            content: (
              <div className="space-y-3 pt-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-surface-900">
                    {timeAttendCopy.onboardingShiftsTitle}
                  </h4>
                  <p className="text-sm text-surface-500">
                    {timeAttendCopy.onboardingShiftsDesc}
                  </p>
                </div>
                <ShiftsAdminPanel compact />
              </div>
            ),
          },
          {
            id: 'leavePlans',
            label: 'Leave Plans',
            content: (
              <div className="space-y-3 pt-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-surface-900">
                    {timeAttendCopy.onboardingLeaveTitle}
                  </h4>
                  <p className="text-sm text-surface-500">
                    {timeAttendCopy.onboardingLeaveDesc}
                  </p>
                </div>
                <LeavePlansAdminPanel compact />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
