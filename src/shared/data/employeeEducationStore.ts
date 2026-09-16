import type { Education } from '@/shared/types';
import { educationByEmployee } from './profileExtras';

const OVERRIDE_KEY = 'hrms-employee-education-overrides-v1';

function readAll(): Record<string, Education[]> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Education[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, Education[]>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeEducation(employeeId: string): Education[] {
  const override = readAll()[employeeId];
  if (override) return override;
  return educationByEmployee[employeeId] ?? [];
}

export function saveEmployeeEducation(employeeId: string, items: Education[]): Education[] {
  const all = readAll();
  all[employeeId] = items;
  writeAll(all);
  return items;
}
