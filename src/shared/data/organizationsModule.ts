import { useQuery } from '@tanstack/react-query';
import type { AppSession } from './session';
import { getEmployeeById, getEmployeesByOrganization } from './employees';
import { fullName } from '@/shared/utils/cn';
import { getSeedTemplateContent } from './documentTemplateContent';
import { mergeOnboardingTaskEmployees } from './onboardingTasksStore';
import { getMergedTaskTemplates } from './taskTemplatesStore';
import moduleJson from '@/shared/mock/organizationsModule.json';
import type { Employee } from '@/shared/types';

export type OrgModuleUiCopy = typeof moduleJson.uiCopy;

type OrgModuleById = typeof moduleJson.byOrganization;
export type OrgModuleOrganizationId = keyof OrgModuleById;
/** Canonical shape shared by every seeded tenant. */
export type OrgModuleData = OrgModuleById[OrgModuleOrganizationId];

export type OrgDashboardData = OrgModuleData['dashboard'];
export type OrgTreeNode = {
  id: string;
  name: string;
  designation: string;
  department: string;
  reportsTo: string | null;
  avatar: string;
  projectId: string | null;
};
export type OrgProjectOption = OrgModuleData['projects'][number];
export type PreOnboardingEmployee = OrgModuleData['preOnboarding']['employees'][number];
export type OnboardingTaskEmployee = OrgModuleData['onboardingTasks']['employees'][number];
export type TaskTemplate = OrgModuleData['taskTemplates']['items'][number];
export type OnboardingSetting = OrgModuleData['onboardingSettings'][number];
export type ExitEmployeeRaw = OrgModuleData['exits']['noticePeriod'][number];
export type ExitTaskTemplateField = OrgModuleData['exits']['taskTemplateFields'][number];
/** @deprecated Prefer ExitTaskTemplateField — task rows were replaced by field templates. */
export type ExitTaskTemplate = ExitTaskTemplateField;
export type DocumentTemplate = OrgModuleData['documents']['templates'][number] & {
  content?: string;
};
export type OrgSettingsCard = OrgModuleData['settingsCards'][number];

export type ExitEmployee = ExitEmployeeRaw & {
  name: string;
  employeeId: string;
  department: string;
  designation: string;
  manager: string;
};

export type OnboardingTaskStatus =
  | 'Not Initiated'
  | 'In Progress'
  | 'Completed'
  | 'Skipped';

export type PreOnboardingStatus = 'Not Started' | 'In Progress' | 'Completed';

const EMPTY_MODULE: OrgModuleData = {
  dashboard: {
    employeeCounts: [],
    bulkActionGroups: [],
    pendingMetrics: [],
    loginChartData: [],
    sectionTotals: {
      exits: 0,
      onboarding: 0,
      probation: 0,
      notice: 0,
      birthdays: 0,
      anniversaries: 0,
    },
    exits: [],
    onboarding: [],
    probation: [],
    notice: [],
    birthdays: [],
    anniversaries: [],
  },
  projects: [{ id: 'all', label: 'All projects' }],
  orgTree: [],
  preOnboarding: { statusCounts: [], employees: [] },
  onboardingTasks: {
    filterOptions: { departments: [], locations: [], joiningMonths: [] },
    stats: [],
    employees: [],
  },
  taskTemplates: {
    ownerOptions: [],
    defaults: { when: 'Before joining', dueDate: 'D+0' },
    items: [],
  },
  onboardingSettings: [],
  exits: {
    noticePeriod: [],
    exitProcess: [],
    exitCompleted: [],
    exitSkipped: [],
    taskTemplateFields: [],
  },
  documents: {
    templates: [],
    employeeDocsPlaceholder: { count: 0, hint: '' },
    orgDocsPlaceholder: { count: 0, hint: '' },
  },
  settingsCards: [],
};

function getOrgModule(session: AppSession): OrgModuleData {
  const orgId = session.organization.id;
  if (orgId in moduleJson.byOrganization) {
    // Parallel org mocks share the same keys; cast keeps empty-list stubs typed.
    return moduleJson.byOrganization[orgId as OrgModuleOrganizationId] as OrgModuleData;
  }
  return EMPTY_MODULE;
}

