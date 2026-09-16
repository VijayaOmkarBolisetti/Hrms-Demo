import { useEffect, useState } from 'react';
import { Textarea } from '@/components/ui';
import type { EmployeeAbout } from '@/shared/types';
import { getAbout, getAboutCopy, identityCopy, saveAbout } from '@/shared/data';
import { AboutBlock } from './AboutBlock';
import { ProfileEditShell } from './ProfileEditShell';
import { ProfileSection } from './ProfileShared';

const emptyAbout = (): EmployeeAbout => ({
  summary: '',
  loveAboutJob: '',
  interests: '',
});

export function AboutSection({ employeeId }: { employeeId: string }) {
  const copy = getAboutCopy();
  const [editing, setEditing] = useState(false);
  const [about, setAbout] = useState<EmployeeAbout>(() => getAbout(employeeId));
  const [draft, setDraft] = useState<EmployeeAbout>(() => getAbout(employeeId));

  useEffect(() => {
    const next = getAbout(employeeId);
    setAbout(next);
    if (!editing) setDraft(next);
  }, [employeeId, editing]);

  const startEdit = () => {
    setDraft({ ...emptyAbout(), ...getAbout(employeeId) });
    setEditing(true);
  };

  const cancel = () => {
    setDraft({ ...emptyAbout(), ...about });
    setEditing(false);
  };

  const save = () => {
    const saved = saveAbout(employeeId, {
      summary: draft.summary?.trim() ?? '',
      loveAboutJob: draft.loveAboutJob?.trim() ?? '',
      interests: draft.interests?.trim() ?? '',
    });
    setAbout(saved);
    setDraft(saved);
    setEditing(false);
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
        <div className="space-y-4">
          <Textarea
            label={copy.professionalSummary}
            required
            value={draft.summary ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, summary: e.target.value }))}
            maxLength={copy.maxLength}
            showCount
            rows={3}
            className="min-h-[72px] resize-y"
          />
          <Textarea
            label={copy.loveAboutJob}
            required
            value={draft.loveAboutJob ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, loveAboutJob: e.target.value }))}
            maxLength={copy.maxLength}
            showCount
            rows={3}
            className="min-h-[72px] resize-y"
          />
          <Textarea
            label={copy.interests}
            required
            value={draft.interests ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, interests: e.target.value }))}
            maxLength={copy.maxLength}
            showCount
            rows={3}
            className="min-h-[72px] resize-y"
          />
        </div>
      </ProfileEditShell>
    );
  }

  return (
    <ProfileSection title={copy.title} onEdit={startEdit}>
      <div className="space-y-5">
        <AboutBlock title={copy.professionalSummary} body={about.summary} />
        <AboutBlock title={copy.loveAboutJob} body={about.loveAboutJob} />
        <AboutBlock title={copy.interests} body={about.interests} emptyMessage={identityCopy.emptyMessage} />
      </div>
    </ProfileSection>
  );
}
