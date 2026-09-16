import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Branch, Employee, Organization, Shift } from '@/shared/types';
import type {
  AppRole,
  OrgSubscription,
  RoleAssignment,
  SubscriptionPlan,
} from './session';
import {
  CREATED_EMPLOYEE_DEFAULT_PASSWORD,
  findDemoAccount,
} from './session';
import { organizations as seedOrganizations, saveCreatedBranch, saveCreatedShift } from './organization';
import { findCreatedEmployeeByEmail, saveCreatedEmployee } from './createdEmployees';
import platformJson from '@/shared/mock/platform.json';
import { appToday } from './dashboard';
import { addDays, addMonths, addYears, format, parseISO } from 'date-fns';

export const PLATFORM_ORG_ID = 'org-platform';

const platformOrg = seedOrganizations.find((o) => o.id === PLATFORM_ORG_ID);

/** Single source for platform logo / nav / auth branding (from organizations mock). */
export const platformBranding = {
  organizationId: PLATFORM_ORG_ID,
  name: platformOrg?.name ?? 'HRMS Platform',
  legalName: platformOrg?.legalName ?? 'HRMS Platform Operations Pvt. Ltd.',
  code: platformOrg?.code ?? 'PLT',
  brandLetter: (platformOrg?.code ?? 'P').charAt(0),
  globalAdminSubtitle: 'Global Admin',
} as const;

export function isCustomerOrganization(org: Organization) {
  return org.id !== PLATFORM_ORG_ID && org.status === 'Active';
}

const ORGS_KEY = 'hrms-created-orgs';
const ROLES_KEY = 'hrms-role-assignments';
const SUBS_KEY = 'hrms-subscriptions';

export const subscriptionPlans = platformJson.plans as SubscriptionPlan[];
export const seedSubscriptions = platformJson.subscriptions as OrgSubscription[];
export const seedRoleAssignments = platformJson.roleAssignments as RoleAssignment[];
export const billingCycleOptions = platformJson.billingCycleOptions as Array<{
  label: string;
  value: 'Monthly' | 'Annual';
}>;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function daysUntil(iso: string) {
  const end = new Date(iso + 'T00:00:00').getTime();
  const now = new Date(`${appToday}T00:00:00`).getTime();
  return Math.ceil((end - now) / 86400000);
}

export function subscriptionHealth(sub: OrgSubscription) {
  const days = daysUntil(sub.endDate);
  if (sub.status === 'Expired' || days < 0) return { label: 'Expired', tone: 'danger' as const, days };
  if (sub.status === 'Trial') return { label: 'Trial', tone: 'warning' as const, days };
  if (days <= 30) return { label: 'Expiring soon', tone: 'warning' as const, days };
  return { label: 'Active', tone: 'success' as const, days };
}

