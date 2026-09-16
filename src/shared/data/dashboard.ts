import type {
  Activity,
  Announcement,
  Birthday,
  BranchLeavePolicy,
  DashboardNewsItem,
  Holiday,
  LeaveIntimateMode,
  NotificationItem,
  SelectOption,
  StatMetric,
} from '@/shared/types';
import type { AppSession } from './session';
import { getEmployeeById } from './employees';
import { getBranchesByOrganization, getBranchById, organizations } from './organization';
import { fullName } from '@/shared/utils/cn';
import dashboardJson from '@/shared/mock/dashboard.json';

type BirthdaySeed = Pick<Birthday, 'id' | 'employeeId' | 'date' | 'type' | 'years'>;

const HOLIDAYS_STORAGE_KEY = 'hrmss-dashboard-holidays-v2';
const LEAVE_POLICY_STORAGE_KEY = 'hrmss-leave-intimate-policies';

function enrichBirthday(seed: BirthdaySeed): Birthday | null {
  const emp = getEmployeeById(seed.employeeId);
  if (!emp) return null;
  return {
    ...seed,
    name: fullName(emp.firstName, emp.lastName),
    department: emp.department,
    avatar: emp.avatar,
  };
}

function resolveHolidayOrganizationId(raw: Holiday): string {
  if (raw.organizationId) return raw.organizationId;
  if (raw.branchId) {
    const branch = getBranchById(raw.branchId);
    if (branch?.organizationId) return branch.organizationId;
  }
  return organizations[0]?.id ?? '';
}

function normalizeHoliday(raw: Holiday): Holiday {
  return {
    ...raw,
    organizationId: resolveHolidayOrganizationId(raw),
    scope: raw.scope ?? 'org',
  };
}

function readStoredHolidays(): Holiday[] | null {
  try {
    const raw = localStorage.getItem(HOLIDAYS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Holiday[];
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalizeHoliday);
  } catch {
    return null;
  }
}

function persistHolidays(list: Holiday[]) {
  localStorage.setItem(HOLIDAYS_STORAGE_KEY, JSON.stringify(list));
}

function seedHolidays(): Holiday[] {
  return (dashboardJson.holidays as Holiday[]).map(normalizeHoliday);
}

export function getAllHolidays(): Holiday[] {
  return readStoredHolidays() ?? seedHolidays();
}

/** @deprecated Prefer getAllHolidays / getVisibleHolidays — kept for existing imports */
export const holidays = getAllHolidays();

export const seedAnnouncements = dashboardJson.announcements as Announcement[];
export const announcements = seedAnnouncements;
export const activities = dashboardJson.activities as Activity[];
export const birthdays = (dashboardJson.birthdays as BirthdaySeed[])
  .map(enrichBirthday)
  .filter((b): b is Birthday => b != null);
export const notifications = dashboardJson.notifications as NotificationItem[];
export const quickStats = dashboardJson.quickStats as StatMetric[];
export const dashboardNews = (dashboardJson.news ?? []) as DashboardNewsItem[];
export const announcementPriorityOptions =
  dashboardJson.announcementPriorityOptions as SelectOption[];
export type WeekTimesheet = {
  dateRange: string;
  hours: number[];
};

export type Last30DaysProjectSlice = {
  code: string;
  label: string;
  pct: number;
  color: string;
  trackColor: string;
};

export type Last30DaysTimesheet = {
  submittedPct: number;
  projects: Last30DaysProjectSlice[];
  pending: {
    label: string;
    pct: number;
    color: string;
    trackColor: string;
    daysPending: number;
    workingDays: number;
    hoursPending: number;
    hoursTotal: number;
  };
};

