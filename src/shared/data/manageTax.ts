import type { Employee } from '@/shared/types';
import manageTaxJson from '@/shared/mock/manageTax.json';
import { getMyPayTimeline } from './profileExtras';
import type { AppSession } from './session';

export type TaxRegime = 'old' | 'new';

export type Section150kStatus =
  | 'auto_accepted'
  | 'not_declared'
  | 'pending'
  | 'accepted'
  | 'rejected';

export type Section150kItem = {
  id: string;
  section: string;
  name: string;
  description: string;
  declared: number;
  proof: string;
  proofFileName?: string;
  status: Section150kStatus;
  system: boolean;
};

export type OtherDeductionItem = {
  id: string;
  section: string;
  name: string;
  description: string;
  maxLimit: number | null;
  maxLimitLabel: string;
  declared: number;
  proof: string;
  proofFileName?: string;
  status: Section150kStatus;
  system: boolean;
  allowedInNew: boolean;
};

export type TaxSavingAllowanceItem = {
  id: string;
  section: string;
  name: string;
  maxExemptionLimit: string;
  declared: number;
  proof: string;
  proofFileName?: string;
  status: Section150kStatus;
};

export type HouseOccupancyType = 'self' | 'let_out' | 'both';

export type RentedResidence = {
  id: string;
  fromMonth: string;
  toMonth: string;
  totalRent: number;
  address: string;
  city: string;
  landlordName?: string;
  landlordPan?: string;
};

export type OwnedResidence = {
  id: string;
  occupancy: HouseOccupancyType;
  address: string;
  loanInterest: number;
};

export type HousePropertyData = {
  rented: RentedResidence[];
  owned: OwnedResidence[];
};

type ManageTaxData = {
  copy: typeof manageTaxJson.copy;
  meta: typeof manageTaxJson.meta;
  newRegimeSlabs: { income: string; rate: string }[];
  section150kStatusFilters: { label: string; value: string }[];
  section150kItems: Section150kItem[];
  otherDeductionsItems: OtherDeductionItem[];
  taxSavingAllowancesItems: TaxSavingAllowanceItem[];
  housePropertyMonths: { label: string; value: string }[];
  housePropertyCities: { label: string; value: string }[];
};

const data = manageTaxJson as ManageTaxData;

export const manageTaxCopy = data.copy;
export const manageTaxMeta = data.meta;
export const newRegimeSlabs = data.newRegimeSlabs;
export const section150kStatusFilters = data.section150kStatusFilters;

export function formatManageTaxCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function regimeStorageKey(session: AppSession) {
  return `hrms-tax-regime-v1-${session.organization.id}-${session.user.id}`;
}

export function getTaxRegime(session: AppSession): TaxRegime {
  try {
    const raw = localStorage.getItem(regimeStorageKey(session));
    if (raw === 'old' || raw === 'new') return raw;
  } catch {
    /* ignore */
  }
  return (data.meta.defaultRegime as TaxRegime) || 'new';
}

export function setTaxRegime(session: AppSession, regime: TaxRegime) {
  try {
    localStorage.setItem(regimeStorageKey(session), regime);
  } catch {
    /* ignore */
  }
  return regime;
}

function section150kStorageKey(session: AppSession) {
  return `hrms-tax-150k-v1-${session.organization.id}-${session.user.id}`;
}

function defaultSection150kItems() {
  return structuredClone(data.section150kItems);
}

function mergeSection150kItems(stored: Section150kItem[]) {
  const defaults = defaultSection150kItems();
  const defaultById = new Map(defaults.map((item) => [item.id, item]));
  return stored.map((item) => {
    const base = defaultById.get(item.id);
    return {
      ...item,
      description: base?.description || item.description || '',
      section: item.section || base?.section || '80C',
      name: item.name || base?.name || '',
    };
  });
}

export function getSection150kItems(session: AppSession): Section150kItem[] {
  try {
    const raw = localStorage.getItem(section150kStorageKey(session));
    if (!raw) return defaultSection150kItems();
    const parsed = JSON.parse(raw) as Section150kItem[];
    return parsed.length ? mergeSection150kItems(parsed) : defaultSection150kItems();
  } catch {
    return defaultSection150kItems();
  }
}

