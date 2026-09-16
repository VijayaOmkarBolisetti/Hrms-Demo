import type { SelectOption } from '@/shared/types';
import payGroupsSettingsJson from '@/shared/mock/payGroupsSettings.json';

type TabOption = { id: string; label: string };

export type PayGroupsSettingsData = {
  common: {
    enabled: string;
    disabled: string;
    yes: string;
    cancel: string;
    update: string;
    close: string;
    gotIt: string;
    edit: string;
    override: string;
    overrideOn: string;
    overrideBadge: string;
    defaultBadge: string;
    configured: string;
    notConfigured: string;
    saveConfiguration: string;
    backToPayGroups: string;
    legalEntity: string;
    payrollProvider: string;
    payFrequency: string;
    currency: string;
  };
  list: {
    title: string;
    subtitle: string;
    addButton: string;
    emptyTitle: string;
    upgradeTitle: string;
    upgradeSubtitle: string;
    upgradeButton: string;
    configureTitle: string;
    columns: {
      name: string;
      country: string;
      employees: string;
      payCycle: string;
      lastPayrollRun: string;
      actions: string;
    };
  };
  addModal: {
    title: string;
    description: string;
    nameLabel: string;
    legalEntityLabel: string;
    countryLabel: string;
    payCycleLabel: string;
    branchFilterLabel: string;
    allBranchesLabel: string;
    selectAllAvailable: string;
    createButton: string;
    noEmployees: string;
    alreadyInGroup: string;
    selectedCount: string;
    countryOptions: SelectOption[];
    payCycleOptions: SelectOption[];
  };
  placeholderTabs: {
    leaveEncashment: string;
    noticePeriodBuyout: string;
    approvalWorkflow: string;
    salaryComponents: string;
    otherSettings: string;
  };
  summary: {
    payScheduleTitle: string;
    contributionsTitle: string;
    salaryStructuresTitle: string;
    taxesTitle: string;
    filingTitle: string;
    runningSince: string;
    payScheduleEndDate: string;
    payDaysInMonth: string;
    weeklyOffsPaid: string;
    holidaysPaid: string;
    annualRemuneration: string;
    monthlyRemuneration: string;
    dailyRemuneration: string;
    hourlyRemuneration: string;
    pieceRemuneration: string;
    pfLabel: string;
    esiLabel: string;
    rangeBasedStructure: string;
    customStructure: string;
    itDeclarations: string;
    taxRegimeChanges: string;
    professionalTax: string;
    filingDetailsSuffix: string;
    filingLabels: Record<string, string>;
    taxesDeductionsTitle?: string;
    incomeTaxTab?: string;
    professionalTaxTab?: string;
    itDeclarationsTitle?: string;
    monthlyDeclarationWindow?: string;
    fyyCutOffDate?: string;
    itDueWindowValue?: string;
    itFyCutoffValue?: string;
    forEmployeesJoiningAfter?: string;
    itJoiningRule?: string;
    itRequiresApprovalBefore?: string;
    itRequiresApprovalAfter?: string;
    itReminderEmails?: string;
    itProofSubmissionTitle?: string;
    itProofSubmissionRule?: string;
    taxRegimeTitle?: string;
    employeesAllowedChangeRegime?: string;
    taxRegimeCutoffDate?: string;
    taxRegimeAllowedValue?: string;
    taxRegimeCutoffValue?: string;
    taxRegimeDueRule?: string;
    ptEnabledTitle?: string;
    ptMaxLimit?: string;
    ptFilingNote?: string;
    itContextMenu?: string[];
  };
  paySchedule: {
    updateButton: string;
    drawerTitle: string;
    settingsSectionTitle: string;
    changeEndDate: string;
    payrollRunTill: string;
    runningPayrollSince: string;
    payScheduleEndDate: string;
    payableDaysTitle: string;
    lopWarning: string;
    explainHow: string;
    payDaysLabel: string;
    weeklyOffsLabel: string;
    weeklyOffsHint: string;
    holidaysLabel: string;
    holidaysHint: string;
    remunerationTitle: string;
    remunerationHint: string;
    detailLabels: Record<string, string>;
    payDaysOptions: SelectOption[];
    remunerationTypes: Array<{
      id: 'annual' | 'monthly' | 'daily' | 'hourly';
      label: string;
      description: string;
      isDefault: boolean;
    }>;
    lopExplainTitle: string;
    lopExplainBody: string;
    lopExplainLines: string[];
    lopExplainFormula: string;
    changeEndDateTitle: string;
    changeEndDateWarning: string;
    lastFinalizedLabel: string;
    newCycleEndDateLabel: string;
    attendanceCutoffCheckbox: string;
    learnMore: string;
    cycleTableHeaders: string[];
    cycleTableRows: Array<{ unit: string; jul: string; aug: string; sep: string }>;
    newCycleEndDateOptions: SelectOption[];
    attendanceCutoffTitle: string;
    attendanceCutoffBody: string;
    attendanceCutoffExampleTitle: string;
    attendanceCutoffExampleBody: string;
    attendanceCutoffTimelineTitle: string;
    attendanceCutoffTimeline: string[];
  };
  contributions: {
    pfTitle: string;
    esiTitle: string;
    pfEditTitle: string;
    esiEditTitle: string;
    enablePf: string;
    enablePfHint: string;
    enableEsi: string;
    enableEsiHint: string;
    esiEligibilityTitle: string;
    esiEligibilityHint: string;
    esiMonthlyWageLimit: number;
    calculationMethod: string;
    statutoryFormula: string;
    fixedAmount: string;
    fixedAmountHint: string;
    pfAmountLabel: string;
    fixedAmountSummary: string;
    modeFormulaLabel: string;
    modeFixedLabel: string;
    statusSeparator: string;
    esiFormulaTitle: string;
    employeePercentLabel: string;
    employerPercentLabel: string;
    overrideTitle: string;
    pfOverrideHint: string;
    overrideActiveMessage: string;
    pfFormulaLines: string[];
    esiEmployeeFormula: string;
    esiEmployerFormula: string;
    defaultFixedAmount: number;
    defaultEmployeePercent: number;
    defaultEmployerPercent: number;
  };
  defaults: {
    paySchedule: {
      runningPayrollSince: string;
      payScheduleEndDate: string;
      payDaysInMonth: string;
      weeklyOffsPaid: boolean;
      holidaysPaid: boolean;
      annualRemuneration: boolean;
      monthlyRemuneration: boolean;
      dailyRemuneration: boolean;
      hourlyRemuneration: boolean;
      lopDeduction: string;
      pieceRemuneration: boolean;
      lastPayrollRunTill: string;
      attendanceCutoffDifferent: boolean;
      newCycleEndDate: string;
    };
    contributions: {
      pfEnabled: boolean;
      pfCalculationMode: 'formula' | 'fixed';
      esiEnabled: boolean;
    };
    salaryStructures: { rangeBased: boolean; custom: boolean };
    taxesDeductions: {
      itDeclarations: boolean;
      taxRegimeChanges: boolean;
      professionalTax: boolean;
    };
    filingDetails: { it: boolean; pf: boolean; esi: boolean; pt: boolean };
    group: {
      defaultName: string;
      payCycle: string;
      payrollProvider: string;
      currency: string;
      defaultCountry: string;
      lastRunPrefix: string;
      notRunPrefix: string;
    };
  };
};

const data = payGroupsSettingsJson as PayGroupsSettingsData;

export const payGroupsCopy = data;
export const payGroupDefaults = data.defaults;

export function formatPayGroupsCopy(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export type { TabOption };
