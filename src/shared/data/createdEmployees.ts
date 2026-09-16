import organizationsJson from '@/shared/mock/organizations.json';
import type {
  BankDetails,
  BonusItem,
  DeductionItem,
  Employee,
  MonthlySalaryItem,
  SalaryRevision,
} from '@/shared/types';

const STORAGE_KEY = 'hrms-created-employees-v1';
// Mirrors platform.ts ORGS_KEY; duplicated to keep this module free of React imports.
const CREATED_ORGS_KEY = 'hrms-created-orgs';

const SEED_ORGANIZATION_IDS = (organizationsJson as Array<{ id: string }>).map((org) => org.id);

function knownOrganizationIds(): Set<string> {
  const ids = new Set(SEED_ORGANIZATION_IDS);
  try {
    const raw = localStorage.getItem(CREATED_ORGS_KEY);
    const created = raw ? (JSON.parse(raw) as Array<{ id?: string }>) : [];
    if (Array.isArray(created)) {
      created.forEach((org) => {
        if (org?.id) ids.add(org.id);
      });
    }
  } catch {
    // Malformed store: fall back to the seeded organizations only.
  }
  return ids;
}

export type EmployeeCompensationSnapshot = {
  payrollEnabled: boolean;
  annualCtc: number;
  structurePresetId: string;
  structureName: string;
  pfEligible: boolean;
  esiEligible: boolean;
  pfCalculationMode: 'formula' | 'fixed';
  pfFixedAmount: number;
  pfMonthly: number;
  taxRegime: string;
  payGroup: string;
  bonusIncluded: boolean;
  bonusAnnual: number;
};

export type EmployeeFinanceRecord = {
  bank?: BankDetails;
  salaryRevisions: SalaryRevision[];
  monthlySalary: MonthlySalaryItem[];
  bonuses: BonusItem[];
  deductions: DeductionItem[];
  compensation?: EmployeeCompensationSnapshot;
};

type CreatedEmployeesStore = {
  employees: Employee[];
  financeByEmployeeId: Record<string, EmployeeFinanceRecord>;
};

function emptyStore(): CreatedEmployeesStore {
  return { employees: [], financeByEmployeeId: {} };
}

function readStore(): CreatedEmployeesStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as CreatedEmployeesStore;
    // Browsers can hold employees created against tenants that no longer exist;
    // drop them so retired orgs never resurface in the UI.
    const orgIds = knownOrganizationIds();
    const employees = Array.isArray(parsed.employees)
      ? parsed.employees.filter((e) => orgIds.has(e.organizationId))
      : [];
    return {
      employees,
      financeByEmployeeId: parsed.financeByEmployeeId ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: CreatedEmployeesStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function listCreatedEmployees(): Employee[] {
  return readStore().employees;
}

export function getCreatedEmployeeById(id: string): Employee | undefined {
  const needle = id.trim().toLowerCase();
  return readStore().employees.find(
    (e) => e.id.toLowerCase() === needle || e.employeeId.toLowerCase() === needle,
  );
}

export function getCreatedFinance(employeeId: string): EmployeeFinanceRecord | undefined {
  const store = readStore();
  const needle = employeeId.trim().toLowerCase();
  const emp = store.employees.find(
    (e) => e.id.toLowerCase() === needle || e.employeeId.toLowerCase() === needle,
  );
  if (!emp) return undefined;
  return store.financeByEmployeeId[emp.id];
}

/** Look up a newly created employee by work email (for login). */
export function findCreatedEmployeeByEmail(email: string): Employee | undefined {
  const needle = email.trim().toLowerCase();
  if (!needle) return undefined;
  return readStore().employees.find((e) => {
    const work = (e.workEmail || '').trim().toLowerCase();
    const mail = (e.email || '').trim().toLowerCase();
    return work === needle || mail === needle;
  });
}

/** Persist a newly created employee + finance snapshot (no module cycles). */
export function saveCreatedEmployee(
  employee: Employee,
  finance: EmployeeFinanceRecord,
): Employee {
  const store = readStore();
  store.employees = [
    employee,
    ...store.employees.filter(
      (e) => e.id !== employee.id && e.employeeId !== employee.employeeId,
    ),
  ];
  store.financeByEmployeeId[employee.id] = finance;
  writeStore(store);
  return employee;
}

/** Update fields on a created employee (e.g. job info from profile). */
export function updateCreatedEmployee(
  employeeId: string,
  patch: Partial<Employee>,
): Employee | undefined {
  const store = readStore();
  const needle = employeeId.trim().toLowerCase();
  const index = store.employees.findIndex(
    (e) => e.id.toLowerCase() === needle || e.employeeId.toLowerCase() === needle,
  );
  if (index < 0) return undefined;
  const next = { ...store.employees[index]!, ...patch };
  store.employees[index] = next;
  writeStore(store);
  return next;
}
