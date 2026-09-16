import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getEmployeeById, getEmployeesByOrganization } from './employees';
import {
  getBranchById,
  getBranchesByOrganization,
  getOrganizationById,
  getShiftsByOrganization,
  organizations,
  projects,
} from './organization';
import { attendanceRecords } from './attendance';
import { getLeaveRequests } from './leaves';
import type {
  AttendanceRecord,
  Branch,
  Employee,
  LeaveRequest,
  Organization,
  Project,
  Shift,
} from '@/shared/types';
import sessionJson from '@/shared/mock/session.json';
import { findCreatedEmployeeByEmail } from './createdEmployees';
import { canViewEmployeeDirectory, hasModuleAccess, type HrmsModuleId } from './moduleAccess';

const STORAGE_KEY = 'hrms-demo-email';
const LOGGED_OUT_SENTINEL = '__logged_out__';
const ROLES_KEY = 'hrms-role-assignments';

/** Default password for employees created via Add Employee (demo only). */
export const CREATED_EMPLOYEE_DEFAULT_PASSWORD = 'Employee@123';

export type AppRole = 'org_admin' | 'branch_admin' | 'hr' | 'employee' | 'super_admin';

export interface RoleAssignment {
  employeeId: string;
  role: AppRole;
  organizationId: string;
  branchId?: string;
}

function readStoredRole(employeeId: string): RoleAssignment | undefined {
  try {
    const raw = localStorage.getItem(ROLES_KEY);
    if (!raw) return undefined;
    const list = JSON.parse(raw) as RoleAssignment[];
    if (!Array.isArray(list)) return undefined;
    return list.find((r) => r.employeeId === employeeId);
  } catch {
    return undefined;
  }
}

export interface OrgSubscription {
  id: string;
  organizationId: string;
  organizationName: string;
  planId: string;
  planName: string;
  status: 'Active' | 'Trial' | 'Expired' | 'Suspended';
  seatsPurchased: number;
  seatsUsed: number;
  billingCycle: 'Monthly' | 'Annual';
  amount: number;
  currency: string;
  startDate: string;
  endDate: string;
  autoRenew: boolean;
  purchasedOn: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  currency: string;
  seatLimit: number;
  features: string[];
}

export interface DemoAccount {
  email: string;
  employeeId: string;
  role: AppRole;
  branchId?: string;
  /** Optional override; prefer demoAccountLabel() from live org/employee data. */
  label?: string;
  passwordHint?: string;
}

export interface AppSession {
  user: Employee;
  organization: Organization;
  role: AppRole;
  /** Set for branch_admin / employee — home branch scope */
  branchId?: string;
  branchName?: string;
  email: string;
  label: string;
  isSuperAdmin: boolean;
  isOrgAdmin: boolean;
  isBranchAdmin: boolean;
  isEmployee: boolean;
}

export const demoAccounts = sessionJson.accounts as DemoAccount[];

function readStoredEmail(): string | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === LOGGED_OUT_SENTINEL) return null;
    if (!stored) {
      // First visit: start logged out so users always land on the login page.
      return null;
    }
    if (demoAccounts.some((a) => a.email.toLowerCase() === stored.toLowerCase())) return stored;
    if (findCreatedEmployeeByEmail(stored)) return stored;
  } catch {
    /* ignore */
  }
  return null;
}

export function findDemoAccount(email: string): DemoAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return demoAccounts.find((a) => a.email.toLowerCase() === normalized);
}

/** Resolve demo or newly created employee login account. */
export function resolveLoginAccount(email: string): DemoAccount | undefined {
  const demo = findDemoAccount(email);
  if (demo) return demo;

  const created = findCreatedEmployeeByEmail(email);
  if (!created) return undefined;

  const assigned = readStoredRole(created.id);
  const role: AppRole = assigned?.role ?? 'employee';
  const branchId =
    role === 'branch_admin' || role === 'employee'
      ? assigned?.branchId ?? created.branchId
      : undefined;

  return {
    email: (created.workEmail || created.email).trim(),
    employeeId: created.id,
    role,
    branchId,
    passwordHint: CREATED_EMPLOYEE_DEFAULT_PASSWORD,
    label: `${roleLabel(role)} · ${created.firstName} ${created.lastName} · ${created.organizationName}`,
  };
}

