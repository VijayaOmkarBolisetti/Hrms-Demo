import addEmployeeOptionsJson from '@/shared/mock/addEmployeeOptions.json';
import { onboardingDocuments, type OnboardingDocument } from './addEmployee';
import type { AppSession } from './session';

const STORAGE_KEY = 'hrmss-onboarding-documents-settings-v2';

type OnboardingDocumentsStore = {
  byOrg: Record<string, string[]>;
  byBranch: Record<string, string[]>;
  customByOrg: Record<string, OnboardingDocument[]>;
  customByBranch: Record<string, OnboardingDocument[]>;
};

function branchKey(orgId: string, branchId: string) {
  return `${orgId}:${branchId}`;
}

function emptyStore(): OnboardingDocumentsStore {
  return { byOrg: {}, byBranch: {}, customByOrg: {}, customByBranch: {} };
}

function readStore(): OnboardingDocumentsStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return migrateFromV1(emptyStore());
    const parsed = JSON.parse(raw) as Partial<OnboardingDocumentsStore>;
    return {
      byOrg: parsed.byOrg ?? {},
      byBranch: parsed.byBranch ?? {},
      customByOrg: parsed.customByOrg ?? {},
      customByBranch: parsed.customByBranch ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function migrateFromV1(store: OnboardingDocumentsStore): OnboardingDocumentsStore {
  try {
    const v1Raw = localStorage.getItem('hrmss-onboarding-documents-settings-v1');
    if (!v1Raw) return store;
    const v1 = JSON.parse(v1Raw) as Pick<OnboardingDocumentsStore, 'byOrg' | 'byBranch'>;
    return {
      ...store,
      byOrg: v1.byOrg ?? {},
      byBranch: v1.byBranch ?? {},
    };
  } catch {
    return store;
  }
}

function writeStore(store: OnboardingDocumentsStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getCatalogDefaultRequiredDocumentIds(): string[] {
  return onboardingDocuments.filter((doc) => doc.required).map((doc) => doc.id);
}

function getCustomDocuments(orgId: string, branchId?: string | null): OnboardingDocument[] {
  const store = readStore();
  const orgCustom = store.customByOrg[orgId] ?? [];
  if (!branchId) return orgCustom;
  const branchCustom = store.customByBranch[branchKey(orgId, branchId)] ?? [];
  const orgIds = new Set(orgCustom.map((doc) => doc.id));
  return [...orgCustom, ...branchCustom.filter((doc) => !orgIds.has(doc.id))];
}

export function getAvailableOnboardingDocuments(
  orgId: string,
  branchId?: string | null,
): OnboardingDocument[] {
  const custom = getCustomDocuments(orgId, branchId);
  const baseIds = new Set(onboardingDocuments.map((doc) => doc.id));
  return [
    ...onboardingDocuments,
    ...custom.filter((doc) => !baseIds.has(doc.id)),
  ];
}

export function isCustomOnboardingDocument(
  orgId: string,
  branchId: string | null | undefined,
  documentId: string,
): boolean {
  const store = readStore();
  if (store.customByOrg[orgId]?.some((doc) => doc.id === documentId)) return true;
  if (!branchId) return false;
  return Boolean(
    store.customByBranch[branchKey(orgId, branchId)]?.some((doc) => doc.id === documentId),
  );
}

export function getOrgOnboardingDocumentIds(orgId: string): string[] {
  const stored = readStore().byOrg[orgId];
  return stored?.length ? stored : getCatalogDefaultRequiredDocumentIds();
}

export function getBranchOnboardingDocumentIds(
  orgId: string,
  branchId: string,
): string[] | undefined {
  return readStore().byBranch[branchKey(orgId, branchId)];
}

export function getSelectedOnboardingDocumentIds(
  orgId: string,
  branchId?: string | null,
): string[] {
  if (branchId) {
    const branchIds = getBranchOnboardingDocumentIds(orgId, branchId);
    if (branchIds?.length) return branchIds;
  }
  return getOrgOnboardingDocumentIds(orgId);
}

export function getOnboardingDocumentCatalog(
  orgId: string,
  branchId?: string | null,
): OnboardingDocument[] {
  const selected = new Set(getSelectedOnboardingDocumentIds(orgId, branchId));
  return getAvailableOnboardingDocuments(orgId, branchId).map((doc) => ({
    ...doc,
    required: selected.has(doc.id),
  }));
}

export function saveOrgOnboardingDocumentIds(orgId: string, ids: string[]): string[] {
  const store = readStore();
  store.byOrg[orgId] = ids;
  writeStore(store);
  return ids;
}

export function saveBranchOnboardingDocumentIds(
  orgId: string,
  branchId: string,
  ids: string[],
): string[] {
  const store = readStore();
  store.byBranch[branchKey(orgId, branchId)] = ids;
  writeStore(store);
  return ids;
}

export function addCustomOnboardingDocument(
  orgId: string,
  branchId: string | null,
  input: { label: string; description: string },
): OnboardingDocument {
  const store = readStore();
  const doc: OnboardingDocument = {
    id: `doc-custom-${branchId ? 'branch' : 'org'}-${Date.now()}`,
    label: input.label.trim(),
    description: input.description.trim(),
    required: false,
  };

  if (branchId) {
    const key = branchKey(orgId, branchId);
    store.customByBranch[key] = [...(store.customByBranch[key] ?? []), doc];
  } else {
    store.customByOrg[orgId] = [...(store.customByOrg[orgId] ?? []), doc];
  }

  writeStore(store);
  return doc;
}

export function canManageOnboardingDocuments(session: AppSession): boolean {
  return session.isOrgAdmin || session.isBranchAdmin;
}

export function getAddEmployeeCustomiseCopy() {
  return addEmployeeOptionsJson.customiseDrawer;
}
