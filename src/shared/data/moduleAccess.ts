import { useEffect, useState } from 'react';
import type { AppSession } from './session';
import { getBranchesByOrganization } from './organization';
import type { Employee } from '@/shared/types';

export const MODULE_ACCESS_CHANGED_EVENT = 'hrms-module-access-changed';
const STORAGE_KEY = 'hrms-org-module-access-v3';
const EMPLOYEE_PERMS_KEY = 'hrms-employee-directory-perms-v2';

/** Product modules Global Admin can grant to an org / branch. */
export const HRMS_MODULES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'employees', label: 'Employees' },
  { id: 'myteam', label: 'My Team' },
  { id: 'timeattend', label: 'Time Attend' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'leave', label: 'Leave' },
  { id: 'timesheets', label: 'Timesheets' },
  { id: 'finance', label: 'Finance' },
  { id: 'discussions', label: 'Discussions' },
  { id: 'payroll', label: 'Payroll' },
  { id: 'organization', label: 'Organization' },
  { id: 'projects', label: 'Projects' },
  { id: 'assets', label: 'Assets' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
] as const;

export type HrmsModuleId = (typeof HRMS_MODULES)[number]['id'];

/** All modules enabled by default; Global Admin can turn any off per org / branch. */
export const DEFAULT_ORG_MODULES: HrmsModuleId[] = HRMS_MODULES.map((m) => m.id);

/**
 * Starting modules for an employee when no custom grant is saved.
 * Employees directory is NOT included — admin must grant it explicitly.
 * Branch/Org admins may remove any of these when saving a custom grant.
 */
export const DEFAULT_EMPLOYEE_MODULES: HrmsModuleId[] = [
  'dashboard',
  'myteam',
  'attendance',
  'leave',
  'timesheets',
  'finance',
  'discussions',
  'assets',
];

export function isDefaultEmployeeModule(moduleId: HrmsModuleId): boolean {
  return DEFAULT_EMPLOYEE_MODULES.includes(moduleId);
}

export type OrgModuleAccess = {
  organizationId: string;
  /** Org-wide enabled modules */
  modules: HrmsModuleId[];
  /**
   * Optional per-branch overrides.
   * If a branch key exists, that list is used for users in that branch instead of org modules.
   */
  branchModules?: Record<string, HrmsModuleId[]>;
};

/**
 * Module + directory grants for an employee (does not change their role).
 * modules = null → use DEFAULT_EMPLOYEE_MODULES ∩ org ceiling
 * modules = array → explicit list ∩ org ceiling (admin may remove defaults)
 * Tab flags apply when viewing OTHER employees' profiles (only if Employees is granted).
 */
export type EmployeeDirectoryPermissions = {
  /** null = starter defaults; array = explicit modules (may omit defaults) */
  modules: HrmsModuleId[] | null;
  viewEmployees: boolean;
  viewJob: boolean;
  viewAttendance: boolean;
  viewAllocation: boolean;
  viewTimesheet: boolean;
  viewFinance: boolean;
  editFinance: boolean;
};

export const EMPTY_EMPLOYEE_DIRECTORY_PERMS: EmployeeDirectoryPermissions = {
  modules: null,
  viewEmployees: false,
  viewJob: false,
  viewAttendance: false,
  viewAllocation: false,
  viewTimesheet: false,
  viewFinance: false,
  editFinance: false,
};

/** Profile sub-tabs that require a Global Admin org/branch module. */
export const PROFILE_TAB_REQUIRED_MODULE: Partial<Record<string, HrmsModuleId>> = {
  attendance: 'attendance',
  allocation: 'projects',
  timesheet: 'timesheets',
  finance: 'finance',
};

export type EmployeeProfileTabGrantKey =
  | 'viewJob'
  | 'viewAttendance'
  | 'viewAllocation'
  | 'viewTimesheet'
  | 'viewFinance';

/** Sub-tabs an admin may grant, limited by org/branch modules. */
export function getAssignableEmployeeProfileTabs(
  organizationId: string,
  branchId?: string,
): Array<{ key: EmployeeProfileTabGrantKey; label: string; hint?: string }> {
  const modules = new Set(getBranchEffectiveModules(organizationId, branchId));
  const tabs: Array<{ key: EmployeeProfileTabGrantKey; label: string; hint?: string }> = [
    { key: 'viewJob', label: 'Job' },
  ];
  if (modules.has('attendance')) {
    tabs.push({ key: 'viewAttendance', label: 'Attendance' });
  }
  if (modules.has('projects')) {
    tabs.push({ key: 'viewAllocation', label: 'Allocation' });
  }
  if (modules.has('timesheets')) {
    tabs.push({ key: 'viewTimesheet', label: 'Timesheet' });
  }
  if (modules.has('finance')) {
    tabs.push({
      key: 'viewFinance',
      label: 'Finance',
      hint: 'Includes view and edit on other employee profiles',
    });
  }
  return tabs;
}

