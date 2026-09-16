import type { Shift } from '@/shared/types';
import timeAttendCopyJson from '@/shared/mock/timeAttendCopy.json';
import timeAttendDashboardJson from '@/shared/mock/timeAttendDashboard.json';
import timeAttendApprovalsJson from '@/shared/mock/timeAttendApprovals.json';
import timeAttendLeaveJson from '@/shared/mock/timeAttendLeave.json';
import timeAttendShiftsJson from '@/shared/mock/timeAttendShifts.json';
import {
  getBranchById,
  getDepartmentsByOrganization,
  getProjectsByOrganization,
  getShiftsByBranch,
  organizations,
} from './organization';
import type { AppSession } from './session';
import { getVisibleShifts } from './session';

export const timeAttendCopy = timeAttendCopyJson;
export const timeAttendTodayStats = timeAttendDashboardJson.todayStats;
export const timeAttendPastStats = timeAttendDashboardJson.pastStats;
export const timeAttendLeaveTodayStats = timeAttendDashboardJson.leaveTodayStats;
export const timeAttendLeavePastStats = timeAttendDashboardJson.leavePastStats;
export const timeAttendArrivalChart = timeAttendDashboardJson.arrivalChart;
export const timeAttendWfhChart = timeAttendDashboardJson.wfhChart;
export const timeAttendLeaveDailySeries = timeAttendDashboardJson.leaveDailySeries;
export const timeAttendLeaveByType = timeAttendDashboardJson.leaveByType;
export const timeAttendAnalyticsPills = timeAttendDashboardJson.analyticsPills;
export const timeAttendLeaveAnalyticsPills = timeAttendDashboardJson.leaveAnalyticsPills;

export type TimeAttendAnalyticsGroupBy = 'department' | 'project';

export type TimeAttendAnalyticsLeaderboardRow = {
  name: string;
  value: string;
  color: string;
};

export type TimeAttendAttendanceAnalyticsMetric = {
  title: string;
  yMax: number;
  valueSuffix: string;
  department: {
    leaderboard: TimeAttendAnalyticsLeaderboardRow[];
    series: Array<Record<string, string | number>>;
  };
  project: {
    leaderboard: TimeAttendAnalyticsLeaderboardRow[];
    series: Array<Record<string, string | number>>;
  };
};

export type TimeAttendLeaveAnalyticsMetric = {
  title: string;
  department: {
    chart: Array<{ name: string; days: number; color: string }>;
    rows: Array<{
      name: string;
      designation: string;
      department: string;
      location: string;
      instances: number;
      total: string;
    }>;
  };
  project: {
    chart: Array<{ name: string; days: number; color: string }>;
    rows: Array<{
      name: string;
      designation: string;
      department: string;
      location: string;
      instances: number;
      total: string;
    }>;
  };
};

const attendanceAnalyticsMap = timeAttendDashboardJson.attendanceAnalytics as Record<
  string,
  TimeAttendAttendanceAnalyticsMetric
>;

const leaveAnalyticsMap = timeAttendDashboardJson.leaveAnalytics as Record<
  string,
  TimeAttendLeaveAnalyticsMetric
>;