export const weekTimesheets = (dashboardJson.weekTimesheets ?? [
  {
    dateRange: '13-07-2026 - 19-07-2026',
    hours: [8.0, 7.5, 8.2, 9.0, 6.5, 1.5, 0],
  },
]) as WeekTimesheet[];
export const weekHours = weekTimesheets[0]?.hours ?? [8.0, 7.5, 8.2, 9.0, 6.5, 1.5, 0];
export const monthTimesheetPct = (dashboardJson.monthTimesheetPct ?? 78) as number;
export const last30DaysTimesheet = (dashboardJson.last30DaysTimesheet ?? {
  submittedPct: 28.4,
  projects: [
    { code: 'EMS', label: 'EMS', pct: 18.2, color: '#c4b5fd', trackColor: '#ede9fe' },
    { code: 'CEGM', label: 'CEGM', pct: 10.2, color: '#fda4af', trackColor: '#ffe4e6' },
  ],
  pending: {
    label: 'Pending',
    pct: 71.6,
    color: '#2dd4bf',
    trackColor: '#ccfbf1',
    daysPending: 16,
    workingDays: 22,
    hoursPending: 126,
    hoursTotal: 176,
  },
}) as Last30DaysTimesheet;
export const appToday = (dashboardJson.appToday ?? '2026-07-16') as string;

/**
 * Org announcements → everyone in the company.
 * Branch announcements → only that branch.
 * Org admin sees all (org + every branch).
 */
