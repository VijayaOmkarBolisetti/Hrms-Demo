import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, CardContent, Input, Modal, Select } from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useExitsQuery,
  useSession,
  type ExitTaskTemplateField,
} from '@/shared/data';

function toFieldId(label: string) {
  return label
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '')
    .replace(/^[A-Z]/, (c) => c.toLowerCase());
}

export function ExitTaskTemplatePanel() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const fieldTypes = copy.exitTaskFieldTypes;
  const { data, isLoading } = useExitsQuery(session);
  const [fields, setFields] = useState<ExitTaskTemplateField[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [type, setType] = useState(fieldTypes[0]?.value ?? 'text');

  useEffect(() => {
    if (data) setFields(data.taskTemplateFields);
  }, [data]);

  const resetForm = () => {
    setLabel('');
    setType('text');
  };

  const addField = () => {
    if (!label.trim()) return;
    const fieldId = toFieldId(label) || `field${Date.now()}`;
    setFields((prev) => [
      ...prev,
      {
        id: `etf-${Date.now()}`,
        label: label.trim(),
        fieldId,
        type,
        required: type !== 'kt',
      },
    ]);
    resetForm();
    setAddOpen(false);
  };

  const removeField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">Loading task template…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-surface-900">
            {copy.exits.taskTemplateTitle}
          </h3>
          <p className="mt-1 text-sm text-surface-500">{copy.exits.taskTemplateDescription}</p>
        </div>
        <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
          {copy.buttons.addField}
        </Button>
      </div>

      <div>
        <h4 className="font-display text-base font-semibold text-surface-900">
          {copy.exits.exitTaskTemplateHeading}
        </h4>
        <p className="mt-0.5 text-sm text-surface-500">{copy.exits.exitTaskTemplateHint}</p>
      </div>

      <div className="space-y-3">
        {fields.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center text-sm text-surface-500">
              No fields yet. Add a field to configure the exit process form.
            </CardContent>
          </Card>
        )}
        {fields.map((field) => (
          <div
            key={field.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-surface-200 bg-white px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-surface-900">{field.label}</p>
                <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                  {field.type}
                </span>
                {field.required && (
                  <span className="text-[11px] font-semibold text-red-600">Required</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-surface-400">Field ID: {field.fieldId}</p>
            </div>
            <button
              type="button"
              onClick={() => removeField(field.id)}
              className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
              aria-label={`Delete ${field.label}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          resetForm();
        }}
        title={copy.exits.addFieldTitle}
        size="md"
        footer={
          <div className="flex w-full gap-2">
            <Button className="flex-1" leftIcon={<Plus className="h-4 w-4" />} onClick={addField}>
              {copy.buttons.addField}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setAddOpen(false);
                resetForm();
              }}
            >
              {copy.buttons.cancel}
            </Button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Field Label"
            placeholder="e.g., Access Card Returned"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
          />
          <Select
            label="Field Type"
            options={fieldTypes}
            value={type}
            onChange={(e) => setType(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