const ANALYTICS_COLORS = ['#ef7b52', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b', '#06b6d4', '#64748b'];

function orgProjectNames(session: AppSession): string[] {
  return getProjectsByOrganization(session.organization.id)
    .filter((p) => p.status === 'Active')
    .map((p) => p.name);
}

function orgDepartmentNames(session: AppSession): string[] {
  const fromCatalog = getDepartmentsByOrganization(session.organization.id).map((d) => d.name);
  if (fromCatalog.length > 0) return fromCatalog;
  return ['Engineering', 'HR', 'Sales', 'Finance', 'Operations'];
}

function remapLeaderboardAndSeries(
  templateLeaderboard: TimeAttendAnalyticsLeaderboardRow[],
  templateSeries: Array<Record<string, string | number>>,
  names: string[],
): {
  leaderboard: TimeAttendAnalyticsLeaderboardRow[];
  series: Array<Record<string, string | number>>;
} {
  const labels =
    names.length > 0
      ? names.slice(0, Math.max(templateLeaderboard.length, 1))
      : templateLeaderboard.map((_, i) => `Item ${i + 1}`);
  const count = Math.min(templateLeaderboard.length, labels.length) || labels.length;
  const leaderboard = Array.from({ length: count }, (_, i) => {
    const template = templateLeaderboard[i] ?? templateLeaderboard[0];
    return {
      name: labels[i] ?? `Item ${i + 1}`,
      value: template?.value ?? '0',
      color: template?.color ?? ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]!,
    };
  });
  const oldKeys = templateLeaderboard.map((r) => r.name);
  const series = templateSeries.map((point) => {
    const next: Record<string, string | number> = { date: point.date };
    leaderboard.forEach((row, i) => {
      const oldKey = oldKeys[i];
      next[row.name] = oldKey != null ? Number(point[oldKey] ?? 0) : 0;
    });
    return next;
  });
  return { leaderboard, series };
}

function remapLeaveChartAndRows(
  templateChart: Array<{ name: string; days: number; color: string }>,
  templateRows: TimeAttendLeaveAnalyticsMetric['department']['rows'],
  names: string[],
): {
  chart: Array<{ name: string; days: number; color: string }>;
  rows: TimeAttendLeaveAnalyticsMetric['department']['rows'];
} {
  const labels =
    names.length > 0
      ? names.slice(0, Math.max(templateChart.length, 1))
      : templateChart.map((_, i) => `Item ${i + 1}`);
  const count = Math.min(templateChart.length, labels.length) || labels.length;
  const chart = Array.from({ length: count }, (_, i) => {
    const template = templateChart[i] ?? templateChart[0];
    return {
      name: labels[i] ?? `Item ${i + 1}`,
      days: template?.days ?? 0,
      color: template?.color ?? ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]!,
    };
  });
  const oldToNew = new Map(
    templateChart.map((row, i) => [row.name, labels[i] ?? row.name] as const),
  );
  const rows = templateRows.map((row, i) => ({
    ...row,
    department: oldToNew.get(row.department) ?? labels[i % labels.length] ?? row.department,
  }));
  return { chart, rows };
}

export function getAttendanceAnalytics(
  metricId: string,
  groupBy: TimeAttendAnalyticsGroupBy = 'department',
  session?: AppSession,
): {
  title: string;
  yMax: number;
  valueSuffix: string;
  leaderboard: TimeAttendAnalyticsLeaderboardRow[];
  series: Array<Record<string, string | number>>;
} {
  const metric =
    attendanceAnalyticsMap[metricId] ?? attendanceAnalyticsMap['most-hours']!;
  const slice = metric[groupBy];
  if (!session) {
    return {
      title: metric.title,
      yMax: metric.yMax,
      valueSuffix: metric.valueSuffix,
      leaderboard: slice.leaderboard,
      series: slice.series,
    };
  }
  const names =
    groupBy === 'project' ? orgProjectNames(session) : orgDepartmentNames(session);
  const remapped = remapLeaderboardAndSeries(slice.leaderboard, slice.series, names);
  return {
    title: metric.title,
    yMax: metric.yMax,
    valueSuffix: metric.valueSuffix,
    ...remapped,
  };
}

export function getLeaveAnalytics(
  metricId: string,
  groupBy: TimeAttendAnalyticsGroupBy = 'department',
  session?: AppSession,
): {
  title: string;
  chart: Array<{ name: string; days: number; color: string }>;
  rows: TimeAttendLeaveAnalyticsMetric['department']['rows'];
  groupLabel: string;
} {
  const metric = leaveAnalyticsMap[metricId] ?? leaveAnalyticsMap.most!;
  const slice = metric[groupBy];
  if (!session) {
    return {
      title: metric.title,
      chart: slice.chart,
      rows: slice.rows,
      groupLabel: groupBy === 'project' ? 'Project' : 'Department',
    };
  }
  const names =
    groupBy === 'project' ? orgProjectNames(session) : orgDepartmentNames(session);
  const remapped = remapLeaveChartAndRows(slice.chart, slice.rows, names);
  return {
    title: metric.title,
    ...remapped,
    groupLabel: groupBy === 'project' ? 'Project' : 'Department',
  };
}

