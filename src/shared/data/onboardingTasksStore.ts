import type { OnboardingDocument } from './addEmployee';
import { getOnboardingConfig } from './onboardingConfig';
import type { TaskTemplate } from './organizationsModule';
import type { Employee } from '@/shared/types';
import type { OnboardingTaskEmployee, OnboardingTaskStatus } from './organizationsModule';

const STORAGE_KEY = 'hrmss-onboarding-tasks-v2';

export type OnboardingEmployeeTaskStatus = 'Pending' | 'Uploaded' | 'Completed' | 'Skipped';

export type OnboardingEmployeeTask = {
  id: string;
  templateId?: string;
  documentId?: string;
  name: string;
  owner: string;
  when: string;
  dueDate: string;
  kind: 'document' | 'task';
  status: OnboardingEmployeeTaskStatus;
  uploadedFileName?: string;
};

type OrgOnboardingTasksStore = {
  added: OnboardingTaskEmployee[];
  statusById: Record<string, OnboardingTaskStatus>;
  tasksByEmployeeId: Record<string, OnboardingEmployeeTask[]>;
  progressByEmployeeId: Record<string, { tasksDone: number; tasksTotal: number }>;
};

type OnboardingTasksStore = Record<string, OrgOnboardingTasksStore>;

function emptyOrgStore(): OrgOnboardingTasksStore {
  return { added: [], statusById: {}, tasksByEmployeeId: {}, progressByEmployeeId: {} };
}

function readStore(): OnboardingTasksStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as OnboardingTasksStore;
    if (!parsed || typeof parsed !== 'object') return {};
    for (const orgId of Object.keys(parsed)) {
      const org = parsed[orgId]!;
      org.tasksByEmployeeId ??= {};
      org.progressByEmployeeId ??= {};
    }
    return parsed;
  } catch {
    return {};
  }
}

