import type { SelectOption } from '@/shared/types';
import type { AppRole } from './session';
import employeesOptionsJson from '@/shared/mock/employeesOptions.json';

type EmployeesOptionsData = {
  pageSizeOptions: SelectOption[];
  defaultPageSize: number;
  statusFilterOptions: SelectOption[];
  allBranchesOption: SelectOption;
  allDepartmentsOption: SelectOption;
  assignableRoles: Array<{ label: string; value: AppRole }>;
  profileTabs: Array<{ id: string; label: string }>;
  searchPlaceholder: string;
  exportHeaders: string[];
  exportFilename: string;
};

const data = employeesOptionsJson as EmployeesOptionsData;

export const employeePageSizeOptions = data.pageSizeOptions;
export const employeeDefaultPageSize = data.defaultPageSize;
export const employeeStatusFilterOptions = data.statusFilterOptions;
export const employeeAllBranchesOption = data.allBranchesOption;
export const employeeAllDepartmentsOption = data.allDepartmentsOption;
export const assignableRoleOptions = data.assignableRoles;
export const employeeProfileTabs = data.profileTabs;
export const employeeSearchPlaceholder = data.searchPlaceholder;
export const employeeExportHeaders = data.exportHeaders;
export const employeeExportFilename = data.exportFilename;
