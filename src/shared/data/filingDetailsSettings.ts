import filingDetailsJson from '@/shared/mock/filingDetailsSettings.json';
import { fullName } from '@/shared/utils/cn';
import { getEmployeeById } from './employees';
import {
  getOrgPtLocationIdentifiers,
  getOrgStatutoryIdentifiers,
} from './orgStatutoryIdentifiers';
import { formatPayGroupsCopy } from './payGroupsSettings';

type SignatoryProfile = {
  designation: string;
  fatherName: string;
};

export type IncomeTaxFiling = {
  pan: string;
  tan: string;
  tanCircleNumber: string;
  citLocation: string;
  form12gSignatory: string;
  signatoryDesignation: string;
  signatoryFatherName: string;
};

export type StatutoryFilingEntry = {
  id: string;
  name: string;
  registrationNumber: string;
  registrationDate: string;
  signatory: string;
  signatoryDesignation: string;
  signatoryFatherName: string;
};

export type PtLocation = {
  id: string;
  name: string;
  establishmentId: string;
  registrationDate: string;
  signatory: string;
  signatoryDesignation: string;
  signatoryFatherName: string;
  employeeLinkage: string;
  linkedLocations: string[];
};

export type PtState = {
  id: string;
  name: string;
  taggedCount: number;
  locations: PtLocation[];
};

const organizationId = filingDetailsJson.organizationId;
const orgStatutory = getOrgStatutoryIdentifiers(organizationId);
const profiles = filingDetailsJson.signatoryProfiles as Record<string, SignatoryProfile>;

function resolveSignatory(employeeId: string) {
  const employee = getEmployeeById(employeeId);
  const profile = profiles[employeeId];
  if (!employee) {
    return {
      name: '',
      designation: profile?.designation ?? '',
      fatherName: profile?.fatherName ?? '',
    };
  }
  return {
    name: fullName(employee.firstName, employee.lastName),
    designation: profile?.designation ?? employee.designation,
    fatherName: profile?.fatherName ?? '',
  };
}

function withSignatory<T extends { signatoryEmployeeId: string }>(
  entry: T,
): Omit<T, 'signatoryEmployeeId'> & {
  signatory: string;
  signatoryDesignation: string;
  signatoryFatherName: string;
} {
  const signatory = resolveSignatory(entry.signatoryEmployeeId);
  const { signatoryEmployeeId: _removed, ...rest } = entry;
  return {
    ...rest,
    signatory: signatory.name,
    signatoryDesignation: signatory.designation,
    signatoryFatherName: signatory.fatherName,
  };
}

const incomeTaxSignatory = resolveSignatory(filingDetailsJson.incomeTax.signatoryEmployeeId);

export const filingDetailsCopy = filingDetailsJson.copy;
export const filingDetailsStateOptions = filingDetailsJson.stateOptions;
export const filingDetailsLinkedLocationOptions = filingDetailsJson.linkedLocationOptions;
export const filingDetailsSignatoryOptions = filingDetailsJson.signatoryEmployeeIds.map((id) => {
  const signatory = resolveSignatory(id);
  return { label: signatory.name, value: signatory.name };
});
export const filingDetailsIncomeTax: IncomeTaxFiling = {
  pan: orgStatutory?.incomeTax.pan ?? '',
  tan: orgStatutory?.incomeTax.tan ?? '',
  tanCircleNumber: orgStatutory?.incomeTax.tanCircleNumber ?? '',
  citLocation: orgStatutory?.incomeTax.citLocation ?? '',
  form12gSignatory: incomeTaxSignatory.name,
  signatoryDesignation: incomeTaxSignatory.designation,
  signatoryFatherName: incomeTaxSignatory.fatherName,
};
export const filingDetailsPfEntries: StatutoryFilingEntry[] = filingDetailsJson.pfEntries.map(
  (entry) => ({
    ...withSignatory(entry),
    registrationNumber: orgStatutory?.pf.registrationNumber ?? '',
    registrationDate: orgStatutory?.pf.registrationDate ?? '',
  }),
);
export const filingDetailsEsiEntries: StatutoryFilingEntry[] = filingDetailsJson.esiEntries.map(
  (entry) => ({
    ...withSignatory(entry),
    registrationNumber: orgStatutory?.esi.registrationNumber ?? '',
    registrationDate: orgStatutory?.esi.registrationDate ?? '',
  }),
);
export const filingDetailsPtStates: PtState[] = filingDetailsJson.ptStates.map((state) => ({
  ...state,
  locations: state.locations.map((location) => {
    const ptIds = getOrgPtLocationIdentifiers(organizationId, state.id);
    return {
      ...withSignatory(location),
      establishmentId: ptIds?.establishmentId ?? '',
      registrationDate: ptIds?.registrationDate ?? '',
    };
  }),
}));

export function formatFilingDetailsCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return formatPayGroupsCopy(template, vars);
}
