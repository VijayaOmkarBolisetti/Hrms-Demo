import { useEffect, useMemo, useState } from 'react';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Drawer,
  Input,
  Select,
  Textarea,
  ToggleCard,
} from '@/components/ui';
import { OrganizationLogo } from '@/components/navigation';
import {
  formatAmount,
  getFinanceOverview,
  getPayslipBankAccount,
  getPayslipsForEmployee,
  getAddressVisibilityLabel,
  getHraPeriodLabel,
  getLogoAlignmentLabel,
  getPayslipTemplateLabel,
  otherSettingsAddressVisibilityOptions,
  otherSettingsBodyToggleOptions,
  otherSettingsComponentRoundingOptions,
  otherSettingsCopy,
  otherSettingsDisplayValues,
  otherSettingsFullAndFinalDefaults,
  otherSettingsFullAndFinalToggleOptions,
  otherSettingsHraPeriodOptions,
  otherSettingsLogoAlignmentOptions,
  otherSettingsMiscDefaults,
  otherSettingsMiscDrawerRoundingOptions,
  otherSettingsNetPayableBasisOptions,
  otherSettingsPayRegisterFields,
  otherSettingsPayslipDefaults,
  otherSettingsPayslipFieldLabels,
  otherSettingsSeparatePaymentOptions,
  otherSettingsTemplateOptions,
  payGroupsCopy,
  useSession,
  type FullAndFinalSettings,
  type MiscSettings,
  type PayslipSettings,
  bankAccountPrefix,
} from '@/shared/data';
import { cn, formatDate, fullName } from '@/shared/utils/cn';

const copy = otherSettingsCopy;
const common = payGroupsCopy.common;
const sections = copy.sections;
const labels = copy.labels;

type OtherSubTab = 'payslip' | 'full-and-final' | 'miscellaneous';

type OtherPanel =
  | 'payslip-settings'
  | 'payslip-preview'
  | 'full-and-final'
  | 'miscellaneous'
  | null;

function SettingsDrawerFooter({
  onClose,
  onSave,
  saveLabel,
}: {
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
}) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onClose}>
        {common.cancel}
      </Button>
      <Button onClick={onSave ?? onClose}>{saveLabel ?? copy.save}</Button>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-surface-400">{label}</p>
      <p className="mt-0.5 text-sm text-surface-800">{value}</p>
    </div>
  );
}

function ToggleRow({ text, checked = true }: { text: string; checked?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm text-surface-700">
      <CheckCircleOutlineIcon
        className={cn('!text-[16px]', checked ? 'text-rose-500' : 'text-surface-300')}
      />
      {text}
    </div>
  );
}

function SectionBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h4 className="mb-3 text-sm font-semibold text-surface-900">{title}</h4>
      {children}
    </section>
  );
}

function UpdateSettingsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
    >
      <EditOutlinedIcon className="!text-[16px]" />
      {copy.updateSettings}
    </button>
  );
}

function PayslipPreviewCard({ onPreview }: { onPreview: () => void }) {
  return (
    <Card className="h-fit">
      <CardContent className="space-y-3 pt-5">
        <div className="flex items-center gap-2">
          <AutoAwesomeOutlinedIcon className="!text-[18px] text-brand-600" />
          <h4 className="text-sm font-semibold text-surface-900">{copy.previewTitle}</h4>
        </div>
        <p className="text-sm text-surface-600">{copy.previewDescription}</p>
        <Button variant="outline" size="sm" onClick={onPreview}>
          <VisibilityOutlinedIcon className="!text-[16px]" />
          {copy.previewButton}
        </Button>
      </CardContent>
    </Card>
  );
}

function PayslipPreviewDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session } = useSession();
  const employee = session.user;
  const org = session.organization;
  const finance = useMemo(() => getFinanceOverview(employee), [employee]);
  const slips = useMemo(() => getPayslipsForEmployee(employee), [employee]);
  const slip = slips[0];
  const bankAccount = getPayslipBankAccount(employee, bankAccountPrefix);
  const orgAddress = [org.headquarters, org.country].filter(Boolean).join(', ');

  if (!slip) return null;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.previewTitle}
      width="max-w-3xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          {common.close}
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-[820px] bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-200 pb-4">
          <div>
            <h2 className="text-lg font-bold tracking-wide text-surface-900 uppercase">
              Payslip {slip.monthLabel} {slip.year}
            </h2>
            <p className="mt-2 text-xs font-semibold uppercase text-surface-700">{org.legalName}</p>
            <p className="mt-0.5 max-w-sm text-xs text-surface-500">{orgAddress}</p>
          </div>
          <OrganizationLogo
            organizationId={org.id}
            name={org.name}
            code={org.code}
            className="h-10 max-w-[160px]"
          />
        </div>
        <div className="mt-5 grid gap-3 border-b border-surface-200 pb-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-surface-400">Name</p>
            <p className="font-semibold uppercase text-surface-800">
              {fullName(employee.firstName, employee.lastName)}
            </p>
          </div>
          <div>
            <p className="text-surface-400">Employee Number</p>
            <p className="font-semibold text-surface-800">{employee.employeeId}</p>
          </div>
          <div>
            <p className="text-surface-400">Date Joined</p>
            <p className="font-semibold text-surface-800">{formatDate(employee.joiningDate)}</p>
          </div>
          <div>
            <p className="text-surface-400">Designation</p>
            <p className="font-semibold text-surface-800">{employee.designation}</p>
          </div>
          <div>
            <p className="text-surface-400">Bank Account</p>
            <p className="font-semibold text-surface-800">{bankAccount}</p>
          </div>
          <div>
            <p className="text-surface-400">UAN</p>
            <p className="font-semibold text-surface-800">{finance.statutory.pf.uan}</p>
          </div>
          <div>
            <p className="text-surface-400">PAN Number</p>
            <p className="font-semibold text-surface-800">{finance.identity.pan.number}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-3">
          <div>
            <p className="mb-2 font-bold uppercase text-surface-700">Earnings</p>
            <ul className="space-y-1.5">
              {slip.earnings.map((row) => (
                <li key={row.label} className="flex justify-between gap-3">
                  <span className="text-surface-600">{row.label}</span>
                  <span className="tabular-nums">{formatAmount(row.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 font-bold uppercase text-surface-700">Contributions</p>
            <ul className="space-y-1.5">
              {slip.contributions.map((row) => (
                <li key={row.label} className="flex justify-between gap-3">
                  <span className="text-surface-600">{row.label}</span>
                  <span className="tabular-nums">{formatAmount(row.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 font-bold uppercase text-surface-700">Deductions</p>
            <ul className="space-y-1.5">
              {slip.deductions.map((row) => (
                <li key={row.label} className="flex justify-between gap-3">
                  <span className="text-surface-600">{row.label}</span>
                  <span className="tabular-nums">{formatAmount(row.amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-4 border-t border-surface-200 pt-3 text-sm font-semibold">
          <div className="flex justify-between">
            <span>Net Salary Payable</span>
            <span className="tabular-nums">{formatAmount(slip.netPay)}</span>
          </div>
        </div>
        <div className="mt-4 space-y-2 rounded-lg bg-surface-50 p-3 text-xs text-surface-600">
          <p>{otherSettingsPayslipDefaults.defaultFooterText}</p>
          <p className="italic">{otherSettingsPayslipDefaults.additionalFooterText}</p>
        </div>
      </div>
    </Drawer>
  );
}

function PayslipSettingsDrawer({
  open,
  onClose,
  settings,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  settings: PayslipSettings;
  onChange: (next: PayslipSettings) => void;
}) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  const patch = (patchValue: Partial<PayslipSettings>) =>
    setDraft((prev) => ({ ...prev, ...patchValue }));

  const toggleBody = (id: string, checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      bodyToggles: { ...prev.bodyToggles, [id]: checked },
    }));

  const handleSave = () => {
    onChange(draft);
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.payslipDrawerTitle}
      width="max-w-xl"
      footer={
        <SettingsDrawerFooter
          onClose={onClose}
          onSave={handleSave}
          saveLabel={copy.saveAndClose}
        />
      }
    >
      <div className="space-y-6">
        <ToggleCard
          label={labels.passwordSettings}
          description={draft.passwordProtection ? labels.passwordEnabled : labels.passwordDisabled}
          checked={draft.passwordProtection}
          onChange={(checked) => patch({ passwordProtection: checked })}
        />
        <Select
          label={labels.payslipTemplate}
          value={draft.template}
          onChange={(e) => patch({ template: e.target.value })}
          options={otherSettingsTemplateOptions}
        />
        <Select
          label={labels.logoAlignment}
          value={draft.logoAlignment}
          onChange={(e) => patch({ logoAlignment: e.target.value })}
          options={otherSettingsLogoAlignmentOptions}
        />
        <Select
          label={labels.addressVisibility}
          value={draft.addressVisibility}
          onChange={(e) => patch({ addressVisibility: e.target.value })}
          options={otherSettingsAddressVisibilityOptions}
        />
        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{sections.generalPayslip}</p>
          <div className="space-y-2">
            {otherSettingsBodyToggleOptions.map((opt) => (
              <label key={opt.id} className="flex items-start gap-2 text-sm">
                <Checkbox
                  checked={draft.bodyToggles[opt.id as keyof typeof draft.bodyToggles]}
                  onCheckedChange={(checked) => toggleBody(opt.id, checked)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
        <ToggleCard
          label={labels.defaultFooterText}
          checked={draft.defaultFooterEnabled}
          onChange={(checked) => patch({ defaultFooterEnabled: checked })}
        />
        {draft.defaultFooterEnabled ? (
          <Textarea
            value={draft.defaultFooterText}
            onChange={(e) => patch({ defaultFooterText: e.target.value })}
            rows={2}
          />
        ) : null}
        <ToggleCard
          label={labels.additionalFooterText}
          checked={draft.additionalFooterEnabled}
          onChange={(checked) => patch({ additionalFooterEnabled: checked })}
        />
        {draft.additionalFooterEnabled ? (
          <Textarea
            value={draft.additionalFooterText}
            onChange={(e) => patch({ additionalFooterText: e.target.value })}
            rows={2}
          />
        ) : null}
      </div>
    </Drawer>
  );
}

function FullAndFinalDrawer({
  open,
  onClose,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  settings: FullAndFinalSettings;
}) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  const toggle = (id: string, checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      toggles: { ...prev.toggles, [id]: checked },
    }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.fullAndFinalDrawerTitle}
      width="max-w-xl"
      footer={<SettingsDrawerFooter onClose={onClose} saveLabel={copy.saveAndClose} />}
    >
      <div className="space-y-4">
        {otherSettingsFullAndFinalToggleOptions.map((opt) => (
          <label key={opt.id} className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={draft.toggles[opt.id as keyof typeof draft.toggles]}
              onCheckedChange={(checked) => toggle(opt.id, checked)}
            />
            {opt.label}
          </label>
        ))}
        <Input
          label="Settlement due within (days)"
          value={draft.settlementDueDays}
          onChange={(e) => setDraft((prev) => ({ ...prev, settlementDueDays: e.target.value }))}
        />
        <ToggleCard
          label="Recover notice period shortfall in settlement"
          checked={draft.noticePeriodRecovery}
          onChange={(checked) => setDraft((prev) => ({ ...prev, noticePeriodRecovery: checked }))}
        />
      </div>
    </Drawer>
  );
}

function MiscellaneousDrawer({
  open,
  onClose,
  settings,
}: {
  open: boolean;
  onClose: () => void;
  settings: MiscSettings;
}) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  const togglePayment = (id: string, checked: boolean) =>
    setDraft((prev) => ({
      ...prev,
      separatePayments: { ...prev.separatePayments, [id]: checked },
    }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.miscDrawerTitle}
      width="max-w-xl"
      footer={<SettingsDrawerFooter onClose={onClose} />}
    >
      <div className="space-y-6">
        <div>
          <div className="mb-2 flex items-center gap-1">
            <p className="text-sm font-semibold text-surface-900">{sections.separatePayments}</p>
            <InfoOutlinedIcon className="!text-[16px] text-surface-400" />
          </div>
          <div className="flex flex-wrap gap-4">
            {otherSettingsSeparatePaymentOptions.map((opt) => (
              <label key={opt.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={draft.separatePayments[opt.id as keyof typeof draft.separatePayments]}
                  onCheckedChange={(checked) => togglePayment(opt.id, checked)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{sections.componentRounding}</p>
          <div className="space-y-2">
            {otherSettingsMiscDrawerRoundingOptions.map((opt) => (
              <label key={opt.value} className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  name="component-rounding"
                  checked={draft.componentRounding === opt.value}
                  onChange={() => setDraft((prev) => ({ ...prev, componentRounding: opt.value }))}
                  className="mt-1"
                />
                {opt.label}
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm">
            <Checkbox
              checked={draft.roundNetPay}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, roundNetPay: checked }))}
            />
            <span>
              {labels.roundNetPay}
              <span className="mt-1 block text-xs text-surface-500">{copy.hints.roundNetPay}</span>
            </span>
          </label>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold text-surface-900">{sections.pageRestriction}</p>
          <p className="mb-2 text-xs text-surface-500">{copy.hints.pageRestriction}</p>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={draft.hideMyPayPage}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, hideMyPayPage: checked }))}
            />
            {labels.hideMyPay}
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{sections.netPayable}</p>
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <Checkbox
              checked={draft.restrictNetPayable.enabled}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({
                  ...prev,
                  restrictNetPayable: { ...prev.restrictNetPayable, enabled: checked },
                }))
              }
            />
            {labels.restrictNetPayable}
            <Input
              className="w-16"
              value={draft.restrictNetPayable.percent}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  restrictNetPayable: { ...prev.restrictNetPayable, percent: e.target.value },
                }))
              }
            />
            % of the employee&apos;s
            <Select
              className="min-w-[120px]"
              value={draft.restrictNetPayable.basis}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  restrictNetPayable: { ...prev.restrictNetPayable, basis: e.target.value },
                }))
              }
              options={otherSettingsNetPayableBasisOptions}
            />
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{sections.hraDeclarations}</p>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={draft.hraDefaultRent}
              onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, hraDefaultRent: checked }))}
            />
            <span>
              {labels.hraDefaultRent}
              <span className="mt-1 block text-xs text-surface-500">{copy.hints.hraDefaultRent}</span>
            </span>
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-surface-900">{sections.hraExemption}</p>
          <div className="flex flex-wrap gap-4">
            {otherSettingsHraPeriodOptions.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="hra-period"
                  checked={draft.hraPeriod === opt.value}
                  onChange={() => setDraft((prev) => ({ ...prev, hraPeriod: opt.value }))}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}

