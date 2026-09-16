import type { Department } from '@/shared/types';
import { departments as seedDepartments } from './organization';
import { upsertOnboardingDepartment } from './onboardingCatalog';

const STORAGE_KEY = 'hrmss-org-departments-v1';
export const DEPARTMENTS_CHANGED_EVENT = 'hrms-departments-changed';

type DepartmentMap = Record<string, Department[]>;

function readMap(): DepartmentMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as DepartmentMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: DepartmentMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(DEPARTMENTS_CHANGED_EVENT));
}

/** Seed + org-created departments for an organization. */
export function getOrgDepartments(organizationId: string): Department[] {
  const extras = readMap()[organizationId] ?? [];
  const seed = seedDepartments.filter((d) => d.organizationId === organizationId);
  const byId = new Map<string, Department>();
  for (const d of seed) byId.set(d.id, d);
  for (const d of extras) byId.set(d.id, d);
  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function createOrgDepartment(
  organizationId: string,
  input: { name: string; description?: string; head?: string },
): Department {
  const name = input.name.trim();
  const dept: Department = {
    id: `dept-${organizationId}-${Date.now()}`,
    organizationId,
    name,
    head: input.head?.trim() || '—',
    employees: 0,
    description: input.description?.trim() || `${name} department`,
  };
  const map = readMap();
  const list = map[organizationId] ?? [];
  map[organizationId] = [...list, dept];
  writeMap(map);
  // Keep Add Employee department dropdown in sync
  upsertOnboardingDepartment(organizationId, { id: dept.id, label: dept.name });
  return dept;
}
