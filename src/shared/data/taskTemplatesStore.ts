import type { TaskTemplate } from './organizationsModule';

const STORAGE_KEY = 'hrmss-task-templates-v1';

type TaskTemplatesStore = Record<string, TaskTemplate[]>;

function readStore(): TaskTemplatesStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as TaskTemplatesStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: TaskTemplatesStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getMergedTaskTemplates(orgId: string, baseTemplates: TaskTemplate[]): TaskTemplate[] {
  const added = readStore()[orgId] ?? [];
  const baseIds = new Set(baseTemplates.map((t) => t.id));
  return [...baseTemplates, ...added.filter((t) => !baseIds.has(t.id))];
}

export function saveTaskTemplate(orgId: string, template: TaskTemplate): TaskTemplate[] {
  const store = readStore();
  const list = store[orgId] ?? [];
  store[orgId] = [...list.filter((t) => t.id !== template.id), template];
  writeStore(store);
  return getMergedTaskTemplates(orgId, []);
}

export function addTaskTemplate(orgId: string, template: TaskTemplate, baseTemplates: TaskTemplate[]) {
  const store = readStore();
  const list = store[orgId] ?? [];
  store[orgId] = [...list, template];
  writeStore(store);
  return getMergedTaskTemplates(orgId, baseTemplates);
}

export function listCustomTaskTemplates(orgId: string): TaskTemplate[] {
  return readStore()[orgId] ?? [];
}
