import type { SelectOption } from '@/shared/types';
import reportsOptionsJson from '@/shared/mock/reportsOptions.json';

export type AttendanceMixBar = {
  label: string;
  value: number;
  color: string;
};

type ReportsOptionsData = {
  periodOptions: SelectOption[];
  defaultPeriod: string;
  allDepartmentsOption: SelectOption;
  attendanceStatusMix: AttendanceMixBar[];
  stats: {
    avgAttendance: string;
    avgAttendanceChange: string;
    attritionYtd: string;
    attritionChange: string;
    headcountChangeOrg: string;
  };
};

const data = reportsOptionsJson as ReportsOptionsData;

export const reportPeriodOptions = data.periodOptions;
export const reportDefaultPeriod = data.defaultPeriod;
export const reportAllDepartmentsOption = data.allDepartmentsOption;
export const reportAttendanceStatusMix = data.attendanceStatusMix;
export const reportStatsCopy = data.stats;
