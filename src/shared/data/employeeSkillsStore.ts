import type { Employee, EmployeeSkill } from '@/shared/types';
import { getCreatedEmployeeById, updateCreatedEmployee } from './createdEmployees';
import employeeProfileJson from '@/shared/mock/employeeProfile.json';

const SKILLS_OVERRIDE_KEY = 'hrms-employee-skills-overrides-v1';
const CATALOG_KEY = 'hrms-skill-catalog-v1';

const profileData = employeeProfileJson as {
  skillCatalog: string[];
  skillsByEmployee?: Record<string, EmployeeSkill[]>;
};

function readCatalog(): string[] {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    const custom = raw ? (JSON.parse(raw) as string[]) : [];
    const merged = [...profileData.skillCatalog, ...(Array.isArray(custom) ? custom : [])];
    return [...new Set(merged.map((s) => s.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b),
    );
  } catch {
    return [...profileData.skillCatalog];
  }
}

function writeCatalog(catalog: string[]) {
  const seed = new Set(profileData.skillCatalog);
  const custom = catalog.filter((name) => !seed.has(name));
  localStorage.setItem(CATALOG_KEY, JSON.stringify(custom));
}

function readSkillOverrides(): Record<string, EmployeeSkill[]> {
  try {
    const raw = localStorage.getItem(SKILLS_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeSkill[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSkillOverrides(all: Record<string, EmployeeSkill[]>) {
  localStorage.setItem(SKILLS_OVERRIDE_KEY, JSON.stringify(all));
}

function legacySkills(employee: Employee): EmployeeSkill[] {
  return (employee.skills ?? []).map((name, index) => ({
    id: `${employee.id}-skill-${index}`,
    name,
    level: 'Intermediate',
  }));
}

export function getSkillCatalog(): string[] {
  return readCatalog();
}

export function addSkillToCatalog(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '';
  const catalog = readCatalog();
  const exists = catalog.some((item) => item.toLowerCase() === trimmed.toLowerCase());
  if (!exists) {
    writeCatalog([...catalog, trimmed]);
  }
  return trimmed;
}

export function getEmployeeSkills(employee: Employee): EmployeeSkill[] {
  const override = readSkillOverrides()[employee.id];
  if (override) return override;
  const seed = profileData.skillsByEmployee?.[employee.id];
  if (seed?.length) return seed;
  return legacySkills(employee);
}

export function saveEmployeeSkills(employeeId: string, skills: EmployeeSkill[]): EmployeeSkill[] {
  const all = readSkillOverrides();
  all[employeeId] = skills;
  writeSkillOverrides(all);

  const created = getCreatedEmployeeById(employeeId);
  if (created) {
    updateCreatedEmployee(employeeId, { skills: skills.map((skill) => skill.name) });
  }
  return skills;
}
