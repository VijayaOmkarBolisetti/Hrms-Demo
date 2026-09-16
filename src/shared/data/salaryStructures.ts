import salaryStructuresJson from '@/shared/mock/salaryStructures.json';
import { getEmployeeById } from './employees';
import { amountInWordsInr } from './profileExtras';
import type { AppSession } from './session';
import { fullName } from '@/shared/utils/cn';

export type SalaryStructureTdsMode = 'slab' | 'flat';

export type SalaryStructureCharacteristic =
  | 'taxable'
  | 'includedInCtc'
  | 'recurring'
  | 'arrears';

export type SalaryStructureComponentDef = {
  id: string;
  name: string;
  section: 'earnings' | 'deductions';
  defaultFormula: string;
  locked: boolean;
  characteristics: SalaryStructureCharacteristic[];
};

export type SalaryStructureComponentValue = {
  componentId: string;
  formula: string;
};

export type SalaryStructurePreset = {
  id: string;
  name: string;
  description: string;
  pfEnabled: boolean;
  esiEnabled: boolean;
  tdsEnabled: boolean;
  tdsMode: SalaryStructureTdsMode;
  flatTaxPercent: number;
  insuranceEnabled: boolean;
  consultantFlatDeduction: boolean;
  stipendOnly: boolean;
};

export type SalaryStructure = {
  id: string;
  presetId: string;
  name: string;
  description: string;
  pfEnabled: boolean;
  esiEnabled: boolean;
  tdsEnabled: boolean;
  tdsMode: SalaryStructureTdsMode;
  flatTaxPercent: number;
  insuranceEnabled: boolean;
  fbpEligible: boolean;
  createdBy: string;
  createdAt: string;
  modifiedBy: string;
  modifiedAt: string;
  assignedEmployeeIds: string[];
  components: SalaryStructureComponentValue[];
};

type SalaryStructuresData = {
  copy: typeof salaryStructuresJson.copy;
  presets: SalaryStructurePreset[];
  componentCatalog: SalaryStructureComponentDef[];
  structures: SalaryStructure[];
};

const data = salaryStructuresJson as SalaryStructuresData;

export const salaryStructuresCopy = data.copy;
export const salaryStructurePresets = data.presets;
export const salaryStructureComponentCatalog = data.componentCatalog;

