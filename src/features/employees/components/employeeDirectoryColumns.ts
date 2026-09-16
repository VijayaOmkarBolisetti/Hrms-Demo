import type { Employee } from '@/shared/types';
import { getIdentityDocs } from '@/shared/data/employeeProfile';
import { getBankDetails } from '@/shared/data/profileExtras';
import { getSalaryRevisions } from '@/shared/data/employeeProfile';
import { formatDate, fullName } from '@/shared/utils/cn';

export type EmployeeColumnKey =
  | 'employeeNumber'
  | 'nameAadhaar'
  | 'status'
  | 'workEmail'
  | 'mobile'
  | 'joiningDate'
  | 'personalEmail'
  | 'designation'
  | 'department'
  | 'branch'
  | 'jobTitle'
  | 'employeeType'
  | 'currentCtc'
  | 'dateOfBirth'
  | 'gender'
  | 'bloodGroup'
  | 'panNumber'
  | 'aadhaarNumber'
  | 'pfNumber'
  | 'uanNumber';

export type EmployeeColumnFilters = Record<EmployeeColumnKey, string>;

type ColumnMeta = {
  label: string;
  filterPlaceholder: string;
  filterIconOnly?: boolean;
  filterIconRight?: boolean;
};

export const employeeColumnLabels: Record<EmployeeColumnKey, string> = {
  employeeNumber: 'Employee Number',
  nameAadhaar: 'Name as per Aadhaar',
  status: 'Status',
  workEmail: 'Work Email',
  mobile: 'Mobile Number',
  joiningDate: 'Date of Joining',
  personalEmail: 'Personal Email',
  designation: 'Designation',
  department: 'Department',
  branch: 'Branch',
  jobTitle: 'Job Title',
  employeeType: 'Employee Type',
  currentCtc: 'Current CTC',
  dateOfBirth: 'Date Of Birth',
  gender: 'Gender',
  bloodGroup: 'Blood Group',
  panNumber: 'PAN Number',
  aadhaarNumber: 'Aadhaar Number',
  pfNumber: 'PF Number',
  uanNumber: 'UAN Number',
};

export const employeeColumnMeta: Record<EmployeeColumnKey, ColumnMeta> = {
  employeeNumber: { label: 'Employee Number', filterPlaceholder: 'Search...' },
  nameAadhaar: { label: 'Name as per Aadhaar', filterPlaceholder: 'Search...' },
  status: { label: 'Status', filterPlaceholder: 'Search...', filterIconOnly: true },
  workEmail: { label: 'Work Email', filterPlaceholder: 'Search...' },
  mobile: { label: 'Mobile Number', filterPlaceholder: 'Search...' },
  joiningDate: { label: 'Date of Joining', filterPlaceholder: 'Search...' },
  personalEmail: { label: 'Personal Email', filterPlaceholder: 'Search...' },
  designation: {
    label: 'Designation',
    filterPlaceholder: 'Search...',
    filterIconOnly: true,
    filterIconRight: true,
  },
  department: {
    label: 'Department',
    filterPlaceholder: 'Search...',
    filterIconOnly: true,
    filterIconRight: true,
  },
  branch: {
    label: 'Branch',
    filterPlaceholder: 'Search...',
    filterIconOnly: true,
    filterIconRight: true,
  },
  jobTitle: { label: 'Job Title', filterPlaceholder: 'Search...' },
  employeeType: { label: 'Employee Type', filterPlaceholder: 'Search...' },
  currentCtc: { label: 'Current CTC', filterPlaceholder: 'Search...' },
  dateOfBirth: { label: 'Date Of Birth', filterPlaceholder: 'Search...' },
  gender: { label: 'Gender', filterPlaceholder: 'Search...' },
  bloodGroup: { label: 'Blood Group', filterPlaceholder: 'Search...' },
  panNumber: { label: 'PAN Number', filterPlaceholder: 'Search...' },
  aadhaarNumber: { label: 'Aadhaar Number', filterPlaceholder: 'Search...' },
  pfNumber: { label: 'PF Number', filterPlaceholder: 'Search...' },
  uanNumber: { label: 'UAN Number', filterPlaceholder: 'Search...' },
};

