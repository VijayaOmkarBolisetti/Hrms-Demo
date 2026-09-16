import type { ReactNode } from 'react';
import CloseIcon from '@mui/icons-material/Close';

export function ProfileFormCard({
  title,
  icon,
  cancelLabel,
  onCancel,
  children,
}: {
  title: string;
  icon: ReactNode;
  cancelLabel: string;
  onCancel: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-surface-200/80 bg-surface-50/50 p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <h4 className="text-sm font-bold text-surface-900">{title}</h4>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-surface-700 transition hover:text-surface-900"
        >
          {cancelLabel}
          <CloseIcon className="!text-[16px]" />
        </button>
      </div>
      {children}
    </div>
  );
}