export function formatSalaryStructuresCopy(
  template: string,
  vars: Record<string, string | number>,
) {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function storageKey(session: AppSession) {
  const branch = session.branchId ?? 'org';
  return `hrms-salary-structures-v1-${session.organization.id}-${branch}`;
}

function defaultStructures() {
  return structuredClone(data.structures);
}

function readStructures(session: AppSession): SalaryStructure[] {
  try {
    const raw = localStorage.getItem(storageKey(session));
    if (!raw) return defaultStructures();
    const parsed = JSON.parse(raw) as SalaryStructure[];
    return parsed.length ? parsed : defaultStructures();
  } catch {
    return defaultStructures();
  }
}

function writeStructures(session: AppSession, structures: SalaryStructure[]) {
  try {
    localStorage.setItem(storageKey(session), JSON.stringify(structures));
  } catch {
    /* ignore */
  }
}

export function getSalaryStructures(session: AppSession) {
  return readStructures(session);
}

export function getSalaryStructurePreset(presetId: string) {
  return data.presets.find((preset) => preset.id === presetId) ?? data.presets[0];
}

export function getSalaryStructureComponent(componentId: string) {
  return data.componentCatalog.find((item) => item.id === componentId);
}

function componentsForPreset(preset: SalaryStructurePreset): SalaryStructureComponentValue[] {
  const catalog = data.componentCatalog;
  const byId = (id: string) => {
    const def = catalog.find((item) => item.id === id);
    return def ? { componentId: def.id, formula: def.defaultFormula } : null;
  };

  if (preset.stipendOnly) {
    return [byId('stipend')].filter(Boolean) as SalaryStructureComponentValue[];
  }

  if (preset.consultantFlatDeduction) {
    return [byId('basic'), byId('special'), byId('consultant-deduction')].filter(
      Boolean,
    ) as SalaryStructureComponentValue[];
  }

  const earnings = [byId('basic'), byId('hra'), byId('medical'), byId('special')];
  const deductions = [byId('professional-tax')];

  if (preset.pfEnabled) deductions.push(byId('pf-employee'));
  if (preset.esiEnabled) deductions.push(byId('esi-employee'));
  if (preset.insuranceEnabled) deductions.push(byId('health-insurance'));

  return [...earnings, ...deductions].filter(Boolean) as SalaryStructureComponentValue[];
}

export type SalaryStructureDraft = {
  presetId: string;
  name: string;
  description: string;
  pfEnabled: boolean;
  esiEnabled: boolean;
  tdsEnabled: boolean;
  tdsMode: SalaryStructureTdsMode;
  flatTaxPercent: number;
  insuranceEnabled: boolean;
  fbpEligible: boolean;
  components: SalaryStructureComponentValue[];
};

export function createSalaryStructureDraftFromPreset(presetId: string): SalaryStructureDraft {
  const preset = getSalaryStructurePreset(presetId);
  return {
    presetId: preset.id,
    name: preset.name,
    description: preset.description,
    pfEnabled: preset.pfEnabled,
    esiEnabled: preset.esiEnabled,
    tdsEnabled: preset.tdsEnabled,
    tdsMode: preset.tdsMode,
    flatTaxPercent: preset.flatTaxPercent,
    insuranceEnabled: preset.insuranceEnabled,
    fbpEligible: false,
    components: componentsForPreset(preset),
  };
}

export function applyPresetToDraft(draft: SalaryStructureDraft, presetId: string): SalaryStructureDraft {
  const next = createSalaryStructureDraftFromPreset(presetId);
  return {
    ...next,
    name: draft.name.trim() ? draft.name : next.name,
    description: draft.description,
    fbpEligible: draft.fbpEligible,
  };
}

export function draftFromStructure(structure: SalaryStructure): SalaryStructureDraft {
  return {
    presetId: structure.presetId,
    name: structure.name,
    description: structure.description,
    pfEnabled: structure.pfEnabled,
    esiEnabled: structure.esiEnabled,
    tdsEnabled: structure.tdsEnabled,
    tdsMode: structure.tdsMode,
    flatTaxPercent: structure.flatTaxPercent,
    insuranceEnabled: structure.insuranceEnabled,
    fbpEligible: structure.fbpEligible,
    components: structuredClone(structure.components),
  };
}

function nowIso() {
  return new Date().toISOString();
}

export function createSalaryStructure(
  session: AppSession,
  draft: SalaryStructureDraft,
  actorName: string,
) {
  const structures = readStructures(session);
  const createdAt = nowIso();
  const next: SalaryStructure = {
    id: `ss-${Date.now()}`,
    presetId: draft.presetId,
    name: draft.name.trim(),
    description: draft.description.trim(),
    pfEnabled: draft.pfEnabled,
    esiEnabled: draft.esiEnabled,
    tdsEnabled: draft.tdsEnabled,
    tdsMode: draft.tdsMode,
    flatTaxPercent: draft.flatTaxPercent,
    insuranceEnabled: draft.insuranceEnabled,
    fbpEligible: draft.fbpEligible,
    createdBy: actorName,
    createdAt,
    modifiedBy: actorName,
    modifiedAt: createdAt,
    assignedEmployeeIds: [],
    components: structuredClone(draft.components),
  };
  const updated = [next, ...structures];
  writeStructures(session, updated);
  return updated;
}

export function updateSalaryStructure(
  session: AppSession,
  id: string,
  draft: SalaryStructureDraft,
  actorName: string,
) {
  const structures = readStructures(session);
  const updated = structures.map((item) =>
    item.id === id
      ? {
          ...item,
          presetId: draft.presetId,
          name: draft.name.trim(),
          description: draft.description.trim(),
          pfEnabled: draft.pfEnabled,
          esiEnabled: draft.esiEnabled,
          tdsEnabled: draft.tdsEnabled,
          tdsMode: draft.tdsMode,
          flatTaxPercent: draft.flatTaxPercent,
          insuranceEnabled: draft.insuranceEnabled,
          fbpEligible: draft.fbpEligible,
          components: structuredClone(draft.components),
          modifiedBy: actorName,
          modifiedAt: nowIso(),
        }
      : item,
  );
  writeStructures(session, updated);
  return updated;
}

export function duplicateSalaryStructure(session: AppSession, id: string, actorName: string) {
  const structures = readStructures(session);
  const source = structures.find((item) => item.id === id);
  if (!source) return structures;
  const createdAt = nowIso();
  const copyItem: SalaryStructure = {
    ...structuredClone(source),
    id: `ss-${Date.now()}`,
    name: `${source.name} (Copy)`,
    createdBy: actorName,
    createdAt,
    modifiedBy: actorName,
    modifiedAt: createdAt,
    assignedEmployeeIds: [],
  };
  const updated = [copyItem, ...structures];
  writeStructures(session, updated);
  return updated;
}

export function deleteSalaryStructure(session: AppSession, id: string) {
  const updated = readStructures(session).filter((item) => item.id !== id);
  writeStructures(session, updated);
  return updated;
}

export type SalaryStructureAssignedEmployee = {
  id: string;
  employeeId: string;
  name: string;
};

export function getAssignedEmployeesForStructure(
  structure: SalaryStructure,
): SalaryStructureAssignedEmployee[] {
  return (structure.assignedEmployeeIds ?? [])
    .map((id) => {
      const employee = getEmployeeById(id);
      if (!employee) return null;
      return {
        id: employee.id,
        employeeId: employee.employeeId,
        name: fullName(employee.firstName, employee.lastName),
      };
    })
    .filter(Boolean) as SalaryStructureAssignedEmployee[];
}

export function formatStructureTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatSalaryPreviewAmount(amount: number) {
  return amount.toLocaleString('en-IN', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });
}