/** @deprecated Prefer getAttendanceAnalytics */
export const timeAttendHoursLeaderboard =
  attendanceAnalyticsMap['most-hours']?.department.leaderboard.map((row) => ({
    department: row.name,
    avgHours: row.value,
    totalHours: row.value,
    color: row.color,
  })) ?? [];

/** @deprecated Prefer getAttendanceAnalytics */
export const timeAttendHoursLineSeries =
  attendanceAnalyticsMap['most-hours']?.department.series ?? [];

/** @deprecated Prefer getLeaveAnalytics */
export const timeAttendLeaveByDepartment =
  leaveAnalyticsMap.most?.department.chart.map((row) => ({
    department: row.name,
    days: row.days,
    color: row.color,
  })) ?? [];

/** @deprecated Prefer getLeaveAnalytics */
export const timeAttendMostLeaveTakenRows = leaveAnalyticsMap.most?.department.rows ?? [];

export const timeAttendApprovals = timeAttendApprovalsJson;
export const timeAttendLeaveTypes = timeAttendLeaveJson.leaveTypes;
export const timeAttendLeaveBalances = timeAttendLeaveJson.leaveBalances;
export const timeAttendWeeklyOffs = timeAttendShiftsJson.weeklyOffs;

export const TIME_ATTEND_TABS = [
  'dashboard',
  'approvals',
  'shifts',
  'tracking',
  'overtime',
  'leave',
  'reports',
  'settings',
] as const;

export type TimeAttendTab = (typeof TIME_ATTEND_TABS)[number];

export const TIME_ATTEND_DASHBOARD_SUBS = [
  'attendance-summary',
  'attendance-analytics',
  'leave-summary',
  'leave-analytics',
] as const;

export const TIME_ATTEND_APPROVAL_SUBS = [
  'leave',
  'compOffs',
  'regularizations',
  'wfh',
  'remote',
  'partial',
  'overtime',
  'shiftWeekly',
] as const;

export const TIME_ATTEND_SHIFT_SUBS = ['shiftWeekly', 'allowance', 'assignments', 'holidays'] as const;
export const TIME_ATTEND_SHIFT_INNER = ['shifts', 'weeklyOffs', 'rules'] as const;
export const TIME_ATTEND_LEAVE_SUBS = ['plans', 'types', 'balances', 'adjustments'] as const;

export type TimeAttendLeavePlan = {
  id: string;
  organizationId: string;
  name: string;
  isDefault: boolean;
  employeeCount: number;
  yearRange: string;
  /** null / undefined = available for all branches */
  branchId?: string | null;
  branchName?: string | null;
  types: Array<{ leaveTypeId: string; quota: string; yearEnd: string }>;
};

const SHIFT_STORE_KEY = 'hrms-time-attend-custom-shifts';
const PLAN_STORE_KEY = 'hrms-time-attend-leave-plans-v3';