export function isCreatedEmployeePasswordValid(password: string): boolean {
  return password.trim() === CREATED_EMPLOYEE_DEFAULT_PASSWORD;
}

/** Build login/UI label from org + employee data — never hardcode company names. */
export function demoAccountLabel(account: DemoAccount): string {
  if (account.label) return account.label;
  if (account.role === 'super_admin') return 'Global Admin · Platform';

  const user = getEmployeeById(account.employeeId);
  const organization = user ? getOrganizationById(user.organizationId) : undefined;
  const orgName = organization?.name ?? 'Organization';
  const branchId = account.branchId ?? user?.branchId;
  const branch = branchId ? getBranchById(branchId) : undefined;
  const person = user ? `${user.firstName} ${user.lastName}` : 'User';

  if (account.role === 'org_admin') return `Org Admin · ${orgName}`;
  if (account.role === 'branch_admin') {
    return `Branch Admin · ${branch?.name ?? orgName}`;
  }
  if (account.role === 'hr') return `HR · ${orgName}`;
  return `Employee · ${person} · ${orgName}`;
}

export function buildSession(email: string): AppSession | null {
  const account = resolveLoginAccount(email);
  if (!account) return null;

  const user = getEmployeeById(account.employeeId);
  if (!user) return null;

  const organization = getOrganizationById(user.organizationId);
  if (!organization) return null;

  const branchId =
    account.role === 'branch_admin' || account.role === 'employee'
      ? account.branchId ?? user.branchId
      : undefined;
  const branch = branchId ? getBranchById(branchId) : undefined;

  return {
    user,
    organization,
    role: account.role,
    branchId,
    branchName: branch?.name ?? user.branch,
    email: account.email,
    label: demoAccountLabel(account),
    isSuperAdmin: account.role === 'super_admin',
    isOrgAdmin: account.role === 'org_admin',
    isBranchAdmin: account.role === 'branch_admin',
    isEmployee: account.role === 'employee',
  };
}

/** Visible employees: self only unless View Employees grant (or admin/HR). */
export function getVisibleEmployees(session: AppSession): Employee[] {
  if (session.isSuperAdmin) return [];
  const orgPeople = getEmployeesByOrganization(session.organization.id);

  if (session.isEmployee) {
    if (!canViewEmployeeDirectory(session)) return [session.user];
    return orgPeople;
  }

  if (session.isBranchAdmin && session.branchId) {
    return orgPeople.filter((e) => e.branchId === session.branchId);
  }
  return orgPeople;
}

/** Routes / modules reserved for org & branch admins (not Global Admin). */
export function isAdminRole(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin;
}

/** Org Admin assigns Branch Admin / HR / Employee roles inside their company. */
export function canAssignRoles(session: AppSession): boolean {
  return session.isOrgAdmin;
}

export function getVisibleEmployeeIds(session: AppSession): Set<string> {
  return new Set(getVisibleEmployees(session).map((e) => e.id));
}

export function getVisibleBranches(session: AppSession): Branch[] {
  if (session.isSuperAdmin) return [];
  const orgBranches = getBranchesByOrganization(session.organization.id);
  if ((session.isBranchAdmin || session.isEmployee) && session.branchId) {
    return orgBranches.filter((b) => b.id === session.branchId);
  }
  return orgBranches;
}

export function getVisibleShifts(session: AppSession): Shift[] {
  const orgShifts = getShiftsByOrganization(session.organization.id);
  if (session.isBranchAdmin && session.branchId) {
    return orgShifts.filter((s) => s.branchId === session.branchId);
  }
  return orgShifts;
}

export function getVisibleProjects(session: AppSession): Project[] {
  const orgProjects = projects.filter(
    (p) => p.organizationId === session.organization.id,
  );
  if (session.isBranchAdmin && session.branchId) {
    return orgProjects.filter((p) => p.branchId === session.branchId);
  }
  return orgProjects;
}

export function getVisibleAttendance(session: AppSession): AttendanceRecord[] {
  const ids = getVisibleEmployeeIds(session);
  return attendanceRecords.filter((r) => ids.has(r.employeeId));
}

export function getVisibleLeaveRequests(session: AppSession): LeaveRequest[] {
  const ids = getVisibleEmployeeIds(session);
  return getLeaveRequests().filter((r) => ids.has(r.employeeId));
}

