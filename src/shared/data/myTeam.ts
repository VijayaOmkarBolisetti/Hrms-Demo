import type { Employee, LeaveRequest, LeaveStatus } from '@/shared/types';
import myTeamJson from '@/shared/mock/myTeam.json';
import { parseISO } from 'date-fns';
import { getEmployeeById, getEmployeesByOrganization } from './employees';
import { getLeaveRequests, setLeaveRequestStatus } from './leaves';
import { getVisibleEmployees, type AppSession } from './session';
import { fullName } from '@/shared/utils/cn';

export type MyTeamClaimStatus = 'waiting' | 'approved' | 'past' | 'rejected' | 'advance';

export type MyTeamAttendanceBucket = 'onTime' | 'late' | 'wfh' | 'remote';

export type MyTeamClaim = {
  id: string;
  claimNumber: string;
  title: string;
  employeeId: string;
  employeeName: string;
  designation: string;
  department: string;
  location: string;
  expenses: string;
  approvedAmount: string;
  status: MyTeamClaimStatus;
  claimStatus: string;
  actionTakenBy: string;
  waitingOn: string;
};

export type MyTeamLeavePerson = {
  employeeId: string;
  name: string;
  designation: string;
  leaveType?: string;
  days?: number;
};

export type MyTeamLeaveBalanceRow = {
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  location: string;
  sick: string;
  paid: string;
  unpaid: string;
  casual: string;
  compOff: string;
};

export type MyTeamAttendanceEntry = {
  employeeId: string;
  scheduledIn: string;
  arrivedAt: string;
  lateBy: string | null;
  note?: string | null;
};

export type MyTeamAttendanceRow = {
  employee: Employee;
  scheduledIn: string;
  arrivedAt: string;
  lateBy: string | null;
  note?: string | null;
};

const CLAIMS_STORAGE_KEY = 'hrmss-my-team-claims-v2';

export const WAITING_ON_BRANCH = 'Branch Admin';
export const WAITING_ON_ORG = 'Org Admin';

export const myTeamCopy = myTeamJson.copy;
export const myTeamClaimsSeed = myTeamJson.claims as MyTeamClaim[];
export const myTeamLeaveOverview = myTeamJson.leaveOverview;

/** @deprecated Prefer getMyTeamClaims() */
export const myTeamClaims = myTeamClaimsSeed;

const attendanceBuckets = myTeamJson.attendanceBuckets as unknown as Record<
  MyTeamAttendanceBucket,
  MyTeamAttendanceEntry[]
>;

export const myTeamAttendanceStats = {
  onTime: attendanceBuckets.onTime.length,
  late: attendanceBuckets.late.length,
  wfh: attendanceBuckets.wfh.length,
  remote: attendanceBuckets.remote.length,
};

export const MY_TEAM_ADMIN_TAB_IDS = [
  'summary',
  'attendance',
  'leave',
  'reimbursement',
  'timesheets',
] as const;

export const MY_TEAM_TIMESHEET_SUBTABS = ['team', 'approvals'] as const;

export type MyTeamTimesheetSubtab = (typeof MY_TEAM_TIMESHEET_SUBTABS)[number];

export const MY_TEAM_EMPLOYEE_TAB_IDS = ['summary'] as const;

export type MyTeamTabId =
  | (typeof MY_TEAM_ADMIN_TAB_IDS)[number]
  | (typeof MY_TEAM_EMPLOYEE_TAB_IDS)[number];

export const MY_TEAM_REIMBURSEMENT_SUBTABS = [
  'waiting',
  'approved',
  'past',
  'past-advances',
  'rejected',
] as const;

export type MyTeamReimbursementSubtab = (typeof MY_TEAM_REIMBURSEMENT_SUBTABS)[number];

export const ATTENDANCE_BUCKET_LABELS: Record<MyTeamAttendanceBucket, string> = {
  onTime: myTeamCopy.onTime,
  late: myTeamCopy.lateArrivals,
  wfh: myTeamCopy.wfhOnDuty,
  remote: myTeamCopy.remoteClockIns,
};

