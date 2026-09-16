import type { ReactNode } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import { Button } from '@/components/ui';

export function ProfileEditShell({
  title,
  cancelLabel,
  saveLabel,
  onCancel,
  onSave,
  children,
}: {
  title: string;
  cancelLabel: string;
  saveLabel: string;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-surface-200/80 bg-white px-5 py-5 shadow-sm">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-bold text-surface-900">{title}</h3>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 text-sm font-semibold text-surface-700 transition hover:text-surface-900"
        >
          {cancelLabel}
          <CloseIcon className="!text-[18px]" />
        </button>
      </div>

      {children}

      <div className="mt-6 flex justify-end">
        <Button onClick={onSave}>{saveLabel}</Button>
      </div>
    </section>
  );
}
