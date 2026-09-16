import type { Employee } from '@/shared/types';
import employeesJson from '@/shared/mock/employees.json';
import { getCreatedEmployeeById, listCreatedEmployees } from './createdEmployees';
import { applyEmployeeJobOverride } from './employeeJobOverrides';
import { applyEmployeeProfileOverride } from './employeeProfileOverrides';

function applyEmployeeOverrides(employee: Employee): Employee {
  return applyEmployeeProfileOverride(applyEmployeeJobOverride(employee));
}

export const employees = employeesJson as Employee[];

function mergeEmployees(): Employee[] {
  const created = listCreatedEmployees();
  const createdIds = new Set(created.map((e) => e.id));
  const createdNumbers = new Set(created.map((e) => e.employeeId));
  const seed = employees.filter(
    (e) => !createdIds.has(e.id) && !createdNumbers.has(e.employeeId),
  );
  return [...created, ...seed];
}

export const getEmployeeById = (id: string): Employee | undefined => {
  const created = getCreatedEmployeeById(id);
  if (created) return applyEmployeeOverrides(created);
  const needle = id.trim().toLowerCase();
  const found = mergeEmployees().find(
    (employee) =>
      employee.id.toLowerCase() === needle || employee.employeeId.toLowerCase() === needle,
  );
  return found ? applyEmployeeOverrides(found) : undefined;
};

export const getEmployeesByOrganization = (organizationId: string) =>
  mergeEmployees()
    .filter((e) => e.organizationId === organizationId)
    .map(applyEmployeeOverrides);

export const getEmployeesByBranch = (branchId: string) =>
  mergeEmployees()
    .filter((e) => e.branchId === branchId)
    .map(applyEmployeeOverrides);

/** Branch A→Z, then employee name A→Z within each branch. */
export function sortEmployeesByBranchThenName(list: Employee[]): Employee[] {
  return [...list].sort((a, b) => {
    const branchCmp = (a.branch || '').localeCompare(b.branch || '', undefined, {
      sensitivity: 'base',
    });
    if (branchCmp !== 0) return branchCmp;
    const an = `${a.firstName} ${a.lastName}`.trim();
    const bn = `${b.firstName} ${b.lastName}`.trim();
    return an.localeCompare(bn, undefined, { sensitivity: 'base' });
  });
}

export function toEmployeeSelectOptions(
  list: Employee[],
  opts?: {
    excludeId?: string;
    showBranch?: boolean;
    showEmployeeId?: boolean;
    activeOnly?: boolean;
  },
): Array<{ label: string; value: string }> {
  let rows = list;
  if (opts?.excludeId) rows = rows.filter((e) => e.id !== opts.excludeId);
  if (opts?.activeOnly) {
    rows = rows.filter((e) => e.status === 'Active' || e.status === 'Probation');
  }
  return sortEmployeesByBranchThenName(rows).map((e) => {
    const name = `${e.firstName} ${e.lastName}`.trim();
    const parts = [name];
    if (opts?.showEmployeeId) parts.push(`(${e.employeeId})`);
    if (opts?.showBranch !== false && e.branch) parts.push(`· ${e.branch}`);
    return { label: parts.join(' '), value: e.id };
  });
}