function readStoredClaims(): MyTeamClaim[] | null {
  try {
    const raw = localStorage.getItem(CLAIMS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MyTeamClaim[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function persistClaims(claims: MyTeamClaim[]) {
  localStorage.setItem(CLAIMS_STORAGE_KEY, JSON.stringify(claims));
}

function seedClaims(): MyTeamClaim[] {
  return myTeamClaimsSeed.map((c) => ({ ...c }));
}

export function getMyTeamClaims(): MyTeamClaim[] {
  return readStoredClaims() ?? seedClaims();
}

export function canAccessMyTeamAdminTabs(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
}

/** Org admin can switch to organization-wide team view. */
export function canAccessOrganizationTeam(session: AppSession): boolean {
  return session.isOrgAdmin;
}

export type MyTeamScope = 'my-team' | 'organization';

export const MY_TEAM_SCOPE_IDS = ['my-team', 'organization'] as const;

/**
 * My Team → direct reports (org admin) or branch-visible people (branch/HR).
 * Organization → entire org (org admin only).
 */
export function getMyTeamScopeMembers(session: AppSession, scope: MyTeamScope): Employee[] {
  const orgPeople = getEmployeesByOrganization(session.organization.id).filter(
    (e) => e.status === 'Active' || e.status === 'Probation',
  );

  if (scope === 'organization' && session.isOrgAdmin) {
    return orgPeople;
  }

  if (session.isEmployee || session.isOrgAdmin) {
    return orgPeople.filter((e) => e.reportingManagerId === session.user.id);
  }

  return getVisibleEmployees(session);
}

/** @deprecated Prefer getMyTeamScopeMembers(session, 'my-team') */
export function getMyTeamMembers(session: AppSession): Employee[] {
  return getMyTeamScopeMembers(session, 'my-team');
}

export function getMyTeamPeers(session: AppSession): Employee[] {
  const orgPeople = getEmployeesByOrganization(session.organization.id);
  const me = session.user;
  return orgPeople.filter(
    (e) =>
      e.id !== me.id &&
      e.department === me.department &&
      e.branchId === me.branchId,
  );
}

export function getMyTeamClaimsByStatus(
  status: MyTeamClaimStatus,
  employeeIds?: Set<string>,
): MyTeamClaim[] {
  return getMyTeamClaims().filter((c) => {
    if (c.status !== status) return false;
    if (!employeeIds) return true;
    if (employeeIds.has(c.employeeId)) return true;
    const emp = getEmployeeById(c.employeeId);
    return emp ? employeeIds.has(emp.id) : false;
  });
}

function isBranchWaitingStage(waitingOn: string): boolean {
  const value = waitingOn.trim().toLowerCase();
  return value === 'branch admin' || value === 'manager' || value === 'hr';
}

function isOrgWaitingStage(waitingOn: string): boolean {
  const value = waitingOn.trim().toLowerCase();
  return value === 'org admin' || value === 'global admin';
}

export function canApproveMyTeamClaim(claim: MyTeamClaim, session: AppSession): boolean {
  if (claim.status !== 'waiting') return false;
  if (session.isOrgAdmin) return isOrgWaitingStage(claim.waitingOn);
  if (session.isBranchAdmin || session.role === 'hr') {
    return isBranchWaitingStage(claim.waitingOn);
  }
  return false;
}

export function canRejectMyTeamClaim(claim: MyTeamClaim, session: AppSession): boolean {
  return canApproveMyTeamClaim(claim, session);
}

function actorLabel(session: AppSession): string {
  if (session.isOrgAdmin) return 'Org Admin';
  if (session.isBranchAdmin) return 'Branch Admin';
  if (session.role === 'hr') return 'HR';
  return fullName(session.user.firstName, session.user.lastName);
}

export function approveMyTeamClaim(
  claimId: string,
  session: AppSession,
): { ok: boolean; message: string; claim?: MyTeamClaim } {
  const claims = getMyTeamClaims();
  const index = claims.findIndex((c) => c.id === claimId);
  if (index < 0) return { ok: false, message: 'Claim not found' };
  const claim = claims[index]!;
  if (!canApproveMyTeamClaim(claim, session)) {
    return { ok: false, message: 'You cannot approve this claim at this stage' };
  }

  const actor = actorLabel(session);
  let next: MyTeamClaim;

  if (session.isOrgAdmin && isOrgWaitingStage(claim.waitingOn)) {
    next = {
      ...claim,
      status: 'approved',
      claimStatus: 'Approved',
      approvedAmount: claim.expenses,
      actionTakenBy: actor,
      waitingOn: '—',
    };
  } else {
    next = {
      ...claim,
      status: 'waiting',
      claimStatus: 'Pending',
      actionTakenBy: actor,
      waitingOn: WAITING_ON_ORG,
    };
  }

  claims[index] = next;
  persistClaims(claims);
  return {
    ok: true,
    claim: next,
    message:
      next.status === 'approved'
        ? 'Claim approved'
        : 'Approved — waiting for Org Admin',
  };
}

export function rejectMyTeamClaim(
  claimId: string,
  session: AppSession,
): { ok: boolean; message: string; claim?: MyTeamClaim } {
  const claims = getMyTeamClaims();
  const index = claims.findIndex((c) => c.id === claimId);
  if (index < 0) return { ok: false, message: 'Claim not found' };
  const claim = claims[index]!;
  if (!canRejectMyTeamClaim(claim, session)) {
    return { ok: false, message: 'You cannot reject this claim at this stage' };
  }

  const next: MyTeamClaim = {
    ...claim,
    status: 'rejected',
    claimStatus: 'Rejected',
    approvedAmount: 'INR 0',
    actionTakenBy: actorLabel(session),
    waitingOn: '—',
  };
  claims[index] = next;
  persistClaims(claims);
  return { ok: true, claim: next, message: 'Claim rejected' };
}

export function getPendingMyTeamLeaves(
  session: AppSession,
  employeeIds?: Set<string>,
): LeaveRequest[] {
  const teamIds = employeeIds ?? new Set(getMyTeamMembers(session).map((e) => e.id));
  return getLeaveRequests()
    .filter((r) => r.status === 'Pending' && teamIds.has(r.employeeId))
    .slice(0, 20);
}

export function canApproveMyTeamLeave(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
}

export function decideMyTeamLeave(
  requestId: string,
  status: Extract<LeaveStatus, 'Approved' | 'Rejected'>,
  session: AppSession,
  employeeIds?: Set<string>,
): { ok: boolean; message: string; request?: LeaveRequest } {
  if (!canApproveMyTeamLeave(session)) {
    return { ok: false, message: 'Only admins can approve leave' };
  }
  const pending = getPendingMyTeamLeaves(session, employeeIds);
  const target = pending.find((r) => r.id === requestId);
  if (!target) return { ok: false, message: 'Leave request not found' };

  const updated = setLeaveRequestStatus(requestId, status, actorLabel(session));
  if (!updated) return { ok: false, message: 'Leave request not found' };
  return {
    ok: true,
    request: updated,
    message: status === 'Approved' ? 'Leave approved' : 'Leave rejected',
  };
}

export function getAttendanceBucketEmployees(
  bucket: MyTeamAttendanceBucket,
  team: Employee[],
): MyTeamAttendanceRow[] {
  const entries = attendanceBuckets[bucket] ?? [];
  const teamIds = new Set(team.map((e) => e.id));

  const rows: MyTeamAttendanceRow[] = [];
  for (const entry of entries) {
    const employee = getEmployeeById(entry.employeeId);
    if (!employee) continue;
    rows.push({
      employee,
      scheduledIn: entry.scheduledIn,
      arrivedAt: entry.arrivedAt,
      lateBy: entry.lateBy,
      note: entry.note ?? null,
    });
  }

  const scoped = rows.filter((row) => teamIds.has(row.employee.id));
  if (scoped.length > 0) return scoped;

  if (bucket === 'onTime') {
    return team.slice(0, 1).map((employee) => ({
      employee,
      scheduledIn: '09:30 AM',
      arrivedAt: '09:25 AM',
      lateBy: null,
      note: 'On time',
    }));
  }
  if (bucket === 'late') {
    return team.slice(1, Math.min(8, team.length)).map((employee, index) => ({
      employee,
      scheduledIn: '09:30 AM',
      arrivedAt: `09:${40 + index} AM`,
      lateBy: `${10 + index * 5} mins`,
      note: null,
    }));
  }
  return [];
}

export function getMyTeamAttendanceStatsForTeam(team: Employee[]) {
  return {
    onTime: getAttendanceBucketEmployees('onTime', team).length,
    late: getAttendanceBucketEmployees('late', team).length,
    wfh: getAttendanceBucketEmployees('wfh', team).length,
    remote: getAttendanceBucketEmployees('remote', team).length,
  };
}

export type TeamCalendarDayStatus =
  | 'working'
  | 'wfh'
  | 'on_duty'
  | 'paid_leave'
  | 'unpaid_leave'
  | 'no_attendance_leave'
  | 'weekly_off'
  | 'holiday';

export type TeamCalendarDayMarker = 'leave' | 'multi_leave' | 'wfh_od' | null;

export const TEAM_CALENDAR_LEGEND: Array<{
  id: TeamCalendarDayStatus;
  label: string;
  swatchClass: string;
}> = [
  { id: 'wfh', label: 'Work from home', swatchClass: 'bg-violet-500' },
  { id: 'on_duty', label: 'On duty', swatchClass: 'bg-pink-400' },
  { id: 'paid_leave', label: 'Paid Leave', swatchClass: 'bg-teal-500' },
  { id: 'unpaid_leave', label: 'Unpaid Leave', swatchClass: 'bg-amber-200' },
  { id: 'no_attendance_leave', label: 'Leave due to No Attendance', swatchClass: 'bg-red-500' },
  { id: 'weekly_off', label: 'Weekly off', swatchClass: 'bg-amber-400' },
  { id: 'holiday', label: 'Holiday', swatchClass: 'bg-emerald-500' },
];

export const TEAM_CALENDAR_MARKER_LEGEND: Array<{
  id: NonNullable<TeamCalendarDayMarker>;
  label: string;
  dotClass: string;
}> = [
  { id: 'leave', label: 'Someone on Leave', dotClass: 'bg-sky-500' },
  { id: 'multi_leave', label: 'Multiple Leave on a day', dotClass: 'bg-red-500' },
  { id: 'wfh_od', label: 'Someone on WFH/OD', dotClass: 'bg-surface-400' },
];

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

/** Deterministic mock day status for team calendar cells. */
export function getTeamCalendarDayStatus(
  employeeId: string,
  dateKey: string,
): TeamCalendarDayStatus {
  const d = parseISO(dateKey);
  const dow = d.getDay(); // 0 Sun … 6 Sat
  if (dow === 0 || dow === 6) return 'weekly_off';

  // Fixed holiday mock in July
  if (dateKey.endsWith('-04') || dateKey.endsWith('-22')) return 'holiday';

  const n = hashSeed(`${employeeId}:${dateKey}`) % 20;
  if (n === 0) return 'paid_leave';
  if (n === 1) return 'wfh';
  if (n === 2) return 'on_duty';
  if (n === 3) return 'unpaid_leave';
  if (n === 4) return 'no_attendance_leave';
  return 'working';
}

export function getTeamCalendarDayMarker(
  members: Employee[],
  dateKey: string,
): TeamCalendarDayMarker {
  let leaveCount = 0;
  let wfhOd = 0;
  for (const m of members) {
    const status = getTeamCalendarDayStatus(m.id, dateKey);
    if (
      status === 'paid_leave' ||
      status === 'unpaid_leave' ||
      status === 'no_attendance_leave'
    ) {
      leaveCount += 1;
    }
    if (status === 'wfh' || status === 'on_duty') wfhOd += 1;
  }
  if (leaveCount >= 2) return 'multi_leave';
  if (leaveCount === 1) return 'leave';
  if (wfhOd > 0) return 'wfh_od';
  return null;
}

export function myTeamMemberLabel(employee: Employee): string {
  return fullName(employee.firstName, employee.lastName);
}
