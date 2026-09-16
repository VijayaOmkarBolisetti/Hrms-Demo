import type {
  AttendancePulseStats,
  AttendanceRecord,
  AttendanceRequestItem,
  DayAttendanceLog,
  TimelineEvent,
} from '@/shared/types';
import type { Employee } from '@/shared/types';
import attendanceJson from '@/shared/mock/attendance.json';
import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { appToday } from './dashboard';

type AttendancePeriodOption = { id: string; label: string };
type AttendanceLegendItem = { label: string; colorClass: string };

export type AttendanceWeekDay = { key: string; label: string; full: string };

export const attendanceRecords = attendanceJson.records as AttendanceRecord[];
export const attendanceTimeline = attendanceJson.timeline as TimelineEvent[];
export const attendanceDayLogs = attendanceJson.dayLogs as DayAttendanceLog[];
export const attendancePulseStats = attendanceJson.pulseStats as AttendancePulseStats;
/** @deprecated Prefer getAttendanceRequests(session) */
export const attendanceRequests = attendanceJson.requests as AttendanceRequestItem[];
export const attendancePeriodOptions = (attendanceJson as { periodOptions?: AttendancePeriodOption[] })
  .periodOptions ?? [];
export const attendanceCalendarLegend = (
  attendanceJson as { calendarLegend?: AttendanceLegendItem[] }
).calendarLegend ?? [];

const CUSTOM_ATT_REQ_KEY = 'hrms-custom-attendance-requests-v1';

function readCustomAttendanceRequests(): AttendanceRequestItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ATT_REQ_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AttendanceRequestItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomAttendanceRequests(list: AttendanceRequestItem[]) {
  localStorage.setItem(CUSTOM_ATT_REQ_KEY, JSON.stringify(list));
}

function allAttendanceRequests(): AttendanceRequestItem[] {
  const custom = readCustomAttendanceRequests();
  const ids = new Set(custom.map((r) => r.id));
  return [
    ...(attendanceJson.requests as AttendanceRequestItem[]).filter((r) => !ids.has(r.id)),
    ...custom,
  ];
}

