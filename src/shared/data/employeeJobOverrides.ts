import type { Employee } from '@/shared/types';
import { getCreatedEmployeeById, updateCreatedEmployee } from './createdEmployees';

const OVERRIDE_KEY = 'hrms-employee-job-overrides-v1';

export type EmployeeJobPatch = Partial<
  Pick<
    Employee,
    | 'employeeId'
    | 'designation'
    | 'department'
    | 'employmentType'
    | 'joiningDate'
    | 'reportingManager'
    | 'reportingManagerId'
  >
>;

function readAll(): Record<string, EmployeeJobPatch> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeJobPatch>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, EmployeeJobPatch>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeJobOverride(employeeId: string): EmployeeJobPatch | undefined {
  return readAll()[employeeId];
}

export function patchEmployeeJobOverride(
  employeeId: string,
  patch: EmployeeJobPatch,
): EmployeeJobPatch {
  const all = readAll();
  const next = { ...(all[employeeId] ?? {}), ...patch };
  all[employeeId] = next;
  writeAll(all);
  return next;
}

/** Persist job info — created employees update in store; seed employees use overrides. */
export function saveEmployeeJobInfo(employeeId: string, patch: EmployeeJobPatch): EmployeeJobPatch {
  const created = getCreatedEmployeeById(employeeId);
  if (created) {
    updateCreatedEmployee(employeeId, patch);
    return patch;
  }
  return patchEmployeeJobOverride(employeeId, patch);
}

export function applyEmployeeJobOverride(employee: Employee): Employee {
  const override = getEmployeeJobOverride(employee.id);
  if (!override) return employee;
  return { ...employee, ...override };
}