type PreviewCopy = (typeof salaryStructuresJson)['copy']['preview'];

const previewCopy = data.copy.preview as PreviewCopy;

export type SalaryPreviewLine = {
  componentId: string;
  name: string;
  section: 'earnings' | 'deductions';
  annual: number;
  monthly: number;
  formula: string;
};

export type SalaryPreviewResult = {
  annualCtc: number;
  earnings: SalaryPreviewLine[];
  contributions: SalaryPreviewLine[];
  taxDeductions: SalaryPreviewLine[];
  deductions: SalaryPreviewLine[];
  grossAnnual: number;
  grossMonthly: number;
  totalContributionsAnnual: number;
  totalContributionsMonthly: number;
  totalTaxesAnnual: number;
  totalTaxesMonthly: number;
  totalDeductionsAnnual: number;
  totalDeductionsMonthly: number;
  tdsAnnual: number;
  tdsMonthly: number;
  tdsNote: string;
  netAnnual: number;
  netMonthly: number;
  netAnnualWords: string;
  netMonthlyWords: string;
  esiEligible: boolean;
  esiChecked: boolean;
  esiEligibilityNote: string;
};

/** ESI applies only when monthly wages are within the statutory limit (₹21,000). */
export function isEsiEligibleForMonthlyWage(monthlyWage: number, limit?: number) {
  const ceiling = limit ?? previewCopy.esiMonthlyWageLimit;
  return Number.isFinite(monthlyWage) && monthlyWage > 0 && monthlyWage <= ceiling;
}