function PayslipSettingsPanel({
  settings,
  onEdit,
  onPreview,
}: {
  settings: PayslipSettings;
  onEdit: () => void;
  onPreview: () => void;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <Card>
        <CardContent className="space-y-6 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-surface-900">{copy.payslipTitle}</h4>
            <UpdateSettingsButton onClick={onEdit} />
          </div>
          <SectionBlock title={sections.general}>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailField
                label={labels.passwordSettings}
                value={settings.passwordProtection ? labels.passwordEnabled : labels.passwordDisabled}
              />
              <DetailField
                label={labels.payslipTemplate}
                value={getPayslipTemplateLabel(settings.template)}
              />
            </div>
          </SectionBlock>
          <SectionBlock title={sections.header}>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailField
                label={labels.logoAlignment}
                value={getLogoAlignmentLabel(settings.logoAlignment)}
              />
              <DetailField
                label={labels.addressVisibility}
                value={getAddressVisibilityLabel(settings.addressVisibility)}
              />
            </div>
          </SectionBlock>
          <SectionBlock title={sections.body}>
            <p className="mb-2 text-xs font-semibold uppercase text-surface-400">
              {sections.generalPayslip}
            </p>
            <div className="space-y-2">
              {otherSettingsBodyToggleOptions.map((opt) => (
                <ToggleRow
                  key={opt.id}
                  text={opt.label}
                  checked={settings.bodyToggles[opt.id as keyof typeof settings.bodyToggles]}
                />
              ))}
            </div>
            <p className="mb-2 mt-4 text-xs font-semibold uppercase text-surface-400">
              {sections.payslipFields}
            </p>
            <div className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {otherSettingsPayslipFieldLabels.map((field, index) => (
                <p key={field} className="text-sm text-surface-700">
                  {index + 1}. {field}
                </p>
              ))}
            </div>
          </SectionBlock>
          <SectionBlock title={sections.footer}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <DetailField
                  label={labels.defaultFooterText}
                  value={settings.defaultFooterEnabled ? copy.enabled : copy.disabled}
                />
                {settings.defaultFooterEnabled ? (
                  <p className="mt-2 rounded-lg bg-surface-50 px-3 py-2 text-sm text-surface-700">
                    {settings.defaultFooterText}
                  </p>
                ) : null}
              </div>
              <div>
                <DetailField
                  label={labels.additionalFooterText}
                  value={settings.additionalFooterEnabled ? copy.enabled : copy.disabled}
                />
                {settings.additionalFooterEnabled ? (
                  <p className="mt-2 rounded-lg bg-surface-50 px-3 py-2 text-sm italic text-surface-700">
                    {settings.additionalFooterText}
                  </p>
                ) : null}
              </div>
            </div>
          </SectionBlock>
        </CardContent>
      </Card>
      <PayslipPreviewCard onPreview={onPreview} />
    </div>
  );
}

