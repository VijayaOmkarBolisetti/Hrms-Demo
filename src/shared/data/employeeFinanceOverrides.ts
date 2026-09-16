import type {
  BankDetails,
  BonusItem,
  DeductionItem,
  MonthlySalaryItem,
  SalaryRevision,
} from '@/shared/types';

const OVERRIDE_KEY = 'hrms-employee-finance-overrides-v1';

export type EmployeeFinanceOverride = {
  bank?: BankDetails;
  salaryRevisions?: SalaryRevision[];
  monthlySalary?: MonthlySalaryItem[];
  bonuses?: BonusItem[];
  deductions?: DeductionItem[];
};

function readAll(): Record<string, EmployeeFinanceOverride> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeFinanceOverride>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, EmployeeFinanceOverride>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeFinanceOverride(
  employeeId: string,
): EmployeeFinanceOverride | undefined {
  return readAll()[employeeId];
}

export function patchEmployeeFinanceOverride(
  employeeId: string,
  patch: EmployeeFinanceOverride,
): EmployeeFinanceOverride {
  const all = readAll();
  const next = { ...(all[employeeId] ?? {}), ...patch };
  all[employeeId] = next;
  writeAll(all);
  return next;
}