function safeEvalArithmetic(expression: string): number | null {
  const cleaned = expression.replace(/\s+/g, '');
  if (!cleaned || !/^[\d.+\-*/()]+$/.test(cleaned)) return null;
  try {
    // Controlled arithmetic only — tokens already substituted with numbers.
    const value = Function(`"use strict"; return (${cleaned});`)() as number;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function resolveFormula(
  formula: string,
  vars: Record<string, number>,
  componentId: string,
): number {
  const trimmed = formula.trim();
  if (!trimmed) return 0;

  const tokenOnly = trimmed.match(/^\[([A-Z_]+)\]$/i);
  if (tokenOnly) {
    const token = tokenOnly[1].toUpperCase();
    if (componentId === 'esi-employee') {
      return (vars.GROSS ?? 0) * previewCopy.esiEmployeeRate;
    }
    if (componentId === 'professional-tax') {
      return previewCopy.professionalTaxAnnual;
    }
    return vars[token] ?? 0;
  }

  let expression = trimmed;
  for (const [key, value] of Object.entries(vars)) {
    expression = expression.replaceAll(`[${key}]`, String(value));
  }
  expression = expression.replace(/\[[A-Z_]+\]/gi, '0');

  if (/^[\d.]+$/.test(expression)) return Number(expression);

  const evaluated = safeEvalArithmetic(expression);
  return evaluated ?? 0;
}

function line(
  componentId: string,
  name: string,
  section: 'earnings' | 'deductions',
  annual: number,
  formula: string,
): SalaryPreviewLine {
  return {
    componentId,
    name,
    section,
    annual: Math.round(annual),
    monthly: Math.round(annual / 12),
    formula,
  };
}

export function previewSalaryStructure(
  draft: SalaryStructureDraft,
  annualCtc: number,
): SalaryPreviewResult | null {
  if (!Number.isFinite(annualCtc) || annualCtc <= 0) return null;

  const vars: Record<string, number> = {
    CTC: annualCtc,
    GROSS: 0,
    BASIC: 0,
    HRA: 0,
    MEDICAL: 0,
    SPECIAL: 0,
    STIPEND: 0,
  };

  const ordered = [...draft.components];
  const earnings: SalaryPreviewLine[] = [];
  const deductions: SalaryPreviewLine[] = [];

  // First pass: earnings (except special balancing)
  for (const item of ordered) {
    const def = getSalaryStructureComponent(item.componentId);
    if (!def || def.section !== 'earnings') continue;
    if (item.componentId === 'special') continue;

    const annual = resolveFormula(item.formula, vars, item.componentId);
    const key = def.name.replace(/\s+/g, '').toUpperCase();
    if (item.componentId === 'basic') vars.BASIC = annual;
    if (item.componentId === 'hra') vars.HRA = annual;
    if (item.componentId === 'medical') vars.MEDICAL = annual;
    if (item.componentId === 'stipend') vars.STIPEND = annual;
    vars[key] = annual;
    earnings.push(line(item.componentId, def.name, 'earnings', annual, item.formula));
  }

  // Special allowance as balancing figure when formula is 0
  const specialItem = ordered.find((item) => item.componentId === 'special');
  if (specialItem) {
    const def = getSalaryStructureComponent('special');
    const earningsSum = earnings.reduce((sum, row) => sum + row.annual, 0);
    const formulaValue = resolveFormula(specialItem.formula, vars, 'special');
    const annual =
      formulaValue === 0 ? Math.max(0, annualCtc - earningsSum) : formulaValue;
    vars.SPECIAL = annual;
    if (def) {
      earnings.push(line('special', def.name, 'earnings', annual, specialItem.formula));
    }
  }

  const grossAnnual = earnings.reduce((sum, row) => sum + row.annual, 0);
  vars.GROSS = grossAnnual;
  const grossMonthly = Math.round(grossAnnual / 12);
  const esiEligible = isEsiEligibleForMonthlyWage(grossMonthly);
  const esiChecked = draft.esiEnabled;

  for (const item of ordered) {
    const def = getSalaryStructureComponent(item.componentId);
    if (!def || def.section !== 'deductions') continue;
    if (item.componentId === 'pf-employee' && !draft.pfEnabled) continue;
    if (item.componentId === 'esi-employee' && (!esiChecked || !esiEligible)) continue;
    const annual = resolveFormula(item.formula, vars, item.componentId);
    deductions.push(line(item.componentId, def.name, 'deductions', annual, item.formula));
  }

  let tdsAnnual = 0;
  let tdsNote = '';
  if (draft.tdsEnabled) {
    if (draft.tdsMode === 'flat') {
      const percent = draft.flatTaxPercent || 0;
      tdsAnnual = Math.round((grossAnnual * percent) / 100);
      tdsNote = formatSalaryStructuresCopy(previewCopy.tdsFlatNote, { percent });
    } else {
      tdsAnnual = Math.round(grossAnnual * previewCopy.slabTdsRate);
      tdsNote = previewCopy.tdsSlabNote;
    }
  }

  const contributionIds = new Set(previewCopy.contributionComponentIds ?? []);
  const contributions = deductions.filter((row) => contributionIds.has(row.componentId));
  const taxDeductions = deductions.filter((row) => !contributionIds.has(row.componentId));

  const totalContributionsAnnual = contributions.reduce((sum, row) => sum + row.annual, 0);
  const totalTaxesAnnual =
    taxDeductions.reduce((sum, row) => sum + row.annual, 0) + tdsAnnual;
  const totalDeductionsAnnual = totalContributionsAnnual + totalTaxesAnnual;
  const netAnnual = Math.max(0, grossAnnual - totalDeductionsAnnual);
  const netMonthly = Math.round(netAnnual / 12);

  const esiEligibilityNote = !esiChecked
    ? ''
    : formatSalaryStructuresCopy(
        esiEligible ? previewCopy.esiEligibleNote : previewCopy.esiNotEligibleNote,
        {
          monthly: formatSalaryPreviewAmount(grossMonthly),
          limit: formatSalaryPreviewAmount(previewCopy.esiMonthlyWageLimit),
        },
      );

  return {
    annualCtc,
    earnings,
    contributions,
    taxDeductions,
    deductions,
    grossAnnual,
    grossMonthly,
    totalContributionsAnnual,
    totalContributionsMonthly: Math.round(totalContributionsAnnual / 12),
    totalTaxesAnnual,
    totalTaxesMonthly: Math.round(totalTaxesAnnual / 12),
    totalDeductionsAnnual,
    totalDeductionsMonthly: Math.round(totalDeductionsAnnual / 12),
    tdsAnnual,
    tdsMonthly: Math.round(tdsAnnual / 12),
    tdsNote,
    netAnnual,
    netMonthly,
    netAnnualWords: amountInWordsInr(netAnnual),
    netMonthlyWords: amountInWordsInr(netMonthly),
    esiEligible,
    esiChecked,
    esiEligibilityNote,
  };
}

export function getSalaryPreviewDefaults() {
  return {
    copy: previewCopy,
    defaultAnnualCtc: previewCopy.defaultAnnualCtc,
  };
}
