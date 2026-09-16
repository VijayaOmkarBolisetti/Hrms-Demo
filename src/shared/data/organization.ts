import type {
  Branch,
  Department,
  Designation,
  Organization,
  Project,
  SelectOption,
  Shift,
  Team,
} from '@/shared/types';

import organizationsJson from '@/shared/mock/organizations.json';
import branchesJson from '@/shared/mock/branches.json';
import projectsJson from '@/shared/mock/projects.json';
import shiftsJson from '@/shared/mock/shifts.json';
import departmentsJson from '@/shared/mock/departments.json';
import designationsJson from '@/shared/mock/designations.json';
import teamsJson from '@/shared/mock/teams.json';
import countriesJson from '@/shared/mock/countries.json';
import { getEmployeeById } from './employees';
import { fullName } from '@/shared/utils/cn';

function withManagerFromEmployee(project: Project): Project {
  if (!project.managerId) return project;
  const manager = getEmployeeById(project.managerId);
  if (!manager) return project;
  return {
    ...project,
    manager: fullName(manager.firstName, manager.lastName),
  };
}

export const organizations = organizationsJson as Organization[];
export const branches = branchesJson as Branch[];
export const projects = (projectsJson as Project[]).map(withManagerFromEmployee);
export const branchShifts = shiftsJson as Shift[];
export const shifts = branchShifts;
export const departments = departmentsJson as Department[];
export const designations = designationsJson as Designation[];
export const teams = teamsJson as Team[];
export const countries = countriesJson as SelectOption[];
export const organizationDetails = organizations[0];

const CREATED_ORGS_KEY = 'hrms-created-orgs';
const CREATED_BRANCHES_KEY = 'hrms-created-branches-v1';
const CREATED_SHIFTS_KEY = 'hrms-created-shifts-v1';

function readCreatedOrgs(): Organization[] {
  try {
    const raw = localStorage.getItem(CREATED_ORGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Organization[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readCreatedBranches(): Branch[] {
  try {
    const raw = localStorage.getItem(CREATED_BRANCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Branch[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCreatedBranches(list: Branch[]) {
  localStorage.setItem(CREATED_BRANCHES_KEY, JSON.stringify(list));
}

function readCreatedShifts(): Shift[] {
  try {
    const raw = localStorage.getItem(CREATED_SHIFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Shift[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCreatedShifts(list: Shift[]) {
  localStorage.setItem(CREATED_SHIFTS_KEY, JSON.stringify(list));
}

export function saveCreatedBranch(branch: Branch): Branch {
  const prev = readCreatedBranches().filter((b) => b.id !== branch.id);
  writeCreatedBranches([branch, ...prev]);
  return branch;
}

export function saveCreatedShift(shift: Shift): Shift {
  const prev = readCreatedShifts().filter((s) => s.id !== shift.id);
  writeCreatedShifts([shift, ...prev]);
  return shift;
}

export function getOrganizationById(id: string) {
  return (
    organizations.find((o) => o.id === id) ??
    readCreatedOrgs().find((o) => o.id === id)
  );
}

export function getBranchesByOrganization(organizationId: string) {
  const seed = branches.filter((b) => b.organizationId === organizationId);
  const created = readCreatedBranches().filter((b) => b.organizationId === organizationId);
  const byId = new Map<string, Branch>();
  for (const b of seed) byId.set(b.id, b);
  for (const b of created) byId.set(b.id, b);
  return Array.from(byId.values());
}

export function getProjectsByOrganization(organizationId: string) {
  return projects.filter((p) => p.organizationId === organizationId);
}

export function getShiftsByBranch(branchId: string) {
  return [...branchShifts, ...readCreatedShifts()].filter((s) => s.branchId === branchId);
}

export function getShiftsByOrganization(organizationId: string) {
  const seed = branchShifts.filter((s) => s.organizationId === organizationId);
  const created = readCreatedShifts().filter((s) => s.organizationId === organizationId);
  const byId = new Map<string, Shift>();
  for (const s of seed) byId.set(s.id, s);
  for (const s of created) byId.set(s.id, s);
  return Array.from(byId.values());
}

export function getDepartmentsByOrganization(organizationId: string) {
  return departments.filter((d) => d.organizationId === organizationId);
}

export function getBranchById(id: string) {
  return branches.find((b) => b.id === id) ?? readCreatedBranches().find((b) => b.id === id);
}

export function getShiftById(id: string) {
  return branchShifts.find((s) => s.id === id) ?? readCreatedShifts().find((s) => s.id === id);
}
