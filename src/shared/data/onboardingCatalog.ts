import type { SelectOption } from '@/shared/types';
import {
  designations,
  getDepartmentsByOrganization,
  getOrganizationById,
} from './organization';

const STORAGE_KEY = 'hrmss-onboarding-catalog-by-org';

export type OnboardingCatalogItem = {
  id: string;
  label: string;
};

export type OnboardingOrgCatalog = {
  legalEntityName: string;
  jobTitles: OnboardingCatalogItem[];
  departments: OnboardingCatalogItem[];
};

type CatalogMap = Record<string, OnboardingOrgCatalog>;

function readMap(): CatalogMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CatalogMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMap(map: CatalogMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

function seedJobTitles(): OnboardingCatalogItem[] {
  return designations.map((d) => ({ id: d.id, label: d.title }));
}

function seedDepartments(organizationId: string): OnboardingCatalogItem[] {
  return getDepartmentsByOrganization(organizationId).map((d) => ({
    id: d.id,
    label: d.name,
  }));
}

function seedLegalEntity(organizationId: string): string {
  const org = getOrganizationById(organizationId);
  return org?.legalName || org?.name || '';
}

export function getOnboardingOrgCatalog(organizationId: string): OnboardingOrgCatalog {
  const stored = readMap()[organizationId];
  if (stored) {
    return {
      legalEntityName: stored.legalEntityName || seedLegalEntity(organizationId),
      jobTitles: stored.jobTitles?.length ? stored.jobTitles : seedJobTitles(),
      departments: stored.departments?.length
        ? stored.departments
        : seedDepartments(organizationId),
    };
  }
  return {
    legalEntityName: seedLegalEntity(organizationId),
    jobTitles: seedJobTitles(),
    departments: seedDepartments(organizationId),
  };
}

export function saveOnboardingOrgCatalog(
  organizationId: string,
  catalog: OnboardingOrgCatalog,
): OnboardingOrgCatalog {
  const map = readMap();
  map[organizationId] = catalog;
  writeMap(map);
  return catalog;
}

export function setOnboardingLegalEntity(
  organizationId: string,
  legalEntityName: string,
): OnboardingOrgCatalog {
  const current = getOnboardingOrgCatalog(organizationId);
  return saveOnboardingOrgCatalog(organizationId, {
    ...current,
    legalEntityName: legalEntityName.trim(),
  });
}

export function upsertOnboardingJobTitle(
  organizationId: string,
  item: OnboardingCatalogItem,
): OnboardingOrgCatalog {
  const current = getOnboardingOrgCatalog(organizationId);
  const idx = current.jobTitles.findIndex((j) => j.id === item.id);
  const jobTitles =
    idx === -1
      ? [...current.jobTitles, item]
      : current.jobTitles.map((j) => (j.id === item.id ? item : j));
  return saveOnboardingOrgCatalog(organizationId, { ...current, jobTitles });
}

export function removeOnboardingJobTitle(
  organizationId: string,
  id: string,
): OnboardingOrgCatalog {
  const current = getOnboardingOrgCatalog(organizationId);
  return saveOnboardingOrgCatalog(organizationId, {
    ...current,
    jobTitles: current.jobTitles.filter((j) => j.id !== id),
  });
}

export function upsertOnboardingDepartment(
  organizationId: string,
  item: OnboardingCatalogItem,
): OnboardingOrgCatalog {
  const current = getOnboardingOrgCatalog(organizationId);
  const idx = current.departments.findIndex((d) => d.id === item.id);
  const departments =
    idx === -1
      ? [...current.departments, item]
      : current.departments.map((d) => (d.id === item.id ? item : d));
  return saveOnboardingOrgCatalog(organizationId, { ...current, departments });
}

export function removeOnboardingDepartment(
  organizationId: string,
  id: string,
): OnboardingOrgCatalog {
  const current = getOnboardingOrgCatalog(organizationId);
  return saveOnboardingOrgCatalog(organizationId, {
    ...current,
    departments: current.departments.filter((d) => d.id !== id),
  });
}

export function getOnboardingDepartmentOptions(organizationId: string): SelectOption[] {
  return getOnboardingOrgCatalog(organizationId)
    .departments.map((d) => ({
      label: d.label,
      value: d.id,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}

export function getOnboardingJobTitleOptions(organizationId: string): SelectOption[] {
  return getOnboardingOrgCatalog(organizationId)
    .jobTitles.map((j) => ({
      label: j.label,
      value: j.id,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
}

export function getOnboardingLegalEntityName(organizationId: string): string {
  return getOnboardingOrgCatalog(organizationId).legalEntityName;
}
