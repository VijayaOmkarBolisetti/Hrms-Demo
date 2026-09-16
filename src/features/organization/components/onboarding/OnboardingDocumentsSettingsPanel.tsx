import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Checkbox, Input, Modal, Select } from '@/components/ui';
import {
  addCustomOnboardingDocument,
  canManageOnboardingDocuments,
  getAvailableOnboardingDocuments,
  getBranchOnboardingDocumentIds,
  getCatalogDefaultRequiredDocumentIds,
  getOrgModuleUiCopy,
  getOrgOnboardingDocumentIds,
  isCustomOnboardingDocument,
  saveBranchOnboardingDocumentIds,
  saveOrgOnboardingDocumentIds,
  useSession,
  getVisibleBranches,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const ORG_SCOPE = '';

export function OnboardingDocumentsSettingsPanel() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const docCopy = copy.onboardingSettings.documents;
  const canManage = canManageOnboardingDocuments(session);
  const branches = useMemo(
    () => getVisibleBranches(session).filter((b) => b.status === 'Active'),
    [session],
  );

  const [scopeBranchId, setScopeBranchId] = useState(
    session.isBranchAdmin ? (session.branchId ?? '') : ORG_SCOPE,
  );
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [savedMessage, setSavedMessage] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [docName, setDocName] = useState('');
  const [docDescription, setDocDescription] = useState('');
  const [catalogVersion, setCatalogVersion] = useState(0);

  const activeBranchId = scopeBranchId || null;
  const isBranchScope = Boolean(activeBranchId);
  const catalogScopeBranchId = session.isBranchAdmin ? session.branchId : activeBranchId;

  const availableDocuments = useMemo(
    () =>
      getAvailableOnboardingDocuments(session.organization.id, catalogScopeBranchId ?? null),
    [session.organization.id, catalogScopeBranchId, catalogVersion],
  );

  useEffect(() => {
    if (!canManage) return;
    const ids = activeBranchId
      ? getBranchOnboardingDocumentIds(session.organization.id, activeBranchId) ??
        getOrgOnboardingDocumentIds(session.organization.id)
      : getOrgOnboardingDocumentIds(session.organization.id);
    setDraftIds(ids);
    setSavedMessage('');
  }, [canManage, session.organization.id, activeBranchId, catalogVersion]);

  if (!canManage) {
    return <p className="text-sm text-surface-500">{docCopy.noAccess}</p>;
  }

  const toggle = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setSavedMessage('');
  };

  const selectAll = () => {
    setDraftIds(availableDocuments.map((doc) => doc.id));
    setSavedMessage('');
  };

  const resetDefaults = () => {
    const defaults = getCatalogDefaultRequiredDocumentIds();
    setDraftIds(defaults.filter((id) => availableDocuments.some((doc) => doc.id === id)));
    setSavedMessage('');
  };

  const save = () => {
    if (isBranchScope && activeBranchId) {
      saveBranchOnboardingDocumentIds(session.organization.id, activeBranchId, draftIds);
    } else {
      saveOrgOnboardingDocumentIds(session.organization.id, draftIds);
    }
    setSavedMessage(docCopy.savedMessage);
  };

  const addDocument = () => {
    if (!docName.trim()) return;
    const targetBranchId = session.isBranchAdmin
      ? (session.branchId ?? null)
      : isBranchScope
        ? activeBranchId
        : null;

    const created = addCustomOnboardingDocument(session.organization.id, targetBranchId, {
      label: docName,
      description: docDescription,
    });

    setDraftIds((prev) => [...new Set([...prev, created.id])]);
    setCatalogVersion((v) => v + 1);
    setSavedMessage(docCopy.addedMessage);
    setDocName('');
    setDocDescription('');
    setAddOpen(false);
  };

  const scopeOptions = [
    { label: docCopy.orgScopeLabel, value: ORG_SCOPE },
    ...branches.map((b) => ({ label: b.name, value: b.id })),
  ];

  return (
    <div className="space-y-4 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h4 className="font-display text-sm font-semibold text-surface-900">{docCopy.title}</h4>
          <p className="mt-1 text-sm text-surface-500">{docCopy.description}</p>
        </div>
        <Button
          size="sm"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => setAddOpen(true)}
        >
          {docCopy.addDocument}
        </Button>
      </div>

      {session.isOrgAdmin && (
        <Select
          label={docCopy.scopeLabel}
          options={scopeOptions}
          value={scopeBranchId}
          onChange={(e) => setScopeBranchId(e.target.value)}
        />
      )}

      {session.isBranchAdmin && (
        <p className="rounded-xl bg-surface-50 px-3 py-2 text-sm text-surface-600">
          {docCopy.branchScopeHint.replace(
            '{branch}',
            branches.find((b) => b.id === session.branchId)?.name ?? docCopy.branchFallback,
          )}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 text-xs font-semibold">
        <button type="button" onClick={selectAll} className="text-brand-700 hover:underline">
          {docCopy.selectAll}
        </button>
        <button type="button" onClick={resetDefaults} className="text-surface-500 hover:underline">
          {docCopy.resetRequired}
        </button>
      </div>

      <div className="space-y-3">
        {availableDocuments.map((doc) => {
          const checked = draftIds.includes(doc.id);
          const isCustom = isCustomOnboardingDocument(
            session.organization.id,
            catalogScopeBranchId ?? null,
            doc.id,
          );
          return (
            <label
              key={doc.id}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 transition',
                checked
                  ? 'border-brand-200 bg-brand-50/50'
                  : 'border-surface-200 hover:border-surface-300',
              )}
            >
              <Checkbox
                checked={checked}
                onCheckedChange={() => toggle(doc.id)}
                aria-label={doc.label}
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-surface-800">
                  {doc.label}
                  {isCustom && (
                    <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                      {docCopy.customBadge}
                    </span>
                  )}
                  {checked && (
                    <span className="rounded-full bg-warning-50 px-1.5 py-0.5 text-[10px] font-bold text-warning-700">
                      {docCopy.requiredBadge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-surface-500">{doc.description}</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-100 pt-4">
        <p className="text-xs text-surface-500">
          {docCopy.selectedCount
            .replace('{count}', String(draftIds.length))
            .replace('{total}', String(availableDocuments.length))}
        </p>
        <div className="flex items-center gap-2">
          {savedMessage ? (
            <span className="text-xs font-medium text-success-700">{savedMessage}</span>
          ) : null}
          <Button size="sm" onClick={save}>
            {copy.buttons.save}
          </Button>
        </div>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={docCopy.modalTitle}
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              {copy.buttons.cancel}
            </Button>
            <Button onClick={addDocument} disabled={!docName.trim()}>
              {copy.buttons.save}
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input
            label={docCopy.fields.name}
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
          />
          <Input
            label={docCopy.fields.description}
            value={docDescription}
            onChange={(e) => setDocDescription(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
