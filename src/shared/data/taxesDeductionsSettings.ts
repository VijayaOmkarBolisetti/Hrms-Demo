import taxesDeductionsJson from '@/shared/mock/taxesDeductionsSettings.json';
import { formatDate, fullName } from '@/shared/utils/cn';
import { getEmployeeById } from './employees';
import { formatPayGroupsCopy } from './payGroupsSettings';

export type ItDeclarationSettings = typeof taxesDeductionsJson.itDeclarationDefaults;
export type TaxRegimeSettings = typeof taxesDeductionsJson.taxRegimeDefaults;
export type InvestmentDeductionRow = (typeof taxesDeductionsJson.investmentDeductions)[number];

export type EmployeeLevelRow = {
  id: string;
  name: string;
  employeeNumber: string;
  joiningDate: string;
  employmentStatus: string;
  department: string;
  subDepartment: string;
  location: string;
  status: string;
  lastDate: string;
  action: string;
};

type EmployeeLevelOverride = {
  status?: string;
  lastDate?: string;
  action?: string;
};

const source = taxesDeductionsJson.employeeLevelSource;
const actions = taxesDeductionsJson.copy.actions;

function mapEmploymentStatus(status: string): string {
  const mapped = source.employmentStatusMap[status as keyof typeof source.employmentStatusMap];
  return mapped ?? status;
}

function resolveAction(
  status: string,
  overrideAction: string | undefined,
  variant: 'declaration' | 'proof',
  proofDefaultAction: string,
): string {
  if (overrideAction) return overrideAction;
  if (variant === 'proof') return proofDefaultAction;
  if (status === 'Locked') return actions.unlock;
  if (status === 'Unlocked') return actions.lock;
  return actions.na;
}

function buildEmployeeLevelRows(variant: 'declaration' | 'proof'): EmployeeLevelRow[] {
  const defaults =
    variant === 'declaration' ? source.declarationDefaults : source.proofDefaults;
  const overrides =
    variant === 'declaration' ? source.declarationOverrides : source.proofOverrides;

  return source.employeeIds.flatMap((employeeId) => {
    const employee = getEmployeeById(employeeId);
    if (!employee) return [];

    const override = (overrides as Record<string, EmployeeLevelOverride>)[employeeId] ?? {};
    const status = override.status ?? defaults.status;
    const lastDate = override.lastDate ?? defaults.lastDate;
    const proofDefaultAction =
      'action' in defaults && typeof defaults.action === 'string' ? defaults.action : actions.na;
    const action = resolveAction(status, override.action, variant, proofDefaultAction);

    return [
      {
        id: employee.id,
        name: fullName(employee.firstName, employee.lastName),
        employeeNumber: employee.employeeId,
        joiningDate: formatDate(employee.joiningDate),
        employmentStatus: mapEmploymentStatus(employee.status),
        department: employee.department,
        subDepartment: source.subDepartmentDefault,
        location: employee.location,
        status,
        lastDate,
        action,
      },
    ];
  });
}

export const taxesDeductionsCopy = taxesDeductionsJson.copy;
export const taxesDeductionsSummary = taxesDeductionsJson.summaryDisplay;
export const taxesDeductionsMonthOptions = taxesDeductionsJson.monthOptions;
export const taxesDeductionsDayOptions = taxesDeductionsJson.dayOptions;
export const taxesDeductionsItDefaults = taxesDeductionsJson.itDeclarationDefaults;
export const taxesDeductionsTaxRegimeDefaults = taxesDeductionsJson.taxRegimeDefaults;
export const taxesDeductionsEmployeeRows = buildEmployeeLevelRows('declaration');
export const taxesDeductionsProofEmployeeRows = buildEmployeeLevelRows('proof');
export const taxesDeductionsInvestmentRows = taxesDeductionsJson.investmentDeductions;
export const taxesDeductionsEmployeeFilters = taxesDeductionsJson.copy.employeeLevelFilters;
export const taxesDeductionsEmployeeColumns = taxesDeductionsJson.copy.employeeLevelColumns;
export const taxesDeductionsContextMenuActions = taxesDeductionsJson.copy.contextMenuActions;
export const taxesDeductionsInvestmentFilterOptions = taxesDeductionsJson.investmentFilterOptions;

export function formatTaxesDeductionsCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return formatPayGroupsCopy(template, vars);
}
