import type {
  TeamTimesheetRow,
  TimesheetApprovalItem,
  TimesheetEntry,
  TimesheetReportStat,
  TimesheetSummary,
} from '@/shared/types';
import type { AppSession } from './session';
import { getVisibleEmployeeIds } from './session';
import { appToday } from './dashboard';
import timesheetsJson from '@/shared/mock/timesheets.json';
import { getProjectsByOrganization } from './organization';
import { getEmployeeById } from './employees';
import { fullName } from '@/shared/utils/cn';
import {
  addDays,
  format,
  isAfter,
  parseISO,
  startOfDay,
  startOfWeek,
  subWeeks,
} from 'date-fns';

const data = timesheetsJson;

function resolveEmployeeName(employeeId: string | undefined, fallback: string): string {
  if (!employeeId) return fallback;
  const emp = getEmployeeById(employeeId);
  return emp ? fullName(emp.firstName, emp.lastName) : fallback;
}

export const timesheetEntries = (data.entries as TimesheetEntry[]).map((entry) => ({
  ...entry,
  employeeName: resolveEmployeeName(entry.employeeId, entry.employeeName),
}));
export const timesheetTeamRows = (data.teamRows as TeamTimesheetRow[]).map((row) => ({
  ...row,
  employeeName: resolveEmployeeName(row.employeeId, row.employeeName),
}));
export const timesheetApprovals = (data.approvals as TimesheetApprovalItem[]).map((item) => ({
  ...item,
  employeeName: resolveEmployeeName(item.employeeId, item.employeeName),
}));
export const timesheetReportStats = data.reportStats as TimesheetReportStat[];
export const myTimesheetSummary = data.mySummary as TimesheetSummary;
export const teamTimesheetSummary = data.teamSummary as TimesheetSummary;

export interface TimesheetDayProject {
  name: string;
  hours: number;
}

export interface TimesheetWeekDay {
  day: string;
  date: string;
  dateObj: Date;
  isWeekend: boolean;
  hours: number;
  projects: TimesheetDayProject[];
}

const WEEK_STARTS_ON = 1 as const;

export function getAppTodayDate(): Date {
  return startOfDay(parseISO(appToday));
}

export function getTimesheetWeekStart(referenceDate?: Date): Date {
  return startOfWeek(referenceDate ?? getAppTodayDate(), { weekStartsOn: WEEK_STARTS_ON });
}

export function getEarliestTimesheetDate(entries: TimesheetEntry[]): Date | undefined {
  if (entries.length === 0) return undefined;
  const earliest = entries.reduce(
    (min, entry) => (entry.date < min ? entry.date : min),
    entries[0].date,
  );
  return startOfDay(parseISO(earliest));
}

export function buildTimesheetWeekDays(
  weekStart: Date,
): Omit<TimesheetWeekDay, 'hours' | 'projects'>[] {
  // Always show full Mon–Sun week; empty days render as 0h.
  return Array.from({ length: 7 }, (_, index) => {
    const dateObj = addDays(weekStart, index);
    const dayOfWeek = dateObj.getDay();
    return {
      day: format(dateObj, 'EEE'),
      date: format(dateObj, 'yyyy-MM-dd'),
      dateObj,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    };
  });
}

export function aggregateWeeklyTimesheetData(
  entries: TimesheetEntry[],
  weekStart: Date,
): TimesheetWeekDay[] {
  const weekDays = buildTimesheetWeekDays(weekStart);

  return weekDays.map((day) => {
    const dayEntries = entries.filter((entry) => entry.date === day.date);
    const projectHours = new Map<string, number>();

    for (const entry of dayEntries) {
      projectHours.set(entry.project, (projectHours.get(entry.project) ?? 0) + entry.hours);
    }

    const projects = Array.from(projectHours.entries()).map(([name, hours]) => ({
      name,
      hours,
    }));

    const hours = projects.reduce((sum, project) => sum + project.hours, 0);

    return {
      ...day,
      hours,
      projects,
    };
  });
}

export function formatTimesheetWeekRange(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  return `${format(weekStart, 'dd-MM-yyyy')} - ${format(weekEnd, 'dd-MM-yyyy')}`;
}

export function canNavigateToNextTimesheetWeek(weekStart: Date, today?: Date): boolean {
  const currentWeekStart = getTimesheetWeekStart(today);
  return isAfter(currentWeekStart, weekStart);
}

export function canNavigateToPrevTimesheetWeek(weekStart: Date, minDate?: Date): boolean {
  if (!minDate) return true;
  const previousWeekStart = subWeeks(weekStart, 1);
  const previousWeekEnd = addDays(previousWeekStart, 6);
  return previousWeekEnd >= minDate;
}

export function getMyTimesheetEntries(session: AppSession): TimesheetEntry[] {
  return timesheetEntries
    .filter((e) => e.employeeId === session.user.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getScopedTimesheetEntries(session: AppSession): TimesheetEntry[] {
  const ids = getVisibleEmployeeIds(session);
  return timesheetEntries
    .filter((e) => e.employeeId && ids.has(e.employeeId))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getScopedTeamRows(session: AppSession): TeamTimesheetRow[] {
  const ids = getVisibleEmployeeIds(session);
  return timesheetTeamRows.filter((r) => ids.has(r.employeeId));
}

export function getScopedApprovals(session: AppSession): TimesheetApprovalItem[] {
  const ids = getVisibleEmployeeIds(session);
  return timesheetApprovals.filter((a) => ids.has(a.employeeId));
}

export function getTimesheetProjectOptions(session: AppSession) {
  return getProjectsByOrganization(session.organization.id).map((p) => ({
    label: p.name,
    value: p.id,
  }));
}

export function summarizeEntries(entries: TimesheetEntry[]): TimesheetSummary {
  return {
    submitted: entries.filter((e) => e.status === 'Submitted').length,
    approved: entries.filter((e) => e.status === 'Approved').length,
    revised: entries.filter((e) => e.status === 'Revised').length,
    pendingLabel: 'Current selection',
    pendingCount: entries.filter((e) => e.status === 'Pending').length,
  };
}
