import type { EmployeeAbout } from '@/shared/types';

const STORAGE_KEY = 'hrms-employee-about-overrides-v1';

function readAll(): Record<string, EmployeeAbout> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeAbout>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, EmployeeAbout>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function getEmployeeAboutOverride(employeeId: string): EmployeeAbout | undefined {
  return readAll()[employeeId];
}

export function saveEmployeeAboutOverride(
  employeeId: string,
  about: EmployeeAbout,
): EmployeeAbout {
  const all = readAll();
  all[employeeId] = about;
  writeAll(all);
  return about;
}
