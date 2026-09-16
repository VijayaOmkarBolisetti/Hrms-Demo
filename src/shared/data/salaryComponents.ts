import type { SelectOption } from '@/shared/types';
import salaryComponentsJson from '@/shared/mock/salaryComponents.json';
import { getEmployeeById } from './employees';
import type { AppSession } from './session';
import { fullName } from '@/shared/utils/cn';

export type SalaryComponentKind = 'recurring' | 'adhoc';

export type SalaryComponent = {
  id: string;
  name: string;
  type: string;
  taxability: string;
  maxLimitYear: number | null;
  maxLimitAuto: boolean;
  requireDocs: boolean;
  presentInStructures: boolean;
  structureCount: number;
  enabled: boolean;
  earningSection: string;
  description: string;
  includeInArrears: boolean;
  allowEmployeeOverride: boolean;
  isFbp: boolean;
  isEarningsAndDeductions: boolean;
  payOutsideRegular: boolean;
  hideInPayslip: boolean;
  outsideStructure: boolean;
  includeInTax: boolean;
  notImpactedByLop: boolean;
  adjustAgainstSpecial: boolean;
  taxExempted: boolean;
  deductTaxOnPayout?: boolean;
  paySeparately?: boolean;
  fixedFormulaSame?: boolean;
  kind: SalaryComponentKind;
  systemDefined?: boolean;
  taxabilityLocked?: boolean;
  notice?: string;
  eligibleEmployeeIds?: string[];
};

export type SalaryAccountingMapping = {
  componentId: string;
  code: string;
};

type SalaryComponentsCopy = typeof salaryComponentsJson.copy;

type SalaryComponentsData = {
  copy: SalaryComponentsCopy;
  componentTypeOptions: SelectOption[];
  statusOptions: SelectOption[];
  taxabilityOptions: SelectOption[];
  earningSectionOptions: SelectOption[];
  recurringComponents: SalaryComponent[];
  adhocComponents: SalaryComponent[];
  accountingMappings: SalaryAccountingMapping[];
};

const data = salaryComponentsJson as SalaryComponentsData;

export const salaryComponentsCopy = data.copy;
export const salaryComponentTypeOptions = data.componentTypeOptions;
export const salaryComponentStatusOptions = data.statusOptions;
export const salaryComponentTaxabilityOptions = data.taxabilityOptions;
export const salaryEarningSectionOptions = data.earningSectionOptions;

export function formatSalaryComponentsCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function storageKey(session: AppSession) {
  const branch = session.branchId ?? 'org';
  return `hrms-salary-components-v3-${session.organization.id}-${branch}`;
}

function defaultStore() {
  return {
    recurring: structuredClone(data.recurringComponents),
    adhoc: structuredClone(data.adhocComponents),
    accounting: structuredClone(data.accountingMappings),
  };
}

type SalaryComponentsStore = ReturnType<typeof defaultStore>;

function readStore(session: AppSession): SalaryComponentsStore {
  try {
    const raw = localStorage.getItem(storageKey(session));
    if (!raw) return defaultStore();
    const parsed = JSON.parse(raw) as Partial<SalaryComponentsStore>;
    return {
      recurring: parsed.recurring?.length ? parsed.recurring : defaultStore().recurring,
      adhoc: parsed.adhoc?.length ? parsed.adhoc : defaultStore().adhoc,
      accounting: parsed.accounting?.length ? parsed.accounting : defaultStore().accounting,
    };
  } catch {
    return defaultStore();
  }
}

function writeStore(session: AppSession, store: SalaryComponentsStore) {
  try {
    localStorage.setItem(storageKey(session), JSON.stringify(store));
  } catch {
    /* ignore */
  }
}

export function getSalaryComponents(session: AppSession, kind: SalaryComponentKind) {
  const store = readStore(session);
  return kind === 'recurring' ? store.recurring : store.adhoc;
}

export function getSalaryAccountingMappings(session: AppSession) {
  return readStore(session).accounting;
}

