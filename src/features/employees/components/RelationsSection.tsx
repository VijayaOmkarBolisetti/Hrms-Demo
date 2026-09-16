import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { DatePicker, DocumentUploadAction, Input, Select } from '@/components/ui';
import type { EmployeeRelation } from '@/shared/types';
import {
  genderOptions,
  getEmployeeRelations,
  getRelationsCopy,
  identityCopy,
  relationOptions,
  saveEmployeeRelations,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { ProfileFormCard } from './ProfileFormCard';
import { EmptyBlock, ProfileSection } from './ProfileShared';

const emptyRelation = (): EmployeeRelation => ({
  id: '',
  name: '',
  relation: '',
  phone: '',
  gender: '',
  email: '',
  dateOfBirth: '',
  aadhaarFileName: '',
});

function newRelationId() {
  return `rel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function RelationForm({
  value,
  onChange,
  copy,
}: {
  value: EmployeeRelation;
  onChange: (next: EmployeeRelation) => void;
  copy: ReturnType<typeof getRelationsCopy>;
}) {
  const set = <K extends keyof EmployeeRelation>(key: K, val: EmployeeRelation[K]) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Input
        label={copy.fullName}
        required
        placeholder={copy.fullNamePlaceholder}
        value={value.name}
        onChange={(e) => set('name', e.target.value)}
      />
      <Input
        label={copy.mobileNumber}
        placeholder={copy.mobilePlaceholder}
        value={value.phone ?? ''}
        onChange={(e) => set('phone', e.target.value)}
      />
      <Select
        label={copy.relationship}
        required
        options={relationOptions}
        placeholder={copy.selectRelationship}
        value={value.relation}
        onChange={(e) => set('relation', e.target.value)}
      />
      <Select
        label={copy.gender}
        required
        options={genderOptions}
        placeholder={copy.selectGender}
        value={value.gender ?? ''}
        onChange={(e) => set('gender', e.target.value)}
      />
      <Input
        label={copy.email}
        type="email"
        placeholder={copy.emailPlaceholder}
        value={value.email ?? ''}
        onChange={(e) => set('email', e.target.value)}
      />
      <DatePicker
        label={copy.dateOfBirth}
        value={value.dateOfBirth ?? ''}
        onChange={(e) => set('dateOfBirth', e.target.value)}
      />
      <div className="sm:col-span-2">
        <p className="mb-1.5 block text-sm font-medium text-surface-700">{copy.aadhaarCard}</p>
        <DocumentUploadAction
          fileName={value.aadhaarFileName}
          uploadLabel={identityCopy.uploadDocument}
          replaceLabel={identityCopy.replaceDocument}
          accept={identityCopy.uploadAccept}
          onFileSelect={(file) => set('aadhaarFileName', file.name)}
        />
      </div>
    </div>
  );
}

export function RelationsSection({
  employeeId,
  onSaved,
}: {
  employeeId: string;
  onSaved?: () => void;
}) {
  const copy = getRelationsCopy();
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState<EmployeeRelation[]>(() => getEmployeeRelations(employeeId));
  const [draft, setDraft] = useState<EmployeeRelation[]>(() => getEmployeeRelations(employeeId));
  const [formOpen, setFormOpen] = useState<'new' | string | null>(null);
  const [form, setForm] = useState<EmployeeRelation>(() => emptyRelation());

  useEffect(() => {
    const next = getEmployeeRelations(employeeId);
    setItems(next);
    if (!editing) setDraft(next);
  }, [employeeId, editing]);

  const startSectionEdit = () => {
    setDraft(items);
    setEditing(true);
    if (items.length === 0) {
      setForm({ ...emptyRelation(), id: newRelationId() });
      setFormOpen('new');
      return;
    }
    setForm({ ...items[0]! });
    setFormOpen(items[0]!.id);
  };

  const startAdd = () => {
    setDraft(items);
    setEditing(true);
    setForm({ ...emptyRelation(), id: newRelationId() });
    setFormOpen('new');
  };

  const openEdit = (item: EmployeeRelation) => {
    setDraft(items);
    setEditing(true);
    setForm({ ...item });
    setFormOpen(item.id);
  };

  const closeForm = () => {
    setFormOpen(null);
    setForm(emptyRelation());
  };

  const cancel = () => {
    setDraft(items);
    closeForm();
    setEditing(false);
  };

  const save = () => {
    let next = draft;
    if (formOpen) {
      if (!form.name.trim() || !form.relation.trim() || !form.gender?.trim()) return;
      next =
        formOpen === 'new'
          ? [...draft, form]
          : draft.map((item) => (item.id === form.id ? form : item));
    }
    const saved = saveEmployeeRelations(employeeId, next);
    setItems(saved);
    setDraft(saved);
    setEditing(false);
    closeForm();
    onSaved?.();
  };

  const deleteItem = (id: string) => {
    const next = items.filter((item) => item.id !== id);
    saveEmployeeRelations(employeeId, next);
    setItems(next);
    setDraft(next);
    onSaved?.();
  };

  if (editing) {
    return (
      <ProfileEditShell
        title={copy.title}
        cancelLabel={copy.cancel}
        saveLabel={copy.saveChanges}
        onCancel={cancel}
        onSave={save}
      >
        <ProfileFormCard
          title={formOpen === 'new' ? copy.newRelation : copy.editRelation}
          icon={<PersonOutlineIcon className="!text-[18px] text-brand-600" />}
          cancelLabel={copy.cancel}
          onCancel={closeForm}
        >
          <RelationForm value={form} onChange={setForm} copy={copy} />
        </ProfileFormCard>
      </ProfileEditShell>
    );
  }

  return (
    <ProfileSection
      title={copy.title}
      editLabel={copy.edit}
      onEdit={startSectionEdit}
      actions={
        <button
          type="button"
          onClick={startAdd}
          className="inline-flex h-7 items-center gap-0.5 rounded-md bg-surface-1000 px-2.5 text-[11px] font-semibold text-white transition hover:bg-surface-900 active:scale-[0.97]"
        >
          <AddIcon className="!text-[14px]" />
          {copy.addRelation}
        </button>
      }
    >
      {items.length === 0 ? (
        <EmptyBlock message={identityCopy.emptyMessage} />
      ) : (
        <div className="overflow-hidden rounded-lg border border-surface-100">
          <div className="space-y-3 p-3 sm:hidden">
            {items.map((r) => (
              <div key={r.id} className="rounded-lg border border-surface-100 bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-surface-400">
                      {r.relation}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-surface-800">{r.name}</p>
                    <p className="mt-1 text-sm text-surface-600">{r.phone || '—'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-600 hover:bg-surface-100"
                      aria-label="Edit relation"
                    >
                      <EditOutlinedIcon className="!text-[15px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(r.id)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger-600 hover:bg-danger-50"
                      aria-label="Delete relation"
                    >
                      <DeleteOutlineIcon className="!text-[15px]" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden sm:block">
            <div className="grid grid-cols-[1fr_1.2fr_1fr_auto] gap-2 border-b border-surface-100 bg-surface-50/80 px-4 py-2 text-[10px] font-semibold uppercase tracking-wide text-surface-400">
              <span>{copy.relationColumn}</span>
              <span>{copy.nameColumn}</span>
              <span>{copy.phoneColumn}</span>
              <span className="w-14" />
            </div>
            {items.map((r) => (
              <div
                key={r.id}
                className="grid grid-cols-[1fr_1.2fr_1fr_auto] items-center gap-2 border-b border-surface-50 px-4 py-2.5 last:border-0"
              >
                <span className="text-sm font-semibold text-surface-800">{r.relation}</span>
                <span className="truncate text-sm font-semibold text-surface-800">{r.name}</span>
                <span className="truncate text-sm font-semibold text-surface-800">
                  {r.phone || '—'}
                </span>
                <div className="flex w-14 items-center justify-end gap-0.5">
                  <button
                    type="button"
                    onClick={() => openEdit(r)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-600 hover:bg-surface-100"
                    aria-label="Edit relation"
                  >
                    <EditOutlinedIcon className="!text-[15px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(r.id)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger-600 hover:bg-danger-50"
                    aria-label="Delete relation"
                  >
                    <DeleteOutlineIcon className="!text-[15px]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ProfileSection>
  );
}
