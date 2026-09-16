import { Button, Checkbox } from '@/components/ui';
import type { OnboardingDocument, OrgModuleUiCopy, TaskTemplate } from '@/shared/data';

type OnboardingTaskAssignPanelProps = {
  copy: OrgModuleUiCopy;
  templates: TaskTemplate[];
  documents: OnboardingDocument[];
  selectedTemplateIds: string[];
  selectedDocumentIds: string[];
  onToggleTemplate: (id: string) => void;
  onToggleDocument: (id: string) => void;
  onCancel: () => void;
  onSave: () => void;
};

export function OnboardingTaskAssignPanel({
  copy,
  templates,
  documents,
  selectedTemplateIds,
  selectedDocumentIds,
  onToggleTemplate,
  onToggleDocument,
  onCancel,
  onSave,
}: OnboardingTaskAssignPanelProps) {
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-4">
      <h4 className="text-sm font-semibold text-surface-900">{copy.onboardingTasks.assignTitle}</h4>
      <p className="mt-1 text-xs text-surface-500">{copy.onboardingTasks.assignDescription}</p>

      <div className="mt-3 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
          {copy.onboardingTasks.assignSections.templates}
        </p>
        {templates.map((template) => (
          <label key={template.id} className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox
              checked={selectedTemplateIds.includes(template.id)}
              onCheckedChange={() => onToggleTemplate(template.id)}
              aria-label={template.name}
            />
            <span>
              <span className="font-medium text-surface-800">{template.name}</span>
              <span className="block text-xs text-surface-500">
                {template.owner} · {template.when} · {template.dueDate}
              </span>
            </span>
          </label>
        ))}

        <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-surface-500">
          {copy.onboardingTasks.assignSections.documents}
        </p>
        {documents.map((doc) => (
          <label key={doc.id} className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox
              checked={selectedDocumentIds.includes(doc.id)}
              onCheckedChange={() => onToggleDocument(doc.id)}
              aria-label={doc.label}
            />
            <span>
              <span className="font-medium text-surface-800">{doc.label}</span>
              <span className="block text-xs text-surface-500">{doc.description}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button size="sm" variant="outline" onClick={onCancel}>
          {copy.buttons.cancel}
        </Button>
        <Button size="sm" onClick={onSave}>
          {copy.buttons.save}
        </Button>
      </div>
    </div>
  );
}