/** Default: all assignable profile sub-tabs on when Employees is granted. */
export function defaultEmployeeProfileTabGrants(
  organizationId: string,
  branchId?: string,
): Pick<
  EmployeeDirectoryPermissions,
  | 'viewJob'
  | 'viewAttendance'
  | 'viewAllocation'
  | 'viewTimesheet'
  | 'viewFinance'
  | 'editFinance'
> {
  const allowed = new Set(
    getAssignableEmployeeProfileTabs(organizationId, branchId).map((t) => t.key),
  );
  const viewFinance = allowed.has('viewFinance');
  return {
    viewJob: allowed.has('viewJob'),
    viewAttendance: allowed.has('viewAttendance'),
    viewAllocation: allowed.has('viewAllocation'),
    viewTimesheet: allowed.has('viewTimesheet'),
    viewFinance,
    editFinance: viewFinance,
  };
}

export function orgAllowsProfileTab(
  organizationId: string,
  branchId: string | undefined,
  tabId: string,
): boolean {
  if (tabId === 'profile' || tabId === 'job') return true;
  const required = PROFILE_TAB_REQUIRED_MODULE[tabId];
  if (!required) return true;
  return getBranchEffectiveModules(organizationId, branchId).includes(required);
}

type AccessMap = Record<string, OrgModuleAccess>;
type EmployeePermsMap = Record<string, EmployeeDirectoryPermissions>;

function readMap(): AccessMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AccessMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: AccessMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(MODULE_ACCESS_CHANGED_EVENT));
}

function uniqueModules(list: HrmsModuleId[]): HrmsModuleId[] {
  return Array.from(new Set(list));
}

