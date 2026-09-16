import { useMemo, useState } from 'react';
import {
  Button,
  DatePicker,
  Input,
  Modal,
  Select,
  Textarea,
  ToggleCard,
} from '@/components/ui';
import {
  buildProjectFromForm,
  emptyCreateProjectForm,
  getProjectCustomers,
  getProjectManagerOptions,
  projectModalCopy,
  type CreateProjectInput,
  useSession,
} from '@/shared/data';
import type { Project } from '@/shared/types';

export function CreateProjectModal({
  open,
  onClose,
  onCreate,
  defaultCustomerId,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (project: Project) => void;
  /** Prefill customer when creating from a client detail page */
  defaultCustomerId?: string;
}) {
  const { session } = useSession();
  const fields = projectModalCopy.fields;
  const [form, setForm] = useState<CreateProjectInput>(() => ({
    ...emptyCreateProjectForm(),
    customerId: defaultCustomerId ?? '',
  }));
  const [error, setError] = useState('');

  const customerOptions = useMemo(
    () => getProjectCustomers(session.organization.id),
    [session.organization.id],
  );

  const managerOptions = useMemo(() => getProjectManagerOptions(session), [session]);

  const patch = (partial: Partial<CreateProjectInput>) => {
    setForm((prev) => ({ ...prev, ...partial }));
    setError('');
  };

  const resetAndClose = () => {
    setForm({
      ...emptyCreateProjectForm(),
      customerId: defaultCustomerId ?? '',
    });
    setError('');
    onClose();
  };

  const submit = () => {
    const project = buildProjectFromForm(form, session);
    if (!project) {
      setError('Please fill Customer, Project Name, Project Code, and Start Date.');
      return;
    }
    onCreate(project);
    resetAndClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={projectModalCopy.title}
      size="xl"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={resetAndClose}>
            {projectModalCopy.cancelButton}
          </Button>
          <Button onClick={submit}>{projectModalCopy.createButton}</Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={fields.customer.label}
            required={fields.customer.required}
            options={customerOptions}
            placeholder={fields.customer.placeholder}
            value={form.customerId}
            disabled={Boolean(defaultCustomerId)}
            onChange={(e) => patch({ customerId: e.target.value })}
          />
          <Input
            label={fields.name.label}
            required={fields.name.required}
            placeholder={fields.name.placeholder}
            value={form.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
          <Input
            label={fields.code.label}
            required={fields.code.required}
            placeholder={fields.code.placeholder}
            value={form.code}
            onChange={(e) => patch({ code: e.target.value })}
          />
          <DatePicker
            label={fields.startDate.label}
            required={fields.startDate.required}
            value={form.startDate}
            onChange={(e) => patch({ startDate: e.target.value })}
          />
          <DatePicker
            label={fields.endDate.label}
            value={form.endDate}
            onChange={(e) => patch({ endDate: e.target.value })}
          />
          <Input
            label={fields.budget.label}
            placeholder={fields.budget.placeholder}
            value={form.budget}
            onChange={(e) => patch({ budget: e.target.value })}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleCard
            label={fields.reseller.label}
            description={fields.reseller.description}
            checked={form.reseller}
            onChange={(reseller) => patch({ reseller })}
          />
          <ToggleCard
            label={fields.billable.label}
            description={fields.billable.description}
            checked={form.billable}
            onChange={(billable) => patch({ billable })}
          />
        </div>

        <Textarea
          label={fields.description.label}
          placeholder={fields.description.placeholder}
          value={form.description}
          maxLength={projectModalCopy.descriptionMax}
          showCount
          helper={projectModalCopy.descriptionHelper}
          onChange={(e) =>
            patch({
              description: e.target.value.slice(0, projectModalCopy.descriptionMax),
            })
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={fields.emailDl.label}
            placeholder={fields.emailDl.placeholder}
            value={form.emailDl}
            onChange={(e) => patch({ emailDl: e.target.value })}
          />
          <Select
            label={fields.manager.label}
            options={managerOptions}
            placeholder={fields.manager.placeholder}
            value={form.managerId}
            onChange={(e) => patch({ managerId: e.target.value })}
          />
        </div>

        <div>
          <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
            {projectModalCopy.authorizedSectionTitle}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={fields.authName.label}
              placeholder={fields.authName.placeholder}
              value={form.authName}
              onChange={(e) => patch({ authName: e.target.value })}
            />
            <Input
              label={fields.authDesignation.label}
              placeholder={fields.authDesignation.placeholder}
              value={form.authDesignation}
              onChange={(e) => patch({ authDesignation: e.target.value })}
            />
            <Input
              label={fields.authPhone.label}
              placeholder={fields.authPhone.placeholder}
              value={form.authPhone}
              onChange={(e) => patch({ authPhone: e.target.value })}
            />
            <Input
              label={fields.authEmail.label}
              placeholder={fields.authEmail.placeholder}
              value={form.authEmail}
              onChange={(e) => patch({ authEmail: e.target.value })}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
