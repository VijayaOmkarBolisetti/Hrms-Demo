import type { Employee } from '@/shared/types';
import { fullName, getInitials } from '@/shared/utils/cn';
import { getDocumentOrgMeta } from './documentTemplateContent';
import { getBranchById, getOrganizationById } from './organization';

export type EmployeeIdCardData = {
  name: string;
  initials: string;
  designation: string;
  employeeNumber: string;
  phone: string;
  email: string;
  bloodGroup: string;
  organizationId: string;
  organizationName: string;
  organizationCode: string;
  organizationLegalName: string;
  organizationHeaderName: string;
  branchName: string;
  organizationAddress: string;
  dateOfJoining: string;
  dateOfBirth: string;
  contactEmail: string;
  website: string;
  avatar?: string;
};

function formatIdCardDate(date: string): string {
  if (!date?.trim()) return 'Not Available';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return date;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

function displayValue(value?: string): string {
  return value?.trim() ? value.trim() : 'Not Available';
}

function formatWebsite(url?: string): string {
  if (!url?.trim()) return 'Not Available';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function resolveIdCardAddress(employee: Employee): string {
  const branch = employee.branchId ? getBranchById(employee.branchId) : undefined;
  if (branch) {
    const segments = [
      branch.address,
      [branch.city, branch.state].filter(Boolean).join(', '),
      branch.country,
    ].filter((part) => part?.trim());
    if (segments.length > 0) return segments.join(', ');
  }

  if (employee.location?.trim()) return employee.location.trim();

  const employeeAddress = [employee.address, employee.city, employee.state, employee.country]
    .filter((part) => part?.trim())
    .join(', ');
  if (employeeAddress) return employeeAddress;

  const org = getOrganizationById(employee.organizationId);
  const meta = getDocumentOrgMeta(employee.organizationId);
  return meta?.footerAddress ?? org?.headquarters ?? 'Not Available';
}

export function getEmployeeIdCardData(employee: Employee): EmployeeIdCardData {
  const org = getOrganizationById(employee.organizationId);
  const branch = employee.branchId ? getBranchById(employee.branchId) : undefined;
  const meta = getDocumentOrgMeta(employee.organizationId);
  const name = fullName(employee.firstName, employee.lastName);
  const legalName = meta?.legalName ?? org?.legalName ?? employee.organizationName;

  return {
    name: name.toUpperCase(),
    initials: getInitials(`${employee.firstName} ${employee.lastName}`),
    designation: displayValue(employee.designation),
    employeeNumber: displayValue(employee.employeeId),
    phone: displayValue(employee.phone),
    email: displayValue(employee.workEmail || employee.email),
    bloodGroup: displayValue(employee.bloodGroup),
    organizationId: employee.organizationId,
    organizationName: org?.name ?? employee.organizationName,
    organizationCode: org?.code ?? employee.organizationName.slice(0, 3).toUpperCase(),
    organizationLegalName: legalName,
    organizationHeaderName: legalName.toUpperCase(),
    branchName: displayValue(branch?.name ?? employee.branch),
    organizationAddress: resolveIdCardAddress(employee),
    dateOfJoining: formatIdCardDate(employee.joiningDate),
    dateOfBirth: formatIdCardDate(employee.dateOfBirth),
    contactEmail: org?.supportEmail ?? displayValue(branch?.phone),
    website: formatWebsite(org?.website),
    avatar: employee.avatar,
  };
}