export const allEmployeeColumns: EmployeeColumnKey[] = [
  'employeeNumber',
  'nameAadhaar',
  'status',
  'workEmail',
  'mobile',
  'joiningDate',
  'personalEmail',
  'designation',
  'department',
  'branch',
  'jobTitle',
  'employeeType',
  'currentCtc',
  'dateOfBirth',
  'gender',
  'bloodGroup',
  'panNumber',
  'aadhaarNumber',
  'pfNumber',
  'uanNumber',
];

/** Default columns shown on first load (before user picks All). */
export const defaultEmployeeColumns: EmployeeColumnKey[] = [
  'employeeNumber',
  'nameAadhaar',
  'status',
  'workEmail',
  'mobile',
  'joiningDate',
  'personalEmail',
  'designation',
  'department',
  'branch',
];

function identityField(employeeId: string, type: 'PAN' | 'Aadhaar', ...labels: string[]) {
  const doc = getIdentityDocs(employeeId).find((d) => d.type === type);
  for (const label of labels) {
    const value = doc?.fields?.find((f) => f.label.toLowerCase() === label.toLowerCase())?.value;
    if (value?.trim()) return value.trim();
  }
  return '';
}

function formatUsDate(value: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US');
}

function formatCtc(employee: Employee) {
  const revisions = getSalaryRevisions(employee.id);
  if (revisions.length === 0) return '';
  const latest = [...revisions].sort(
    (a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime(),
  )[0];
  if (!latest) return '';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: latest.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(latest.ctc);
}

export function cellValue(employee: Employee, column: EmployeeColumnKey): string {
  const bank = getBankDetails(employee);
  const aadhaarName = identityField(employee.id, 'Aadhaar', 'Name');

  switch (column) {
    case 'employeeNumber':
      return employee.employeeId;
    case 'nameAadhaar':
      return aadhaarName || fullName(employee.firstName, employee.lastName);
    case 'status':
      return employee.status;
    case 'workEmail':
      return employee.workEmail || employee.email;
    case 'mobile':
      return employee.phone;
    case 'joiningDate':
      return formatUsDate(employee.joiningDate);
    case 'personalEmail':
      return employee.email;
    case 'designation':
      return employee.designation;
    case 'department':
      return employee.department ?? '';
    case 'branch':
      return employee.branch ?? '';
    case 'jobTitle':
      return employee.designation;
    case 'employeeType':
      return employee.employmentType;
    case 'currentCtc':
      return formatCtc(employee);
    case 'dateOfBirth':
      return employee.dateOfBirth ? formatDate(employee.dateOfBirth) : '';
    case 'gender':
      return employee.gender;
    case 'bloodGroup':
      return employee.bloodGroup ?? '';
    case 'panNumber':
      return identityField(employee.id, 'PAN', 'Permanent Account Number', 'PAN');
    case 'aadhaarNumber':
      return identityField(employee.id, 'Aadhaar', 'Aadhaar Number');
    case 'pfNumber':
      return bank.pfNumber ?? '';
    case 'uanNumber':
      return bank.uan ?? '';
    default:
      return '';
  }
}

export function emptyColumnFilters(): EmployeeColumnFilters {
  return Object.fromEntries(
    allEmployeeColumns.map((column) => [column, '']),
  ) as EmployeeColumnFilters;
}

export function matchesColumnFilters(employee: Employee, filters: EmployeeColumnFilters) {
  return allEmployeeColumns.every((column) => {
    const q = filters[column].trim().toLowerCase();
    if (!q) return true;
    return cellValue(employee, column).toLowerCase().includes(q);
  });
}