function writeStore(store: OnboardingTasksStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function orgStore(orgId: string): OrgOnboardingTasksStore {
  const store = readStore();
  return store[orgId] ?? emptyOrgStore();
}

function writeOrgStore(orgId: string, org: OrgOnboardingTasksStore) {
  const store = readStore();
  store[orgId] = org;
  writeStore(store);
}

export function countCompletedTasks(tasks: OnboardingEmployeeTask[]): number {
  return tasks.filter((t) => t.status === 'Completed' || t.status === 'Uploaded').length;
}

function syncProgress(org: OrgOnboardingTasksStore, employeeRowId: string, tasks: OnboardingEmployeeTask[]) {
  const done = countCompletedTasks(tasks);
  const total = tasks.length;
  org.progressByEmployeeId[employeeRowId] = { tasksDone: done, tasksTotal: total };

  const addedIndex = org.added.findIndex((e) => e.id === employeeRowId);
  if (addedIndex >= 0) {
    org.added[addedIndex] = {
      ...org.added[addedIndex]!,
      tasksDone: done,
      tasksTotal: total || org.added[addedIndex]!.tasksTotal,
    };
  }
}

export function getEmployeeTaskAssignments(
  orgId: string,
  employeeRowId: string,
): OnboardingEmployeeTask[] {
  return orgStore(orgId).tasksByEmployeeId[employeeRowId] ?? [];
}

function saveEmployeeTasks(
  orgId: string,
  employeeRowId: string,
  tasks: OnboardingEmployeeTask[],
) {
  const org = orgStore(orgId);
  org.tasksByEmployeeId[employeeRowId] = tasks;
  syncProgress(org, employeeRowId, tasks);
  writeOrgStore(orgId, org);
}

export function seedEmployeeTasksIfEmpty(
  orgId: string,
  employee: OnboardingTaskEmployee,
  templates: TaskTemplate[],
  _documents: OnboardingDocument[],
): OnboardingEmployeeTask[] {
  const existing = getEmployeeTaskAssignments(orgId, employee.id);
  if (existing.length > 0) return existing;

  const tasks: OnboardingEmployeeTask[] = templates.map((template) => ({
    id: `et-${employee.id}-${template.id}`,
    templateId: template.id,
    name: template.name,
    owner: template.owner,
    when: template.when,
    dueDate: template.dueDate,
    kind: 'task' as const,
    status: 'Pending' as const,
  }));

  let done = 0;
  for (const task of tasks) {
    if (done >= employee.tasksDone) break;
    task.status = 'Completed';
    done += 1;
  }

  saveEmployeeTasks(orgId, employee.id, tasks);
  return tasks;
}

export function assignTasksFromTemplates(
  orgId: string,
  employeeRowId: string,
  templates: TaskTemplate[],
  documents: OnboardingDocument[],
  selectedTemplateIds: string[],
  selectedDocumentIds: string[],
): OnboardingEmployeeTask[] {
  const current = getEmployeeTaskAssignments(orgId, employeeRowId);
  const existingTemplateIds = new Set(current.map((t) => t.templateId).filter(Boolean));
  const existingDocIds = new Set(current.map((t) => t.documentId).filter(Boolean));

  const next = [...current];

  for (const template of templates) {
    if (!selectedTemplateIds.includes(template.id) || existingTemplateIds.has(template.id)) continue;
    next.push({
      id: `et-${employeeRowId}-${template.id}-${Date.now()}`,
      templateId: template.id,
      name: template.name,
      owner: template.owner,
      when: template.when,
      dueDate: template.dueDate,
      kind: 'task',
      status: 'Pending',
    });
  }

  for (const doc of documents) {
    if (!selectedDocumentIds.includes(doc.id) || existingDocIds.has(doc.id)) continue;
    const docDefaults = getOnboardingConfig().documentTaskDefaults;
    next.push({
      id: `et-${employeeRowId}-${doc.id}-${Date.now()}`,
      documentId: doc.id,
      name: doc.label,
      owner: docDefaults.owner,
      when: docDefaults.when,
      dueDate: docDefaults.dueDate,
      kind: 'document',
      status: 'Pending',
    });
  }

  saveEmployeeTasks(orgId, employeeRowId, next);
  return next;
}

export function updateEmployeeTask(
  orgId: string,
  employeeRowId: string,
  taskId: string,
  patch: Partial<OnboardingEmployeeTask>,
): OnboardingEmployeeTask[] {
  const org = orgStore(orgId);
  const tasks = org.tasksByEmployeeId[employeeRowId] ?? [];
  const next = tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
  org.tasksByEmployeeId[employeeRowId] = next;
  syncProgress(org, employeeRowId, next);
  writeOrgStore(orgId, org);
  return next;
}

export function uploadEmployeeTaskDocument(
  orgId: string,
  employeeRowId: string,
  taskId: string,
  fileName: string,
): OnboardingEmployeeTask[] {
  return updateEmployeeTask(orgId, employeeRowId, taskId, {
    status: 'Uploaded',
    uploadedFileName: fileName,
  });
}

export function registerOnboardingTaskFromEmployee(
  employee: Employee,
  options?: { owner?: string; tasksTotal?: number },
): OnboardingTaskEmployee {
  const orgId = employee.organizationId;
  const org = orgStore(orgId);
  const name = [employee.firstName, employee.lastName].filter(Boolean).join(' ').trim() || '—';
  const tasksTotal = options?.tasksTotal ?? 0;

  const config = getOnboardingConfig();
  const row: OnboardingTaskEmployee = {
    id: `ot-created-${employee.id}`,
    name,
    employeeId: employee.employeeId,
    department: employee.department || '—',
    location: employee.location || employee.branch || '—',
    joiningDate: employee.joiningDate || new Date().toISOString().slice(0, 10),
    status: 'Not Initiated',
    tasksDone: 0,
    tasksTotal,
    owner: options?.owner || employee.reportingManager || config.defaultOwnerFallback,
  };

  org.added = [
    row,
    ...org.added.filter(
      (e) => e.employeeId !== row.employeeId && e.id !== row.id,
    ),
  ];
  org.statusById[row.id] = 'Not Initiated';
  org.tasksByEmployeeId[row.id] = [];
  org.progressByEmployeeId[row.id] = { tasksDone: 0, tasksTotal: 0 };
  writeOrgStore(orgId, org);
  return row;
}

export function updateOnboardingTaskStatus(
  orgId: string,
  taskId: string,
  status: OnboardingTaskStatus,
  _baseEmployees: OnboardingTaskEmployee[],
): void {
  const org = orgStore(orgId);
  org.statusById[taskId] = status;

  const addedIndex = org.added.findIndex((e) => e.id === taskId);
  if (addedIndex >= 0) {
    const current = org.added[addedIndex]!;
    const progress = org.progressByEmployeeId[taskId];
    org.added[addedIndex] = {
      ...current,
      status,
      tasksDone:
        status === 'Completed'
          ? progress?.tasksTotal ?? current.tasksTotal
          : status === 'Not Initiated'
            ? 0
            : progress?.tasksDone ?? current.tasksDone,
      tasksTotal: progress?.tasksTotal ?? current.tasksTotal,
    };
  }

  writeOrgStore(orgId, org);
}

export function mergeOnboardingTaskEmployees(
  orgId: string,
  baseEmployees: OnboardingTaskEmployee[],
): OnboardingTaskEmployee[] {
  const org = orgStore(orgId);
  const baseIds = new Set(baseEmployees.map((e) => e.employeeId));

  const mergedBase = baseEmployees.map((e) => {
    const override = org.statusById[e.id];
    const progress = org.progressByEmployeeId[e.id];
    const base = {
      ...e,
      ...(progress
        ? { tasksDone: progress.tasksDone, tasksTotal: progress.tasksTotal || e.tasksTotal }
        : {}),
    };
    if (!override || override === e.status) return base;
    return {
      ...base,
      status: override,
      tasksDone:
        override === 'Completed'
          ? base.tasksTotal
          : override === 'Not Initiated'
            ? 0
            : base.tasksDone,
    };
  });

  const added = org.added
    .filter((e) => !baseIds.has(e.employeeId))
    .map((e) => {
      const progress = org.progressByEmployeeId[e.id];
      if (!progress) return e;
      return { ...e, tasksDone: progress.tasksDone, tasksTotal: progress.tasksTotal };
    });

  return [...added, ...mergedBase];
}