export function createSalaryComponent(
  session: AppSession,
  kind: SalaryComponentKind,
  input: Omit<SalaryComponent, 'id' | 'kind'>,
) {
  const store = readStore(session);
  const next: SalaryComponent = {
    ...input,
    id: `sc-${Date.now()}`,
    kind,
  };
  if (kind === 'recurring') store.recurring = [...store.recurring, next];
  else store.adhoc = [...store.adhoc, next];
  writeStore(session, store);
  return kind === 'recurring' ? store.recurring : store.adhoc;
}

export function updateSalaryComponent(
  session: AppSession,
  kind: SalaryComponentKind,
  componentId: string,
  patch: Partial<SalaryComponent>,
) {
  const store = readStore(session);
  const list = kind === 'recurring' ? store.recurring : store.adhoc;
  const updated = list.map((item) => (item.id === componentId ? { ...item, ...patch } : item));
  if (kind === 'recurring') store.recurring = updated;
  else store.adhoc = updated;
  writeStore(session, store);
  return updated;
}

export function deleteSalaryComponent(
  session: AppSession,
  kind: SalaryComponentKind,
  componentId: string,
) {
  const store = readStore(session);
  if (kind === 'recurring') {
    store.recurring = store.recurring.filter((item) => item.id !== componentId);
  } else {
    store.adhoc = store.adhoc.filter((item) => item.id !== componentId);
  }
  store.accounting = store.accounting.filter((item) => item.componentId !== componentId);
  writeStore(session, store);
  return kind === 'recurring' ? store.recurring : store.adhoc;
}

export function reorderSalaryComponents(
  session: AppSession,
  kind: SalaryComponentKind,
  orderedIds: string[],
) {
  const store = readStore(session);
  const list = kind === 'recurring' ? store.recurring : store.adhoc;
  const map = new Map(list.map((item) => [item.id, item]));
  const ordered = orderedIds.map((id) => map.get(id)).filter(Boolean) as SalaryComponent[];
  const remaining = list.filter((item) => !orderedIds.includes(item.id));
  const next = [...ordered, ...remaining];
  if (kind === 'recurring') store.recurring = next;
  else store.adhoc = next;
  writeStore(session, store);
  return next;
}

export function createEmptySalaryComponent(
  kind: SalaryComponentKind,
  defaults?: Partial<SalaryComponent>,
): Omit<SalaryComponent, 'id'> {
  return {
    name: '',
    type: kind === 'recurring' ? 'Allowance' : 'Ad hoc Allowance',
    taxability: 'Taxable',
    maxLimitYear: null,
    maxLimitAuto: true,
    requireDocs: false,
    presentInStructures: false,
    structureCount: 0,
    enabled: true,
    earningSection: data.earningSectionOptions[0]?.value ?? 'Section 17(1) - Salary',
    description: '',
    includeInArrears: true,
    allowEmployeeOverride: false,
    isFbp: false,
    isEarningsAndDeductions: false,
    payOutsideRegular: false,
    hideInPayslip: false,
    outsideStructure: false,
    includeInTax: false,
    notImpactedByLop: false,
    adjustAgainstSpecial: false,
    taxExempted: false,
    deductTaxOnPayout: false,
    paySeparately: false,
    fixedFormulaSame: false,
    kind,
    systemDefined: false,
    eligibleEmployeeIds: [],
    ...defaults,
  };
}

export type SalaryComponentEligibleEmployee = {
  id: string;
  employeeId: string;
  name: string;
};

export function getEligibleEmployeesForComponent(component: SalaryComponent): SalaryComponentEligibleEmployee[] {
  const ids = component.eligibleEmployeeIds ?? [];
  return ids
    .map((id) => {
      const employee = getEmployeeById(id);
      if (!employee) return null;
      return {
        id: employee.id,
        employeeId: employee.employeeId,
        name: fullName(employee.firstName, employee.lastName),
      };
    })
    .filter(Boolean) as SalaryComponentEligibleEmployee[];
}