/** Path prefix → module id for employee path checks */
const PATH_MODULE: Record<string, HrmsModuleId> = {
  '/employees': 'employees',
  '/my-team': 'myteam',
  '/time-attend': 'timeattend',
  '/attendance': 'attendance',
  '/leave': 'leave',
  '/timesheets': 'timesheets',
  '/finance': 'finance',
  '/discussions': 'discussions',
  '/payslips': 'payroll',
  '/organization': 'organization',
  '/projects': 'projects',
  '/assets': 'assets',
  '/reports': 'reports',
  '/settings': 'settings',
};

/** Nav paths employees may open by default (before custom grants). */
export const EMPLOYEE_NAV_PATHS = new Set([
  '/',
  '/me',
  '/timesheets',
  '/attendance',
  '/leave',
  '/finance',
  '/payslips',
  '/assets',
  '/discussions',
  '/my-team',
]);

export function canAccessPath(session: AppSession, path: string): boolean {
  if (!session.isEmployee) return true;
  if (canViewEmployeeDirectory(session) && path.startsWith('/employees')) return true;
  if (path.startsWith('/employees/') && path.includes(session.user.id)) return true;
  if (path === `/employees/${session.user.id}`) return true;
  const base = '/' + path.split('/').filter(Boolean)[0];
  if (path === '/' || base === '/me') return true;
  const moduleId = PATH_MODULE[base];
  if (moduleId) {
    if (moduleId === 'employees') return canViewEmployeeDirectory(session);
    return hasModuleAccess(session, moduleId);
  }
  return EMPLOYEE_NAV_PATHS.has(path) || EMPLOYEE_NAV_PATHS.has(base);
}

export function roleLabel(role: AppRole): string {
  if (role === 'super_admin') return 'Global Admin';
  if (role === 'org_admin') return 'Org Admin';
  if (role === 'branch_admin') return 'Branch Admin';
  if (role === 'hr') return 'HR';
  return 'Employee';
}

interface SessionContextValue {
  session: AppSession;
  /** false after logout / first visit — show login page */
  isAuthenticated: boolean;
  accounts: DemoAccount[];
  signIn: (email: string, password?: string) => boolean;
  signOut: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/** Placeholder only while logged out (layouts redirect before using it). */
function loggedOutPlaceholderSession(): AppSession {
  const organization = organizations[0]!;
  const user = getEmployeeById('emp-000')!;
  return {
    user,
    organization,
    role: 'employee',
    email: '',
    label: 'Signed out',
    isSuperAdmin: false,
    isOrgAdmin: false,
    isBranchAdmin: false,
    isEmployee: true,
  };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(readStoredEmail);

  const authenticatedSession = useMemo(() => {
    if (!email) return null;
    return buildSession(email);
  }, [email]);

  const session = useMemo(
    () => authenticatedSession ?? loggedOutPlaceholderSession(),
    [authenticatedSession],
  );

  const signIn = useCallback((nextEmail: string, password = '') => {
    const demo = findDemoAccount(nextEmail);
    if (demo) {
      try {
        localStorage.setItem(STORAGE_KEY, demo.email);
      } catch {
        /* ignore */
      }
      setEmail(demo.email);
      return true;
    }

    const created = findCreatedEmployeeByEmail(nextEmail);
    if (!created) return false;
    if (!isCreatedEmployeePasswordValid(password)) return false;

    const loginEmail = (created.workEmail || created.email).trim();
    try {
      localStorage.setItem(STORAGE_KEY, loginEmail);
    } catch {
      /* ignore */
    }
    setEmail(loginEmail);
    return true;
  }, []);

  const signOut = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, LOGGED_OUT_SENTINEL);
    } catch {
      /* ignore */
    }
    setEmail(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      isAuthenticated: authenticatedSession != null,
      accounts: demoAccounts,
      signIn,
      signOut,
    }),
    [session, authenticatedSession, signIn, signOut],
  );

  return createElement(SessionContext.Provider, { value }, children);
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within SessionProvider');
  }
  return ctx;
}

/** Static fallback for non-React bootstrap (defaults to active mock account). */
export function getCurrentSession(): AppSession {
  const stored = readStoredEmail();
  if (stored) {
    const built = buildSession(stored);
    if (built) return built;
  }
  return buildSession(sessionJson.activeEmail)!;
}

/** @deprecated Prefer useSession().session — kept for any leftover static reads */
export const currentSession = getCurrentSession();
