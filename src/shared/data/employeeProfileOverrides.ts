import type { Employee } from '@/shared/types';
import { getCreatedEmployeeById, updateCreatedEmployee } from './createdEmployees';

const OVERRIDE_KEY = 'hrms-employee-profile-overrides-v1';

export type AddressFields = {
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
};

export type EmployeeProfilePatch = Partial<
  Pick<
    Employee,
    | 'firstName'
    | 'lastName'
    | 'gender'
    | 'dateOfBirth'
    | 'bloodGroup'
    | 'phone'
    | 'workEmail'
    | 'email'
    | 'emergencyContact'
    | 'emergencyPhone'
    | 'address'
    | 'city'
    | 'state'
    | 'zipCode'
    | 'country'
  >
> & {
  primaryPhone?: string;
  emergencyRelation?: string;
  permanentAddress?: AddressFields;
  permanentSameAsCurrent?: boolean;
};

function readAll(): Record<string, EmployeeProfilePatch> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, EmployeeProfilePatch>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, EmployeeProfilePatch>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeProfileOverride(employeeId: string): EmployeeProfilePatch | undefined {
  return readAll()[employeeId];
}

export function patchEmployeeProfileOverride(
  employeeId: string,
  patch: EmployeeProfilePatch,
): EmployeeProfilePatch {
  const all = readAll();
  const next = { ...(all[employeeId] ?? {}), ...patch };
  all[employeeId] = next;
  writeAll(all);
  return next;
}

export function saveEmployeeProfileInfo(
  employeeId: string,
  patch: EmployeeProfilePatch,
): EmployeeProfilePatch {
  const created = getCreatedEmployeeById(employeeId);
  if (created) {
    const { primaryPhone: _primaryPhone, emergencyRelation: _relation, ...employeePatch } = patch;
    updateCreatedEmployee(employeeId, employeePatch);
  }
  return patchEmployeeProfileOverride(employeeId, patch);
}

export function applyEmployeeProfileOverride(employee: Employee): Employee {
  const override = getEmployeeProfileOverride(employee.id);
  if (!override) return employee;
  const {
    primaryPhone: _primaryPhone,
    emergencyRelation: _relation,
    permanentAddress: _permanentAddress,
    permanentSameAsCurrent: _same,
    ...employeeFields
  } = override;
  return {
    ...employee,
    ...employeeFields,
  };
}

export function toAddressFields(employee: Employee): AddressFields {
  return {
    address: employee.address ?? '',
    city: employee.city ?? '',
    state: employee.state ?? '',
    zipCode: employee.zipCode ?? '',
    country: employee.country ?? '',
  };
}

export function getEmployeeAddresses(employee: Employee) {
  const override = getEmployeeProfileOverride(employee.id);
  const current = toAddressFields(employee);
  const sameAsCurrent = override?.permanentSameAsCurrent ?? true;
  const permanent = sameAsCurrent
    ? current
    : (override?.permanentAddress ?? { ...current });
  return { current, permanent, sameAsCurrent };
}

export function saveEmployeeAddresses(
  employeeId: string,
  current: AddressFields,
  permanent: AddressFields,
  sameAsCurrent: boolean,
): void {
  const patch: EmployeeProfilePatch = {
    address: current.address.trim(),
    city: current.city.trim(),
    state: current.state.trim(),
    zipCode: current.zipCode.trim(),
    country: current.country.trim(),
    permanentSameAsCurrent: sameAsCurrent,
    permanentAddress: sameAsCurrent
      ? undefined
      : {
          address: permanent.address.trim(),
          city: permanent.city.trim(),
          state: permanent.state.trim(),
          zipCode: permanent.zipCode.trim(),
          country: permanent.country.trim(),
        },
  };
  saveEmployeeProfileInfo(employeeId, patch);
}

export function getEmergencyRelation(employeeId: string, fallback = ''): string {
  const override = getEmployeeProfileOverride(employeeId);
  if (override?.emergencyRelation) return override.emergencyRelation;
  return fallback;
}