export function getAttendanceRequests(employeeIds: Set<string>): AttendanceRequestItem[] {
  return allAttendanceRequests()
    .filter((r) => employeeIds.has(r.employeeId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function addAttendanceRequest(input: {
  employeeId: string;
  employeeName: string;
  type: AttendanceRequestItem['type'];
  date: string;
  reason: string;
}): AttendanceRequestItem {
  const item: AttendanceRequestItem = {
    id: `areq-custom-${Date.now()}`,
    employeeId: input.employeeId,
    employeeName: input.employeeName,
    type: input.type,
    date: input.date,
    status: 'Pending',
    reason: input.reason.trim(),
  };
  writeCustomAttendanceRequests([...readCustomAttendanceRequests(), item]);
  return item;
}

/** Mon–Sun week containing demo today (from `appToday`). */
export function getAttendanceWeekDays(referenceDate = appToday): AttendanceWeekDay[] {
  const start = startOfWeek(parseISO(referenceDate), { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    return {
      key: format(d, 'yyyy-MM-dd'),
      label: format(d, 'EEEEE'),
      full: format(d, 'EEE'),
    };
  });
}

/** `YYYY-MM` prefix for the demo calendar month. */
export function getAttendanceMonthPrefix(referenceDate = appToday): string {
  return referenceDate.slice(0, 7);
}

function weekendDatesNearDemo(): string[] {
  const weekStart = startOfWeek(parseISO(appToday), { weekStartsOn: 1 });
  return [format(addDays(weekStart, -2), 'yyyy-MM-dd'), format(addDays(weekStart, -1), 'yyyy-MM-dd')];
}

export function getMyDayLogs(employeeId: string): DayAttendanceLog[] {
  const existing = attendanceDayLogs.filter((log) => log.employeeId === employeeId);
  const knownDates = new Set(existing.map((l) => l.date));
  const synthesized = attendanceRecords
    .filter((r) => r.employeeId === employeeId && !knownDates.has(r.date))
    .map((r) => synthesizeDayLog(employeeId, r.date, r));

  for (const date of weekendDatesNearDemo()) {
    if (!knownDates.has(date) && !synthesized.some((s) => s.date === date)) {
      synthesized.push(synthesizeDayLog(employeeId, date));
    }
  }

  return [...existing, ...synthesized].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getDayLog(employeeId: string, date: string): DayAttendanceLog | undefined {
  return attendanceDayLogs.find((log) => log.employeeId === employeeId && log.date === date);
}

/** Build a thin day-map snapshot when detailed punches are missing */
export function synthesizeDayLog(
  employeeId: string,
  date: string,
  record?: AttendanceRecord,
): DayAttendanceLog {
  const weekday = new Date(date + 'T12:00:00').getDay();
  if (weekday === 0 || weekday === 6) {
    return {
      id: `syn-${employeeId}-${date}`,
      employeeId,
      date,
      dayType: 'weekly_off',
      shiftLabel: 'Weekly off',
      shiftStart: '00:00',
      shiftEnd: '00:00',
      arrivalStatus: 'na',
      effectivePct: 0,
      segments: [],
      punches: [],
      note: 'Full day Weekly-off',
    };
  }

  if (record?.status === 'On Leave') {
    return {
      id: `syn-${employeeId}-${date}`,
      employeeId,
      date,
      dayType: 'leave',
      shiftLabel: record.shift || 'General',
      shiftStart: '09:00',
      shiftEnd: '18:00',
      arrivalStatus: 'na',
      effectivePct: 0,
      segments: [],
      punches: [],
      note: record.remarks || 'On leave',
    };
  }

  // No record for this day → synthesize a realistic working snapshot (not leave).
  if (!record) {
    const hash = Array.from(employeeId).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const variant = hash % 10;
    if (variant === 0) {
      return {
        id: `syn-${employeeId}-${date}`,
        employeeId,
        date,
        dayType: 'leave',
        shiftLabel: 'General',
        shiftStart: '09:00',
        shiftEnd: '18:00',
        arrivalStatus: 'na',
        effectivePct: 0,
        segments: [],
        punches: [],
        note: 'On leave',
      };
    }
    const late = variant === 1 || variant === 2;
    const wfh = variant === 3;
    const lateMins = 8 + (hash % 25);
    const inHour = late ? 9 : 9;
    const inMin = late ? lateMins : 5 + (hash % 20);
    const checkIn = `${String(inHour).padStart(2, '0')}:${String(inMin).padStart(2, '0')} AM`;
    const checkOut = '06:05 PM';
    const effHours = late ? '8h 12m' : wfh ? '8h 40m' : '8h 48m';
    const start = late ? 12 : wfh ? 4 : 5;
    const mid = 48;
    const end = 92;
    return {
      id: `syn-${employeeId}-${date}`,
      employeeId,
      date,
      dayType: wfh ? 'wfh' : 'working',
      shiftLabel: '9:00 AM – 6:00 PM',
      shiftStart: '09:00',
      shiftEnd: '18:00',
      effectiveHours: effHours,
      breakTaken: '0h 22m',
      grossHours: late ? '8h 34m' : '9h 02m',
      arrivalStatus: late ? 'late' : 'on_time',
      lateBy: late ? `0:${String(lateMins).padStart(2, '0')}:00 late` : undefined,
      effectivePct: late ? 86 : wfh ? 94 : 97,
      incomplete: false,
      locationLabel: wfh ? 'Remote' : 'Office',
      segments: [
        { startPct: start, endPct: mid - 4, kind: 'work' },
        { startPct: mid - 4, endPct: mid + 4, kind: 'break' },
        { startPct: mid + 4, endPct: end, kind: 'work' },
      ],
      punches: [
        { id: 'in', type: 'in', time: checkIn, location: wfh ? 'Remote' : 'Entrance' },
        { id: 'out', type: 'out', time: checkOut, location: wfh ? 'Remote' : 'Entrance' },
      ],
    };
  }

  const late = record.status === 'Late';
  const wfh = record.status === 'Work From Home';
  const start = late ? 12 : wfh ? 4 : 5;
  const mid = 48;
  const end = record.checkOut ? 92 : 70;

  return {
    id: `syn-${employeeId}-${date}`,
    employeeId,
    date,
    dayType: wfh ? 'wfh' : 'working',
    shiftLabel: record.shift || '9:00 AM – 6:00 PM',
    shiftStart: '09:00',
    shiftEnd: '18:00',
    effectiveHours: record.workHours || (record.checkOut ? '8h 30m' : '4h 00m'),
    breakTaken: '0h 20m',
    grossHours: record.workHours || '8h 50m',
    arrivalStatus: late ? 'late' : 'on_time',
    lateBy: late ? '0:15:00 late' : undefined,
    effectivePct: record.checkOut ? (late ? 88 : 96) : 45,
    incomplete: !record.checkOut,
    locationLabel: record.location,
    segments: [
      { startPct: start, endPct: mid - 4, kind: 'work' },
      { startPct: mid - 4, endPct: mid + 4, kind: 'break' },
      { startPct: mid + 4, endPct: end, kind: 'work' },
    ],
    punches: [
      ...(record.checkIn
        ? [{ id: 'in', type: 'in' as const, time: record.checkIn, location: record.location }]
        : []),
      ...(record.checkOut
        ? [{ id: 'out', type: 'out' as const, time: record.checkOut, location: record.location }]
        : [{ id: 'out', type: 'out' as const, time: '', missing: true }]),
    ],
  };
}

export function getTeamAttendanceRows(
  employees: Employee[],
  date: string,
): Array<{ employee: Employee; log: DayAttendanceLog }> {
  return employees.map((employee) => {
    const existing = getDayLog(employee.id, date);
    if (existing) return { employee, log: existing };
    const record = attendanceRecords.find(
      (r) => r.employeeId === employee.id && r.date === date,
    );
    return { employee, log: synthesizeDayLog(employee.id, date, record) };
  });
}
