import type {
  BonusItem,
  DeductionItem,
  EmployeeAbout,
  EmployeeRelation,
  IdentityDocument,
  JobHistoryEntry,
  MonthlySalaryItem,
  ProjectAllocation,
  SalaryRevision,
  TimesheetEntry,
  TimesheetSummary,
} from '@/shared/types';
import employeeProfileJson from '@/shared/mock/employeeProfile.json';
import { getCreatedFinance } from './createdEmployees';
import { getEmployeeFinanceOverride } from './employeeFinanceOverrides';
import { getEmployeeById } from './employees';
import {
  synthesizeBonuses,
  synthesizeDeductions,
  synthesizeMonthlySalary,
  synthesizeSalaryRevisions,
} from './employeeFinanceDefaults';
import {
  getEmployeeAboutOverride,
  saveEmployeeAboutOverride,
} from './employeeAboutOverrides';
import { getEmployeeIdentityOverrides } from './employeeIdentityOverrides';
import { getEmployeeRelations } from './employeeRelationsStore';

type IdentityDocDefault = Pick<IdentityDocument, 'type' | 'title'>;

type EmployeeProfileData = {
  aboutByEmployee: Record<string, EmployeeAbout>;
  aboutCopy: {
    title: string;
    professionalSummary: string;
    loveAboutJob: string;
    interests: string;
    cancel: string;
    saveChanges: string;
    maxLength: number;
  };
  personalCopy: {
    title: string;
    firstName: string;
    lastName: string;
    displayName: string;
    gender: string;
    dateOfBirth: string;
    bloodGroup: string;
    cancel: string;
    saveChanges: string;
  };
  contactCopy: {
    title: string;
    contactDetails: string;
    workPhone: string;
    primaryNumber: string;
    workEmail: string;
    personalEmail: string;
    emergencyContact: string;
    emergencyName: string;
    emergencyPhone: string;
    emergencyRelation: string;
    cancel: string;
    saveChanges: string;
  };
  addressCopy: {
    title: string;
    currentAddress: string;
    permanentAddress: string;
    sameAsCurrent: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    cancel: string;
    saveChanges: string;
    sameAsCurrentView: string;
    edit: string;
  };
  skillsCopy: {
    title: string;
    selectSkill: string;
    searchSkills: string;
    addNewSkill: string;
    proficiencyLevel: string;
    addToList: string;
    cancel: string;
    saveChanges: string;
    edit: string;
  };
  skillCatalog: string[];
  skillLevels: { label: string; value: string }[];
  educationCopy: {
    title: string;
    editEducation: string;
    addEducation: string;
    degree: string;
    selectDegree: string;
    institution: string;
    institutionPlaceholder: string;
    branch: string;
    selectBranch: string;
    yearOfJoining: string;
    yearOfJoiningPlaceholder: string;
    yearOfCompletion: string;
    yearOfCompletionPlaceholder: string;
    grade: string;
    gradePlaceholder: string;
    certificate: string;
    cancel: string;
    saveChanges: string;
    edit: string;
    add: string;
  };
  relationsCopy: {
    title: string;
    newRelation: string;
    editRelation: string;
    fullName: string;
    fullNamePlaceholder: string;
    mobileNumber: string;
    mobilePlaceholder: string;
    relationship: string;
    selectRelationship: string;
    gender: string;
    selectGender: string;
    email: string;
    emailPlaceholder: string;
    dateOfBirth: string;
    aadhaarCard: string;
    cancel: string;
    saveChanges: string;
    edit: string;
    addRelation: string;
    relationColumn: string;
    nameColumn: string;
    phoneColumn: string;
  };
  degreeOptions: { label: string; value: string }[];
  branchFieldOptions: { label: string; value: string }[];
  bloodGroupOptions: { label: string; value: string }[];
  relationOptions: { label: string; value: string }[];
  identityFieldTemplates: Record<string, { label: string }[]>;
  identityCopy: {
    sectionTitle: string;
    emptyMessage: string;
    documentButton: string;
    uploadDocument: string;
    replaceDocument: string;
    uploadAccept: string;
    editButton: string;
    cancel: string;
    saveChanges: string;
  };
  identityDocDefaults: IdentityDocDefault[];
  identityByEmployee: Record<string, IdentityDocument[]>;
  relationsByEmployee: Record<string, EmployeeRelation[]>;
  jobHistoryByEmployee: Record<string, JobHistoryEntry[]>;
  allocationsByEmployee: Record<string, ProjectAllocation[]>;
  timesheetSummaryByEmployee: Record<string, TimesheetSummary>;
  timesheetEntriesByEmployee: Record<string, TimesheetEntry[]>;
  salaryRevisionsByEmployee: Record<string, SalaryRevision[]>;
  monthlySalaryByEmployee: Record<string, MonthlySalaryItem[]>;
  bonusesByEmployee: Record<string, BonusItem[]>;
  deductionsByEmployee: Record<string, DeductionItem[]>;
};