export function getVisibleAnnouncements(
  session: AppSession,
  list: Announcement[],
): Announcement[] {
  return list
    .filter((a) => {
      if (a.scope === 'org') return true;
      if (session.isOrgAdmin) return true;
      const myBranch = session.branchId ?? session.user.branchId;
      return Boolean(a.branchId) && a.branchId === myBranch;
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function canManageAnnouncements(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin;
}

export function canManageDashboardSettings(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin;
}

/**
 * Org holidays → everyone in that company.
 * Branch holidays → that branch only (org admin sees all org holidays when managing).
 */
export function getVisibleHolidays(session: AppSession, list?: Holiday[]): Holiday[] {
  const all = list ?? getAllHolidays();
  const orgId = session.organization.id;
  const myBranch = session.branchId ?? session.user.branchId;
  return all
    .filter((h) => {
      if (h.organizationId !== orgId) return false;
      if (h.scope === 'org' || !h.scope) return true;
      if (session.isOrgAdmin) return true;
      return Boolean(h.branchId) && h.branchId === myBranch;
    })
    .sort((a, b) => (a.date > b.date ? 1 : -1));
}

/** Holidays an admin can edit in Dashboard Settings / Time Attend */
export function getManageableHolidays(session: AppSession): Holiday[] {
  const all = getAllHolidays().filter((h) => h.organizationId === session.organization.id);
  if (session.isOrgAdmin) return [...all].sort((a, b) => (a.date > b.date ? 1 : -1));
  const myBranch = session.branchId ?? session.user.branchId;
  return all
    .filter((h) => h.scope === 'branch' && h.branchId === myBranch)
    .sort((a, b) => (a.date > b.date ? 1 : -1));
}

export function upsertHoliday(holiday: Holiday): Holiday[] {
  const all = getAllHolidays();
  const idx = all.findIndex((h) => h.id === holiday.id);
  const next =
    idx === -1
      ? [holiday, ...all]
      : all.map((h) => (h.id === holiday.id ? holiday : h));
  persistHolidays(next);
  return next;
}

export function removeHoliday(id: string, session: AppSession): Holiday[] {
  const all = getAllHolidays();
  const target = all.find((h) => h.id === id);
  if (!target) return all;
  if (session.isBranchAdmin && (target.scope !== 'branch' || target.branchId !== session.branchId)) {
    return all;
  }
  const next = all.filter((h) => h.id !== id);
  persistHolidays(next);
  return next;
}

/** Named holiday lists used in Time Attend + onboarding (org + one per branch). */
export type HolidayListDef = {
  id: string;
  label: string;
  scope: 'org' | 'branch';
  branchId: string | null;
  branchName?: string;
};

export const ORG_HOLIDAY_LIST_ID = 'holidays-org';

export function holidayListIdForBranch(branchId: string): string {
  return `holidays-${branchId}`;
}

export function getHolidayLists(session: AppSession): HolidayListDef[] {
  const orgName = session.organization.name;
  const branches = getBranchesByOrganization(session.organization.id).filter(
    (b) => b.status === 'Active',
  );

  if (session.isBranchAdmin && session.branchId) {
    const branch = branches.find((b) => b.id === session.branchId);
    return [
      {
        id: holidayListIdForBranch(session.branchId),
        label: `${branch?.name ?? session.branchName ?? 'Branch'} Holidays`,
        scope: 'branch',
        branchId: session.branchId,
        branchName: branch?.name ?? session.branchName,
      },
    ];
  }

  const lists: HolidayListDef[] = [
    {
      id: ORG_HOLIDAY_LIST_ID,
      label: `${orgName} Holidays (All org)`,
      scope: 'org',
      branchId: null,
    },
  ];
  for (const branch of branches) {
    lists.push({
      id: holidayListIdForBranch(branch.id),
      label: `${branch.name} Holidays`,
      scope: 'branch',
      branchId: branch.id,
      branchName: branch.name,
    });
  }
  return lists;
}

/** Holidays that belong to a named list (branch list includes org-wide holidays too for calendar use). */
export function getHolidaysForList(
  listId: string,
  session: AppSession,
  opts?: { includeOrgInBranch?: boolean },
): Holiday[] {
  const all = getManageableHolidays(session);
  if (listId === ORG_HOLIDAY_LIST_ID || !listId) {
    return all.filter((h) => h.scope === 'org' || !h.scope);
  }
  const branchId = listId.startsWith('holidays-') ? listId.slice('holidays-'.length) : listId;
  const includeOrg = opts?.includeOrgInBranch ?? false;
  return all.filter((h) => {
    if (h.scope === 'branch' && h.branchId === branchId) return true;
    if (includeOrg && (h.scope === 'org' || !h.scope)) return true;
    return false;
  });
}

/** Onboarding Holiday List dropdown — org list + selected branch list. */
export function getHolidayListOptionsForBranch(
  branchId: string | null | undefined,
  session: AppSession,
): SelectOption[] {
  const orgName = session.organization.name;
  const options: SelectOption[] = [
    { label: `${orgName} Holidays (All org)`, value: ORG_HOLIDAY_LIST_ID },
  ];
  if (!branchId) return options;
  const branch = getBranchById(branchId);
  if (branch) {
    options.push({
      label: `${branch.name} Holidays`,
      value: holidayListIdForBranch(branch.id),
    });
  }
  return options;
}

function readLeavePolicies(): BranchLeavePolicy[] {
  try {
    const raw = localStorage.getItem(LEAVE_POLICY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BranchLeavePolicy[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistLeavePolicies(list: BranchLeavePolicy[]) {
  localStorage.setItem(LEAVE_POLICY_STORAGE_KEY, JSON.stringify(list));
}

export function getLeaveIntimatePolicy(branchId: string | null | undefined): BranchLeavePolicy {
  const id = branchId || '';
  const found = readLeavePolicies().find((p) => p.branchId === id);
  return (
    found ?? {
      branchId: id,
      intimateMode: 'employee_choice' as LeaveIntimateMode,
    }
  );
}

export function setLeaveIntimatePolicy(policy: BranchLeavePolicy): BranchLeavePolicy[] {
  const all = readLeavePolicies();
  const idx = all.findIndex((p) => p.branchId === policy.branchId);
  const next =
    idx === -1 ? [...all, policy] : all.map((p) => (p.branchId === policy.branchId ? policy : p));
  persistLeavePolicies(next);
  return next;
}

export function getLeavePoliciesForAdmin(session: AppSession): BranchLeavePolicy[] {
  const branches = getBranchesByOrganization(session.organization.id).filter(
    (b) => b.status === 'Active',
  );
  const scoped =
    session.isBranchAdmin && session.branchId
      ? branches.filter((b) => b.id === session.branchId)
      : branches;
  return scoped.map((b) => {
    const existing = getLeaveIntimatePolicy(b.id);
    return { ...existing, branchId: b.id, branchName: b.name };
  });
}

export function getEmployeeLeaveIntimateMode(session: AppSession): LeaveIntimateMode {
  const branchId = session.branchId ?? session.user.branchId;
  return getLeaveIntimatePolicy(branchId).intimateMode;
}