function FullAndFinalPanel({
  settings,
  onEdit,
}: {
  settings: FullAndFinalSettings;
  onEdit: () => void;
}) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm font-semibold text-surface-900">{copy.fullAndFinalTitle}</h4>
          <UpdateSettingsButton onClick={onEdit} />
        </div>
        <div className="space-y-2">
          {otherSettingsFullAndFinalToggleOptions.map((opt) => (
            <ToggleRow
              key={opt.id}
              text={opt.label}
              checked={settings.toggles[opt.id as keyof typeof settings.toggles]}
            />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <DetailField label="Settlement due within" value={`${settings.settlementDueDays} days`} />
          <DetailField
            label="Notice period recovery"
            value={settings.noticePeriodRecovery ? copy.yes : copy.no}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function MiscellaneousPanel({
  settings,
  onEdit,
}: {
  settings: MiscSettings;
  onEdit: () => void;
}) {
  const roundingLabel =
    otherSettingsComponentRoundingOptions.find((o) => o.value === settings.componentRounding)
      ?.label ?? settings.componentRounding;

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-6 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-surface-900">{copy.miscTitle}</h4>
            <UpdateSettingsButton onClick={onEdit} />
          </div>
          <SectionBlock title={sections.separatePayments}>
            <div className="flex flex-wrap gap-4">
              {otherSettingsSeparatePaymentOptions.map((opt) => (
                <ToggleRow
                  key={opt.id}
                  text={opt.label}
                  checked={settings.separatePayments[opt.id as keyof typeof settings.separatePayments]}
                />
              ))}
            </div>
          </SectionBlock>
          <SectionBlock title={sections.rounding}>
            <ToggleRow text={roundingLabel} checked />
            {settings.roundNetPay ? (
              <p className="mt-2 text-xs text-surface-500">{copy.hints.roundNetPay}</p>
            ) : null}
          </SectionBlock>
          <SectionBlock title={sections.accessRestriction}>
            <ToggleRow
              text="'My Pay' Page is hidden for employees."
              checked={settings.hideMyPayPage}
            />
          </SectionBlock>
          <SectionBlock title={sections.netPayable}>
            <ToggleRow
              text="Restrict net pay of the employee."
              checked={settings.restrictNetPayable.enabled}
            />
          </SectionBlock>
          <SectionBlock title={sections.hra}>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailField
                label={labels.defaultRentHra}
                value={otherSettingsDisplayValues.defaultHraRent}
              />
              <DetailField
                label={labels.hraPeriod}
                value={getHraPeriodLabel(settings.hraPeriod)}
              />
            </div>
          </SectionBlock>
          <SectionBlock title={sections.additionalSettings}>
            <div className="grid gap-4 sm:grid-cols-2">
              <DetailField
                label={labels.considerFutureBonuses}
                value={settings.considerFutureBonusesForTax ? copy.yes : copy.no}
              />
              <DetailField
                label={labels.deductTaxOnBonus}
                value={settings.deductCompleteTaxOnBonus ? copy.yes : copy.no}
              />
              <DetailField
                label={labels.managerHoldSalary}
                value={settings.reportingManagerHoldSalary ? copy.yes : copy.no}
              />
              <DetailField
                label={labels.employeeAuthorizeChanges}
                value={settings.allowEmployeesAuthorizeFinancialChanges ? copy.yes : copy.no}
              />
            </div>
          </SectionBlock>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-5">
          <h4 className="mb-4 text-sm font-semibold text-surface-900">{sections.payRegisterFields}</h4>
          <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
            {otherSettingsPayRegisterFields.map((field) => (
              <p key={field} className="flex items-start gap-2 text-sm text-surface-700">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-surface-400" />
                {field}
              </p>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function OtherSettingsTab() {
  const [subTab, setSubTab] = useState<OtherSubTab>('payslip');
  const [panel, setPanel] = useState<OtherPanel>(null);
  const [payslipSettings, setPayslipSettings] = useState(otherSettingsPayslipDefaults);
  const [fullAndFinalSettings] = useState(otherSettingsFullAndFinalDefaults);
  const [miscSettings] = useState(otherSettingsMiscDefaults);

  const subTabs: { id: OtherSubTab; label: string }[] = [
    { id: 'payslip', label: copy.payslipTab },
    { id: 'full-and-final', label: copy.fullAndFinalTab },
    { id: 'miscellaneous', label: copy.miscTab },
  ];

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          <InfoOutlinedIcon className="!text-[18px] shrink-0 text-sky-500" />
          <span>
            {copy.infoBannerPrefix}{' '}
            <button type="button" className="font-semibold underline hover:text-sky-900">
              {copy.infoBannerLink}
            </button>
          </span>
        </div>

        <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-surface-200 bg-surface-50 p-1">
          {subTabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-all sm:px-4',
                subTab === id
                  ? 'bg-white shadow-sm text-surface-900'
                  : 'text-surface-500 hover:text-surface-700',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'payslip' && (
          <PayslipSettingsPanel
            settings={payslipSettings}
            onEdit={() => setPanel('payslip-settings')}
            onPreview={() => setPanel('payslip-preview')}
          />
        )}
        {subTab === 'full-and-final' && (
          <FullAndFinalPanel
            settings={fullAndFinalSettings}
            onEdit={() => setPanel('full-and-final')}
          />
        )}
        {subTab === 'miscellaneous' && (
          <MiscellaneousPanel settings={miscSettings} onEdit={() => setPanel('miscellaneous')} />
        )}
      </div>

      <PayslipSettingsDrawer
        open={panel === 'payslip-settings'}
        onClose={() => setPanel(null)}
        settings={payslipSettings}
        onChange={setPayslipSettings}
      />
      <PayslipPreviewDrawer open={panel === 'payslip-preview'} onClose={() => setPanel(null)} />
      <FullAndFinalDrawer
        open={panel === 'full-and-final'}
        onClose={() => setPanel(null)}
        settings={fullAndFinalSettings}
      />
      <MiscellaneousDrawer
        open={panel === 'miscellaneous'}
        onClose={() => setPanel(null)}
        settings={miscSettings}
      />
    </>
  );
}
