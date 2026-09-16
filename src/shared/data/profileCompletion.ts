import type { Employee } from '@/shared/types';
import { getAbout, getIdentityDocs, getRelations, hasIdentityData } from './employeeProfile';
import {
  bankByEmployee,
  documentsByEmployee,
  educationByEmployee,
  experienceByEmployee,
} from './profileExtras';
import { employees, getEmployeesByOrganization } from './employees';
import type { AppSession } from './session';
import { getVisibleEmployees } from './session';

export type ProfileCompletionField = {
  id: string;
  label: string;
  section: string;
  filled: boolean;
};

export type ProfileCompletion = {
  employeeId: string;
  pct: number;
  filled: number;
  total: number;
  remaining: number;
  fields: ProfileCompletionField[];
};

function hasText(value?: string | null): boolean {
  return Boolean(value && value.trim().length > 0);
}

function identityFilled(
  docs: ReturnType<typeof getIdentityDocs>,
  type: 'Aadhaar' | 'PAN' | 'UAN' | 'Voter ID' | 'Passport',
): boolean {
  const doc = docs.find((d) => d.type === type);
  if (!doc) return false;
  return hasIdentityData(doc) || doc.status === 'Pending' || doc.status === 'Submitted';
}

/** Soft profile checklist — matches Complete Profile page (≈15 fields). */
export function getProfileCompletion(employee: Employee): ProfileCompletion {
  const about = getAbout(employee.id);
  const identity = getIdentityDocs(employee.id);
  const relations = getRelations(employee.id);
  const education = educationByEmployee[employee.id] ?? [];
  const experience = experienceByEmployee[employee.id] ?? [];
  const documents = documentsByEmployee[employee.id] ?? [];
  const bank = bankByEmployee[employee.id];

  const fields: ProfileCompletionField[] = [
    { id: 'summary', label: 'Professional Summary', section: 'About', filled: hasText(about.summary) },
    {
      id: 'loveAboutJob',
      label: 'What I love about my job',
      section: 'About',
      filled: hasText(about.loveAboutJob),
    },
    { id: 'interests', label: 'Interests and Hobbies', section: 'About', filled: hasText(about.interests) },
    {
      id: 'aadhaar',
      label: 'Aadhaar Card',
      section: 'Identity Information',
      filled: identityFilled(identity, 'Aadhaar'),
    },
    {
      id: 'pan',
      label: 'PAN Card',
      section: 'Identity Information',
      filled: identityFilled(identity, 'PAN'),
    },
    {
      id: 'uan',
      label: 'UAN',
      section: 'Identity Information',
      filled: identityFilled(identity, 'UAN'),
    },
    {
      id: 'voter',
      label: 'Voter ID',
      section: 'Identity Information',
      filled: identityFilled(identity, 'Voter ID'),
    },
    {
      id: 'passport',
      label: 'Passport',
      section: 'Identity Information',
      filled: identityFilled(identity, 'Passport'),
    },
    {
      id: 'education',
      label: 'Education',
      section: 'Education',
      filled: education.length > 0,
    },
    {
      id: 'experience',
      label: 'Work Experience',
      section: 'Experience',
      filled: experience.length > 0,
    },
    {
      id: 'bank',
      label: 'Bank Details',
      section: 'Finance',
      filled: Boolean(bank?.accountNumber),
    },
    {
      id: 'relation',
      label: 'Family / Relation',
      section: 'Contact Information',
      filled: relations.length > 0,
    },
    {
      id: 'documents',
      label: 'Documents',
      section: 'Documents',
      filled: documents.length > 0,
    },
    {
      id: 'avatar',
      label: 'Profile Picture',
      section: 'Profile',
      filled: hasText(employee.avatar),
    },
    {
      id: 'skills',
      label: 'Skills',
      section: 'Personal Information',
      filled: (employee.skills?.length ?? 0) > 0,
    },
  ];

  const filled = fields.filter((f) => f.filled).length;
  const total = fields.length;
  const remaining = total - filled;
  const pct = total === 0 ? 0 : Math.round((filled / total) * 100);

  return {
    employeeId: employee.id,
    pct,
    filled,
    total,
    remaining,
    fields,
  };
}

export type EmployeeProfileCompletionRow = {
  employee: Employee;
  completion: ProfileCompletion;
};

export function getEmployeesForProfileCompletion(
  session: AppSession,
): Employee[] {
  if (session.isSuperAdmin) return [...employees];
  return getVisibleEmployees(session);
}

export function getTeamProfileCompletion(
  session: AppSession,
): {
  rows: EmployeeProfileCompletionRow[];
  employeeCount: number;
  avgPct: number;
  completeCount: number;
  incompleteCount: number;
} {
  const list = getEmployeesForProfileCompletion(session);
  const rows = list.map((employee) => ({
    employee,
    completion: getProfileCompletion(employee),
  }));

  const employeeCount = rows.length;
  const avgPct =
    employeeCount === 0
      ? 0
      : Math.round(rows.reduce((sum, row) => sum + row.completion.pct, 0) / employeeCount);
  const completeCount = rows.filter((row) => row.completion.pct >= 100).length;
  const incompleteCount = employeeCount - completeCount;

  return { rows, employeeCount, avgPct, completeCount, incompleteCount };
}

export function getOrgProfileCompletionSummary(organizationId: string) {
  const list = getEmployeesByOrganization(organizationId);
  const rows = list.map((employee) => ({
    employee,
    completion: getProfileCompletion(employee),
  }));
  const employeeCount = rows.length;
  const avgPct =
    employeeCount === 0
      ? 0
      : Math.round(rows.reduce((sum, row) => sum + row.completion.pct, 0) / employeeCount);
  return { rows, employeeCount, avgPct };
}
