import type { Employee, SelectOption } from '@/shared/types';
import addEmployeeOptionsJson from '@/shared/mock/addEmployeeOptions.json';
import countryCodesJson from '@/shared/mock/countryCodes.json';
import { countries } from './organization';
import {
  saveCreatedEmployee,
  type EmployeeFinanceRecord,
} from './createdEmployees';
import { registerOnboardingTaskFromEmployee } from './onboardingTasksStore';
import {
  createSalaryStructureDraftFromPreset,
  formatSalaryPreviewAmount,
  formatSalaryStructuresCopy,
  getSalaryPreviewDefaults,
  getSalaryStructureComponent,
  getSalaryStructurePreset,
  isEsiEligibleForMonthlyWage,
  previewSalaryStructure,
  salaryStructurePresets,
} from './salaryStructures';

type NumberSeriesTemplate = SelectOption & {
  prefixPattern?: string;
  startNumber?: number;
};
export type NumberSeries = SelectOption & {
  prefix?: string;
  prefixPattern?: string;
  startNumber: number;
};

type SalaryComponentRule = {
  key: string;
  label: string;
  monthlyRatio: number | 'remainder';
};

type OnboardingDocument = {
  id: string;
  label: string;
  description: string;
  required: boolean;
};

type AddEmployeeOptionsData = {
  steps: { id: string; label: string }[];
  defaults: Record<string, string | number | boolean>;
  numberSeriesTemplates: NumberSeriesTemplate[];
  genderOptions: SelectOption[];
  timeTypeOptions: SelectOption[];
  workerTypeOptions: SelectOption[];
  businessUnitOptions: SelectOption[];
  probationOptions: SelectOption[];
  noticeOptions: SelectOption[];
  leavePlanOptions: SelectOption[];
  holidayListOptions: SelectOption[];
  weeklyOffOptions: SelectOption[];
  timeTrackingPolicyOptions: SelectOption[];
  penalizationPolicyOptions: SelectOption[];
  overtimePolicyOptions: SelectOption[];
  payGroupOptions: SelectOption[];
  salaryFreqOptions: SelectOption[];
  structureOptions: SelectOption[];
  compensationCopy: {
    salaryStructureLabel: string;
    earningsHeading: string;
    deductionsHeading: string;
    totalLabel: string;
    netPayLabel: string;
    regularSalary: string;
    bonus: string;
    totalSummary: string;
    esiEligibleLabel: string;
    esiWarningTitle: string;
    esiWarningBody: string;
    esiEligibleHint: string;
    esiDisabledWhenPf: string;
    pfDisabledWhenEsi: string;
    pfDisabledForEsiSalary: string;
    pfEligibleLabel: string;
    pfCalculationMethod: string;
    statutoryFormula: string;
    fixedAmount: string;
    fixedAmountHint: string;
    pfAmountLabel: string;
    pfFormulaLines: string[];
    defaultPfFixedAmount: number;
    bonusIncludedLabel: string;
    bonusAmountLabel: string;
    bonusAmountPlaceholder: string;
    bonusAmountHint: string;
    statutoryNotApplicableTitle: string;
    statutoryNotApplicableBody: string;
    esiMonthlyWageLimit: number;
  };
  taxRegimeOptions: SelectOption[];
  managerNoneOption: SelectOption;
  onboardingSettings: {
    inviteLogin: { label: string; info: string };
    enableOnboarding: { label: string; info: string; customiseLabel: string };
  };
  onboardingDocuments: OnboardingDocument[];
  salaryBreakup: {
    currencyLabel: string;
    pfRate: number;
    pfCap: number;
    components: SalaryComponentRule[];
  };
};

const data = addEmployeeOptionsJson as AddEmployeeOptionsData;
const NUMBER_SERIES_STORAGE_KEY = 'hrmss-number-series-by-org';

type StoredNumberSeries = {
  label: string;
  value: string;
  prefixPattern: string;
  startNumber: number;
};

function seedSeriesTemplates(): StoredNumberSeries[] {
  return data.numberSeriesTemplates.map((t) => ({
    label: t.label,
    value: t.value,
    prefixPattern: t.prefixPattern || '',
    startNumber: Number(t.startNumber) || 0,
  }));
}

