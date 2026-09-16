import { useEffect, useState } from 'react';
import { Input, Select } from '@/components/ui';
import type { Employee } from '@/shared/types';
import {
  getContactCopy,
  getEmergencyRelation,
  getEmployeeProfileOverride,
  getRelations,
  relationOptions,
  saveEmployeeProfileInfo,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { InfoField, InfoGrid, ProfileSection, SectionSubheading } from './ProfileShared';

type ContactDraft = {
  workPhone: string;
  primaryNumber: string;
  workEmail: string;
  personalEmail: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelation: string;
};

function toDraft(employee: Employee): ContactDraft {
  const relations = getRelations(employee.id);
  return {
    workPhone: employee.phone ?? '',
    primaryNumber: employee.phone ?? '',
    workEmail: employee.workEmail || employee.email || '',
    personalEmail: employee.email ?? '',
    emergencyName: employee.emergencyContact ?? '',
    emergencyPhone: employee.emergencyPhone ?? '',
    emergencyRelation: getEmergencyRelation(employee.id, relations[0]?.relation ?? ''),
  };
}

export function ContactSection({
  employee,
  onSaved,
}: {
  employee: Employee;
  onSaved?: () => void;
}) {
  const copy = getContactCopy();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ContactDraft>(() => toDraft(employee));

  useEffect(() => {
    if (!editing) setDraft(toDraft(employee));
  }, [employee, editing]);

  const cancel = () => {
    setDraft(toDraft(employee));
    setEditing(false);
  };

  const save = () => {
    saveEmployeeProfileInfo(employee.id, {
      phone: draft.workPhone.trim(),
      primaryPhone: draft.primaryNumber.trim(),
      workEmail: draft.workEmail.trim(),
      email: draft.personalEmail.trim(),
      emergencyContact: draft.emergencyName.trim(),
      emergencyPhone: draft.emergencyPhone.trim(),
      emergencyRelation: draft.emergencyRelation,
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
        <div className="space-y-5">
          <div>
            <SectionSubheading>{copy.contactDetails}</SectionSubheading>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Input
                label={copy.workPhone}
                value={draft.workPhone}
                onChange={(e) => setDraft((prev) => ({ ...prev, workPhone: e.target.value }))}
              />
              <Input
                label={copy.primaryNumber}
                value={draft.primaryNumber}
                onChange={(e) => setDraft((prev) => ({ ...prev, primaryNumber: e.target.value }))}
              />
              <Input
                label={copy.workEmail}
                type="email"
                value={draft.workEmail}
                onChange={(e) => setDraft((prev) => ({ ...prev, workEmail: e.target.value }))}
              />
              <Input
                label={copy.personalEmail}
                type="email"
                value={draft.personalEmail}
                onChange={(e) => setDraft((prev) => ({ ...prev, personalEmail: e.target.value }))}
              />
            </div>
          </div>

          <div className="border-t border-surface-100 pt-5">
            <SectionSubheading>{copy.emergencyContact}</SectionSubheading>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Input
                label={copy.emergencyName}
                value={draft.emergencyName}
                onChange={(e) => setDraft((prev) => ({ ...prev, emergencyName: e.target.value }))}
              />
              <Input
                label={copy.emergencyPhone}
                value={draft.emergencyPhone}
                onChange={(e) => setDraft((prev) => ({ ...prev, emergencyPhone: e.target.value }))}
              />
              <Select
                label={copy.emergencyRelation}
                options={relationOptions}
                value={draft.emergencyRelation}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, emergencyRelation: e.target.value }))
                }
              />
            </div>
          </div>
        </div>
      </ProfileEditShell>
    );
  }

  const relations = getRelations(employee.id);
  const emergencyRelation = getEmergencyRelation(employee.id, relations[0]?.relation);
  const profileOverride = getEmployeeProfileOverride(employee.id);
  const primaryNumber = profileOverride?.primaryPhone ?? employee.phone;

  return (
    <ProfileSection title={copy.title} onEdit={() => setEditing(true)}>
      <div className="mb-1">
        <SectionSubheading>{copy.contactDetails}</SectionSubheading>
      </div>
      <InfoGrid>
        <InfoField label={copy.workPhone} value={employee.phone} />
        <InfoField label={copy.primaryNumber} value={primaryNumber} />
        <InfoField label={copy.workEmail} value={employee.workEmail || employee.email} />
        <InfoField label={copy.personalEmail} value={employee.email} />
      </InfoGrid>

      <div className="mt-6 border-t border-surface-100 pt-5">
        <SectionSubheading>{copy.emergencyContact}</SectionSubheading>
        <InfoGrid>
          <InfoField label={copy.emergencyName} value={employee.emergencyContact} />
          <InfoField label={copy.emergencyPhone} value={employee.emergencyPhone} />
          <InfoField label={copy.emergencyRelation} value={emergencyRelation} />
        </InfoGrid>
      </div>
    </ProfileSection>
  );
}
