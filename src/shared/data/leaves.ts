import type { LeaveBalance, LeaveRequest, LeaveStatus, SelectOption } from '@/shared/types';
import leavesJson from '@/shared/mock/leaves.json';
import dashboardJson from '@/shared/mock/dashboard.json';
import { getEmployeeById } from './employees';
import { fullName } from '@/shared/utils/cn';

type LeavesData = {
  typeOptions: SelectOption[];
  defaultLeaveType: string;
  heatmap: { leaveCellIndexes: number[]; wfhCellIndexes: number[] };
  requests: LeaveRequest[];
  balances: LeaveBalance[];
};

type LeaveStatusOverride = {
  status: LeaveStatus;
  approver?: string;
};

const LEAVE_STATUS_KEY = 'hrmss-leave-request-status-v1';

const data = leavesJson as LeavesData;
const demoToday = (dashboardJson.appToday ?? '2026-07-16') as string;

function enrichLeaveRequest(request: LeaveRequest): LeaveRequest {
  const emp = getEmployeeById(request.employeeId);
  if (!emp) return request;
  return {
    ...request,
    employeeName: fullName(emp.firstName, emp.lastName),
    department: emp.department,
  };
}

function readLeaveOverrides(): Record<string, LeaveStatusOverride> {
  try {
    const raw = localStorage.getItem(LEAVE_STATUS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LeaveStatusOverride>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function persistLeaveOverrides(map: Record<string, LeaveStatusOverride>) {
  localStorage.setItem(LEAVE_STATUS_KEY, JSON.stringify(map));
}

export const leaveTypeOptions = data.typeOptions;
export const defaultLeaveType = data.defaultLeaveType;
export const leaveHeatmapIndexes = data.heatmap;
export const leaveBalances = data.balances;

/** Seed requests without status overrides (static export for legacy imports). */
export const leaveRequestsSeed = data.requests.map(enrichLeaveRequest);

export function getLeaveRequests(): LeaveRequest[] {
  const overrides = readLeaveOverrides();
  return leaveRequestsSeed.map((request) => {
    const override = overrides[request.id];
    if (!override) return request;
    return {
      ...request,
      status: override.status,
      approver: override.approver ?? request.approver,
    };
  });
}

/** @deprecated Prefer getLeaveRequests() so approvals persist */
export const leaveRequests = leaveRequestsSeed;

export function getUpcomingLeaves(): LeaveRequest[] {
  return getLeaveRequests().filter(
    (request) => request.status === 'Approved' && request.fromDate >= demoToday,
  );
}

export const upcomingLeaves = leaveRequestsSeed.filter(
  (request) => request.status === 'Approved' && request.fromDate >= demoToday,
);

export function setLeaveRequestStatus(
  id: string,
  status: LeaveStatus,
  approver?: string,
): LeaveRequest | null {
  const current = getLeaveRequests().find((r) => r.id === id);
  if (!current) return null;
  const overrides = readLeaveOverrides();
  overrides[id] = { status, approver: approver ?? current.approver };
  persistLeaveOverrides(overrides);
  return { ...current, status, approver: approver ?? current.approver };
}