function readOrgSeriesMap(): Record<string, StoredNumberSeries[]> {
  try {
    const raw = localStorage.getItem(NUMBER_SERIES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredNumberSeries[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOrgSeriesMap(map: Record<string, StoredNumberSeries[]>) {
  localStorage.setItem(NUMBER_SERIES_STORAGE_KEY, JSON.stringify(map));
}

export function getStoredNumberSeries(organizationId: string): StoredNumberSeries[] {
  const map = readOrgSeriesMap();
  if (map[organizationId]?.length) return map[organizationId];
  return seedSeriesTemplates();
}

export function saveNumberSeries(
  organizationId: string,
  series: StoredNumberSeries[],
): StoredNumberSeries[] {
  const map = readOrgSeriesMap();
  map[organizationId] = series;
  writeOrgSeriesMap(map);
  return series;
}

export function upsertNumberSeries(
  organizationId: string,
  item: StoredNumberSeries,
): StoredNumberSeries[] {
  const current = getStoredNumberSeries(organizationId);
  const idx = current.findIndex((s) => s.value === item.value);
  const next =
    idx === -1
      ? [...current.filter((s) => s.value !== 'manual'), item, ...current.filter((s) => s.value === 'manual')]
      : current.map((s) => (s.value === item.value ? item : s));
  return saveNumberSeries(organizationId, next);
}

export function removeNumberSeries(organizationId: string, value: string): StoredNumberSeries[] {
  if (value === 'manual' || value === 'full_time') {
    return getStoredNumberSeries(organizationId);
  }
  const next = getStoredNumberSeries(organizationId).filter((s) => s.value !== value);
  return saveNumberSeries(organizationId, next);
}

export const addEmployeeSteps = data.steps;
export const addEmployeeDefaults = data.defaults;
export const genderOptions = data.genderOptions;
export const timeTypeOptions = data.timeTypeOptions;
export const workerTypeOptions = data.workerTypeOptions;
export const businessUnitOptions = data.businessUnitOptions;
export const probationOptions = data.probationOptions;
export const noticeOptions = data.noticeOptions;
export const leavePlanOptions = data.leavePlanOptions;
export const holidayListOptions = data.holidayListOptions;
export const weeklyOffOptions = data.weeklyOffOptions;
export const timeTrackingPolicyOptions = data.timeTrackingPolicyOptions;
export const penalizationPolicyOptions = data.penalizationPolicyOptions;
export const overtimePolicyOptions = data.overtimePolicyOptions;
export const payGroupOptions = data.payGroupOptions;
export const salaryFreqOptions = data.salaryFreqOptions;

export function getStructureOptions(): SelectOption[] {
  return salaryStructurePresets.length > 0
    ? salaryStructurePresets.map((preset) => ({ label: preset.name, value: preset.id }))
    : data.structureOptions;
}

export const compensationCopy = data.compensationCopy;
export const taxRegimeOptions = data.taxRegimeOptions;
export const managerNoneOption = data.managerNoneOption;
export const onboardingSettings = data.onboardingSettings;
export const onboardingDocuments = data.onboardingDocuments;
export const countryCodeOptions = countryCodesJson as SelectOption[];
export const workCountryOptions = countries;

export type { OnboardingDocument };

export function getNumberSeriesForOrg(
  orgCode: string,
  organizationId?: string,
): NumberSeries[] {
  const code = (orgCode || 'EMP').toUpperCase();
  const templates = organizationId
    ? getStoredNumberSeries(organizationId)
    : seedSeriesTemplates();
  return templates.map((template) => ({
    label: template.label,
    value: template.value,
    prefixPattern: template.prefixPattern,
    prefix: (template.prefixPattern || '').replace('{code}', code),
    startNumber: Number(template.startNumber) || 0,
  }));
}

export function nextEmployeeNumber(
  prefix: string,
  startNumber?: number,
) {
  const sequence =
    typeof startNumber === 'number' && startNumber > 0
      ? startNumber
      : Number(data.defaults.employeeSequence) || 1013;
  return prefix ? `${prefix}-${sequence}` : '';
}

export function formatInr(value: number) {
  const currency = data.salaryBreakup.currencyLabel;
  return `${currency} ${value.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  })}`;
}

export function formatAmount(value: number) {
  return value.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
  });
}

export function toAnnualCtc(amount: number, frequency: string) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return frequency === 'month' ? amount * 12 : amount;
}

export function getEsiMonthlyWageLimit() {
  return (
    data.compensationCopy.esiMonthlyWageLimit ||
    getSalaryPreviewDefaults().copy.esiMonthlyWageLimit ||
    21000
  );
}

export function getCompensationEsiStatus(monthlyGross: number) {
  const limit = getEsiMonthlyWageLimit();
  const eligible = isEsiEligibleForMonthlyWage(monthlyGross, limit);
  return {
    eligible,
    limit,
    monthlyGross,
    warningTitle: data.compensationCopy.esiWarningTitle,
    warningBody: formatSalaryStructuresCopy(data.compensationCopy.esiWarningBody, {
      monthly: formatSalaryPreviewAmount(Math.round(monthlyGross)),
      limit: formatSalaryPreviewAmount(limit),
    }),
    eligibleHint: formatSalaryStructuresCopy(data.compensationCopy.esiEligibleHint, {
      monthly: formatSalaryPreviewAmount(Math.round(monthlyGross)),
      limit: formatSalaryPreviewAmount(limit),
    }),
  };
}

/** Legacy ratio-based breakup (fallback). Prefer `compensationSalaryBreakup`. */
export function salaryBreakup(annual: number) {
  const rules = data.salaryBreakup;
  const monthly = annual / 12;
  let assigned = 0;
  const rows = rules.components.map((component) => {
    let amount = 0;
    if (component.monthlyRatio === 'remainder') {
      amount = Math.max(0, monthly - assigned);
    } else {
      amount = monthly * component.monthlyRatio;
      assigned += amount;
    }
    return {
      key: component.key,
      label: component.label,
      monthly: amount,
      annual: amount * 12,
    };
  });

  const basic = rows.find((row) => row.key === 'basic')?.monthly ?? 0;
  const pfMonthly = Math.min(basic * rules.pfRate, rules.pfCap);

  return {
    currencyLabel: rules.currencyLabel,
    monthly,
    annual,
    rows,
    pfMonthly,
    pfAnnual: pfMonthly * 12,
    netMonthly: monthly - pfMonthly,
    netAnnual: (monthly - pfMonthly) * 12,
  };
}

export function isCompensationStatutoryApplicable(structurePresetId: string) {
  const preset = getSalaryStructurePreset(
    structurePresetId || salaryStructurePresets[0]?.id || 'general-pf-insurance',
  );
  // Interns (stipend) and Consultants do not use PF / ESI.
  return !preset.stipendOnly && !preset.consultantFlatDeduction;
}

export function getCompensationStructureFlags(structurePresetId: string) {
  const preset = getSalaryStructurePreset(
    structurePresetId || salaryStructurePresets[0]?.id || 'general-pf-insurance',
  );
  const statutoryApplicable = !preset.stipendOnly && !preset.consultantFlatDeduction;
  return {
    statutoryApplicable,
    structureAllowsPf: statutoryApplicable && preset.pfEnabled,
    structureAllowsEsi: statutoryApplicable && preset.esiEnabled,
    structureName: preset.name,
  };
}

export function resolveCompensationStatutory({
  structurePresetId,
  annualCtc,
  pfEligible,
}: {
  structurePresetId: string;
  annualCtc: number;
  pfEligible: boolean;
  esiEligible?: boolean;
}) {
  const flags = getCompensationStructureFlags(structurePresetId);
  const approxMonthly = Math.round(Math.max(0, annualCtc) / 12);
  const wageAllowsEsi = isEsiEligibleForMonthlyWage(approxMonthly);
  // ESI only when the structure allows it AND monthly wage is within the ESI band.
  const salaryAllowsEsi = flags.structureAllowsEsi && wageAllowsEsi;

  // Structure flags win. Wage band only chooses between PF and ESI when both are allowed.
  let effectiveEsi = false;
  let effectivePf = false;

  if (!flags.statutoryApplicable) {
    effectiveEsi = false;
    effectivePf = false;
  } else if (flags.structureAllowsPf && flags.structureAllowsEsi) {
    effectiveEsi = wageAllowsEsi;
    effectivePf = !wageAllowsEsi;
  } else if (flags.structureAllowsEsi) {
    // e.g. "without PF with Insurance" — never apply PF
    effectiveEsi = wageAllowsEsi;
    effectivePf = false;
  } else if (flags.structureAllowsPf) {
    // PF-capable structure; user may uncheck PF
    effectivePf = pfEligible;
    effectiveEsi = false;
  }

  return {
    ...flags,
    wageAllowsEsi,
    salaryAllowsEsi,
    effectivePf,
    effectiveEsi,
  };
}

export type CompensationPfCalculationMode = 'formula' | 'fixed';

export function compensationSalaryBreakup({
  annualCtc,
  structurePresetId,
  pfEligible,
  esiEligible,
  pfCalculationMode = 'formula',
  pfFixedAmount,
}: {
  annualCtc: number;
  structurePresetId: string;
  pfEligible: boolean;
  esiEligible: boolean;
  pfCalculationMode?: CompensationPfCalculationMode;
  pfFixedAmount?: number;
}) {
  const presetId = structurePresetId || salaryStructurePresets[0]?.id || 'general-pf-insurance';
  const {
    statutoryApplicable,
    structureAllowsPf,
    effectivePf,
    effectiveEsi,
  } = resolveCompensationStatutory({
    structurePresetId: presetId,
    annualCtc,
    pfEligible,
    esiEligible,
  });

  const draft = createSalaryStructureDraftFromPreset(presetId);
  draft.pfEnabled = effectivePf;
  draft.esiEnabled = effectiveEsi;
  // Compensation preview focuses on earnings + statutory contributions (no flat TDS estimate).
  draft.tdsEnabled = false;

  const fixedMonthly = Math.max(
    0,
    Math.round(
      Number.isFinite(pfFixedAmount)
        ? Number(pfFixedAmount)
        : data.compensationCopy.defaultPfFixedAmount,
    ),
  );
  const useFixedPf = effectivePf && pfCalculationMode === 'fixed';

  // Keep PF / ESI component rows in sync with structure + wage-band eligibility.
  draft.components = draft.components.filter(
    (row) => row.componentId !== 'pf-employee' && row.componentId !== 'esi-employee',
  );
  const pfDef = getSalaryStructureComponent('pf-employee');
  const esiDef = getSalaryStructureComponent('esi-employee');
  if (effectivePf && structureAllowsPf && pfDef) {
    // Formulas are annual; fixed mode stores monthly × 12.
    const formula = useFixedPf ? String(fixedMonthly * 12) : pfDef.defaultFormula;
    draft.components.push({ componentId: pfDef.id, formula });
  }
  if (effectiveEsi && esiDef) {
    draft.components.push({ componentId: esiDef.id, formula: esiDef.defaultFormula });
  }

  const preview = previewSalaryStructure(draft, annualCtc);
  if (!preview) {
    const fallback = salaryBreakup(annualCtc);
    const pfMonthly = effectivePf
      ? useFixedPf
        ? fixedMonthly
        : fallback.pfMonthly
      : 0;
    return {
      ...fallback,
      earnings: fallback.rows,
      deductions: effectivePf
        ? [
            {
              key: 'pf-employee',
              label: 'PF Employee',
              monthly: pfMonthly,
              annual: pfMonthly * 12,
            },
          ]
        : [],
      pfMonthly,
      pfAnnual: pfMonthly * 12,
      netMonthly: fallback.monthly - pfMonthly,
      netAnnual: (fallback.monthly - pfMonthly) * 12,
      esiStatus: getCompensationEsiStatus(fallback.monthly),
      structureName: draft.name,
      statutoryApplicable,
    };
  }

  const deductionLines = [
    ...preview.contributions.map((row) => ({
      key: row.componentId,
      label: row.name,
      monthly: row.monthly,
      annual: row.annual,
    })),
    ...preview.taxDeductions.map((row) => ({
      key: row.componentId,
      label: row.name,
      monthly: row.monthly,
      annual: row.annual,
    })),
  ].filter((row) => {
    if (row.key === 'pf-employee') return effectivePf;
    if (row.key === 'esi-employee') return effectiveEsi;
    return true;
  });

  const deductionsAnnual = deductionLines.reduce((sum, row) => sum + row.annual, 0);
  const netAnnual = Math.max(0, preview.grossAnnual - deductionsAnnual);
  const netMonthly = Math.round(netAnnual / 12);

  return {
    currencyLabel: data.salaryBreakup.currencyLabel,
    monthly: preview.grossMonthly,
    annual: preview.grossAnnual,
    rows: preview.earnings.map((row) => ({
      key: row.componentId,
      label: row.name,
      monthly: row.monthly,
      annual: row.annual,
    })),
    earnings: preview.earnings.map((row) => ({
      key: row.componentId,
      label: row.name,
      monthly: row.monthly,
      annual: row.annual,
    })),
    deductions: deductionLines,
    pfMonthly: deductionLines.find((row) => row.key === 'pf-employee')?.monthly ?? 0,
    pfAnnual: deductionLines.find((row) => row.key === 'pf-employee')?.annual ?? 0,
    netMonthly,
    netAnnual,
    esiStatus: getCompensationEsiStatus(preview.grossMonthly),
    structureName: draft.name,
    statutoryApplicable,
  };
}

export function getAddEmployeeDefaultString(key: string, fallback = '') {
  const value = data.defaults[key];
  return typeof value === 'string' ? value : fallback;
}

export type CreateEmployeeFromOnboardingInput = {
  organizationId: string;
  organizationName: string;
  organizationCode: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  displayName?: string;
  gender: string;
  dateOfBirth: string;
  nationality: string;
  employeeNumber: string;
  workEmail: string;
  phone: string;
  country: string;
  joiningDate: string;
  designation: string;
  department: string;
  employmentType: Employee['employmentType'];
  branchId: string;
  branchName: string;
  shiftId: string;
  shiftName: string;
  location: string;
  reportingManager: string;
  reportingManagerId?: string;
  payrollEnabled: boolean;
  payGroup: string;
  annualSalary: number;
  salaryFreq: string;
  bonusIncluded: boolean;
  bonusAmount: number;
  pfEligible: boolean;
  esiEligible: boolean;
  pfCalculationMode: 'formula' | 'fixed';
  pfFixedAmount: number;
  structurePresetId: string;
  taxRegime: string;
};

function monthLabel(date: Date) {
  return date.toISOString().slice(0, 10).slice(0, 7);
}

function buildFinanceFromCompensation(
  employeeId: string,
  input: CreateEmployeeFromOnboardingInput,
): EmployeeFinanceRecord {
  const annualCtc = toAnnualCtc(input.annualSalary, input.salaryFreq);
  const bonusAnnual = input.bonusIncluded
    ? Math.min(Math.max(0, input.bonusAmount), Math.max(0, annualCtc))
    : 0;
  const regularAnnual = Math.max(0, annualCtc - bonusAnnual);
  const effectiveDate = input.joiningDate || new Date().toISOString().slice(0, 10);

  if (!input.payrollEnabled || annualCtc <= 0) {
    return {
      salaryRevisions: [],
      monthlySalary: [],
      bonuses: [],
      deductions: [],
      compensation: {
        payrollEnabled: false,
        annualCtc: 0,
        structurePresetId: input.structurePresetId,
        structureName: getSalaryStructurePreset(input.structurePresetId).name,
        pfEligible: false,
        esiEligible: false,
        pfCalculationMode: input.pfCalculationMode,
        pfFixedAmount: input.pfFixedAmount,
        pfMonthly: 0,
        taxRegime: input.taxRegime,
        payGroup: input.payGroup,
        bonusIncluded: false,
        bonusAnnual: 0,
      },
    };
  }

  const breakup = compensationSalaryBreakup({
    annualCtc: regularAnnual > 0 ? regularAnnual : annualCtc,
    structurePresetId: input.structurePresetId,
    pfEligible: input.pfEligible,
    esiEligible: input.esiEligible,
    pfCalculationMode: input.pfCalculationMode,
    pfFixedAmount: input.pfFixedAmount,
  });

  const monthlyGross = Math.round(annualCtc / 12);
  const accountHolder =
    input.displayName?.trim() ||
    [input.firstName, input.middleName, input.lastName].filter(Boolean).join(' ');

  return {
    bank: {
      accountHolder,
      accountNumber: '',
      bankName: '',
      ifsc: '',
      branch: input.location || '',
      accountType: 'Salary Account',
      pfNumber: '',
      uan: '',
    },
    salaryRevisions: [
      {
        id: `${employeeId}-rev-1`,
        effectiveDate,
        ctc: annualCtc,
        currency: 'INR',
      },
    ],
    monthlySalary: [
      {
        id: `${employeeId}-ms-1`,
        month: monthLabel(new Date(effectiveDate)),
        amount: monthlyGross,
        currency: 'INR',
        status: 'Scheduled',
      },
    ],
    bonuses:
      bonusAnnual > 0
        ? [
            {
              id: `${employeeId}-bon-1`,
              title: 'Offer Bonus',
              amount: bonusAnnual,
              currency: 'INR',
              date: effectiveDate,
            },
          ]
        : [],
    deductions: breakup.deductions.map((row, index) => ({
      id: `${employeeId}-ded-${index + 1}`,
      title: row.label,
      amount: row.monthly,
      currency: 'INR',
      type: row.key.includes('pf') || row.key.includes('esi') ? 'Statutory' : 'Deduction',
      status: 'Active' as const,
      startDate: effectiveDate,
    })),
    compensation: {
      payrollEnabled: true,
      annualCtc,
      structurePresetId: input.structurePresetId,
      structureName: breakup.structureName || getSalaryStructurePreset(input.structurePresetId).name,
      pfEligible: breakup.pfMonthly > 0,
      esiEligible: breakup.deductions.some((row) => row.key === 'esi-employee'),
      pfCalculationMode: input.pfCalculationMode,
      pfFixedAmount: input.pfFixedAmount || compensationCopy.defaultPfFixedAmount,
      pfMonthly: breakup.pfMonthly,
      taxRegime: input.taxRegime,
      payGroup: input.payGroup,
      bonusIncluded: input.bonusIncluded && bonusAnnual > 0,
      bonusAnnual,
    },
  };
}

export function createEmployeeFromOnboarding(input: CreateEmployeeFromOnboardingInput) {
  const id = `emp-created-${Date.now()}`;
  const employmentType: Employee['employmentType'] =
    input.employmentType === 'Part-time' ||
    input.employmentType === 'Contract' ||
    input.employmentType === 'Intern'
      ? input.employmentType
      : 'Full-time';

  const employee: Employee = {
    id,
    employeeId:
      input.employeeNumber || `${input.organizationCode}-${Date.now().toString().slice(-4)}`,
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    email: input.workEmail.trim(),
    workEmail: input.workEmail.trim(),
    phone: input.phone.trim(),
    organizationId: input.organizationId,
    organizationName: input.organizationName,
    branchId: input.branchId,
    branch: input.branchName,
    shiftId: input.shiftId,
    shiftName: input.shiftName,
    country: input.country,
    department: input.department || '—',
    designation: input.designation || '—',
    team: input.department || '—',
    location: input.location || input.branchName,
    status: 'Active',
    joiningDate: input.joiningDate || new Date().toISOString().slice(0, 10),
    reportingManager: input.reportingManager || '—',
    reportingManagerId: input.reportingManagerId,
    employmentType,
    gender: input.gender || '—',
    dateOfBirth: input.dateOfBirth || '',
    nationality: input.nationality || '',
  };

  const finance = buildFinanceFromCompensation(id, input);
  saveCreatedEmployee(employee, finance);
  registerOnboardingTaskFromEmployee(employee, {
    owner: input.reportingManager || 'HR',
  });
  return { employee, finance };
}