export function getOrgModuleUiCopy(_session: AppSession): OrgModuleUiCopy {
  return moduleJson.uiCopy;
}

function enrichPerson<
  T extends {
    employeeId?: string | null;
    employeeRef?: string | null;
    name: string;
    position: string;
    location: string;
  },
>(row: T): T {
  const ref = row.employeeRef ?? row.employeeId;
  if (!ref) return row;
  const emp = getEmployeeById(ref);
  if (!emp) return row;
  return {
    ...row,
    name: fullName(emp.firstName, emp.lastName),
    position: emp.designation,
    location: row.location || emp.branch || emp.location || 'Office Address',
  };
}

function enrichExitEmployee(row: ExitEmployeeRaw): ExitEmployee {
  const emp = getEmployeeById(row.employeeRef);
  if (!emp) {
    return {
      ...row,
      name: row.employeeRef,
      employeeId: row.employeeRef,
      department: '',
      designation: '',
      manager: '',
    };
  }
  return {
    ...row,
    name: fullName(emp.firstName, emp.lastName),
    employeeId: emp.employeeId,
    department: emp.department,
    designation: emp.designation,
    manager: emp.reportingManager || '',
  };
}

function enrichExitsModule(exits: OrgModuleData['exits']) {
  return {
    noticePeriod: exits.noticePeriod.map(enrichExitEmployee),
    exitProcess: exits.exitProcess.map(enrichExitEmployee),
    exitCompleted: exits.exitCompleted.map(enrichExitEmployee),
    exitSkipped: exits.exitSkipped.map(enrichExitEmployee),
    taskTemplateFields: exits.taskTemplateFields,
  };
}

export function getOrgDashboard(session: AppSession): OrgDashboardData {
  const dashboard = getOrgModule(session).dashboard;
  return {
    ...dashboard,
    exits: dashboard.exits.map(enrichPerson),
    onboarding: dashboard.onboarding.map(enrichPerson),
    probation: dashboard.probation.map(enrichPerson),
    notice: dashboard.notice.map(enrichPerson),
    birthdays: dashboard.birthdays.map(enrichPerson),
    anniversaries: dashboard.anniversaries.map(enrichPerson),
  };
}

export function getOrgTreeNodes(session: AppSession): OrgTreeNode[] {
  const baseTree = getOrgModule(session).orgTree;
  const orgEmployees = getEmployeesByOrganization(session.organization.id);
  const employeeById = new Map(orgEmployees.map((e) => [e.id, e]));
  const nodeById = new Map<string, OrgTreeNode>();

  for (const node of baseTree) {
    nodeById.set(node.id, {
      id: node.id,
      name: node.name,
      designation: node.designation,
      department: node.department,
      reportsTo: 'reportsTo' in node ? (node.reportsTo as string | null) : null,
      avatar: 'avatar' in node && typeof node.avatar === 'string' ? node.avatar : '',
      projectId: 'projectId' in node ? ((node.projectId as string | null) ?? null) : null,
    });
  }

  const resolveReportsTo = (employee: Employee): string | null => {
    const knownIds = new Set(nodeById.keys());
    if (employee.reportingManagerId) {
      const managerId = employee.reportingManagerId;
      if (employeeById.has(managerId) || knownIds.has(managerId)) return managerId;
    }
    const mgrLabel = employee.reportingManager?.trim();
    if (!mgrLabel || mgrLabel === '—' || /^board/i.test(mgrLabel)) return null;
    for (const candidate of employeeById.values()) {
      if (fullName(candidate.firstName, candidate.lastName).toLowerCase() === mgrLabel.toLowerCase()) {
        return candidate.id;
      }
    }
    return null;
  };

  for (const employee of orgEmployees) {
    const reportsTo = resolveReportsTo(employee);
    const name = fullName(employee.firstName, employee.lastName);
    const existing = nodeById.get(employee.id);

    if (existing) {
      nodeById.set(employee.id, {
        ...existing,
        name,
        designation: employee.designation || existing.designation,
        department: employee.department || existing.department,
        reportsTo: reportsTo ?? existing.reportsTo,
        avatar: employee.avatar || existing.avatar,
        projectId: employee.projectId ?? existing.projectId ?? null,
      });
      continue;
    }

    nodeById.set(employee.id, {
      id: employee.id,
      name,
      designation: employee.designation || '—',
      department: employee.department || '—',
      reportsTo,
      avatar: employee.avatar || '',
      projectId: employee.projectId ?? null,
    });
  }

  return [...nodeById.values()];
}

