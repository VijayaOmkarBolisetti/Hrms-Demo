import { useState } from 'react';
import {
  Accordion,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  PageHeader,
  Select,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  clearOrgLogoUrl,
  hasOrgLogoForMode,
  setOrgLogoUrl,
  useSession,
  type OrgLogoMode,
  languageOptions,
  dateFormatOptions,
  financialYearStartOptions,
  currencyOptions,
  geofencingOptions,
  leaveYearCycleOptions,
  carryForwardOptions,
  attendanceAccordions,
  settingsDefaults,
} from '@/shared/data';
import { usePathTab } from '@/shared/hooks/useRoutedTab';
import { OrganizationLogo } from '@/components/navigation';

function LogoSlot({
  organizationId,
  name,
  code,
  mode,
  label,
  hint,
}: {
  organizationId: string;
  name: string;
  code: string;
  mode: OrgLogoMode;
  label: string;
  hint: string;
}) {
  const [, setTick] = useState(0);
  const hasLogo = hasOrgLogoForMode(organizationId, mode);

  return (
    <div className="rounded-xl border border-surface-200 bg-white p-4 dark:bg-surface-50">
      <p className="text-sm font-semibold text-surface-800">{label}</p>
      <p className="mt-1 text-xs text-surface-500">{hint}</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <div
          className={cnPreviewShell(mode)}
        >
          <OrganizationLogo
            organizationId={organizationId}
            name={name}
            code={code}
            previewMode={mode}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="cursor-pointer">
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    setOrgLogoUrl(organizationId, reader.result, mode);
                    setTick((n) => n + 1);
                  }
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            <span className="inline-flex h-9 items-center rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white">
              Upload
            </span>
          </label>
          {hasLogo && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                clearOrgLogoUrl(organizationId, mode);
                setTick((n) => n + 1);
              }}
            >
              Remove
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function cnPreviewShell(mode: OrgLogoMode) {
  return mode === 'dark'
    ? 'flex min-h-12 min-w-[140px] items-center rounded-lg bg-[#111827] px-3 py-2'
    : 'flex min-h-12 min-w-[140px] items-center rounded-lg bg-white px-3 py-2 ring-1 ring-surface-200';
}

export function SettingsPage() {
  const { session } = useSession();
  const org = session.organization;
  const [tab, setTab] = usePathTab({
    basePath: '/settings',
    validIds: ['general', 'organization', 'attendance', 'leave'],
    defaultId: 'general',
  });
  const [open, setOpen] = useState<string[]>(['work-week']);

  return (
    <PageLayout>
      <PageHeader
        title="Settings"
        subtitle="Configure organization-wide HRMS preferences"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Settings' }]}
        actions={<Button>Save changes</Button>}
      />

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'general',
            label: 'General',
            content: (
              <Card className="max-w-2xl">
                <CardHeader>
                  <CardTitle>General settings</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <Input label="Company display name" defaultValue={org.name} key={`name-${org.id}`} />
                  <Input
                    label="Support email"
                    defaultValue={org.supportEmail ?? `people@${org.website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}`}
                    key={`email-${org.id}`}
                  />
                  <Select
                    label="Default language"
                    options={languageOptions}
                    defaultValue={String(settingsDefaults.language)}
                  />
                  <Select
                    label="Date format"
                    options={dateFormatOptions}
                    defaultValue={String(settingsDefaults.dateFormat)}
                  />
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'organization',
            label: 'Organization',
            content: (
              <Card className="max-w-2xl">
                <CardHeader>
                  <CardTitle>Organization settings</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {session.isOrgAdmin && (
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-semibold text-surface-800">Company logos</p>
                        <p className="mt-1 text-xs text-surface-500">
                          Upload separate logos for light and dark mode. Shown in the top navbar.
                        </p>
                      </div>
                      <LogoSlot
                        organizationId={org.id}
                        name={org.name}
                        code={org.code}
                        mode="light"
                        label="Light theme logo"
                        hint="Used when the app is in light mode. PNG, JPG, or WebP."
                      />
                      <LogoSlot
                        organizationId={org.id}
                        name={org.name}
                        code={org.code}
                        mode="dark"
                        label="Dark theme logo"
                        hint="Used when the app is in dark mode. Prefer a light / white mark."
                      />
                    </div>
                  )}
                  <Input label="Legal name" defaultValue={org.legalName} key={`legal-${org.id}`} />
                  <Input label="CIN / Registration" defaultValue={`${org.code}-REG-2016`} key={`cin-${org.id}`} />
                  <Select
                    label="Financial year start"
                    options={financialYearStartOptions}
                    defaultValue={org.financialYear.toLowerCase().includes('april') ? 'april' : 'january'}
                  />
                  <Select
                    label="Primary currency"
                    options={currencyOptions}
                    defaultValue={String(settingsDefaults.currency)}
                  />
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'attendance',
            label: 'Attendance',
            content: (
              <div className="max-w-2xl space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Attendance settings</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-4">
                    <Input
                      label="Default shift start"
                      defaultValue={String(settingsDefaults.shiftStart)}
                    />
                    <Input
                      label="Default shift end"
                      defaultValue={String(settingsDefaults.shiftEnd)}
                    />
                    <Input
                      label="Grace period (minutes)"
                      defaultValue={String(settingsDefaults.graceMinutes)}
                      type="number"
                    />
                    <Select
                      label="Geofencing"
                      options={geofencingOptions}
                      defaultValue={String(settingsDefaults.geofencing)}
                    />
                  </CardContent>
                </Card>
                <Accordion
                  openIds={open}
                  onToggle={(id) =>
                    setOpen((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
                    )
                  }
                  items={attendanceAccordions}
                />
              </div>
            ),
          },
          {
            id: 'leave',
            label: 'Leave',
            content: (
              <Card className="max-w-2xl">
                <CardHeader>
                  <CardTitle>Leave settings</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <Input
                    label="Casual leave quota"
                    type="number"
                    defaultValue={Number(settingsDefaults.casualLeaveQuota)}
                  />
                  <Input
                    label="Sick leave quota"
                    type="number"
                    defaultValue={Number(settingsDefaults.sickLeaveQuota)}
                  />
                  <Input
                    label="Earned leave quota"
                    type="number"
                    defaultValue={Number(settingsDefaults.earnedLeaveQuota)}
                  />
                  <Input
                    label="WFH days / month"
                    type="number"
                    defaultValue={Number(settingsDefaults.wfhDaysMonth)}
                  />
                  <Input
                    label="WFH days / year"
                    type="number"
                    defaultValue={Number(settingsDefaults.wfhDaysYear)}
                  />
                  <Select
                    label="Leave year cycle"
                    options={leaveYearCycleOptions}
                    defaultValue={String(settingsDefaults.leaveYearCycle)}
                  />
                  <Select
                    label="Carry forward"
                    options={carryForwardOptions}
                    defaultValue={String(settingsDefaults.carryForward)}
                  />
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </PageLayout>
  );
}
