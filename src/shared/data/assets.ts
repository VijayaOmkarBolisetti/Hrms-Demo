import type {
  Asset,
  AssetAcknowledgement,
  AssetCategory,
  AssetCondition,
  AssetRequest,
  AssetTypeDef,
  SelectOption,
} from '@/shared/types';
import assetsModule from '@/shared/mock/assets.json';
import type { AppSession } from './session';
import { getEmployeeById } from './employees';

type AssetsModule = {
  categories: AssetCategory[];
  types: AssetTypeDef[];
  assets: Asset[];
  requests: AssetRequest[];
  acknowledgements: AssetAcknowledgement[];
  settings: {
    requireAcknowledgement: boolean;
    allowEmployeeRequests: boolean;
    autoRemindDays: number;
    defaultWarrantyYears: number;
  };
};

const moduleData = assetsModule as AssetsModule;

const CUSTOM_ASSETS_KEY = 'hrms-custom-assets-v1';
const CUSTOM_CATEGORIES_KEY = 'hrms-custom-asset-categories-v1';
const CUSTOM_TYPES_KEY = 'hrms-custom-asset-types-v1';
const CUSTOM_REQUESTS_KEY = 'hrms-custom-asset-requests-v1';

function readCustomAssets(): Asset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ASSETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Asset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomAssets(list: Asset[]) {
  localStorage.setItem(CUSTOM_ASSETS_KEY, JSON.stringify(list));
}