export function getOrgProjectFilters(session: AppSession): OrgProjectOption[] {
  return getOrgModule(session).projects;
}

export function getPreOnboarding(session: AppSession) {
  return getOrgModule(session).preOnboarding;
}

export function getOnboardingTasks(session: AppSession) {
  const base = getOrgModule(session).onboardingTasks;
  return {
    ...base,
    employees: mergeOnboardingTaskEmployees(session.organization.id, base.employees),
  };
}

export function getTaskTemplatesModule(session: AppSession) {
  const base = getOrgModule(session).taskTemplates;
  return {
    ...base,
    items: getMergedTaskTemplates(session.organization.id, base.items),
  };
}

export function getTaskTemplates(session: AppSession): TaskTemplate[] {
  return getTaskTemplatesModule(session).items;
}

export function getOnboardingSettings(session: AppSession): OnboardingSetting[] {
  return getOrgModule(session).onboardingSettings;
}

export function getExitsModule(session: AppSession) {
  return enrichExitsModule(getOrgModule(session).exits);
}

export function getDocumentsModule(session: AppSession) {
  const docs = getOrgModule(session).documents;
  return {
    ...docs,
    templates: docs.templates.map((t) => ({
      ...t,
      content:
        ('content' in t && typeof t.content === 'string' && t.content) ||
        getSeedTemplateContent(session.organization.id, t.id, t.name) ||
        '',
    })),
  };
}

export function getOrgSettingsCards(session: AppSession): OrgSettingsCard[] {
  const cards = [...getOrgModule(session).settingsCards].map((card) => {
    if (card.id === 'sc-numbering') {
      return {
        ...card,
        href: '/organization/onboarding?onboardingTab=settings',
        description: 'Employee number series start numbers and custom series',
      };
    }
    return card;
  });
  if (session.isOrgAdmin || session.isBranchAdmin) {
    const exists = cards.some((c) => c.id === 'sc-dashboard');
    if (!exists) {
      cards.push({
        id: 'sc-dashboard',
        title: 'Dashboard settings',
        description: 'Holidays and leave/WFH intimation policy',
        href: '/organization/settings?panel=dashboard',
        action: 'link',
      });
    }
  }
  return cards;
}

/** React Query helpers — static mock payloads keyed by org. */
export function useOrgDashboardQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'dashboard', session.organization.id],
    queryFn: () => getOrgDashboard(session),
    staleTime: Infinity,
  });
}

export function useOrgTreeQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'tree', session.organization.id],
    queryFn: () => getOrgTreeNodes(session),
    staleTime: 0,
  });
}

export function usePreOnboardingQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'pre-onboarding', session.organization.id],
    queryFn: () => getPreOnboarding(session),
    staleTime: Infinity,
  });
}

export function useOnboardingTasksQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'onboarding-tasks', session.organization.id],
    queryFn: () => getOnboardingTasks(session),
    staleTime: 0,
  });
}

export function useTaskTemplatesQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'task-templates', session.organization.id],
    queryFn: () => getTaskTemplatesModule(session),
    staleTime: 0,
  });
}

export function useOnboardingSettingsQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'onboarding-settings', session.organization.id],
    queryFn: () => getOnboardingSettings(session),
    staleTime: Infinity,
  });
}

export function useExitsQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'exits', session.organization.id],
    queryFn: () => getExitsModule(session),
    staleTime: Infinity,
  });
}

export function useDocumentsQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'documents', session.organization.id],
    queryFn: () => getDocumentsModule(session),
    staleTime: Infinity,
  });
}

export function useOrgSettingsCardsQuery(session: AppSession) {
  return useQuery({
    queryKey: ['org-module', 'settings-cards', session.organization.id],
    queryFn: () => getOrgSettingsCards(session),
    staleTime: Infinity,
  });
}
