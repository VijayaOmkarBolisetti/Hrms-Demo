import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Button, Checkbox, DatePicker, Input, Select } from '@/components/ui';
import type { SelectOption } from '@/shared/types';
import {
  compensationCopy,
  compensationSalaryBreakup,
  countryCodeOptions,
  formatInr,
  genderOptions,
  getAddEmployeeCustomiseCopy,
  getCompensationStructureFlags,
  getOnboardingDocumentCatalog,
  getSelectedOnboardingDocumentIds,
  resolveCompensationStatutory,
  noticeOptions,
  onboardingSettings,
  overtimePolicyOptions,
  payGroupOptions,
  penalizationPolicyOptions,
  probationOptions,
  salaryFreqOptions,
  getStructureOptions,
  taxRegimeOptions,
  timeTrackingPolicyOptions,
  timeTypeOptions,
  toAnnualCtc,
  upsertOnboardingJobTitle,
  useSession,
  weeklyOffOptions,
  workerTypeOptions,
  businessUnitOptions,
  type CompensationPfCalculationMode,
  type NumberSeries,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';
import { OnboardingCustomiseDrawer } from './OnboardingCustomiseDrawer';
import { SalaryBreakupPanel } from './SalaryBreakupPanel';

const ADD_JOB_TITLE_VALUE = '__add_job_title__';

function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex" title={text}>
      <InfoOutlinedIcon className="!text-[15px] text-surface-400 transition group-hover:text-brand-600" />
      <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-56 -translate-x-1/2 rounded-lg border border-surface-200 bg-white px-2.5 py-2 text-left text-[11px] font-normal leading-snug text-surface-600 shadow-(--shadow-elevated) group-hover:block">
        {text}
      </span>
    </span>
  );
}

function FieldSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="font-display text-base font-semibold text-surface-900">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export type BasicStepProps = {
  countries: SelectOption[];
  numberSeries: NumberSeries[];
  country: string;
  setCountry: (v: string) => void;
  firstName: string;
  setFirstName: (v: string) => void;
  middleName: string;
  setMiddleName: (v: string) => void;
  lastName: string;
  setLastName: (v: string) => void;
  displayName: string;
  setDisplayName: (v: string) => void;
  gender: string;
  setGender: (v: string) => void;
  dob: string;
  setDob: (v: string) => void;
  nationality: string;
  setNationality: (v: string) => void;
  series: string;
  setSeries: (v: string) => void;
  employeeNumber: string;
  setEmployeeNumber: (v: string) => void;
  workEmail: string;
  setWorkEmail: (v: string) => void;
  countryCode: string;
  setCountryCode: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  fieldErrors?: Partial<Record<string, string>>;
};

export function BasicDetailsStep(p: BasicStepProps) {
  const err = p.fieldErrors || {};
  return (
    <div className="space-y-8">
      <FieldSection title="Employee details">
        <div className="sm:col-span-2">
          <Select
            label="Work Country"
            options={p.countries}
            value={p.country}
            onChange={(e) => p.setCountry(e.target.value)}
          />
        </div>
        <Input
          label="First Name"
          required
          placeholder="First Name"
          value={p.firstName}
          onChange={(e) => p.setFirstName(e.target.value)}
          error={err.firstName}
        />
        <Input
          label="Middle Name"
          placeholder="Middle Name"
          value={p.middleName}
          onChange={(e) => p.setMiddleName(e.target.value)}
        />
        <Input
          label="Last Name"
          required
          placeholder="Last Name"
          value={p.lastName}
          onChange={(e) => p.setLastName(e.target.value)}
          error={err.lastName}
        />
        <Input
          label="Display Name"
          required
          placeholder="Display Name"
          value={p.displayName}
          onChange={(e) => p.setDisplayName(e.target.value)}
          error={err.displayName}
        />
        <Select
          label="Gender"
          options={genderOptions}
          value={p.gender}
          onChange={(e) => p.setGender(e.target.value)}
        />
        <DatePicker
          label="Date of Birth"
          required
          value={p.dob}
          onChange={(e) => p.setDob(e.target.value)}
          error={err.dob}
        />
        <Input
          label="Nationality"
          placeholder="Nationality"
          value={p.nationality}
          onChange={(e) => p.setNationality(e.target.value)}
        />
        <Select
          label="Number Series"
          options={p.numberSeries}
          value={p.series}
          onChange={(e) => p.setSeries(e.target.value)}
        />
        <Input
          label="Employee Number"
          required
          value={p.employeeNumber}
          onChange={(e) => p.setEmployeeNumber(e.target.value)}
          disabled={p.series !== 'manual'}
          error={err.employeeNumber}
        />
      </FieldSection>

      <FieldSection title="Contact Details">
        <div className="sm:col-span-2">
          <Input
            label="Work Email"
            required
            type="email"
            placeholder="name@company.com"
            value={p.workEmail}
            onChange={(e) => p.setWorkEmail(e.target.value)}
            error={err.workEmail}
          />
        </div>
        <Select
          label="Country Code"
          options={countryCodeOptions}
          value={p.countryCode}
          onChange={(e) => p.setCountryCode(e.target.value)}
        />
        <Input
          label="Mobile Number"
          placeholder="Mobile Number"
          value={p.phone}
          onChange={(e) => p.setPhone(e.target.value)}
        />
      </FieldSection>
    </div>
  );
}