function readEmployeePermsMap(): EmployeePermsMap {
  try {
    const raw = localStorage.getItem(EMPLOYEE_PERMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as EmployeePermsMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeEmployeePermsMap(map: EmployeePermsMap) {
  localStorage.setItem(EMPLOYEE_PERMS_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(MODULE_ACCESS_CHANGED_EVENT));
}

function normalizeEmployeePerms(
  input?: Partial<EmployeeDirectoryPermissions> | null,
  ceiling?: HrmsModuleId[],
): EmployeeDirectoryPermissions {
  const allowed = new Set(ceiling ?? DEFAULT_ORG_MODULES);
  const rawModules = Array.isArray(input?.modules)
    ? uniqueModules(input.modules.filter((m) => allowed.has(m)))
    : null;

  const viewEmployees =
    rawModules != null
      ? rawModules.includes('employees')
      : false;

  const viewJob = viewEmployees && Boolean(input?.viewJob);
  const viewAttendance =
    viewEmployees && Boolean(input?.viewAttendance) && allowed.has('attendance');
  const viewAllocation =
    viewEmployees && Boolean(input?.viewAllocation) && allowed.has('projects');
  const viewTimesheet =
    viewEmployees && Boolean(input?.viewTimesheet) && allowed.has('timesheets');
  const viewFinance =
    viewEmployees && Boolean(input?.viewFinance) && allowed.has('finance');
  const editFinance = viewFinance;

  return {
    modules: rawModules,
    viewEmployees,
    viewJob,
    viewAttendance,
    viewAllocation,
    viewTimesheet,
    viewFinance,
    editFinance,
  };
}

export function getEmployeeDirectoryPermissions(
  employeeId: string,
  organizationId?: string,
  branchId?: string,
): EmployeeDirectoryPermissions {
  const ceiling =
    organizationId != null
      ? getBranchEffectiveModules(organizationId, branchId)
      : undefined;
  return normalizeEmployeePerms(readEmployeePermsMap()[employeeId], ceiling);
}

export function setEmployeeDirectoryPermissions(
  employeeId: string,
  perms: Partial<EmployeeDirectoryPermissions>,
  organizationId?: string,
  branchId?: string,
): EmployeeDirectoryPermissions {
  const ceiling =
    organizationId != null
      ? getBranchEffectiveModules(organizationId, branchId)
      : DEFAULT_ORG_MODULES;
  const map = readEmployeePermsMap();
  const next = normalizeEmployeePerms(perms, ceiling);

  const hasCustomModules = next.modules != null;
  const hasDirectoryTabs =
    next.viewEmployees ||
    next.viewJob ||
    next.viewAttendance ||
    next.viewAllocation ||
    next.viewTimesheet ||
    next.viewFinance;

  if (!hasCustomModules && !hasDirectoryTabs) {
    delete map[employeeId];
  } else {
    map[employeeId] = next;
  }
  writeEmployeePermsMap(map);
  return next;
}

export function clearEmployeeDirectoryPermissions(employeeId: string) {
  const map = readEmployeePermsMap();
  delete map[employeeId];
  writeEmployeePermsMap(map);
}

/** Admins / HR always have full directory + finance access. */
export function isPrivilegedPeopleManager(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
}

export function canViewEmployeeDirectory(session: AppSession): boolean {
  if (isPrivilegedPeopleManager(session)) return true;
  if (session.isSuperAdmin) return false;
  if (!session.isEmployee) return false;
  const branchId = session.branchId ?? session.user.branchId;
  const grant = getEmployeeDirectoryPermissions(
    session.user.id,
    session.organization.id,
    branchId,
  );
  // Explicit grant only — never part of starter defaults
  return (grant.modules ?? []).includes('employees');
}

/**
 * Profile tabs when viewing an employee:
 * - Global Admin org/branch modules always gate tabs (e.g. no Attendance module → no tab)
 * - Admins / HR → full access among allowed modules
 * - Own profile → org module gates
 * - Other profiles (employee with View Employees) → per-tab grants ∩ org modules
 */
export function canSeeProfileTab(
  session: AppSession,
  profileEmployeeId: string,
  tabId: string,
  profileScope?: { organizationId: string; branchId: string },
): boolean {
  if (tabId === 'profile') return true;

  const organizationId = profileScope?.organizationId ?? session.organization.id;
  const branchId =
    profileScope?.branchId ?? session.branchId ?? session.user.branchId;

  if (!orgAllowsProfileTab(organizationId, branchId, tabId)) return false;

  if (isPrivilegedPeopleManager(session)) return true;

  const isOwn = session.user.id === profileEmployeeId;
  const modules = getEffectiveModules(session);

  if (isOwn) {
    if (tabId === 'job') return true;
    if (tabId === 'attendance') return modules.includes('attendance');
    if (tabId === 'allocation') return modules.includes('projects');
    if (tabId === 'timesheet') return modules.includes('timesheets');
    if (tabId === 'finance') return modules.includes('finance');
    return true;
  }

  const perms = getEmployeeDirectoryPermissions(
    session.user.id,
    session.organization.id,
    session.branchId ?? session.user.branchId,
  );
  if (!perms.viewEmployees) return false;
  if (tabId === 'job') return perms.viewJob;
  if (tabId === 'attendance') return perms.viewAttendance;
  if (tabId === 'allocation') return perms.viewAllocation;
  if (tabId === 'timesheet') return perms.viewTimesheet;
  if (tabId === 'finance') return perms.viewFinance;
  return false;
}

/** @deprecated Prefer canSeeProfileTab(..., 'finance') */
export function canSeeProfileFinanceTab(
  session: AppSession,
  profileEmployeeId: string,
): boolean {
  return canSeeProfileTab(session, profileEmployeeId, 'finance');
}

/** Edit salary / bank on a profile Finance tab. */
export function canEditProfileFinanceTab(
  session: AppSession,
  profileEmployeeId: string,
): boolean {
  if (isPrivilegedPeopleManager(session)) return true;
  if (session.user.id === profileEmployeeId) return false;
  const perms = getEmployeeDirectoryPermissions(
    session.user.id,
    session.organization.id,
    session.branchId ?? session.user.branchId,
  );
  return perms.viewFinance && perms.editFinance;
}

export function getOrgModuleAccess(organizationId: string): OrgModuleAccess {
  const stored = readMap()[organizationId];
  if (stored) {
    return {
      organizationId,
      modules: uniqueModules(stored.modules ?? [...DEFAULT_ORG_MODULES]),
      branchModules: stored.branchModules ?? {},
    };
  }
  return {
    organizationId,
    modules: [...DEFAULT_ORG_MODULES],
    branchModules: {},
  };
}

export function setOrgModules(organizationId: string, modules: HrmsModuleId[]): OrgModuleAccess {
  const map = readMap();
  const current = getOrgModuleAccess(organizationId);
  const next: OrgModuleAccess = {
    ...current,
    organizationId,
    modules: uniqueModules(modules),
  };
  map[organizationId] = next;
  writeMap(map);
  return next;
}

export function setBranchModules(
  organizationId: string,
  branchId: string,
  modules: HrmsModuleId[] | null,
): OrgModuleAccess {
  const map = readMap();
  const current = getOrgModuleAccess(organizationId);
  const branchModules = { ...(current.branchModules ?? {}) };
  if (modules == null) {
    delete branchModules[branchId];
  } else {
    branchModules[branchId] = uniqueModules(modules);
  }
  const next: OrgModuleAccess = {
    ...current,
    organizationId,
    branchModules,
  };
  map[organizationId] = next;
  writeMap(map);
  return next;
}

export function clearBranchModuleOverride(organizationId: string, branchId: string) {
  return setBranchModules(organizationId, branchId, null);
}

/** Org/branch modules granted by Global Admin (ceiling for employee grants). */
export function getBranchEffectiveModules(
  organizationId: string,
  branchId?: string,
): HrmsModuleId[] {
  const access = getOrgModuleAccess(organizationId);
  if (branchId && access.branchModules?.[branchId]) {
    return uniqueModules(access.branchModules[branchId]);
  }
  return uniqueModules(access.modules);
}

/** Default employee modules still enabled by Global Admin for this org/branch. */
export function getEffectiveEmployeeDefaultModules(
  organizationId: string,
  branchId?: string,
): HrmsModuleId[] {
  const ceiling = new Set(getBranchEffectiveModules(organizationId, branchId));
  return DEFAULT_EMPLOYEE_MODULES.filter((m) => ceiling.has(m));
}

/**
 * Modules an org/branch admin may assign to an employee
 * (full org/branch ceiling — defaults are editable, not locked).
 */
export function getAssignableModulesForEmployee(
  organizationId: string,
  branchId: string,
): HrmsModuleId[] {
  return getBranchEffectiveModules(organizationId, branchId);
}

/** Effective modules for a session (branch override wins when present). */
export function getEffectiveModules(session: AppSession): HrmsModuleId[] {
  if (session.isSuperAdmin) return HRMS_MODULES.map((m) => m.id);

  const organizationId = session.organization.id;
  const branchId = session.branchId ?? session.user.branchId;
  const ceiling = getBranchEffectiveModules(organizationId, branchId);

  if (session.isEmployee) {
    const grant = getEmployeeDirectoryPermissions(
      session.user.id,
      organizationId,
      branchId,
    );
    const allowed = new Set(ceiling);
    if (grant.modules != null) {
      return uniqueModules(grant.modules.filter((m) => allowed.has(m)));
    }
    // No custom save → starter defaults (Employees not included)
    return getEffectiveEmployeeDefaultModules(organizationId, branchId);
  }

  return ceiling;
}

export function hasModuleAccess(session: AppSession, moduleId: HrmsModuleId): boolean {
  return getEffectiveModules(session).includes(moduleId);
}

/** React helper — re-renders when Global Admin updates grants. */
export function useModuleAccessRevision() {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const bump = () => setRevision((n) => n + 1);
    window.addEventListener(MODULE_ACCESS_CHANGED_EVENT, bump);
    window.addEventListener('storage', bump);
    return () => {
      window.removeEventListener(MODULE_ACCESS_CHANGED_EVENT, bump);
      window.removeEventListener('storage', bump);
    };
  }, []);
  return revision;
}

export function listBranchesForModuleUi(organizationId: string) {
  return getBranchesByOrganization(organizationId).filter((b) => b.status === 'Active');
}

/** Who may manage directory permissions for this employee (admins only). */
export function canManageEmployeeDirectoryPermissions(
  session: AppSession,
  employee: Pick<Employee, 'organizationId' | 'branchId'>,
): boolean {
  if (session.isSuperAdmin) return true;
  if (!isPrivilegedPeopleManager(session)) return false;
  if (employee.organizationId !== session.organization.id) return false;
  if (session.isBranchAdmin && session.branchId && employee.branchId !== session.branchId) {
    return false;
  }
  return true;
}
