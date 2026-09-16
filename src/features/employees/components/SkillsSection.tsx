import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import { Button, Select, SkillChip, SkillPicker, TooltipProvider } from '@/components/ui';
import type { Employee, EmployeeSkill } from '@/shared/types';
import {
  addSkillToCatalog,
  getEmployeeSkills,
  getSkillCatalog,
  getSkillsCopy,
  identityCopy,
  saveEmployeeSkills,
  skillLevels,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { EmptyBlock, ProfileSection } from './ProfileShared';

function newSkillId() {
  return `skill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function SkillsSection({
  employee,
  onSaved,
}: {
  employee: Employee;
  onSaved?: () => void;
}) {
  const copy = getSkillsCopy();
  const [editing, setEditing] = useState(false);
  const [skills, setSkills] = useState<EmployeeSkill[]>(() => getEmployeeSkills(employee));
  const [draft, setDraft] = useState<EmployeeSkill[]>(() => getEmployeeSkills(employee));
  const [catalog, setCatalog] = useState<string[]>(() => getSkillCatalog());
  const [selectedSkill, setSelectedSkill] = useState('');
  const [selectedLevel, setSelectedLevel] = useState(skillLevels[0]?.value ?? 'Beginner');

  useEffect(() => {
    const next = getEmployeeSkills(employee);
    setSkills(next);
    if (!editing) setDraft(next);
  }, [employee, editing]);

  const cancel = () => {
    setDraft(skills);
    setSelectedSkill('');
    setSelectedLevel(skillLevels[0]?.value ?? 'Beginner');
    setEditing(false);
  };

  const save = () => {
    const saved = saveEmployeeSkills(employee.id, draft);
    setSkills(saved);
    setEditing(false);
    onSaved?.();
  };

  const addSkill = () => {
    const name = selectedSkill.trim();
    if (!name) return;
    if (draft.some((skill) => skill.name.toLowerCase() === name.toLowerCase())) return;
    setDraft((prev) => [
      ...prev,
      { id: newSkillId(), name, level: selectedLevel },
    ]);
    setSelectedSkill('');
  };

  const removeSkill = (id: string) => {
    setDraft((prev) => prev.filter((skill) => skill.id !== id));
  };

  const handleAddNewSkill = (name: string) => {
    const added = addSkillToCatalog(name);
    setCatalog(getSkillCatalog());
    if (added) setSelectedSkill(added);
  };

  if (editing) {
    return (
      <TooltipProvider>
      <ProfileEditShell
        title={copy.title}
        cancelLabel={copy.cancel}
        saveLabel={copy.saveChanges}
        onCancel={cancel}
        onSave={save}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <SkillPicker
              label={copy.selectSkill}
              value={selectedSkill}
              onChange={setSelectedSkill}
              options={catalog}
              placeholder={copy.selectSkill}
              searchPlaceholder={copy.searchSkills}
              addNewLabel={copy.addNewSkill}
              onAddNew={handleAddNewSkill}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              label={copy.proficiencyLevel}
              options={skillLevels}
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
            />
          </div>
          <Button
            type="button"
            leftIcon={<AddIcon className="!text-[18px]" />}
            onClick={addSkill}
            disabled={!selectedSkill.trim()}
            className="shrink-0"
          >
            {copy.addToList}
          </Button>
        </div>

        {draft.length === 0 ? (
          <EmptyBlock message={identityCopy.emptyMessage} />
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {draft.map((skill) => (
              <span key={skill.id} className="inline-flex items-center gap-1">
                <SkillChip name={skill.name} level={skill.level} />
                <button
                  type="button"
                  onClick={() => removeSkill(skill.id)}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-surface-500 hover:bg-surface-100 hover:text-surface-800"
                  aria-label={`Remove ${skill.name}`}
                >
                  <CloseIcon className="!text-[14px]" />
                </button>
              </span>
            ))}
          </div>
        )}
      </ProfileEditShell>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
    <ProfileSection title={copy.title} editLabel={copy.edit} onEdit={() => setEditing(true)}>
      {skills.length === 0 ? (
        <EmptyBlock message={identityCopy.emptyMessage} />
      ) : (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <SkillChip key={skill.id} name={skill.name} level={skill.level} />
          ))}
        </div>
      )}
    </ProfileSection>
    </TooltipProvider>
  );
}
