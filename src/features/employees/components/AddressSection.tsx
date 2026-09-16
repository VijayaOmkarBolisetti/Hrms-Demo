import { useEffect, useMemo, useState } from 'react';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import { Input, ToggleCard } from '@/components/ui';
import type { Employee } from '@/shared/types';
import {
  getAddressCopy,
  getEmployeeAddresses,
  identityCopy,
  saveEmployeeAddresses,
  type AddressFields,
} from '@/shared/data';
import { ProfileEditShell } from './ProfileEditShell';
import { EmptyBlock, ProfileSection, SectionSubheading } from './ProfileShared';

type AddressDraft = {
  current: AddressFields;
  permanent: AddressFields;
  sameAsCurrent: boolean;
};

function toDraft(employee: Employee): AddressDraft {
  const { current, permanent, sameAsCurrent } = getEmployeeAddresses(employee);
  return { current, permanent, sameAsCurrent };
}

function hasAddressData(address: AddressFields): boolean {
  return Object.values(address).some((value) => value.trim());
}

function AddressFieldsForm({
  title,
  values,
  onChange,
  disabled,
  labels,
}: {
  title: string;
  values: AddressFields;
  onChange?: (next: AddressFields) => void;
  disabled?: boolean;
  labels: ReturnType<typeof getAddressCopy>;
}) {
  const set = (key: keyof AddressFields, value: string) => {
    onChange?.({ ...values, [key]: value });
  };

  return (
    <div>
      <SectionSubheading>{title}</SectionSubheading>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <Input
          label={labels.address}
          required
          value={values.address}
          disabled={disabled}
          onChange={(e) => set('address', e.target.value)}
        />
        <Input
          label={labels.city}
          required
          value={values.city}
          disabled={disabled}
          onChange={(e) => set('city', e.target.value)}
        />
        <Input
          label={labels.state}
          required
          value={values.state}
          disabled={disabled}
          onChange={(e) => set('state', e.target.value)}
        />
        <Input
          label={labels.pincode}
          required
          value={values.zipCode}
          disabled={disabled}
          onChange={(e) => set('zipCode', e.target.value)}
        />
        <Input
          label={labels.country}
          required
          value={values.country}
          disabled={disabled}
          onChange={(e) => set('country', e.target.value)}
        />
      </div>
    </div>
  );
}

function AddressBlock({
  title,
  address,
  sameAsCurrent,
}: {
  title: string;
  address: AddressFields;
  sameAsCurrent?: boolean;
}) {
  const copy = getAddressCopy();
  const filled = hasAddressData(address);

  return (
    <div>
      <div className="mb-2.5 flex items-center gap-1.5">
        <LocationOnOutlinedIcon className="!text-[17px] text-brand-600" />
        <p className="text-sm font-semibold text-surface-800">{title}</p>
      </div>

      {sameAsCurrent ? (
        <div className="flex items-center gap-1.5">
          <CheckCircleIcon className="!text-[17px] text-brand-600" />
          <p className="text-sm font-medium text-surface-700">{copy.sameAsCurrentView}</p>
        </div>
      ) : filled ? (
        <div className="space-y-0.5 text-sm font-semibold leading-relaxed text-surface-800">
          {address.address && <p>{address.address}</p>}
          <p>{[address.city, address.state].filter(Boolean).join(', ')}</p>
          <p>{[address.country, address.zipCode].filter(Boolean).join(' ')}</p>
        </div>
      ) : (
        <p className="text-sm text-surface-400">{identityCopy.emptyMessage}</p>
      )}
    </div>
  );
}

export function AddressSection({
  employee,
  onSaved,
}: {
  employee: Employee;
  onSaved?: () => void;
}) {
  const copy = getAddressCopy();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AddressDraft>(() => toDraft(employee));

  useEffect(() => {
    if (!editing) setDraft(toDraft(employee));
  }, [employee, editing]);

  const permanentValues = useMemo(
    () => (draft.sameAsCurrent ? draft.current : draft.permanent),
    [draft],
  );

  const setSameAsCurrent = (sameAsCurrent: boolean) => {
    setDraft((prev) => ({
      ...prev,
      sameAsCurrent,
      permanent: sameAsCurrent ? prev.current : prev.permanent,
    }));
  };

  const setCurrent = (current: AddressFields) => {
    setDraft((prev) => ({
      ...prev,
      current,
      permanent: prev.sameAsCurrent ? current : prev.permanent,
    }));
  };

  const cancel = () => {
    setDraft(toDraft(employee));
    setEditing(false);
  };

  const save = () => {
    saveEmployeeAddresses(
      employee.id,
      draft.current,
      permanentValues,
      draft.sameAsCurrent,
    );
    setEditing(false);
    onSaved?.();
  };

  const { current, permanent, sameAsCurrent } = getEmployeeAddresses(employee);

  if (editing) {
    return (
      <ProfileEditShell
        title={copy.title}
        cancelLabel={copy.cancel}
        saveLabel={copy.saveChanges}
        onCancel={cancel}
        onSave={save}
      >
        <div className="space-y-5">
          <AddressFieldsForm
            title={copy.currentAddress}
            values={draft.current}
            onChange={setCurrent}
            labels={copy}
          />

          <ToggleCard
            label={copy.sameAsCurrent}
            checked={draft.sameAsCurrent}
            onChange={setSameAsCurrent}
          />

          <AddressFieldsForm
            title={copy.permanentAddress}
            values={permanentValues}
            disabled={draft.sameAsCurrent}
            onChange={(permanent) => setDraft((prev) => ({ ...prev, permanent }))}
            labels={copy}
          />
        </div>
      </ProfileEditShell>
    );
  }

  const hasAny = hasAddressData(current) || (!sameAsCurrent && hasAddressData(permanent));

  return (
    <ProfileSection
      title={copy.title}
      editLabel={copy.edit}
      onEdit={() => setEditing(true)}
    >
      {!hasAny ? (
        <EmptyBlock message={identityCopy.emptyMessage} />
      ) : (
        <div className="grid gap-8 sm:grid-cols-2">
          <AddressBlock title={copy.currentAddress} address={current} />
          <AddressBlock
            title={copy.permanentAddress}
            address={permanent}
            sameAsCurrent={sameAsCurrent}
          />
        </div>
      )}
    </ProfileSection>
  );
}
