import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import { Button, EmptyState, Input, Modal } from '@/components/ui';
import {
  projectDocumentsCopy,
  type ProjectDocument,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';

export function ProjectDocumentsTab({
  documents,
  onUpload,
}: {
  documents: ProjectDocument[];
  onUpload: (doc: ProjectDocument) => void;
}) {
  const copy = projectDocumentsCopy;
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('');
  const [fileName, setFileName] = useState('');

  const reset = () => {
    setType('');
    setFileName('');
    setOpen(false);
  };

  const submit = () => {
    if (!type.trim() || !fileName) return;
    onUpload({
      id: `doc-${Date.now()}`,
      type: type.trim(),
      fileName,
      uploadedAt: new Date().toISOString().slice(0, 10),
    });
    reset();
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-surface-900">{copy.title}</h2>
        <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />} onClick={() => setOpen(true)}>
          {copy.addButton}
        </Button>
      </div>

      {documents.length === 0 ? (
        <div className="rounded-xl border border-surface-200 bg-white py-16">
          <EmptyState title={copy.emptyMessage} />
        </div>
      ) : (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-200 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-surface-800">{doc.type}</p>
                <p className="text-xs text-surface-500">{doc.fileName}</p>
              </div>
              <p className="text-xs text-surface-500">{formatDate(doc.uploadedAt)}</p>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open}
        onClose={reset}
        title={copy.uploadModalTitle}
        size="md"
        footer={
          <Button onClick={submit} disabled={!type.trim() || !fileName}>
            {copy.uploadButton}
          </Button>
        }
      >
        <div className="space-y-4">
          <Input
            label={copy.typeLabel}
            placeholder={copy.typePlaceholder}
            value={type}
            onChange={(e) => setType(e.target.value)}
          />
          <div>
            <p className="mb-1.5 text-sm font-medium text-surface-700">{copy.fileLabel}</p>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-surface-200 px-3 py-2.5">
              <span className="rounded-md bg-surface-100 px-2.5 py-1 text-xs font-semibold text-surface-700">
                {copy.chooseFile}
              </span>
              <span className="truncate text-sm text-surface-500">
                {fileName || copy.noFileChosen}
              </span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
                className="hidden"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
              />
            </label>
            <p className="mt-1.5 text-xs text-surface-500">{copy.fileHelper}</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
