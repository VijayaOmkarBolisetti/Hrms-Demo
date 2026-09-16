import { Button, Input, Modal, Select } from '@/components/ui';
import { announcementPriorityOptions } from '@/shared/data';
import type { Announcement } from '@/shared/types';

export function AnnouncementFormModal({
  open,
  onClose,
  onSubmit,
  editId,
  title,
  body,
  priority,
  onTitleChange,
  onBodyChange,
  onPriorityChange,
  isOrgAdmin,
  organizationName,
  branchName,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  editId: string | null;
  title: string;
  body: string;
  priority: Announcement['priority'];
  onTitleChange: (v: string) => void;
  onBodyChange: (v: string) => void;
  onPriorityChange: (v: Announcement['priority']) => void;
  isOrgAdmin: boolean;
  organizationName: string;
  branchName?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editId ? 'Edit announcement' : 'Create announcement'}
      description={
        isOrgAdmin
          ? `Org-wide — visible to every ${organizationName} employee`
          : `Branch-only — visible to ${branchName || 'your branch'}`
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit}>{editId ? 'Save changes' : 'Publish'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2.5 text-xs text-brand-800">
          {isOrgAdmin
            ? 'As Org Admin, this post goes to all branches.'
            : `As Branch Admin, only ${branchName} will see this.`}
        </div>
        <Input
          label="Title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Announcement headline"
          required
        />
        <div>
          <label className="mb-1.5 block text-sm font-medium text-surface-700">Message</label>
          <textarea
            rows={4}
            value={body}
            onChange={(e) => onBodyChange(e.target.value)}
            placeholder="What should people know?"
            className="w-full resize-none rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm text-surface-800 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
        </div>
        <Select
          label="Priority"
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value as Announcement['priority'])}
          options={announcementPriorityOptions}
        />
      </div>
    </Modal>
  );
}
