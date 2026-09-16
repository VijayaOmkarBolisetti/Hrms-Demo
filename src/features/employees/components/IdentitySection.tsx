import { useEffect, useState } from 'react';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { DocumentUploadAction, Input } from '@/components/ui';
import type { IdentityDocument, IdentityField } from '@/shared/types';
import {
  getIdentityDocs,
  hasIdentityData,
  identityCopy,
  identityFieldTemplates,
  mergeIdentityFields,
  saveEmployeeIdentityDocs,
  uploadIdentityDocumentFile,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { EmptyBlock, ProfileSection } from './ProfileShared';

type IdentityDraftItem = {
  fields: IdentityField[];
  documentFileName?: string;
};

type IdentityDraft = Record<string, IdentityDraftItem>;

function hasFieldData(doc: IdentityDocument, fields: IdentityField[]): boolean {
  return hasIdentityData(doc) || fields.some((field) => field.value.trim());
}

function hasUploadedDocument(doc: IdentityDocument, documentFileName?: string): boolean {
  return Boolean((documentFileName ?? doc.documentFileName)?.trim());
}

function isDocVisible(
  doc: IdentityDocument,
  fields: IdentityField[],
  documentFileName: string | undefined,
  editing: boolean,
): boolean {
  if (editing) return true;
  return hasFieldData(doc, fields) || hasUploadedDocument(doc, documentFileName);
}

function toDraft(docs: IdentityDocument[]): IdentityDraft {
  const draft: IdentityDraft = {};
  docs.forEach((doc) => {
    const templates = identityFieldTemplates[doc.type] ?? [];
    draft[doc.type] = {
      fields: mergeIdentityFields(doc.fields, templates),
      documentFileName: doc.documentFileName,
    };
  });
  return draft;
}

function IdentityDocPanel({
  doc,
  editing,
  fields,
  documentFileName,
  onFieldsChange,
  onFileSelect,
}: {
  doc: IdentityDocument;
  editing: boolean;
  fields: IdentityField[];
  documentFileName?: string;
  onFieldsChange?: (next: IdentityField[]) => void;
  onFileSelect: (file: File) => void;
}) {
  const filled = hasFieldData(doc, fields);
  const fileName = documentFileName ?? doc.documentFileName;
  const hasDocument = hasUploadedDocument(doc, documentFileName);

  return (
    <div className="rounded-xl border border-surface-200/80 bg-white px-4 py-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <VerifiedUserOutlinedIcon className="!text-[18px] shrink-0 text-surface-600" />
          <p className="text-sm font-bold text-surface-900">{doc.title}</p>
          {filled && doc.statusLabel && (
            <span className="rounded-md bg-surface-100 px-2 py-0.5 text-[10px] font-semibold text-surface-800">
              {doc.statusLabel}
            </span>
          )}
        </div>
      </div>

      {filled || editing ? (
        <div className="mt-3 space-y-3">
          <div className="grid min-w-0 gap-x-6 gap-y-3 sm:grid-cols-3">
            {fields.map((field, index) =>
              editing ? (
                <Input
                  key={field.label}
                  label={field.label}
                  value={field.value}
                  onChange={(e) => {
                    const next = fields.map((item, i) =>
                      i === index ? { ...item, value: e.target.value } : item,
                    );
                    onFieldsChange?.(next);
                  }}
                />
              ) : (
                <div key={field.label} className="min-w-0">
                  <p className="text-[10px] font-medium text-surface-400">{field.label}</p>
                  <p
                    className="mt-0.5 truncate text-sm font-semibold text-surface-800"
                    title={field.value}
                  >
                    {field.value}
                  </p>
                </div>
              ),
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <DocumentUploadAction
              fileName={fileName}
              uploadLabel={identityCopy.uploadDocument}
              replaceLabel={identityCopy.replaceDocument}
              accept={identityCopy.uploadAccept}
              onFileSelect={onFileSelect}
            />
            {!editing && hasDocument && (
              <button
                type="button"
                className="inline-flex h-8 shrink-0 items-center gap-1 self-start rounded-lg border border-surface-200 px-2.5 text-[11px] font-semibold text-surface-700 transition hover:border-surface-300 hover:bg-surface-100 hover:text-surface-800"
              >
                <VisibilityOutlinedIcon className="!text-[14px]" />
                {identityCopy.documentButton}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="py-5 text-center">
          <p className="text-sm text-surface-400">{identityCopy.emptyMessage}</p>
          <div className="mt-3 flex justify-center">
            <DocumentUploadAction
              fileName={fileName}
              uploadLabel={identityCopy.uploadDocument}
              replaceLabel={identityCopy.replaceDocument}
              accept={identityCopy.uploadAccept}
              onFileSelect={onFileSelect}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function IdentitySection({
  employeeId,
  onSaved,
}: {
  employeeId: string;
  onSaved?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [identity, setIdentity] = useState(() => getIdentityDocs(employeeId));
  const [draft, setDraft] = useState<IdentityDraft>(() => toDraft(getIdentityDocs(employeeId)));

  useEffect(() => {
    const next = getIdentityDocs(employeeId);
    setIdentity(next);
    if (!editing) setDraft(toDraft(next));
  }, [employeeId, editing]);

  const refresh = () => {
    const next = getIdentityDocs(employeeId);
    setIdentity(next);
    setDraft(toDraft(next));
    onSaved?.();
  };

  const handleFileSelect = (docType: string, file: File) => {
    if (editing) {
      setDraft((prev) => ({
        ...prev,
        [docType]: {
          ...prev[docType],
          documentFileName: file.name,
        },
      }));
      return;
    }
    uploadIdentityDocumentFile(employeeId, docType, file.name);
    refresh();
  };

  const cancel = () => {
    setDraft(toDraft(identity));
    setEditing(false);
  };

  const save = () => {
    saveEmployeeIdentityDocs(
      employeeId,
      identity.map((doc) => ({
        type: doc.type,
        fields: draft[doc.type]?.fields ?? [],
        documentFileName: draft[doc.type]?.documentFileName,
      })),
    );
    setEditing(false);
    refresh();
  };

  const visibleDocs = identity.filter((doc) =>
    isDocVisible(doc, draft[doc.type]?.fields ?? [], draft[doc.type]?.documentFileName, editing),
  );

  const panels = visibleDocs.map((doc) => (
    <IdentityDocPanel
      key={doc.id}
      doc={doc}
      editing={editing}
      fields={draft[doc.type]?.fields ?? []}
      documentFileName={draft[doc.type]?.documentFileName}
      onFieldsChange={
        editing
          ? (next) =>
              setDraft((prev) => ({
                ...prev,
                [doc.type]: { ...prev[doc.type], fields: next },
              }))
          : undefined
      }
      onFileSelect={(file) => handleFileSelect(doc.type, file)}
    />
  ));

  if (editing) {
    return (
      <ProfileEditShell
        title={identityCopy.sectionTitle}
        cancelLabel={identityCopy.cancel}
        saveLabel={identityCopy.saveChanges}
        onCancel={cancel}
        onSave={save}
      >
        <div className="space-y-4">{panels}</div>
      </ProfileEditShell>
    );
  }

  return (
    <ProfileSection title={identityCopy.sectionTitle} onEdit={() => setEditing(true)}>
      {visibleDocs.length === 0 ? (
        <EmptyBlock message={identityCopy.emptyMessage} />
      ) : (
        <div className="space-y-3">{panels}</div>
      )}
    </ProfileSection>
  );
}
