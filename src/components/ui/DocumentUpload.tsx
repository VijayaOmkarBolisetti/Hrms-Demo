import { useRef } from 'react';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { cn } from '@/shared/utils/cn';

export interface DocumentUploadActionProps {
  fileName?: string;
  uploadLabel?: string;
  replaceLabel?: string;
  accept?: string;
  onFileSelect: (file: File) => void;
  className?: string;
}

export function DocumentUploadAction({
  fileName,
  uploadLabel = 'Upload',
  replaceLabel = 'Replace',
  accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx',
  onFileSelect,
  className,
}: DocumentUploadActionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasFile = Boolean(fileName?.trim());

  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)}>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
      >
        <AttachFileIcon className="!text-[14px]" />
        {hasFile ? replaceLabel : uploadLabel}
      </button>
      {hasFile && (
        <span className="min-w-0 truncate text-xs text-surface-500" title={fileName}>
          {fileName}
        </span>
      )}
    </div>
  );
}
