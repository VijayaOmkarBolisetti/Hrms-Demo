import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  Button,
  DataTable,
  Input,
  Modal,
  Select,
} from '@/components/ui';
import {
  addTaskTemplate,
  getOrgModuleUiCopy,
  useSession,
  useTaskTemplatesQuery,
  type TaskTemplate,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';

export function TaskTemplates() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const cols = copy.taskTemplates.tableColumns;
  const { data, isLoading } = useTaskTemplatesQuery(session);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', owner: '', when: '', dueDate: '' });

  useEffect(() => {
    if (!data) return;
    setTemplates(data.items);
    setForm((f) => ({
      ...f,
      owner: f.owner || data.ownerOptions[0]?.value || '',
      when: f.when || data.defaults.when,
      dueDate: f.dueDate || data.defaults.dueDate,
    }));
  }, [data]);

  const columns: TableColumn<TaskTemplate>[] = [
    { key: 'name', header: cols.task, render: (r) => r.name },
    { key: 'owner', header: cols.owner, render: (r) => r.owner },
    { key: 'when', header: cols.when, render: (r) => r.when },
    { key: 'dueDate', header: cols.due, render: (r) => r.dueDate },
  ];

  const addTask = () => {
    if (!form.name.trim() || !data) return;
    const template: TaskTemplate = {
      id: `tt-local-${Date.now()}`,
      name: form.name.trim(),
      owner: form.owner,
      when: form.when,
      dueDate: form.dueDate,
    };
    const merged = addTaskTemplate(session.organization.id, template, data.items);
    setTemplates(merged);
    setForm({
      name: '',
      owner: data.ownerOptions[0]?.value ?? '',
      when: data.defaults.when,
      dueDate: data.defaults.dueDate,
    });
    setOpen(false);
  };

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">{copy.taskTemplates.loading}</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-surface-900">
            {copy.taskTemplates.title}
          </h3>
          <p className="text-sm text-surface-500">{copy.taskTemplates.description}</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
          {copy.buttons.addTask}
        </Button>
      </div>

      <DataTable columns={columns} data={templates} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={copy.taskTemplates.modalTitle}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {copy.buttons.cancel}
            </Button>
            <Button onClick={addTask}>{copy.buttons.save}</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input
            label={copy.taskTemplates.fields.name}
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Select
            label={copy.taskTemplates.fields.owner}
            options={data.ownerOptions}
            value={form.owner}
            onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
          />
          <Input
            label={copy.taskTemplates.fields.when}
            value={form.when}
            onChange={(e) => setForm((f) => ({ ...f, when: e.target.value }))}
          />
          <Input
            label={copy.taskTemplates.fields.dueDate}
            value={form.dueDate}
            onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}