function capitalize(value: string) {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function nameFromAdminEmail(email: string): { firstName: string; lastName: string } {
  const local = (email.split('@')[0] || 'org').trim();
  const parts = local.split(/[._+-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return {
      firstName: capitalize(parts[0]!),
      lastName: parts.slice(1).map(capitalize).join(' '),
    };
  }
  return { firstName: capitalize(parts[0] || 'Org'), lastName: 'Admin' };
}

export type CreateOrganizationInput = {
  name: string;
  legalName: string;
  code: string;
  country: string;
  industry: string;
  planId: string;
  seats: number;
  billingCycle: 'Monthly' | 'Annual';
  /** Required — provisioned Org Admin login email */
  orgAdminEmail: string;
};

export type CreateOrganizationResult = {
  organization: Organization;
  admin: Employee;
  adminEmail: string;
  adminPassword: string;
  hqBranch: Branch;
};

interface PlatformContextValue {
  allOrganizations: Organization[];
  /** Customer companies using the product (excludes platform HQ). */
  customerOrganizations: Organization[];
  subscriptions: OrgSubscription[];
  roleAssignments: RoleAssignment[];
  plans: SubscriptionPlan[];
  createOrganization: (input: CreateOrganizationInput) => CreateOrganizationResult;
  assignRole: (input: {
    employeeId: string;
    role: AppRole;
    organizationId: string;
    branchId?: string;
  }) => void;
  getEmployeeRole: (employeeId: string) => AppRole | undefined;
}

function mergeById<T extends { id: string }>(seed: T[], stored: T[]): T[] {
  const ids = new Set(stored.map((s) => s.id));
  return [...stored, ...seed.filter((s) => !ids.has(s.id))];
}

function mergeRoles(seed: RoleAssignment[], stored: RoleAssignment[]): RoleAssignment[] {
  const keys = new Set(stored.map((r) => r.employeeId));
  return [...stored, ...seed.filter((r) => !keys.has(r.employeeId))];
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [createdOrgs, setCreatedOrgs] = useState<Organization[]>(() =>
    readJson(ORGS_KEY, []),
  );
  const [subscriptions, setSubscriptions] = useState<OrgSubscription[]>(() =>
    mergeById(seedSubscriptions, readJson(SUBS_KEY, seedSubscriptions)),
  );
  const [roleAssignments, setRoleAssignments] = useState<RoleAssignment[]>(() =>
    mergeRoles(seedRoleAssignments, readJson(ROLES_KEY, seedRoleAssignments)),
  );

  const allOrganizations = useMemo(() => {
    const ids = new Set(seedOrganizations.map((o) => o.id));
    return [...seedOrganizations, ...createdOrgs.filter((o) => !ids.has(o.id))];
  }, [createdOrgs]);

  const customerOrganizations = useMemo(
    () => allOrganizations.filter(isCustomerOrganization),
    [allOrganizations],
  );

  const visibleSubscriptions = useMemo(() => {
    const activeIds = new Set(customerOrganizations.map((o) => o.id));
    return subscriptions.filter((s) => activeIds.has(s.organizationId));
  }, [subscriptions, customerOrganizations]);

  const createOrganization = useCallback((input: CreateOrganizationInput): CreateOrganizationResult => {
    const adminEmail = input.orgAdminEmail.trim().toLowerCase();
    if (!adminEmail || !adminEmail.includes('@')) {
      throw new Error('Org Admin email is required');
    }
    if (findDemoAccount(adminEmail) || findCreatedEmployeeByEmail(adminEmail)) {
      throw new Error('That email is already in use');
    }

    const plan = subscriptionPlans.find((p) => p.id === input.planId) ?? subscriptionPlans[0];
    const id = `org-${Date.now()}`;
    const code = input.code.trim().toUpperCase() || 'ORG';
    const orgName = input.name.trim();
    const org: Organization = {
      id,
      name: orgName,
      legalName: input.legalName.trim() || orgName,
      code,
      country: input.country,
      industry: input.industry,
      founded: 2026,
      headquarters: input.country,
      website: `https://www.${code.toLowerCase()}.demo`,
      supportEmail: adminEmail,
      totalEmployees: 1,
      activeEmployees: 1,
      workWeek: 'Monday to Friday',
      payrollCycle: 'Monthly',
      financialYear: 'April to March',
      timezone: 'Asia/Kolkata',
      status: 'Active',
    };

    const hqBranch: Branch = {
      id: `branch-${code.toLowerCase()}-hq`,
      organizationId: id,
      name: `${orgName} HQ`,
      code: 'HQ',
      city: '—',
      state: '—',
      country: input.country || 'India',
      address: 'Head office',
      employees: 1,
      phone: '—',
      status: 'Active',
    };
    saveCreatedBranch(hqBranch);

    const hqShift: Shift = {
      id: `shift-${code.toLowerCase()}-hq-general`,
      organizationId: id,
      branchId: hqBranch.id,
      name: 'General',
      startTime: '09:00',
      endTime: '18:00',
      gracePeriod: '00:15',
      workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    };
    saveCreatedShift(hqShift);

    const { firstName, lastName } = nameFromAdminEmail(adminEmail);
    const adminId = `emp-orgadmin-${Date.now()}`;
    const admin: Employee = {
      id: adminId,
      employeeId: `${code}-ADMIN`,
      firstName,
      lastName,
      email: adminEmail,
      workEmail: adminEmail,
      phone: '—',
      organizationId: id,
      organizationName: orgName,
      branchId: hqBranch.id,
      branch: hqBranch.name,
      shiftId: hqShift.id,
      shiftName: hqShift.name,
      country: input.country || 'India',
      department: 'Administration',
      designation: 'Organization Administrator',
      team: 'Leadership',
      location: hqBranch.name,
      status: 'Active',
      joiningDate: appToday,
      reportingManager: '—',
      employmentType: 'Full-time',
      gender: '—',
      dateOfBirth: '',
    };
    saveCreatedEmployee(admin, {
      salaryRevisions: [],
      monthlySalary: [],
      bonuses: [],
      deductions: [],
    });

    const amount =
      input.billingCycle === 'Annual' ? plan.monthlyPrice * 12 : plan.monthlyPrice;

    const start = parseISO(appToday);
    const end =
      input.billingCycle === 'Annual' ? addYears(start, 1) : addMonths(start, 1);
    const sub: OrgSubscription = {
      id: `sub-${Date.now()}`,
      organizationId: id,
      organizationName: org.name,
      planId: plan.id,
      planName: plan.name,
      status: 'Active',
      seatsPurchased: input.seats || plan.seatLimit,
      seatsUsed: 1,
      billingCycle: input.billingCycle,
      amount,
      currency: plan.currency,
      startDate: appToday,
      endDate: format(addDays(end, -1), 'yyyy-MM-dd'),
      autoRenew: true,
      purchasedOn: appToday,
    };

    setCreatedOrgs((prev) => {
      const next = [...prev, org];
      writeJson(ORGS_KEY, next);
      return next;
    });
    setSubscriptions((prev) => {
      const next = [sub, ...prev];
      writeJson(SUBS_KEY, next);
      return next;
    });
    setRoleAssignments((prev) => {
      const rest = prev.filter((r) => r.employeeId !== adminId);
      const next: RoleAssignment[] = [
        {
          employeeId: adminId,
          role: 'org_admin',
          organizationId: id,
        },
        ...rest,
      ];
      writeJson(ROLES_KEY, next);
      return next;
    });

    return {
      organization: org,
      admin,
      adminEmail,
      adminPassword: CREATED_EMPLOYEE_DEFAULT_PASSWORD,
      hqBranch,
    };
  }, []);

  const assignRole = useCallback(
    (input: {
      employeeId: string;
      role: AppRole;
      organizationId: string;
      branchId?: string;
    }) => {
      setRoleAssignments((prev) => {
        const rest = prev.filter((r) => r.employeeId !== input.employeeId);
        const next: RoleAssignment[] = [
          {
            employeeId: input.employeeId,
            role: input.role,
            organizationId: input.organizationId,
            branchId: input.branchId,
          },
          ...rest,
        ];
        writeJson(ROLES_KEY, next);
        return next;
      });
    },
    [],
  );

  const getEmployeeRole = useCallback(
    (employeeId: string) => roleAssignments.find((r) => r.employeeId === employeeId)?.role,
    [roleAssignments],
  );

  const value = useMemo(
    () => ({
      allOrganizations,
      customerOrganizations,
      subscriptions: visibleSubscriptions,
      roleAssignments,
      plans: subscriptionPlans,
      createOrganization,
      assignRole,
      getEmployeeRole,
    }),
    [
      allOrganizations,
      customerOrganizations,
      visibleSubscriptions,
      roleAssignments,
      createOrganization,
      assignRole,
      getEmployeeRole,
    ],
  );

  return createElement(PlatformContext.Provider, { value }, children);
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