function readCustomShifts(): Shift[] {
  try {
    const raw = localStorage.getItem(SHIFT_STORE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Shift[];
  } catch {
    return [];
  }
}

function writeCustomShifts(shifts: Shift[]) {
  localStorage.setItem(SHIFT_STORE_KEY, JSON.stringify(shifts));
}

function resolveLeavePlanOrganizationId(plan: TimeAttendLeavePlan): string {
  if (plan.organizationId) return plan.organizationId;
  if (plan.branchId) {
    const branch = getBranchById(plan.branchId);
    if (branch?.organizationId) return branch.organizationId;
  }
  return organizations[0]?.id ?? '';
}

function normalizeLeavePlan(plan: TimeAttendLeavePlan): TimeAttendLeavePlan {
  return {
    ...plan,
    organizationId: resolveLeavePlanOrganizationId(plan),
    branchId: plan.branchId ?? null,
    branchName: plan.branchName ?? null,
  };
}

function readLeavePlans(): TimeAttendLeavePlan[] {
  try {
    const raw = localStorage.getItem(PLAN_STORE_KEY);
    if (!raw) {
      return (timeAttendLeaveJson.leavePlans as TimeAttendLeavePlan[]).map(normalizeLeavePlan);
    }
    return (JSON.parse(raw) as TimeAttendLeavePlan[]).map(normalizeLeavePlan);
  } catch {
    return (timeAttendLeaveJson.leavePlans as TimeAttendLeavePlan[]).map(normalizeLeavePlan);
  }
}

function writeLeavePlans(plans: TimeAttendLeavePlan[]) {
  localStorage.setItem(PLAN_STORE_KEY, JSON.stringify(plans));
}

export function canAccessTimeAttend(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin;
}

export function getTimeAttendShifts(session: AppSession): Shift[] {
  const visible = getVisibleShifts(session);
  const custom = readCustomShifts().filter((s) => {
    if (s.organizationId !== session.organization.id) return false;
    if (session.isBranchAdmin && session.branchId) return s.branchId === session.branchId;
    return true;
  });
  const ids = new Set(visible.map((s) => s.id));
  return [...visible, ...custom.filter((s) => !ids.has(s.id))];
}

export function getTimeAttendShiftsForBranch(branchId: string): Shift[] {
  const base = getShiftsByBranch(branchId);
  const custom = readCustomShifts().filter((s) => s.branchId === branchId);
  const ids = new Set(base.map((s) => s.id));
  return [...base, ...custom.filter((s) => !ids.has(s.id))];
}

export function addTimeAttendShift(input: {
  organizationId: string;
  branchId: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriod?: string;
}): Shift {
  const shift: Shift = {
    id: `shift-custom-${Date.now()}`,
    organizationId: input.organizationId,
    branchId: input.branchId,
    name: input.name.trim(),
    startTime: input.startTime,
    endTime: input.endTime,
    gracePeriod: input.gracePeriod || '00:15',
    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  };
  writeCustomShifts([...readCustomShifts(), shift]);
  return shift;
}

export function getTimeAttendLeavePlans(session: AppSession): TimeAttendLeavePlan[] {
  const orgId = session.organization.id;
  return readLeavePlans().filter((plan) => plan.organizationId === orgId);
}

/** Org-wide plans + plans for the selected branch (same company only). */
export function getTimeAttendLeavePlansForBranch(
  branchId: string | null | undefined,
  session: AppSession,
): TimeAttendLeavePlan[] {
  return getTimeAttendLeavePlans(session).filter((plan) => {
    if (!plan.branchId) return true;
    if (!branchId) return false;
    return plan.branchId === branchId;
  });
}

export function addTimeAttendLeavePlan(input: {
  organizationId: string;
  name: string;
  branchId?: string | null;
  branchName?: string | null;
}): TimeAttendLeavePlan {
  const plan: TimeAttendLeavePlan = {
    id: `plan-${Date.now()}`,
    organizationId: input.organizationId,
    name: input.name.trim() || 'New Leave Plan',
    isDefault: false,
    employeeCount: 0,
    yearRange: 'Jan - Dec',
    branchId: input.branchId ?? null,
    branchName: input.branchName ?? null,
    types: [
      { leaveTypeId: 'lt-casual', quota: '6 Days', yearEnd: 'Reset to zero' },
      { leaveTypeId: 'lt-paid', quota: '12 Days', yearEnd: 'Carry forward first, Pay remaining' },
      { leaveTypeId: 'lt-sick', quota: '6 Days', yearEnd: 'Reset to zero' },
    ],
  };
  writeLeavePlans([...readLeavePlans(), plan]);
  return plan;
}

export function getApprovalCounts() {
  const counts: Record<string, number> = {};
  for (const item of timeAttendApprovals) {
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}

export function getApprovalsByCategory(category: string) {
  return timeAttendApprovals.filter((a) => a.category === category);
}

export function getLeaveTypeName(id: string) {
  return timeAttendLeaveTypes.find((t) => t.id === id)?.name ?? id;
}

export function formatShiftHours(shift: Shift) {
  return `${shift.startTime} – ${shift.endTime}`;
}