const data = employeeProfileJson as EmployeeProfileData;

export const aboutByEmployee = data.aboutByEmployee;
export const aboutCopy = data.aboutCopy;
export const personalCopy = data.personalCopy;
export const contactCopy = data.contactCopy;
export const addressCopy = data.addressCopy;
export const skillsCopy = data.skillsCopy;
export const skillCatalog = data.skillCatalog;
export const skillLevels = data.skillLevels;
export const educationCopy = data.educationCopy;
export const relationsCopy = data.relationsCopy;
export const degreeOptions = data.degreeOptions;
export const branchFieldOptions = data.branchFieldOptions;
export const bloodGroupOptions = data.bloodGroupOptions;
export const relationOptions = data.relationOptions;
export const identityFieldTemplates = data.identityFieldTemplates;
export const identityCopy = data.identityCopy;
export const identityDocDefaults = data.identityDocDefaults;
export const identityByEmployee = data.identityByEmployee;
export const relationsByEmployee = data.relationsByEmployee;
export const jobHistoryByEmployee = data.jobHistoryByEmployee;
export const allocationsByEmployee = data.allocationsByEmployee;
export const timesheetSummaryByEmployee = data.timesheetSummaryByEmployee;
export const timesheetEntriesByEmployee = data.timesheetEntriesByEmployee;
export const salaryRevisionsByEmployee = data.salaryRevisionsByEmployee;
export const monthlySalaryByEmployee = data.monthlySalaryByEmployee;
export const bonusesByEmployee = data.bonusesByEmployee;
export const deductionsByEmployee = data.deductionsByEmployee;

export function getAbout(employeeId: string): EmployeeAbout {
  const override = getEmployeeAboutOverride(employeeId);
  if (override) return override;
  return aboutByEmployee[employeeId] ?? {};
}

export function saveAbout(employeeId: string, about: EmployeeAbout): EmployeeAbout {
  return saveEmployeeAboutOverride(employeeId, about);
}

export function getAboutCopy() {
  return aboutCopy;
}

export function getPersonalCopy() {
  return personalCopy;
}

export function getContactCopy() {
  return contactCopy;
}

export function getAddressCopy() {
  return addressCopy;
}

export function getSkillsCopy() {
  return skillsCopy;
}

export function getEducationCopy() {
  return educationCopy;
}

export function getRelationsCopy() {
  return relationsCopy;
}

export {
  getEmployeeEducation,
  saveEmployeeEducation,
} from './employeeEducationStore';

export {
  getEmployeeRelations,
  saveEmployeeRelations,
} from './employeeRelationsStore';

export {
  addSkillToCatalog,
  getEmployeeSkills,
  getSkillCatalog,
  saveEmployeeSkills,
} from './employeeSkillsStore';

export {
  getEmergencyRelation,
  getEmployeeProfileOverride,
  getEmployeeAddresses,
  saveEmployeeAddresses,
  saveEmployeeProfileInfo,
  type AddressFields,
} from './employeeProfileOverrides';

export { saveEmployeeIdentityDocs, mergeIdentityFields, uploadIdentityDocumentFile } from './employeeIdentityOverrides';

