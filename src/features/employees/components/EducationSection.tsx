import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { DocumentUploadAction, Input, Select } from '@/components/ui';
import type { Education } from '@/shared/types';
import {
  branchFieldOptions,
  degreeOptions,
  getEducationCopy,
  getEmployeeEducation,
  identityCopy,
  saveEmployeeEducation,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { ProfileFormCard } from './ProfileFormCard';
import { EmptyBlock, ProfileSection } from './ProfileShared';

const emptyEducation = (): Education => ({
  id: '',
  degree: '',
  institution: '',
  field: '',
  startYear: '',
  endYear: '',
  grade: '',
  certificateFileName: '',
});

function newEducationId() {
  return `edu-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function EducationForm({
  value,
  onChange,
  copy,
}: {
  value: Education;
  onChange: (next: Education) => void;
  copy: ReturnType<typeof getEducationCopy>;
}) {
  const set = <K extends keyof Education>(key: K, val: Education[K]) => {
    onChange({ ...value, [key]: val });
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select
        label={copy.degree}
        required
        options={degreeOptions}
        placeholder={copy.selectDegree}
        value={value.degree}
        onChange={(e) => set('degree', e.target.value)}
      />
      <Select
        label={copy.branch}
        options={branchFieldOptions}
        placeholder={copy.selectBranch}
        value={value.field}
        onChange={(e) => set('field', e.target.value)}
      />
      <Input
        label={copy.institution}
        required
        placeholder={copy.institutionPlaceholder}
        value={value.institution}
        onChange={(e) => set('institution', e.target.value)}
      />
      <Input
        label={copy.grade}
        placeholder={copy.gradePlaceholder}
        value={value.grade ?? ''}
        onChange={(e) => set('grade', e.target.value)}
      />
      <Input
        label={copy.yearOfJoining}
        required
        placeholder={copy.yearOfJoiningPlaceholder}
        value={value.startYear}
        onChange={(e) => set('startYear', e.target.value)}
      />
      <Input
        label={copy.yearOfCompletion}
        required
        placeholder={copy.yearOfCompletionPlaceholder}
        value={value.endYear}
        onChange={(e) => set('endYear', e.target.value)}
      />
      <div className="sm:col-span-2">
        <p className="mb-1.5 block text-sm font-medium text-surface-700">{copy.certificate}</p>
        <DocumentUploadAction
          fileName={value.certificateFileName}
          uploadLabel={identityCopy.uploadDocument}
          replaceLabel={identityCopy.replaceDocument}
          accept={identityCopy.uploadAccept}
          onFileSelect={(file) => set('certificateFileName', file.name)}
        />
      </div>
    </div>
  );
}

export function EducationSection({
  employeeId,
  onSaved,
}: {
  employeeId: string;
  onSaved?: () => void;
}) {
  const copy = getEducationCopy();
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState<Education[]>(() => getEmployeeEducation(employeeId));
  const [draft, setDraft] = useState<Education[]>(() => getEmployeeEducation(employeeId));
  const [formOpen, setFormOpen] = useState<'new' | string | null>(null);
  const [form, setForm] = useState<Education>(() => emptyEducation());

  useEffect(() => {
    const next = getEmployeeEducation(employeeId);
    setItems(next);
    if (!editing) setDraft(next);
  }, [employeeId, editing]);

  const openNew = () => {
    setForm({ ...emptyEducation(), id: newEducationId() });
    setFormOpen('new');
  };

  const openEdit = (item: Education) => {
    setForm({ ...item });
    setFormOpen(item.id);
  };

  const closeForm = () => {
    setFormOpen(null);
    setForm(emptyEducation());
  };

  const cancel = () => {
    setDraft(items);
    closeForm();
    setEditing(false);
  };

  const save = () => {
    let next = draft;
    if (formOpen) {
      if (!form.degree.trim() || !form.institution.trim() || !form.startYear || !form.endYear) {
        return;
      }
      next =
        formOpen === 'new'
          ? [...draft, form]
          : draft.map((item) => (item.id === form.id ? form : item));
    }
    const saved = saveEmployeeEducation(employeeId, next);
    setItems(saved);
    setDraft(saved);
    setEditing(false);
    closeForm();
    onSaved?.();
  };

  const removeItem = (id: string) => {
    setDraft((prev) => prev.filter((item) => item.id !== id));
    if (formOpen === id) closeForm();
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
        {formOpen ? (
          <ProfileFormCard
            title={formOpen === 'new' ? copy.addEducation : copy.editEducation}
            icon={<SchoolOutlinedIcon className="!text-[18px] text-brand-600" />}
            cancelLabel={copy.cancel}
            onCancel={closeForm}
          >
            <EducationForm value={form} onChange={setForm} copy={copy} />
          </ProfileFormCard>
        ) : (
          <div className="space-y-3">
            {draft.length === 0 ? (
              <EmptyBlock message={identityCopy.emptyMessage} />
            ) : (
              draft.map((ed) => (
                <div
                  key={ed.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-surface-100 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-surface-900">{ed.degree}</p>
                    <p className="mt-0.5 text-xs text-surface-600">
                      {ed.institution} · {ed.startYear}–{ed.endYear}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(ed)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-600 hover:bg-surface-100"
                      aria-label="Edit education"
                    >
                      <EditOutlinedIcon className="!text-[15px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(ed.id)}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-danger-600 hover:bg-danger-50"
                      aria-label="Delete education"
                    >
                      <DeleteOutlineIcon className="!text-[15px]" />
                    </button>
                  </div>
                </div>
              ))
            )}
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              <AddIcon className="!text-[16px]" />
              {copy.add}
            </button>
          </div>
        )}
      </ProfileEditShell>
    );
  }

  return (
    <ProfileSection title={copy.title} editLabel={copy.edit} onEdit={() => setEditing(true)}>
      {items.length === 0 ? (
        <EmptyBlock message={identityCopy.emptyMessage} />
      ) : (
        <div className="space-y-3">
          {items.map((ed) => (
            <div key={ed.id} className="rounded-lg border border-surface-100 px-4 py-3">
              <p className="text-sm font-bold text-surface-900">{ed.degree}</p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-medium text-surface-400">Period</p>
                  <p className="text-xs font-semibold text-surface-800">
                    {ed.startYear} – {ed.endYear}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-surface-400">Institution</p>
                  <p className="text-xs font-semibold text-surface-800">{ed.institution}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-surface-400">Field</p>
                  <p className="text-xs font-semibold text-surface-800">
                    {ed.field}
                    {ed.grade ? ` · ${ed.grade}` : ''}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProfileSection>
  );
}