export type JobStepProps = {
  organizationId: string;
  joiningDate: string;
  setJoiningDate: (v: string) => void;
  jobTitle: string;
  setJobTitle: (v: string) => void;
  jobTitleOptions: SelectOption[];
  onJobTitlesChanged: () => void;
  showSecondaryJobTitle: boolean;
  setShowSecondaryJobTitle: (v: boolean) => void;
  secondaryJobTitle: string;
  setSecondaryJobTitle: (v: string) => void;
  timeType: string;
  setTimeType: (v: string) => void;
  branchId: string;
  setBranchId: (v: string) => void;
  branchOptions: SelectOption[];
  branchLocked: boolean;
  businessUnit: string;
  setBusinessUnit: (v: string) => void;
  departmentId: string;
  setDepartmentId: (v: string) => void;
  departmentOptions: SelectOption[];
  location: string;
  setLocation: (v: string) => void;
  workerType: string;
  setWorkerType: (v: string) => void;
  managerId: string;
  setManagerId: (v: string) => void;
  managerOptions: SelectOption[];
  probation: string;
  setProbation: (v: string) => void;
  notice: string;
  setNotice: (v: string) => void;
  fieldErrors?: Partial<Record<string, string>>;
};

export function JobDetailsStep(p: JobStepProps) {
  const err = p.fieldErrors || {};
  const jobTitleSelectOptions = useMemo(
    () => [
      ...p.jobTitleOptions,
      { label: '+ Add job title', value: ADD_JOB_TITLE_VALUE },
    ],
    [p.jobTitleOptions],
  );

  const handleJobTitleChange = (value: string) => {
    if (value !== ADD_JOB_TITLE_VALUE) {
      p.setJobTitle(value);
      return;
    }
    const label = window.prompt('Enter new job title');
    if (!label?.trim()) return;
    const id = `jt-${Date.now()}`;
    upsertOnboardingJobTitle(p.organizationId, { id, label: label.trim() });
    p.onJobTitlesChanged();
    p.setJobTitle(id);
  };

  return (
    <div className="space-y-8">
      <FieldSection title="Job information">
        <DatePicker
          label="Joining Date"
          required
          value={p.joiningDate}
          onChange={(e) => p.setJoiningDate(e.target.value)}
          error={err.joiningDate}
        />
        <div className="space-y-2">
          <Select
            label="Job Title"
            required
            placeholder="Select job title"
            options={jobTitleSelectOptions}
            value={p.jobTitle}
            onChange={(e) => handleJobTitleChange(e.target.value)}
            error={err.jobTitle}
          />
          {!p.showSecondaryJobTitle ? (
            <button
              type="button"
              onClick={() => p.setShowSecondaryJobTitle(true)}
              className="text-sm font-semibold text-brand-700 hover:underline"
            >
              + Secondary job title
            </button>
          ) : null}
        </div>
        {p.showSecondaryJobTitle ? (
          <div className="space-y-2">
            <Input
              label="Secondary Job Title"
              placeholder="Secondary job title (optional)"
              value={p.secondaryJobTitle}
              onChange={(e) => p.setSecondaryJobTitle(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                p.setShowSecondaryJobTitle(false);
                p.setSecondaryJobTitle('');
              }}
              className="text-xs font-medium text-surface-500 hover:text-surface-700 hover:underline"
            >
              Remove secondary job title
            </button>
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}
        <Select
          label="Time Type"
          required
          options={timeTypeOptions}
          value={p.timeType}
          onChange={(e) => p.setTimeType(e.target.value)}
          error={err.timeType}
        />
      </FieldSection>

      <FieldSection title="Organisational details">
        <Select
          label="Branch Name"
          required
          placeholder="Select branch…"
          options={p.branchOptions}
          value={p.branchId}
          onChange={(e) => p.setBranchId(e.target.value)}
          disabled={p.branchLocked}
          error={err.branchId}
        />
        <Select
          label="Business Unit"
          required
          placeholder="Select business unit"
          options={businessUnitOptions}
          value={p.businessUnit}
          onChange={(e) => p.setBusinessUnit(e.target.value)}
          error={err.businessUnit}
        />
        <Select
          label="Department"
          required
          placeholder="Select department"
          options={p.departmentOptions}
          value={p.departmentId}
          onChange={(e) => p.setDepartmentId(e.target.value)}
          error={err.departmentId}
        />
        <Input
          label="Location"
          required
          placeholder="Office Address"
          value={p.location}
          onChange={(e) => p.setLocation(e.target.value)}
          error={err.location}
        />
        <Select
          label="Worker Type"
          required
          placeholder="Select worker type"
          options={workerTypeOptions}
          value={p.workerType}
          onChange={(e) => p.setWorkerType(e.target.value)}
          error={err.workerType}
        />
        <Select
          label="Reporting Manager"
          required
          placeholder="Select reporting manager"
          options={p.managerOptions}
          value={p.managerId}
          onChange={(e) => p.setManagerId(e.target.value)}
          error={err.managerId}
        />
      </FieldSection>

      <FieldSection title="Employment terms">
        <Select
          label="Probation Policy"
          required
          options={probationOptions}
          value={p.probation}
          onChange={(e) => p.setProbation(e.target.value)}
          error={err.probation}
        />
        <Select
          label="Notice Period"
          required
          options={noticeOptions}
          value={p.notice}
          onChange={(e) => p.setNotice(e.target.value)}
          error={err.notice}
        />
        <p className="text-xs text-surface-500 sm:col-span-2">
          Duration: {p.probation} Months probation · {p.notice} Months notice
        </p>
      </FieldSection>
    </div>
  );
}

export type WorkStepProps = {
  inviteLogin: boolean;
  setInviteLogin: (v: boolean) => void;
  enableOnboarding: boolean;
  setEnableOnboarding: (v: boolean) => void;
  onboardingDocIds: string[];
  setOnboardingDocIds: (ids: string[]) => void;
  leavePlan: string;
  setLeavePlan: (v: string) => void;
  leavePlanOptions: SelectOption[];
  holidayList: string;
  setHolidayList: (v: string) => void;
  holidayListOptions: SelectOption[];
  attendanceOn: boolean;
  setAttendanceOn: (v: boolean) => void;
  /** Branch from Job Details — used for leave/onboarding context only. */
  branchId: string;
  shiftId: string;
  setShiftId: (v: string) => void;
  shiftOptions: SelectOption[];
  weeklyOff: string;
  setWeeklyOff: (v: string) => void;
  attendanceNumber: string;
  setAttendanceNumber: (v: string) => void;
  timeTrackingPolicy: string;
  setTimeTrackingPolicy: (v: string) => void;
  penalizationPolicy: string;
  setPenalizationPolicy: (v: string) => void;
  overtimePolicy: string;
  setOvertimePolicy: (v: string) => void;
  fieldErrors?: Partial<Record<string, string>>;
};

export function WorkDetailsStep(p: WorkStepProps) {
  const { session } = useSession();
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const invite = onboardingSettings.inviteLogin;
  const onboarding = onboardingSettings.enableOnboarding;
  const customiseCopy = getAddEmployeeCustomiseCopy();
  const err = p.fieldErrors || {};
  const documentsCatalog = useMemo(
    () => getOnboardingDocumentCatalog(session.organization.id, p.branchId || null),
    [session.organization.id, p.branchId],
  );
  const defaultRequiredIds = useMemo(
    () => getSelectedOnboardingDocumentIds(session.organization.id, p.branchId || null),
    [session.organization.id, p.branchId],
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-surface-900">
          Onboarding Settings
        </h3>

        <div className="flex flex-wrap items-center gap-2 text-sm text-surface-700">
          <Checkbox
            label={invite.label}
            checked={p.inviteLogin}
            onCheckedChange={p.setInviteLogin}
            align="center"
          />
          <InfoTip text={invite.info} />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-surface-700">
          <Checkbox
            label={onboarding.label}
            checked={p.enableOnboarding}
            onCheckedChange={p.setEnableOnboarding}
            align="center"
          />
          <InfoTip text={onboarding.info} />
          <button
            type="button"
            disabled={!p.enableOnboarding}
            onClick={() => setCustomiseOpen(true)}
            className={cn(
              'text-sm font-semibold text-brand-700 hover:underline',
              !p.enableOnboarding && 'cursor-not-allowed opacity-40 hover:no-underline',
            )}
          >
            {onboarding.customiseLabel}
          </button>
          {p.onboardingDocIds.length > 0 && (
            <span className="text-xs text-surface-500">
              {customiseCopy.documentsSelected.replace(
                '{count}',
                String(p.onboardingDocIds.length),
              )}
            </span>
          )}
        </div>
      </section>

      <OnboardingCustomiseDrawer
        open={customiseOpen}
        onClose={() => setCustomiseOpen(false)}
        documents={documentsCatalog}
        defaultRequiredIds={defaultRequiredIds}
        selectedIds={p.onboardingDocIds}
        onSubmit={p.setOnboardingDocIds}
        copy={customiseCopy}
      />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-semibold text-surface-900">
            Attendance Settings
          </h3>
          <label className="inline-flex items-center gap-2 text-sm font-medium text-surface-700">
            <span>Attendance tracking</span>
            <button
              type="button"
              role="switch"
              aria-checked={p.attendanceOn}
              onClick={() => p.setAttendanceOn(!p.attendanceOn)}
              className={cn(
                'relative h-6 w-11 rounded-full transition',
                p.attendanceOn ? 'bg-brand-500' : 'bg-surface-300',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition',
                  p.attendanceOn && 'translate-x-5',
                )}
              />
            </button>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Shift"
            required
            placeholder="Select employee shift…"
            options={p.shiftOptions}
            value={p.shiftId}
            onChange={(e) => p.setShiftId(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.shiftId}
          />
          <Select
            label="Weekly Off"
            required
            options={weeklyOffOptions}
            value={p.weeklyOff}
            onChange={(e) => p.setWeeklyOff(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.weeklyOff}
          />
          <Input
            label="Attendance Number"
            required
            placeholder="Attendance Number"
            value={p.attendanceNumber}
            onChange={(e) => p.setAttendanceNumber(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.attendanceNumber}
          />
          <Select
            label="Time Tracking Policy"
            required
            options={timeTrackingPolicyOptions}
            value={p.timeTrackingPolicy}
            onChange={(e) => p.setTimeTrackingPolicy(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.timeTrackingPolicy}
          />
          <Select
            label="Penalization Policy"
            required
            options={penalizationPolicyOptions}
            value={p.penalizationPolicy}
            onChange={(e) => p.setPenalizationPolicy(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.penalizationPolicy}
          />
          <Select
            label="Overtime"
            required
            options={overtimePolicyOptions}
            value={p.overtimePolicy}
            onChange={(e) => p.setOvertimePolicy(e.target.value)}
            disabled={!p.attendanceOn}
            error={err.overtimePolicy}
          />
        </div>
      </section>

      <FieldSection title="Leave Settings">
        <Select
          label="Leave Plan"
          required
          options={p.leavePlanOptions}
          value={p.leavePlan}
          onChange={(e) => p.setLeavePlan(e.target.value)}
          error={err.leavePlan}
          helper={
            p.branchId
              ? 'Org-wide and branch-specific plans for the branch selected in Job Details'
              : 'Select a branch in Job Details to see branch-specific plans'
          }
        />
        <Select
          label="Holiday List"
          required
          options={p.holidayListOptions}
          value={p.holidayList}
          onChange={(e) => p.setHolidayList(e.target.value)}
          error={err.holidayList}
          helper={
            p.branchId
              ? 'Company holidays plus the selected branch holiday list'
              : 'Select a branch in Job Details to assign a branch holiday list'
          }
        />
      </FieldSection>
    </div>
  );
}

export type CompensationStepProps = {
  payrollEnabled: boolean;
  setPayrollEnabled: (v: boolean) => void;
  payGroup: string;
  setPayGroup: (v: string) => void;
  annualSalary: string;
  setAnnualSalary: (v: string) => void;
  salaryFreq: string;
  setSalaryFreq: (v: string) => void;
  bonusIncluded: boolean;
  setBonusIncluded: (v: boolean) => void;
  bonusAmount: string;
  setBonusAmount: (v: string) => void;
  pfEligible: boolean;
  setPfEligible: (v: boolean) => void;
  esiEligible: boolean;
  setEsiEligible: (v: boolean) => void;
  pfCalculationMode: CompensationPfCalculationMode;
  setPfCalculationMode: (v: CompensationPfCalculationMode) => void;
  pfFixedAmount: string;
  setPfFixedAmount: (v: string) => void;
  structureType: string;
  setStructureType: (v: string) => void;
  taxRegime: string;
  setTaxRegime: (v: string) => void;
  detailedBreakup: boolean;
  setDetailedBreakup: (v: boolean) => void;
  joiningDate: string;
};

export function CompensationStep(p: CompensationStepProps) {
  const annual = toAnnualCtc(Number(p.annualSalary) || 0, p.salaryFreq);
  const copy = compensationCopy;
  const bonusAnnualRaw = p.bonusIncluded ? Number(p.bonusAmount.replace(/,/g, '')) || 0 : 0;
  const bonusAnnual = Math.min(Math.max(0, bonusAnnualRaw), Math.max(0, annual));
  const regularAnnual = Math.max(0, annual - bonusAnnual);

  const preview = useMemo(
    () =>
      compensationSalaryBreakup({
        annualCtc: regularAnnual > 0 ? regularAnnual : annual,
        structurePresetId: p.structureType,
        pfEligible: p.pfEligible,
        esiEligible: p.esiEligible,
        pfCalculationMode: p.pfCalculationMode,
        pfFixedAmount: Number(p.pfFixedAmount) || copy.defaultPfFixedAmount,
      }),
    [
      annual,
      regularAnnual,
      p.structureType,
      p.pfEligible,
      p.esiEligible,
      p.pfCalculationMode,
      p.pfFixedAmount,
      copy.defaultPfFixedAmount,
    ],
  );

  const esiStatus = preview.esiStatus;
  const ctcForRules = regularAnnual > 0 ? regularAnnual : annual;
  const statutory = resolveCompensationStatutory({
    structurePresetId: p.structureType,
    annualCtc: ctcForRules || 0,
    pfEligible: p.pfEligible,
    esiEligible: p.esiEligible,
  });
  const {
    statutoryApplicable,
    structureAllowsPf,
    structureAllowsEsi,
    wageAllowsEsi,
    salaryAllowsEsi,
    effectivePf,
    effectiveEsi,
  } = statutory;

  // Structure first (no-PF presets never enable PF). Wage band only when structure allows both.
  const pfDisabled =
    !p.payrollEnabled ||
    !structureAllowsPf ||
    (structureAllowsPf && structureAllowsEsi && wageAllowsEsi);
  const esiDisabled = !p.payrollEnabled || !structureAllowsEsi || !wageAllowsEsi;

  useEffect(() => {
    if (!p.payrollEnabled || annual <= 0) return;
    // Sync checkboxes to structure + wage rules (never force PF onto a without-PF structure).
    if (p.pfEligible !== effectivePf) p.setPfEligible(effectivePf);
    if (p.esiEligible !== effectiveEsi) p.setEsiEligible(effectiveEsi);
  }, [
    annual,
    effectivePf,
    effectiveEsi,
    p.payrollEnabled,
    p.esiEligible,
    p.pfEligible,
    p.setEsiEligible,
    p.setPfEligible,
  ]);

  return (
    <div className="space-y-6">
      <label className="inline-flex items-center gap-2 text-sm font-medium text-surface-800">
        <button
          type="button"
          role="switch"
          aria-checked={p.payrollEnabled}
          onClick={() => p.setPayrollEnabled(!p.payrollEnabled)}
          className={cn(
            'relative h-6 w-11 rounded-full transition',
            p.payrollEnabled ? 'bg-brand-500' : 'bg-surface-300',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition',
              p.payrollEnabled && 'translate-x-5',
            )}
          />
        </button>
        Enable payroll for this employee
      </label>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Select
            label="Pay Group"
            options={payGroupOptions}
            value={p.payGroup}
            onChange={(e) => p.setPayGroup(e.target.value)}
            disabled={!p.payrollEnabled}
          />
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <Input
              label="Annual Salary"
              type="number"
              placeholder="Enter amount"
              value={p.annualSalary}
              onChange={(e) => p.setAnnualSalary(e.target.value)}
              disabled={!p.payrollEnabled}
            />
            <Select
              label="Frequency"
              options={salaryFreqOptions}
              value={p.salaryFreq}
              onChange={(e) => p.setSalaryFreq(e.target.value)}
              disabled={!p.payrollEnabled}
            />
          </div>

          <div className="space-y-2 rounded-xl border border-surface-100 p-4">
            <p className="text-sm font-semibold text-surface-800">Bonus Details</p>
            <Checkbox
              label={copy.bonusIncludedLabel.replace('{amount}', formatInr(annual))}
              checked={p.bonusIncluded}
              onCheckedChange={(checked) => {
                p.setBonusIncluded(checked);
                if (!checked) p.setBonusAmount('');
              }}
              disabled={!p.payrollEnabled}
            />
            {p.bonusIncluded ? (
              <div className="pt-1">
                <Input
                  label={copy.bonusAmountLabel}
                  type="number"
                  min={0}
                  max={annual || undefined}
                  placeholder={copy.bonusAmountPlaceholder}
                  helper={copy.bonusAmountHint}
                  value={p.bonusAmount}
                  onChange={(e) => p.setBonusAmount(e.target.value)}
                  disabled={!p.payrollEnabled}
                />
              </div>
            ) : null}
            <Button variant="outline" size="sm" disabled={!p.payrollEnabled}>
              + Add Bonus
            </Button>
          </div>

          <div className="space-y-2 rounded-xl border border-surface-100 p-4">
            <p className="text-sm font-semibold text-surface-800">Perks Details</p>
            <p className="text-xs text-surface-500">Add an existing perk to this offer</p>
            <Button variant="outline" size="sm" disabled={!p.payrollEnabled}>
              + Add Perks
            </Button>
          </div>

          <div className="space-y-3 rounded-xl border border-surface-100 p-4">
            <p className="text-sm font-semibold text-surface-800">Payroll settings</p>
            <div className="space-y-1">
              <Checkbox
                label={copy.pfEligibleLabel}
                checked={p.pfEligible}
                onCheckedChange={(checked) => {
                  if (pfDisabled) return;
                  p.setPfEligible(checked);
                  if (checked) p.setEsiEligible(false);
                }}
                disabled={pfDisabled}
              />
              {p.payrollEnabled && structureAllowsPf && structureAllowsEsi && wageAllowsEsi ? (
                <p className="pl-6 text-xs text-surface-500">
                  {copy.pfDisabledForEsiSalary.replace(
                    '{limit}',
                    Number(copy.esiMonthlyWageLimit).toLocaleString('en-IN'),
                  )}
                </p>
              ) : null}
              {p.payrollEnabled && p.pfEligible && structureAllowsPf ? (
                <div className="mt-3 space-y-2 pl-6">
                  <p className="text-xs font-semibold text-surface-800">
                    {copy.pfCalculationMethod}
                  </p>
                  <label
                    className={cn(
                      'flex cursor-pointer gap-3 rounded-xl border px-3 py-2.5 transition',
                      p.pfCalculationMode === 'formula'
                        ? 'border-brand-200 bg-brand-50/40'
                        : 'border-surface-200 bg-white',
                    )}
                  >
                    <input
                      type="radio"
                      name="compensation-pf-mode"
                      className="mt-1 accent-[var(--brand-600)]"
                      checked={p.pfCalculationMode === 'formula'}
                      onChange={() => p.setPfCalculationMode('formula')}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-surface-900">
                        {copy.statutoryFormula}
                      </span>
                      <span className="mt-1.5 block space-y-0.5">
                        {copy.pfFormulaLines.map((line) => (
                          <span
                            key={line}
                            className="block font-mono text-[11px] leading-relaxed text-surface-600"
                          >
                            {line}
                          </span>
                        ))}
                      </span>
                    </span>
                  </label>
                  <label
                    className={cn(
                      'flex cursor-pointer gap-3 rounded-xl border px-3 py-2.5 transition',
                      p.pfCalculationMode === 'fixed'
                        ? 'border-brand-200 bg-brand-50/40'
                        : 'border-surface-200 bg-white',
                    )}
                  >
                    <input
                      type="radio"
                      name="compensation-pf-mode"
                      className="mt-1 accent-[var(--brand-600)]"
                      checked={p.pfCalculationMode === 'fixed'}
                      onChange={() => {
                        p.setPfCalculationMode('fixed');
                        if (!p.pfFixedAmount) {
                          p.setPfFixedAmount(String(copy.defaultPfFixedAmount));
                        }
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-surface-900">
                        {copy.fixedAmount}
                      </span>
                      <span className="mt-1 block text-xs text-surface-500">
                        {copy.fixedAmountHint}
                      </span>
                      {p.pfCalculationMode === 'fixed' ? (
                        <div className="mt-2">
                          <Input
                            label={copy.pfAmountLabel}
                            type="number"
                            min={1}
                            value={p.pfFixedAmount}
                            onChange={(e) => p.setPfFixedAmount(e.target.value)}
                          />
                        </div>
                      ) : null}
                    </span>
                  </label>
                </div>
              ) : null}
            </div>
            <div className="space-y-2">
              <Checkbox
                label={copy.esiEligibleLabel}
                checked={p.esiEligible}
                onCheckedChange={(checked) => {
                  if (esiDisabled) return;
                  p.setEsiEligible(checked);
                  if (checked) p.setPfEligible(false);
                }}
                disabled={esiDisabled}
              />
              {p.payrollEnabled && !statutoryApplicable ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <p className="font-semibold">{copy.statutoryNotApplicableTitle}</p>
                  <p className="mt-0.5 leading-relaxed">
                    {copy.statutoryNotApplicableBody.replace(
                      '{structure}',
                      preview.structureName || p.structureType,
                    )}
                  </p>
                </div>
              ) : null}
              {annual > 0 && statutoryApplicable && structureAllowsEsi && !wageAllowsEsi ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <p className="font-semibold">{esiStatus.warningTitle}</p>
                  <p className="mt-0.5 leading-relaxed">{esiStatus.warningBody}</p>
                </div>
              ) : null}
              {annual > 0 && statutoryApplicable && salaryAllowsEsi ? (
                <p className="text-xs text-emerald-700">{esiStatus.eligibleHint}</p>
              ) : null}
            </div>
            <Select
              label={copy.salaryStructureLabel}
              options={getStructureOptions()}
              value={p.structureType}
              onChange={(e) => {
                const nextId = e.target.value;
                p.setStructureType(nextId);
                const next = resolveCompensationStatutory({
                  structurePresetId: nextId,
                  annualCtc: ctcForRules || 1,
                  pfEligible: getCompensationStructureFlags(nextId).structureAllowsPf,
                  esiEligible: getCompensationStructureFlags(nextId).structureAllowsEsi,
                });
                p.setPfEligible(next.effectivePf);
                p.setEsiEligible(next.effectiveEsi);
              }}
              disabled={!p.payrollEnabled}
            />
            <Select
              label="Tax Regime to Consider"
              options={taxRegimeOptions}
              value={p.taxRegime}
              onChange={(e) => p.setTaxRegime(e.target.value)}
              disabled={!p.payrollEnabled}
            />
          </div>
        </div>

        <SalaryBreakupPanel
          annual={annual}
          joiningDate={p.joiningDate}
          structurePresetId={p.structureType}
          pfEligible={p.pfEligible}
          esiEligible={p.esiEligible}
          pfCalculationMode={p.pfCalculationMode}
          pfFixedAmount={Number(p.pfFixedAmount) || copy.defaultPfFixedAmount}
          bonusIncluded={p.bonusIncluded}
          bonusAnnual={bonusAnnual}
          detailed={p.detailedBreakup}
          onDetailedChange={p.setDetailedBreakup}
        />
      </div>
    </div>
  );
}