export function saveSection150kItems(session: AppSession, items: Section150kItem[]) {
  try {
    localStorage.setItem(section150kStorageKey(session), JSON.stringify(items));
  } catch {
    /* ignore */
  }
  return items;
}

export const section150kMaxLimit = data.meta.section150kMaxLimit;

export function getSection150kDeclaredTotal(items: Section150kItem[], excludeId?: string) {
  return items.reduce((sum, item) => {
    if (excludeId && item.id === excludeId) return sum;
    return sum + (item.declared || 0);
  }, 0);
}

export function getSection150kSummary(items: Section150kItem[]) {
  const amountDeclared = getSection150kDeclaredTotal(items);
  const autoApproved = items
    .filter((item) => item.status === 'auto_accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountAccepted = items
    .filter((item) => item.status === 'auto_accepted' || item.status === 'accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountRejected = items
    .filter((item) => item.status === 'rejected')
    .reduce((sum, item) => sum + (item.declared || 0), 0);

  return {
    maxLimit: section150kMaxLimit,
    amountDeclared,
    autoApproved,
    amountAccepted,
    amountRejected,
  };
}

function otherDeductionsStorageKey(session: AppSession) {
  return `hrms-tax-other-deductions-v1-${session.organization.id}-${session.user.id}`;
}

function defaultOtherDeductionsItems() {
  return structuredClone(data.otherDeductionsItems);
}

function mergeOtherDeductionsItems(stored: OtherDeductionItem[]) {
  const defaults = defaultOtherDeductionsItems();
  const defaultById = new Map(defaults.map((item) => [item.id, item]));
  return stored.map((item) => {
    const base = defaultById.get(item.id);
    return {
      ...item,
      description: base?.description || item.description || '',
      section: item.section || base?.section || '',
      name: item.name || base?.name || '',
      maxLimit: item.maxLimit ?? base?.maxLimit ?? null,
      maxLimitLabel: base?.maxLimitLabel || item.maxLimitLabel || data.copy.noLimit,
      allowedInNew: base?.allowedInNew ?? item.allowedInNew ?? false,
      system: base?.system ?? item.system ?? false,
    };
  });
}

export function getOtherDeductionsItems(
  session: AppSession,
  regime: TaxRegime,
): OtherDeductionItem[] {
  let items: OtherDeductionItem[] = defaultOtherDeductionsItems();
  try {
    const raw = localStorage.getItem(otherDeductionsStorageKey(session));
    if (raw) {
      const parsed = JSON.parse(raw) as OtherDeductionItem[];
      if (parsed.length) items = mergeOtherDeductionsItems(parsed);
    }
  } catch {
    /* ignore */
  }
  if (regime === 'new') {
    return items.filter((item) => item.allowedInNew);
  }
  return items;
}

export function saveOtherDeductionsItems(session: AppSession, items: OtherDeductionItem[]) {
  try {
    // Persist full set by merging edited rows into defaults so new-regime filter still works.
    const defaults = defaultOtherDeductionsItems();
    const byId = new Map(items.map((item) => [item.id, item]));
    const merged = defaults.map((item) => byId.get(item.id) ?? item);
    // Also keep any stored-only extras from `items`
    for (const item of items) {
      if (!defaults.some((row) => row.id === item.id)) merged.push(item);
    }
    localStorage.setItem(otherDeductionsStorageKey(session), JSON.stringify(merged));
  } catch {
    /* ignore */
  }
  return items;
}

export function getOtherDeductionsSummary(items: OtherDeductionItem[]) {
  const amountDeclared = items.reduce((sum, item) => sum + (item.declared || 0), 0);
  const autoApproved = items
    .filter((item) => item.status === 'auto_accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountAccepted = items
    .filter((item) => item.status === 'auto_accepted' || item.status === 'accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountRejected = items
    .filter((item) => item.status === 'rejected')
    .reduce((sum, item) => sum + (item.declared || 0), 0);

  return {
    amountDeclared,
    autoApproved,
    amountAccepted,
    amountRejected,
  };
}

export const taxSavingAllowancesItemsDefault = data.taxSavingAllowancesItems ?? [];
export const housePropertyMonths = data.housePropertyMonths ?? [];
export const housePropertyCities = data.housePropertyCities ?? [];

export function getTaxSavingAllowancesItems(): TaxSavingAllowanceItem[] {
  return structuredClone(taxSavingAllowancesItemsDefault);
}

export function getTaxSavingAllowancesSummary(items: TaxSavingAllowanceItem[]) {
  const amountDeclared = items.reduce((sum, item) => sum + (item.declared || 0), 0);
  const autoApproved = items
    .filter((item) => item.status === 'auto_accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountAccepted = items
    .filter((item) => item.status === 'auto_accepted' || item.status === 'accepted')
    .reduce((sum, item) => sum + (item.declared || 0), 0);
  const amountRejected = items
    .filter((item) => item.status === 'rejected')
    .reduce((sum, item) => sum + (item.declared || 0), 0);

  return { amountDeclared, autoApproved, amountAccepted, amountRejected };
}

function housePropertyStorageKey(session: AppSession) {
  return `hrms-tax-house-property-v1-${session.organization.id}-${session.user.id}`;
}

function defaultHousePropertyData(): HousePropertyData {
  return { rented: [], owned: [] };
}

export function getHousePropertyData(session: AppSession): HousePropertyData {
  try {
    const raw = localStorage.getItem(housePropertyStorageKey(session));
    if (!raw) return defaultHousePropertyData();
    const parsed = JSON.parse(raw) as HousePropertyData;
    return {
      rented: Array.isArray(parsed.rented) ? parsed.rented : [],
      owned: Array.isArray(parsed.owned) ? parsed.owned : [],
    };
  } catch {
    return defaultHousePropertyData();
  }
}

export function saveHousePropertyData(session: AppSession, next: HousePropertyData) {
  try {
    localStorage.setItem(housePropertyStorageKey(session), JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function addRentedResidence(session: AppSession, residence: Omit<RentedResidence, 'id'>) {
  const current = getHousePropertyData(session);
  return saveHousePropertyData(session, {
    ...current,
    rented: [...current.rented, { ...residence, id: `rent-${Date.now()}` }],
  });
}

export function addOwnedResidence(session: AppSession, residence: Omit<OwnedResidence, 'id'>) {
  const current = getHousePropertyData(session);
  return saveHousePropertyData(session, {
    ...current,
    owned: [...current.owned, { ...residence, id: `own-${Date.now()}` }],
  });
}

export function removeRentedResidence(session: AppSession, id: string) {
  const current = getHousePropertyData(session);
  return saveHousePropertyData(session, {
    ...current,
    rented: current.rented.filter((row) => row.id !== id),
  });
}

export function removeOwnedResidence(session: AppSession, id: string) {
  const current = getHousePropertyData(session);
  return saveHousePropertyData(session, {
    ...current,
    owned: current.owned.filter((row) => row.id !== id),
  });
}

export function getHousePropertySummary(houseData: HousePropertyData) {
  const rentedTotal = houseData.rented.reduce((sum, row) => sum + (row.totalRent || 0), 0);
  const ownedInterest = houseData.owned.reduce((sum, row) => sum + (row.loanInterest || 0), 0);
  return {
    rentedCount: houseData.rented.length,
    ownedCount: houseData.owned.length,
    rentedTotal,
    ownedInterest,
  };
}

export function formatTaxInr(amount: number) {
  return `${data.copy.currencyPrefix} ${amount.toLocaleString('en-IN')}`;
}

export function section150kStatusLabel(status: Section150kStatus) {
  switch (status) {
    case 'auto_accepted':
      return data.copy.statusAutoAccepted;
    case 'pending':
      return data.copy.statusProvisionallyApproved;
    case 'accepted':
      return data.copy.statusAccepted;
    case 'rejected':
      return data.copy.statusRejected;
    default:
      return data.copy.statusNotDeclared;
  }
}

export type ManageTaxOverview = {
  financialYear: string;
  regime: TaxRegime;
  declarationWindow: string;
  currentWindowEnds: string;
  monthlyWindow: string;
  netTaxableIncome: number;
  totalTaxPayable: number;
  taxAlreadyPaid: number;
  remainingTax: number;
  monthlyTax: { month: string; amount: number }[];
  categoryRows: {
    id: string;
    declarations: string;
    numberOfDeclarations: number;
    amountDeclared: number;
    proofSubmitted: number;
    amountRejected: number;
    amountAccepted: number;
  }[];
};

export function getManageTaxOverview(
  session: AppSession,
  employee: Employee,
  regime: TaxRegime,
): ManageTaxOverview {
  const annual = getMyPayTimeline(employee).currentCompensation;
  const standard =
    regime === 'new' ? data.meta.standardDeductionNew : data.meta.standardDeductionOld;
  const section150k =
    regime === 'old'
      ? getSection150kSummary(getSection150kItems(session)).amountDeclared
      : 0;
  const netTaxable = Math.max(0, annual - standard - section150k);
  // Simplified mock tax: old regime with deductions may still have tax; new regime rebate can zero out lower incomes.
  let totalTaxPayable = Math.round(netTaxable * 0.1);
  if (regime === 'new' && netTaxable <= 1200000) {
    totalTaxPayable = Math.max(0, totalTaxPayable - 60000);
  }
  totalTaxPayable = Math.round(totalTaxPayable * 1.04);

  const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const monthlyTax = months.map((month, index) => ({
    month,
    amount: index < 3 ? Math.round(totalTaxPayable / 12) : 0,
  }));
  const taxAlreadyPaid = monthlyTax.reduce((sum, row) => sum + row.amount, 0);
  const summary150k = getSection150kSummary(getSection150kItems(session));
  const summaryOther = getOtherDeductionsSummary(getOtherDeductionsItems(session, regime));
  const houseSummary = getHousePropertySummary(getHousePropertyData(session));

  return {
    financialYear: data.meta.financialYear,
    regime,
    declarationWindow:
      regime === 'new' ? data.meta.declarationWindowActive : data.meta.declarationWindow,
    currentWindowEnds: data.meta.currentWindowEnds,
    monthlyWindow: data.meta.monthlyWindow,
    netTaxableIncome: netTaxable,
    totalTaxPayable,
    taxAlreadyPaid,
    remainingTax: Math.max(0, totalTaxPayable - taxAlreadyPaid),
    monthlyTax,
    categoryRows: [
      {
        id: 'd1',
        declarations: '1.5 Lac Deductions',
        numberOfDeclarations: regime === 'old' ? 2 : 0,
        amountDeclared: regime === 'old' ? summary150k.amountDeclared : 0,
        proofSubmitted: 0,
        amountRejected: regime === 'old' ? summary150k.amountRejected : 0,
        amountAccepted: regime === 'old' ? summary150k.amountAccepted : 0,
      },
      {
        id: 'd2',
        declarations: 'Other Deductions',
        numberOfDeclarations: summaryOther.amountDeclared > 0 ? 1 : regime === 'new' ? 1 : 0,
        amountDeclared: summaryOther.amountDeclared,
        proofSubmitted: 0,
        amountRejected: summaryOther.amountRejected,
        amountAccepted: summaryOther.amountAccepted,
      },
      {
        id: 'd3',
        declarations: 'Tax Saving Allowances',
        numberOfDeclarations: 0,
        amountDeclared: 0,
        proofSubmitted: 0,
        amountRejected: 0,
        amountAccepted: 0,
      },
      {
        id: 'd4',
        declarations: 'House Property',
        numberOfDeclarations: houseSummary.rentedCount + houseSummary.ownedCount,
        amountDeclared: houseSummary.rentedTotal + houseSummary.ownedInterest,
        proofSubmitted: 0,
        amountRejected: 0,
        amountAccepted: houseSummary.ownedInterest,
      },
      {
        id: 'd5',
        declarations: 'Income & TDS/TCS From Other Sources',
        numberOfDeclarations: 0,
        amountDeclared: 0,
        proofSubmitted: 0,
        amountRejected: 0,
        amountAccepted: 0,
      },
    ],
  };
}
