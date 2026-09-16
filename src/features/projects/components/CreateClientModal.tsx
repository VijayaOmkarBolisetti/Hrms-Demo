import { useState } from 'react';
import { Button, Input, Modal, Select, Textarea } from '@/components/ui';
import {
  buildClientFromForm,
  clientModalCopy,
  emptyCreateClientForm,
  type CreateClientInput,
  type ProjectCustomer,
  useSession,
} from '@/shared/data';

export function CreateClientModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (client: ProjectCustomer) => void;
}) {
  const { session } = useSession();
  const fields = clientModalCopy.fields;
  const [form, setForm] = useState<CreateClientInput>(emptyCreateClientForm);
  const [error, setError] = useState('');

  const patch = (partial: Partial<CreateClientInput>) => {
    setForm((prev) => ({ ...prev, ...partial }));
    setError('');
  };

  const resetAndClose = () => {
    setForm(emptyCreateClientForm());
    setError('');
    onClose();
  };

  const submit = () => {
    const client = buildClientFromForm(form, session);
    if (!client) {
      setError(
        'Please fill Company Name, Type, Industry, Customer Code, Customer Type, and Contact Person.',
      );
      return;
    }
    onCreate(client);
    resetAndClose();
  };

  return (
    <Modal
      open={open}
      onClose={resetAndClose}
      title={clientModalCopy.title}
      size="xl"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={resetAndClose}>
            {clientModalCopy.cancelButton}
          </Button>
          <Button onClick={submit}>{clientModalCopy.createButton}</Button>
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
          <Input
            label={fields.name.label}
            required={fields.name.required}
            placeholder={fields.name.placeholder}
            value={form.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
          <Select
            label={fields.type.label}
            required={fields.type.required}
            options={clientModalCopy.typeOptions}
            placeholder={fields.type.placeholder}
            value={form.type}
            onChange={(e) => patch({ type: e.target.value })}
          />
          <Input
            label={fields.industry.label}
            required={fields.industry.required}
            placeholder={fields.industry.placeholder}
            value={form.industry}
            onChange={(e) => patch({ industry: e.target.value })}
          />
          <Input
            label={fields.website.label}
            placeholder={fields.website.placeholder}
            value={form.website}
            onChange={(e) => patch({ website: e.target.value })}
          />
          <Input
            label={fields.address.label}
            placeholder={fields.address.placeholder}
            value={form.address}
            onChange={(e) => patch({ address: e.target.value })}
          />
          <Input
            label={fields.taxId.label}
            placeholder={fields.taxId.placeholder}
            value={form.taxId}
            onChange={(e) => patch({ taxId: e.target.value })}
          />
          <Input
            label={fields.code.label}
            required={fields.code.required}
            placeholder={fields.code.placeholder}
            value={form.code}
            onChange={(e) => patch({ code: e.target.value })}
          />
          <Select
            label={fields.customerType.label}
            required={fields.customerType.required}
            options={clientModalCopy.customerTypeOptions}
            placeholder={fields.customerType.placeholder}
            value={form.customerType}
            onChange={(e) => patch({ customerType: e.target.value })}
          />
        </div>

        <div className="sm:w-1/2 sm:pr-2">
          <Input
            label={fields.lineOfBusiness.label}
            placeholder={fields.lineOfBusiness.placeholder}
            value={form.lineOfBusiness}
            onChange={(e) => patch({ lineOfBusiness: e.target.value })}
          />
        </div>

        <Textarea
          label={fields.description.label}
          placeholder={fields.description.placeholder}
          value={form.description}
          maxLength={clientModalCopy.descriptionMax}
          showCount
          onChange={(e) =>
            patch({
              description: e.target.value.slice(0, clientModalCopy.descriptionMax),
            })
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={fields.contactPerson.label}
            required={fields.contactPerson.required}
            placeholder={fields.contactPerson.placeholder}
            value={form.contactPerson}
            onChange={(e) => patch({ contactPerson: e.target.value })}
          />
          <Input
            label={fields.designation.label}
            placeholder={fields.designation.placeholder}
            value={form.designation}
            onChange={(e) => patch({ designation: e.target.value })}
          />
          <Input
            label={fields.email.label}
            placeholder={fields.email.placeholder}
            value={form.email}
            onChange={(e) => patch({ email: e.target.value })}
          />
          <Input
            label={fields.phone.label}
            placeholder={fields.phone.placeholder}
            value={form.phone}
            onChange={(e) => patch({ phone: e.target.value })}
          />
        </div>
      </div>
    </Modal>
  );
}