function readCustomCategories(): AssetCategory[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AssetCategory[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomCategories(list: AssetCategory[]) {
  localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(list));
}

function readCustomTypes(): AssetTypeDef[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TYPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AssetTypeDef[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomTypes(list: AssetTypeDef[]) {
  localStorage.setItem(CUSTOM_TYPES_KEY, JSON.stringify(list));
}

function readCustomRequests(): AssetRequest[] {
  try {
    const raw = localStorage.getItem(CUSTOM_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AssetRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomRequests(list: AssetRequest[]) {
  localStorage.setItem(CUSTOM_REQUESTS_KEY, JSON.stringify(list));
}

function allRequests(): AssetRequest[] {
  const custom = readCustomRequests();
  const ids = new Set(custom.map((r) => r.id));
  return [...moduleData.requests.filter((r) => !ids.has(r.id)), ...custom];
}

function allAssets(): Asset[] {
  const custom = readCustomAssets();
  const ids = new Set(custom.map((a) => a.id));
  return [...moduleData.assets.filter((a) => !ids.has(a.id)), ...custom];
}

function allCategories(): AssetCategory[] {
  const custom = readCustomCategories();
  const ids = new Set(custom.map((c) => c.id));
  return [...moduleData.categories.filter((c) => !ids.has(c.id)), ...custom];
}

function allTypes(): AssetTypeDef[] {
  const custom = readCustomTypes();
  const ids = new Set(custom.map((t) => t.id));
  return [...moduleData.types.filter((t) => !ids.has(t.id)), ...custom];
}

/** Soft-deleted seed ids so removals stick across refresh */
const DELETED_CAT_KEY = 'hrms-deleted-asset-categories-v1';
const DELETED_TYPE_KEY = 'hrms-deleted-asset-types-v1';

function readDeletedIds(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeDeletedIds(key: string, ids: Set<string>) {
  localStorage.setItem(key, JSON.stringify([...ids]));
}

/** @deprecated Prefer getAssetsForSession — kept for existing imports */
export const assets = moduleData.assets;

export const ASSET_ADMIN_TABS = [
  'summary',
  'assigned',
  'requests',
  'acknowledgement',
  'list',
  'categories',
  'reports',
  'settings',
] as const;

export const ASSET_EMPLOYEE_TABS = ['assigned', 'requests'] as const;

export type AssetAdminTab = (typeof ASSET_ADMIN_TABS)[number];

export function getAssetCategories(organizationId: string): AssetCategory[] {
  const deleted = readDeletedIds(DELETED_CAT_KEY);
  return allCategories().filter(
    (c) => c.organizationId === organizationId && !deleted.has(c.id),
  );
}

export function getAssetTypes(
  organizationId: string,
  categoryId?: string | null,
): AssetTypeDef[] {
  const deleted = readDeletedIds(DELETED_TYPE_KEY);
  return allTypes().filter((t) => {
    if (t.organizationId !== organizationId) return false;
    if (deleted.has(t.id)) return false;
    if (categoryId && t.categoryId !== categoryId) return false;
    return true;
  });
}

export function addAssetCategory(input: {
  organizationId: string;
  name: string;
  description?: string;
}): AssetCategory {
  const cat: AssetCategory = {
    id: `acat-custom-${Date.now()}`,
    organizationId: input.organizationId,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
  };
  writeCustomCategories([...readCustomCategories(), cat]);
  return cat;
}

export function updateAssetCategory(
  id: string,
  patch: { name: string; description?: string },
): AssetCategory | null {
  const all = allCategories();
  const current = all.find((c) => c.id === id);
  if (!current) return null;
  const next: AssetCategory = {
    ...current,
    name: patch.name.trim(),
    description: patch.description?.trim() || undefined,
  };
  const custom = readCustomCategories().filter((c) => c.id !== id);
  writeCustomCategories([...custom, next]);
  return next;
}

export function deleteAssetCategory(id: string) {
  writeCustomCategories(readCustomCategories().filter((c) => c.id !== id));
  const deleted = readDeletedIds(DELETED_CAT_KEY);
  deleted.add(id);
  writeDeletedIds(DELETED_CAT_KEY, deleted);
  // Also remove types under this category
  const types = allTypes().filter((t) => t.categoryId === id);
  for (const t of types) deleteAssetType(t.id);
}

export function addAssetType(input: {
  organizationId: string;
  categoryId: string;
  name: string;
  description?: string;
}): AssetTypeDef {
  const type: AssetTypeDef = {
    id: `atype-custom-${Date.now()}`,
    organizationId: input.organizationId,
    categoryId: input.categoryId,
    name: input.name.trim(),
    description: input.description?.trim() || undefined,
    icon: input.name.trim().toLowerCase().split(/\s+/)[0] || 'device',
  };
  writeCustomTypes([...readCustomTypes(), type]);
  return type;
}

export function updateAssetType(
  id: string,
  patch: { name: string; description?: string },
): AssetTypeDef | null {
  const current = allTypes().find((t) => t.id === id);
  if (!current) return null;
  const next: AssetTypeDef = {
    ...current,
    name: patch.name.trim(),
    description: patch.description?.trim() || undefined,
  };
  writeCustomTypes([...readCustomTypes().filter((t) => t.id !== id), next]);
  return next;
}

export function deleteAssetType(id: string) {
  writeCustomTypes(readCustomTypes().filter((t) => t.id !== id));
  const deleted = readDeletedIds(DELETED_TYPE_KEY);
  deleted.add(id);
  writeDeletedIds(DELETED_TYPE_KEY, deleted);
}

export function getAssetsForSession(session: AppSession): Asset[] {
  const orgId = session.organization.id;
  return allAssets().filter((a) => {
    if (a.organizationId !== orgId) return false;
    if (session.isOrgAdmin || session.role === 'hr') return true;
    if (session.isBranchAdmin) {
      if (!a.assignedToId) {
        return !a.branchId || a.branchId === session.branchId;
      }
      const emp = getEmployeeById(a.assignedToId);
      return emp?.branchId === session.branchId;
    }
    return a.assignedToId === session.user.id;
  });
}

/** Alias used by session helpers / older callers */
export function getVisibleAssets(session: AppSession): Asset[] {
  return getAssetsForSession(session);
}

export function getAssetRequests(session: AppSession): AssetRequest[] {
  const orgId = session.organization.id;
  return allRequests().filter((r) => {
    if (r.organizationId !== orgId) return false;
    if (session.isEmployee) return r.employeeId === session.user.id;
    if (session.isBranchAdmin) {
      const emp = getEmployeeById(r.employeeId);
      return emp?.branchId === session.branchId;
    }
    return true;
  });
}

export function addAssetRequest(input: {
  organizationId: string;
  employeeId: string;
  employeeName: string;
  assetTypeName: string;
  categoryName: string;
  reason: string;
  priority?: AssetRequest['priority'];
}): AssetRequest {
  const request: AssetRequest = {
    id: `areq-custom-${Date.now()}`,
    organizationId: input.organizationId,
    employeeId: input.employeeId,
    employeeName: input.employeeName,
    assetTypeName: input.assetTypeName,
    categoryName: input.categoryName,
    reason: input.reason.trim(),
    requestedOn: new Date().toISOString().slice(0, 10),
    status: 'Pending',
    priority: input.priority ?? 'Medium',
  };
  writeCustomRequests([...readCustomRequests(), request]);
  return request;
}

export function getAssetAcknowledgements(session: AppSession): AssetAcknowledgement[] {
  const orgId = session.organization.id;
  return moduleData.acknowledgements.filter((a) => {
    if (a.organizationId !== orgId) return false;
    if (session.isEmployee) return a.employeeId === session.user.id;
    if (session.isBranchAdmin) {
      const emp = getEmployeeById(a.employeeId);
      return emp?.branchId === session.branchId;
    }
    return true;
  });
}

export function getAssetSettings() {
  return moduleData.settings;
}

export function getAssetCategoryOptions(organizationId: string): SelectOption[] {
  return [
    { label: 'All Asset Category', value: '' },
    ...getAssetCategories(organizationId).map((c) => ({
      label: c.name,
      value: c.id,
    })),
  ];
}

export type AssetSummaryStats = {
  total: number;
  available: number;
  assigned: number;
  notAvailable: number;
};

export function getAssetSummaryStats(list: Asset[]): AssetSummaryStats {
  return {
    total: list.length,
    available: list.filter((a) => a.status === 'Available').length,
    assigned: list.filter((a) => a.status === 'Assigned').length,
    notAvailable: list.filter(
      (a) => a.status === 'Not Available' || a.status === 'Under Repair' || a.status === 'Retired',
    ).length,
  };
}

export type ConditionBucket = {
  category: string;
  Excellent: number;
  Good: number;
  Fair: number;
  Poor: number;
  total: number;
};

function emptyBucket(category: string): ConditionBucket {
  return { category, Excellent: 0, Good: 0, Fair: 0, Poor: 0, total: 0 };
}

/** Stacked bar data: asset count by category × condition (filtered by availability mode). */
export function getAssetAvailabilityByCondition(
  list: Asset[],
  mode: 'available' | 'notAvailable',
): ConditionBucket[] {
  const map = new Map<string, ConditionBucket>();
  for (const asset of list) {
    const isAvail = asset.status === 'Available';
    const isNotAvail =
      asset.status === 'Not Available' ||
      asset.status === 'Under Repair' ||
      asset.status === 'Retired';
    if (mode === 'available' && !isAvail) continue;
    if (mode === 'notAvailable' && !isNotAvail) continue;

    const key = asset.category || 'Other';
    const row = map.get(key) ?? emptyBucket(key);
    const cond = asset.condition as AssetCondition;
    row[cond] += 1;
    row.total += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export type AssignedEmployeeRow = {
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  department: string;
  subDepartment: string;
  location: string;
  status: string;
  assets: Asset[];
};

export function getAssignedAssetsByEmployee(session: AppSession): AssignedEmployeeRow[] {
  const assigned = getAssetsForSession(session).filter((a) => a.status === 'Assigned' && a.assignedToId);
  const byEmp = new Map<string, AssignedEmployeeRow>();

  for (const asset of assigned) {
    const id = asset.assignedToId!;
    const existing = byEmp.get(id);
    if (existing) {
      existing.assets.push(asset);
      continue;
    }
    const emp = getEmployeeById(id);
    byEmp.set(id, {
      employeeId: id,
      employeeName: asset.assignedTo || (emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown'),
      employeeNumber: emp?.employeeId ?? '—',
      department: emp?.department ?? '—',
      subDepartment: emp?.team || 'Not Available',
      location: emp?.location || asset.location || '—',
      status: emp?.status ?? 'Active',
      assets: [asset],
    });
  }

  return [...byEmp.values()].sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

export function countAssetsForType(organizationId: string, typeId: string): number {
  return allAssets().filter(
    (a) => a.organizationId === organizationId && a.typeId === typeId,
  ).length;
}

export function getAssetReportRows(list: Asset[]) {
  const byCategory = new Map<string, { category: string; total: number; assigned: number; available: number }>();
  for (const a of list) {
    const row = byCategory.get(a.category) ?? {
      category: a.category,
      total: 0,
      assigned: 0,
      available: 0,
    };
    row.total += 1;
    if (a.status === 'Assigned') row.assigned += 1;
    if (a.status === 'Available') row.available += 1;
    byCategory.set(a.category, row);
  }
  return [...byCategory.values()];
}

export type AssetTypeBreakdown = {
  typeId: string;
  typeName: string;
  categoryName: string;
  total: number;
  available: number;
  assigned: number;
  notAvailable: number;
};

/** Totals by asset type (Laptop, Mouse, TV, OTG, …) for the Total Assets drawer. */
export function getAssetTypeBreakdown(list: Asset[]): AssetTypeBreakdown[] {
  const map = new Map<string, AssetTypeBreakdown>();
  for (const a of list) {
    const key = a.typeId || a.typeName || a.category || 'other';
    const name = a.typeName || a.category || 'Other';
    const row =
      map.get(key) ??
      ({
        typeId: key,
        typeName: name,
        categoryName: a.category,
        total: 0,
        available: 0,
        assigned: 0,
        notAvailable: 0,
      } satisfies AssetTypeBreakdown);
    row.total += 1;
    if (a.status === 'Available') row.available += 1;
    else if (a.status === 'Assigned') row.assigned += 1;
    else row.notAvailable += 1;
    map.set(key, row);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.typeName.localeCompare(b.typeName));
}

export function getAssetsByTypeKey(list: Asset[], typeKey: string): Asset[] {
  return list.filter((a) => (a.typeId || a.typeName || a.category || 'other') === typeKey);
}

export function findAssetById(id: string): Asset | undefined {
  return allAssets().find((a) => a.id === id);
}

/** Match acknowledgement to a related request (same employee + similar type), if any. */
export function findRequestForAcknowledgement(
  session: AppSession,
  ack: AssetAcknowledgement,
): AssetRequest | undefined {
  const requests = getAssetRequests(session).filter((r) => r.employeeId === ack.employeeId);
  const asset = findAssetById(ack.assetId);
  const typeHint = (asset?.typeName || ack.assetName).toLowerCase();
  return (
    requests.find((r) => typeHint.includes(r.assetTypeName.toLowerCase())) ||
    requests.find((r) => r.status === 'Pending' || r.status === 'Approved') ||
    requests[0]
  );
}

export function addAsset(input: {
  organizationId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  typeId: string;
  typeName: string;
  serialNumber: string;
  assetCode?: string;
  condition: AssetCondition;
  status: Asset['status'];
  purchaseDate: string;
  warranty?: string;
  branchId?: string;
  location?: string;
}): Asset {
  const stamp = Date.now();
  const code =
    input.assetCode?.trim() ||
    `AST/${(input.typeName || 'GEN').slice(0, 4).toUpperCase()}/${String(stamp).slice(-4)}`;
  const asset: Asset = {
    id: `asset-custom-${stamp}`,
    organizationId: input.organizationId,
    assetCode: code,
    name: input.name.trim(),
    category: input.categoryName,
    categoryId: input.categoryId,
    typeId: input.typeId,
    typeName: input.typeName,
    serialNumber: input.serialNumber.trim(),
    status: input.status,
    purchaseDate: input.purchaseDate,
    warranty: input.warranty || undefined,
    condition: input.condition,
    branchId: input.branchId,
    location: input.location,
  };
  writeCustomAssets([...readCustomAssets(), asset]);
  return asset;
}
