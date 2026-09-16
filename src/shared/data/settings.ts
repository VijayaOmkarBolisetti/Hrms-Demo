import type { SelectOption } from '@/shared/types';
import settingsOptionsJson from '@/shared/mock/settingsOptions.json';

type TabOption = { id: string; label: string };

type PayrollAnalyticsCopy = {
  lastReleasedLabel: string;
  upcomingLabel: string;
  summaryHeading: string;
  currentMonthTitle: string;
  branchWiseTitle: string;
  allProjectsLabel: string;
  allBranchesLabel: string;
  netPayrollHint: string;
  projectPlaceholder: string;
  branchPlaceholder: string;
  selectedTotalLabel: string;
  selectedTotalHint: string;
};

type CompensationDomainsCopy = {
  pageTitle: string;
  pageSubtitle: string;
  addAdjustmentButton: string;
  modalTitle: string;
  editModalTitle: string;
  modalDescription: string;
  recurrenceLabel: string;
  recurrenceOneTime: string;
  recurrenceRecurring: string;
  recurrenceOneTimeHint: string;
  recurrenceRecurringHint: string;
  recurringNotesSection: string;
  carriedForwardNotesSection: string;
  monthLabel: string;
  typeLabel: string;
  amountLabel: string;
  employeeLabel: string;
  employeePlaceholder: string;
  headcountImpactLabel: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  saveButton: string;
  cancelButton: string;
  increaseNotesTitle: string;
  increaseNotesEmpty: string;
  columns: {
    month: string;
    estimatedAmount: string;
    compensationCount: string;
    fixedPay: string;
    bonusVariablePay: string;
    other: string;
  };
};

type SettingsOptionsData = {
  defaults: Record<string, string | number>;
  languageOptions: SelectOption[];
  dateFormatOptions: SelectOption[];
  financialYearStartOptions: SelectOption[];
  currencyOptions: SelectOption[];
  financePageTabs: TabOption[];
  payslipsPageTabs: TabOption[];
  payrollSettingsSubTabs: TabOption[];
  defaultPayrollSettingsSubTab: string;
  payGroupConfigureTabs: TabOption[];
  defaultPayGroupConfigureTab: string;
  payrollAnalyticsCopy: PayrollAnalyticsCopy;
  payrollAnalyticsSubTabs: TabOption[];
  defaultPayrollAnalyticsSubTab: string;
  compensationDomainsCopy: CompensationDomainsCopy;
  compensationAdjustmentTypes: SelectOption[];
  payrollCurrencyTabs: TabOption[];
  usdExchangeRate: number;
  taxDeclarationTabs: TabOption[];
  loanStatusFilterOptions: TabOption[];
  loanCategoryOptions: SelectOption[];
  payslipCurrencyOptions: SelectOption[];
  currencyPrefix: string;
  bankAccountPrefix: string;
  defaultFinanceTab: string;
  defaultPayslipsTab: string;
  defaultLoanStatusFilter: string;
  defaultLoanCategory: string;
  geofencingOptions: SelectOption[];
  leaveYearCycleOptions: SelectOption[];
  carryForwardOptions: SelectOption[];
  attendanceAccordions: { id: string; title: string; content: string }[];
};

const data = settingsOptionsJson as SettingsOptionsData;

export const settingsDefaults = data.defaults;
export const languageOptions = data.languageOptions;
export const dateFormatOptions = data.dateFormatOptions;
export const financialYearStartOptions = data.financialYearStartOptions;
export const currencyOptions = data.currencyOptions;
export const financePageTabs = data.financePageTabs;
export const payslipsPageTabs = data.payslipsPageTabs;
export const payrollSettingsSubTabs = data.payrollSettingsSubTabs;
export const defaultPayrollSettingsSubTab = data.defaultPayrollSettingsSubTab;
export const payGroupConfigureTabs = data.payGroupConfigureTabs;
export const defaultPayGroupConfigureTab = data.defaultPayGroupConfigureTab;
export const payrollAnalyticsCopy = data.payrollAnalyticsCopy;
export const payrollAnalyticsSubTabs = data.payrollAnalyticsSubTabs;
export const defaultPayrollAnalyticsSubTab = data.defaultPayrollAnalyticsSubTab;
export const compensationDomainsCopy = data.compensationDomainsCopy;
export const compensationAdjustmentTypes = data.compensationAdjustmentTypes;
export const payrollCurrencyTabs = data.payrollCurrencyTabs;
export const usdExchangeRate = data.usdExchangeRate;
export const taxDeclarationTabs = data.taxDeclarationTabs;
export const loanStatusFilterOptions = data.loanStatusFilterOptions;
export const loanCategoryOptions = data.loanCategoryOptions;
export const payslipCurrencyOptions = data.payslipCurrencyOptions;
export const currencyPrefix = data.currencyPrefix;
export const bankAccountPrefix = data.bankAccountPrefix;
export const defaultFinanceTab = data.defaultFinanceTab;
export const defaultPayslipsTab = data.defaultPayslipsTab;
export const defaultLoanStatusFilter = data.defaultLoanStatusFilter;
export const defaultLoanCategory = data.defaultLoanCategory;
export const geofencingOptions = data.geofencingOptions;
export const leaveYearCycleOptions = data.leaveYearCycleOptions;
export const carryForwardOptions = data.carryForwardOptions;
export const attendanceAccordions = data.attendanceAccordions;

export function formatCurrencyAmount(_amount: number, formatted: string) {
  return `${currencyPrefix} ${formatted}`;
}