function missingIdentityDocs(employeeId: string): IdentityDocument[] {
  return identityDocDefaults.map((doc) => ({
    id: `${employeeId}-${doc.type.toLowerCase().replace(/\s+/g, '-')}`,
    type: doc.type,
    title: doc.title,
    status: 'Missing' as const,
    hasDocument: false,
    fields: [],
  }));
}

export function getIdentityDocs(employeeId: string): IdentityDocument[] {
  const base = identityByEmployee[employeeId] ?? missingIdentityDocs(employeeId);
  const overrides = getEmployeeIdentityOverrides(employeeId);
  if (!overrides) return base;

  return base.map((doc) => {
    const override = overrides[doc.type];
    if (!override) return doc;
    return {
      ...doc,
      ...override,
      fields: override.fields ?? doc.fields,
    };
  });
}

export function hasIdentityData(doc: IdentityDocument): boolean {
  return Boolean(doc.fields && doc.fields.length > 0 && doc.status !== 'Missing');
}

export function getRelations(employeeId: string): EmployeeRelation[] {
  return getEmployeeRelations(employeeId);
}

export function getJobHistory(employeeId: string): JobHistoryEntry[] {
  return jobHistoryByEmployee[employeeId] ?? [];
}

export function getAllocations(employeeId: string): ProjectAllocation[] {
  return allocationsByEmployee[employeeId] ?? [];
}

export function getTimesheetSummary(employeeId: string): TimesheetSummary {
  return (
    timesheetSummaryByEmployee[employeeId] ?? {
      submitted: 0,
      approved: 0,
      revised: 0,
      pendingLabel: 'Current Month',
      pendingCount: 0,
    }
  );
}

export function getTimesheetEntries(employeeId: string): TimesheetEntry[] {
  return timesheetEntriesByEmployee[employeeId] ?? [];
}

export function getSalaryRevisions(employeeId: string): SalaryRevision[] {
  const override = getEmployeeFinanceOverride(employeeId);
  if (override?.salaryRevisions) return override.salaryRevisions;
  const created = getCreatedFinance(employeeId);
  // Created employees keep explicit rows (including empty when payroll was skipped).
  if (created) return created.salaryRevisions;
  const seed = salaryRevisionsByEmployee[employeeId];
  if (seed && seed.length > 0) return seed;
  const employee = getEmployeeById(employeeId);
  return employee ? synthesizeSalaryRevisions(employee) : [];
}

export function getMonthlySalary(employeeId: string): MonthlySalaryItem[] {
  const override = getEmployeeFinanceOverride(employeeId);
  if (override?.monthlySalary) return override.monthlySalary;
  const created = getCreatedFinance(employeeId);
  if (created) return created.monthlySalary;
  const seed = monthlySalaryByEmployee[employeeId];
  if (seed && seed.length > 0) return seed;
  const employee = getEmployeeById(employeeId);
  return employee ? synthesizeMonthlySalary(employee) : [];
}

export function getBonuses(employeeId: string): BonusItem[] {
  const override = getEmployeeFinanceOverride(employeeId);
  if (override?.bonuses) return override.bonuses;
  const created = getCreatedFinance(employeeId);
  if (created) return created.bonuses;
  const seed = bonusesByEmployee[employeeId];
  if (seed && seed.length > 0) return seed;
  const employee = getEmployeeById(employeeId);
  return employee ? synthesizeBonuses(employee) : [];
}

export function getDeductions(employeeId: string): DeductionItem[] {
  const override = getEmployeeFinanceOverride(employeeId);
  if (override?.deductions) return override.deductions;
  const created = getCreatedFinance(employeeId);
  if (created) return created.deductions;
  const seed = deductionsByEmployee[employeeId];
  if (seed && seed.length > 0) return seed;
  const employee = getEmployeeById(employeeId);
  return employee ? synthesizeDeductions(employee) : [];
}

export function getEmployeeCompensation(employeeId: string) {
  return getCreatedFinance(employeeId)?.compensation;
}
