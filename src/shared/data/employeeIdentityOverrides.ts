import type { IdentityDocument, IdentityField } from '@/shared/types';

const OVERRIDE_KEY = 'hrms-employee-identity-overrides-v1';

type IdentityOverrideEntry = Pick<
  IdentityDocument,
  'fields' | 'status' | 'statusLabel' | 'hasDocument' | 'documentFileName'
>;

type IdentityOverrideMap = Record<string, IdentityOverrideEntry>;

function readAll(): Record<string, IdentityOverrideMap> {
  try {
    const raw = localStorage.getItem(OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, IdentityOverrideMap>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, IdentityOverrideMap>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(all));
}

export function getEmployeeIdentityOverrides(employeeId: string): IdentityOverrideMap | undefined {
  return readAll()[employeeId];
}

function patchIdentityDoc(
  employeeId: string,
  docType: string,
  patch: Partial<IdentityOverrideEntry>,
): void {
  const all = readAll();
  const current = { ...(all[employeeId] ?? {}) };
  current[docType] = { ...(current[docType] ?? {}), ...patch };
  all[employeeId] = current;
  writeAll(all);
}

export function uploadIdentityDocumentFile(
  employeeId: string,
  docType: string,
  fileName: string,
): void {
  patchIdentityDoc(employeeId, docType, {
    documentFileName: fileName,
    hasDocument: true,
    status: 'Submitted',
    statusLabel: 'Submitted',
  });
}

export function saveEmployeeIdentityDocs(
  employeeId: string,
  docs: Array<Pick<IdentityDocument, 'type' | 'fields' | 'documentFileName'>>,
): void {
  const all = readAll();
  const current = { ...(all[employeeId] ?? {}) };

  docs.forEach((doc) => {
    const filled = (doc.fields ?? []).some((f) => f.value.trim());
    const hasFile = Boolean(doc.documentFileName?.trim());
    const previous = current[doc.type];
    current[doc.type] = {
      fields: doc.fields,
      documentFileName: doc.documentFileName ?? previous?.documentFileName,
      status: filled || hasFile ? 'Submitted' : 'Missing',
      statusLabel: filled || hasFile ? 'Submitted' : undefined,
      hasDocument: hasFile || filled,
    };
  });

  all[employeeId] = current;
  writeAll(all);
}

export function mergeIdentityFields(
  existing: IdentityField[] | undefined,
  templates: { label: string }[],
): IdentityField[] {
  return templates.map((template) => {
    const match = existing?.find((field) => field.label === template.label);
    return { label: template.label, value: match?.value ?? '' };
  });
}
