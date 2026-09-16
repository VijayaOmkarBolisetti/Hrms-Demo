import { useEffect, useMemo, useState } from 'react';
import { DatePicker, Input, Select } from '@/components/ui';
import type { Employee } from '@/shared/types';
import {
  bloodGroupOptions,
  genderOptions,
  getPersonalCopy,
  saveEmployeeProfileInfo,
} from '@/shared/data';
import { fullName, formatDate } from '@/shared/utils/cn';
import { ProfileEditShell } from './ProfileEditShell';
import { InfoField, InfoGrid, ProfileSection } from './ProfileShared';

type PersonalDraft = {
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
};

function toDraft(employee: Employee): PersonalDraft {
  return {
    firstName: employee.firstName ?? '',
    lastName: employee.lastName ?? '',
    gender: employee.gender ?? '',
    dateOfBirth: employee.dateOfBirth ?? '',
    bloodGroup: employee.bloodGroup ?? '',
  };
}

export function PersonalSection({
  employee,
  onSaved,
}: {
  employee: Employee;
  onSaved?: () => void;
}) {
  const copy = getPersonalCopy();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PersonalDraft>(() => toDraft(employee));

  useEffect(() => {
    if (!editing) setDraft(toDraft(employee));
  }, [employee, editing]);

  const displayName = useMemo(
    () => fullName(draft.firstName, draft.lastName),
    [draft.firstName, draft.lastName],
  );

  const cancel = () => {
    setDraft(toDraft(employee));
    setEditing(false);
  };

  const save = () => {
    saveEmployeeProfileInfo(employee.id, {
      firstName: draft.firstName.trim(),
      lastName: draft.lastName.trim(),
      gender: draft.gender,
      dateOfBirth: draft.dateOfBirth,
      bloodGroup: draft.bloodGroup,
    });
    setEditing(false);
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={copy.firstName}
            required
            value={draft.firstName}
            onChange={(e) => setDraft((prev) => ({ ...prev, firstName: e.target.value }))}
          />
          <Input
            label={copy.lastName}
            required
            value={draft.lastName}
            onChange={(e) => setDraft((prev) => ({ ...prev, lastName: e.target.value }))}
          />
          <Input label={copy.displayName} value={displayName} readOnly disabled />
          <Select
            label={copy.gender}
            required
            options={genderOptions}
            value={draft.gender}
            onChange={(e) => setDraft((prev) => ({ ...prev, gender: e.target.value }))}
          />
          <DatePicker
            label={copy.dateOfBirth}
            required
            value={draft.dateOfBirth}
            onChange={(e) => setDraft((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
          />
          <Select
            label={copy.bloodGroup}
            options={bloodGroupOptions}
            value={draft.bloodGroup}
            onChange={(e) => setDraft((prev) => ({ ...prev, bloodGroup: e.target.value }))}
          />
        </div>
      </ProfileEditShell>
    );
  }

  const name = fullName(employee.firstName, employee.lastName);

  return (
    <ProfileSection title={copy.title} onEdit={() => setEditing(true)}>
      <InfoGrid>
        <InfoField label={copy.firstName} value={employee.firstName} />
        <InfoField label={copy.lastName} value={employee.lastName} />
        <InfoField label={copy.displayName} value={name} />
        <InfoField label={copy.gender} value={employee.gender} />
        <InfoField label={copy.dateOfBirth} value={formatDate(employee.dateOfBirth)} />
        <InfoField label={copy.bloodGroup} value={employee.bloodGroup} />
      </InfoGrid>
    </ProfileSection>
  );
}
