import { useEffect, useState } from 'react';
import {
  Button,
  Checkbox,
  Drawer,
} from '@/components/ui';
import type { OnboardingDocument } from '@/shared/data';
import { cn } from '@/shared/utils/cn';

type CustomiseDrawerCopy = {
  title: string;
  description: string;
  selectAll: string;
  resetRequired: string;
  requiredBadge: string;
  selectedCount: string;
  cancel: string;
  submit: string;
};

export function OnboardingCustomiseDrawer({
  open,
  onClose,
  documents,
  defaultRequiredIds,
  selectedIds,
  onSubmit,
  copy,
}: {
  open: boolean;
  onClose: () => void;
  documents: OnboardingDocument[];
  defaultRequiredIds: string[];
  selectedIds: string[];
  onSubmit: (ids: string[]) => void;
  copy: CustomiseDrawerCopy;
}) {
  const [draft, setDraft] = useState<string[]>(selectedIds);

  useEffect(() => {
    if (open) setDraft(selectedIds);
  }, [open, selectedIds]);

  const toggle = (doc: OnboardingDocument) => {
    setDraft((prev) =>
      prev.includes(doc.id) ? prev.filter((id) => id !== doc.id) : [...prev, doc.id],
    );
  };

  const selectAll = () => setDraft(documents.map((d) => d.id));
  const clearAll = () => setDraft(defaultRequiredIds);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.title}
      description={copy.description}
      width="max-w-md"
      footer={
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-surface-500">
            {copy.selectedCount
              .replace('{count}', String(draft.length))
              .replace('{total}', String(documents.length))}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              {copy.cancel}
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onSubmit(draft);
                onClose();
              }}
            >
              {copy.submit}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-end gap-3 text-xs font-semibold">
          <button type="button" onClick={selectAll} className="text-brand-700 hover:underline">
            {copy.selectAll}
          </button>
          <button type="button" onClick={clearAll} className="text-surface-500 hover:underline">
            {copy.resetRequired}
          </button>
        </div>

        {documents.map((doc) => {
          const checked = draft.includes(doc.id);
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
                onCheckedChange={() => toggle(doc)}
                aria-label={doc.label}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold text-surface-800">
                  {doc.label}
                  {checked && (
                    <span className="rounded-full bg-warning-50 px-1.5 py-0.5 text-[10px] font-bold text-warning-700">
                      {copy.requiredBadge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs text-surface-500">{doc.description}</span>
              </span>
            </label>
          );
        })}
      </div>
    </Drawer>
  );
}
