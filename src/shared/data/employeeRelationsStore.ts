import type { EmployeeRelation } from '@/shared/types';
import employeeProfileJson from '@/shared/mock/employeeProfile.json';

const OVERRIDE_KEY = 'hrms-employee-relations-overrides-v1';

const seed = (employeeProfileJson as { relationsByEmployee: Record<string, EmployeeRelation[]> })
  .relationsByEmployee;

function readAll(): Record<string, EmployeeRelation[]> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeRelation[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, EmployeeRelation[]>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeRelations(employeeId: string): EmployeeRelation[] {
  const override = readAll()[employeeId];
  if (override) return override;
  return seed[employeeId] ?? [];
}

export function saveEmployeeRelations(
  employeeId: string,
  items: EmployeeRelation[],
): EmployeeRelation[] {
  const all = readAll();
  all[employeeId] = items;
  writeAll(all);
  return items;
}
