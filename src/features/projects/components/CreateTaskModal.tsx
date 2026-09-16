import { useMemo, useState } from 'react';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import {
  Button,
  DatePicker,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui';
import {
  projectCreateTaskModalCopy,
  type ProjectTask,
  type ProjectTeamMember,
} from '@/shared/data';
import type { Project } from '@/shared/types';

export function CreateTaskModal({
  open,
  onClose,
  project,
  teamMembers,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  teamMembers: ProjectTeamMember[];
  onCreate: (task: ProjectTask) => void;
}) {
  const copy = projectCreateTaskModalCopy;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState(copy.defaultPriority);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [error, setError] = useState('');

  const assigneeOptions = useMemo(
    () => teamMembers.map((m) => ({ label: m.name, value: m.employeeId })),
    [teamMembers],
  );

  const reset = () => {
    setTitle('');
    setDescription('');
    setPriority(copy.defaultPriority);
    setStartDate(new Date().toISOString().slice(0, 10));
    setDueDate('');
    setAssigneeId('');
    setError('');
    onClose();
  };

  const submit = () => {
    if (!title.trim() || !assigneeId) {
      setError('Task title and assignee are required.');
      return;
    }
    const assignee = teamMembers.find((m) => m.employeeId === assigneeId);
    onCreate({
      id: `task-${Date.now()}`,
      columnId: copy.defaultColumnId,
      title: title.trim(),
      description: description.trim(),
      priority,
      startDate,
      dueDate: dueDate || undefined,
      assigneeId,
      assigneeName: assignee?.name,
    });
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={reset}
      title={copy.title}
      description={copy.description}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={reset}>
            {copy.cancelButton}
          </Button>
          <Button onClick={submit}>{copy.submitButton}</Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {error}
          </p>
        )}
        <Input
          label={copy.titleLabel}
          required
          placeholder={copy.titlePlaceholder}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError('');
          }}
        />
        <Textarea
          label={copy.descriptionLabel}
          placeholder={copy.descriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={copy.projectLabel}
            required
            options={[{ label: project.name, value: project.id }]}
            value={project.id}
            disabled
          />
          <Select
            label={copy.priorityLabel}
            options={copy.priorityOptions}
            value={priority}
            onChange={(e) => setPriority(e.target.value || copy.defaultPriority)}
          />
          <DatePicker
            label={copy.startDateLabel}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <DatePicker
            label={copy.dueDateLabel}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <Select
          label={copy.assigneeLabel}
          required
          options={assigneeOptions}
          placeholder={copy.assigneePlaceholder}
          value={assigneeId}
          onChange={(e) => {
            setAssigneeId(e.target.value);
            setError('');
          }}
        />
        <div>
          <p className="mb-1.5 text-sm font-medium text-surface-700">{copy.attachLabel}</p>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-surface-200 px-3 py-2 text-sm text-surface-600 transition hover:bg-surface-50"
          >
            <ImageOutlinedIcon className="!text-[18px]" />
            {copy.attachButton}
          </button>
        </div>
      </div>
    </Modal>
  );
}
