import { useEffect, useRef, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  Button,
  Card,
  CardContent,
  DatePicker,
  Drawer,
  Input,
  Select,
} from '@/components/ui';
import {
  filingDetailsCopy,
  filingDetailsEsiEntries,
  filingDetailsIncomeTax,
  filingDetailsLinkedLocationOptions,
  filingDetailsPfEntries,
  filingDetailsPtStates,
  filingDetailsSignatoryOptions,
  filingDetailsStateOptions,
  formatFilingDetailsCopy,
  payGroupsCopy,
  type IncomeTaxFiling,
  type PtLocation,
  type PtState,
  type StatutoryFilingEntry,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const copy = filingDetailsCopy;
const common = payGroupsCopy.common;
const fields = copy.fields;

type FilingSubTab = 'income-tax' | 'pf' | 'esi' | 'pt';

type FilingPanel =
  | 'edit-it'
  | 'add-pf'
  | 'edit-pf'
  | 'add-esi'
  | 'edit-esi'
  | 'add-pt-state'
  | 'add-pt-location'
  | 'edit-pt-location'
  | null;

function FilingDrawerFooter({
  onClose,
  saveLabel,
}: {
  onClose: () => void;
  saveLabel?: string;
}) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="outline" onClick={onClose}>
        {common.cancel}
      </Button>
      <Button onClick={onClose}>{saveLabel ?? copy.saveAndClose}</Button>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-surface-400">{label}</p>
      <p className="mt-0.5 text-sm text-surface-800">{value}</p>
    </div>
  );
}

function ContextMenu({ onEdit }: { onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = copy.itContextMenu ?? ['Edit filing details'];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-surface-700"
      >
        <MoreVertIcon className="!text-[20px]" />
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-1 min-w-[180px] rounded-xl border border-surface-200 bg-white py-1 shadow-lg">
          {items.map((item) => (
            <button
              key={item}
              type="button"
              className="block w-full px-4 py-2 text-left text-sm text-surface-700 hover:bg-surface-50"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function EditIncomeTaxDrawer({
  open,
  onClose,
  data,
}: {
  open: boolean;
  onClose: () => void;
  data: IncomeTaxFiling;
}) {
  const [draft, setDraft] = useState(data);

  useEffect(() => {
    if (open) setDraft(data);
  }, [open, data]);

  const patch = (key: keyof IncomeTaxFiling, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.editItDrawerTitle}
      width="max-w-xl"
      footer={<FilingDrawerFooter onClose={onClose} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={fields.pan} value={draft.pan} onChange={(e) => patch('pan', e.target.value)} />
        <Input label={fields.tan} value={draft.tan} onChange={(e) => patch('tan', e.target.value)} />
        <Input
          label={fields.tanCircleNumber}
          value={draft.tanCircleNumber}
          onChange={(e) => patch('tanCircleNumber', e.target.value)}
        />
        <Input
          label={fields.citLocation}
          value={draft.citLocation}
          onChange={(e) => patch('citLocation', e.target.value)}
        />
        <Input
          label={fields.form12gSignatory}
          value={draft.form12gSignatory}
          onChange={(e) => patch('form12gSignatory', e.target.value)}
        />
        <Input
          label={fields.signatoryDesignation}
          value={draft.signatoryDesignation}
          onChange={(e) => patch('signatoryDesignation', e.target.value)}
        />
        <Input
          className="sm:col-span-2"
          label={fields.signatoryFatherName}
          value={draft.signatoryFatherName}
          onChange={(e) => patch('signatoryFatherName', e.target.value)}
        />
      </div>
    </Drawer>
  );
}

function StatutoryInfoDrawer({
  open,
  onClose,
  title,
  entry,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  entry?: StatutoryFilingEntry;
}) {
  const empty: StatutoryFilingEntry = {
    id: '',
    name: '',
    registrationNumber: '',
    registrationDate: '',
    signatory: '',
    signatoryDesignation: '',
    signatoryFatherName: '',
  };
  const [draft, setDraft] = useState<StatutoryFilingEntry>(entry ?? empty);

  useEffect(() => {
    if (open) setDraft(entry ?? empty);
  }, [open, entry]);

  const patch = (key: keyof StatutoryFilingEntry, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      width="max-w-xl"
      footer={<FilingDrawerFooter onClose={onClose} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={fields.name}
          placeholder={copy.placeholders.name}
          value={draft.name}
          onChange={(e) => patch('name', e.target.value)}
        />
        <Input
          label={fields.registrationNumber}
          placeholder={copy.placeholders.registrationNumber}
          value={draft.registrationNumber}
          onChange={(e) => patch('registrationNumber', e.target.value)}
        />
        <DatePicker
          label={fields.registrationDate}
          placeholder={copy.placeholders.registrationDate}
          value={draft.registrationDate}
          onChange={(e) => patch('registrationDate', e.target.value)}
        />
        <Select
          label={fields.signatoryOptional}
          placeholder={copy.placeholders.signatory}
          value={draft.signatory}
          onChange={(e) => patch('signatory', e.target.value)}
          options={filingDetailsSignatoryOptions}
        />
      </div>
    </Drawer>
  );
}

function AddPtStateDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, setState] = useState('');

  useEffect(() => {
    if (open) setState('');
  }, [open]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={copy.addPtStateDrawerTitle}
      width="max-w-md"
      footer={<FilingDrawerFooter onClose={onClose} saveLabel={common.update} />}
    >
      <Select
        label={fields.state}
        placeholder={copy.placeholders.state}
        value={state}
        onChange={(e) => setState(e.target.value)}
        options={filingDetailsStateOptions}
      />
    </Drawer>
  );
}

function PtLocationDrawer({
  open,
  onClose,
  title,
  location,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  location?: PtLocation;
}) {
  const empty: PtLocation = {
    id: '',
    name: '',
    establishmentId: '',
    registrationDate: '',
    signatory: '',
    signatoryDesignation: '',
    signatoryFatherName: '',
    employeeLinkage: copy.notAvailable,
    linkedLocations: [],
  };
  const [draft, setDraft] = useState<PtLocation>(location ?? empty);
  const [linked, setLinked] = useState<string[]>(location?.linkedLocations ?? []);

  useEffect(() => {
    if (open) {
      setDraft(location ?? empty);
      setLinked(location?.linkedLocations ?? []);
    }
  }, [open, location]);

  const patch = (key: keyof PtLocation, value: string) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      width="max-w-xl"
      footer={<FilingDrawerFooter onClose={onClose} saveLabel={copy.addLocationButton} />}
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={fields.locationName}
            placeholder={copy.placeholders.locationName}
            value={draft.name}
            onChange={(e) => patch('name', e.target.value)}
          />
          <Input
            label={fields.establishmentId}
            placeholder={copy.placeholders.establishmentId}
            value={draft.establishmentId}
            onChange={(e) => patch('establishmentId', e.target.value)}
          />
          <DatePicker
            label={fields.registrationDate}
            placeholder={copy.placeholders.registrationDate}
            value={draft.registrationDate}
            onChange={(e) => patch('registrationDate', e.target.value)}
          />
          <Select
            label={fields.signatoryOptional}
            placeholder={copy.placeholders.signatory}
            value={draft.signatory}
            onChange={(e) => patch('signatory', e.target.value)}
            options={filingDetailsSignatoryOptions}
          />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-surface-900">
            {formatFilingDetailsCopy(copy.linkedLocationsTitle, { state: draft.name || 'state' })}
          </h4>
          <p className="mt-1 text-xs text-surface-500">
            {formatFilingDetailsCopy(copy.linkedLocationsHint, { state: draft.name || 'state' })}
          </p>
          <Select
            className="mt-3"
            placeholder={copy.linkedStatesPlaceholder}
            value=""
            onChange={(e) => {
              const v = e.target.value;
              if (v && !linked.includes(v)) setLinked((prev) => [...prev, v]);
            }}
            options={filingDetailsLinkedLocationOptions.filter((opt) => !linked.includes(opt.value))}
          />
          {linked.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {linked.map((id) => {
                const label =
                  filingDetailsLinkedLocationOptions.find((o) => o.value === id)?.label ?? id;
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-2.5 py-1 text-xs text-surface-700"
                  >
                    {label}
                    <button
                      type="button"
                      className="text-surface-400 hover:text-surface-700"
                      onClick={() => setLinked((prev) => prev.filter((x) => x !== id))}
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    </Drawer>
  );
}

function StatutoryEntryCard({
  entry,
  onEdit,
  onDelete,
}: {
  entry: StatutoryFilingEntry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-3">
          <h4 className="text-sm font-semibold text-surface-900">{entry.name}</h4>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-brand-700"
            >
              <EditOutlinedIcon className="!text-[18px]" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-rose-600"
            >
              <DeleteOutlineIcon className="!text-[18px]" />
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-5">
          <DetailField label={fields.registrationNumber} value={entry.registrationNumber} />
          <DetailField label={fields.registrationDate} value={entry.registrationDate} />
          <DetailField label={fields.signatory} value={entry.signatory} />
          <DetailField label={fields.signatoryDesignation} value={entry.signatoryDesignation} />
          <DetailField label={fields.signatoryFatherName} value={entry.signatoryFatherName} />
        </div>
      </CardContent>
    </Card>
  );
}

function IncomeTaxTab({ onEdit }: { onEdit: () => void }) {
  const data = filingDetailsIncomeTax;
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-surface-900">{copy.incomeTaxTitle}</h4>
          <ContextMenu onEdit={onEdit} />
        </div>
        <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          <DetailField label={fields.pan} value={data.pan} />
          <DetailField label={fields.tan} value={data.tan} />
          <DetailField label={fields.tanCircleNumber} value={data.tanCircleNumber} />
          <DetailField label={fields.citLocation} value={data.citLocation} />
          <DetailField label={fields.form12gSignatory} value={data.form12gSignatory} />
          <DetailField label={fields.signatoryDesignation} value={data.signatoryDesignation} />
          <DetailField label={fields.signatoryFatherName} value={data.signatoryFatherName} />
        </div>
      </CardContent>
    </Card>
  );
}

function StatutoryTab({
  title,
  addLabel,
  entries,
  onAdd,
  onEdit,
}: {
  title: string;
  addLabel: string;
  entries: StatutoryFilingEntry[];
  onAdd: () => void;
  onEdit: (entry: StatutoryFilingEntry) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-surface-900">{title}</h4>
        <Button size="sm" variant="outline" onClick={onAdd}>
          <AddIcon className="!text-[16px]" />
          {addLabel}
        </Button>
      </div>
      {entries.map((entry) => (
        <StatutoryEntryCard
          key={entry.id}
          entry={entry}
          onEdit={() => onEdit(entry)}
          onDelete={() => undefined}
        />
      ))}
    </div>
  );
}

function ProfessionalTaxTab({
  states,
  selectedStateId,
  onSelectState,
  onAddState,
  onAddLocation,
  onEditLocation,
}: {
  states: PtState[];
  selectedStateId: string;
  onSelectState: (id: string) => void;
  onAddState: () => void;
  onAddLocation: () => void;
  onEditLocation: (location: PtLocation) => void;
}) {
  const selected = states.find((s) => s.id === selectedStateId) ?? states[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-surface-900">{copy.ptRegisteredStatesTitle}</h4>
          <p className="mt-0.5 text-xs text-surface-500">{copy.ptRegisteredStatesHint}</p>
        </div>
        <Button size="sm" variant="outline" onClick={onAddState}>
          <AddIcon className="!text-[16px]" />
          {copy.addPtStateButton}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <div className="rounded-xl border border-surface-200 bg-surface-50/50 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-surface-400">
            {copy.ptStatesSidebarTitle}
          </p>
          <div className="space-y-1">
            {states.map((state) => (
              <button
                key={state.id}
                type="button"
                onClick={() => onSelectState(state.id)}
                className={cn(
                  'w-full rounded-lg px-3 py-2 text-left transition',
                  selected?.id === state.id
                    ? 'bg-white shadow-sm ring-1 ring-surface-200'
                    : 'hover:bg-white/80',
                )}
              >
                <p className="text-sm font-medium text-surface-900">{state.name}</p>
                <p className="text-xs text-surface-500">
                  {formatFilingDetailsCopy(copy.statesTagged, { count: state.taggedCount })}
                </p>
              </button>
            ))}
          </div>
        </div>

        {selected ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-semibold text-surface-900">
                {formatFilingDetailsCopy(copy.ptLocationsTitle, { state: selected.name })}
              </h4>
              <Button size="sm" variant="outline" onClick={onAddLocation}>
                <AddIcon className="!text-[16px]" />
                {copy.addPtLocationButton}
              </Button>
            </div>
            {selected.locations.map((location) => (
              <Card key={location.id}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <h5 className="text-sm font-semibold text-surface-900">{location.name}</h5>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditLocation(location)}
                        className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-brand-700"
                      >
                        <EditOutlinedIcon className="!text-[18px]" />
                      </button>
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-rose-600"
                      >
                        <DeleteOutlineIcon className="!text-[18px]" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                    <DetailField label={fields.establishmentId} value={location.establishmentId} />
                    <DetailField label={fields.registrationDate} value={location.registrationDate} />
                    <DetailField label={fields.signatory} value={location.signatory} />
                    <DetailField
                      label={fields.signatoryDesignation}
                      value={location.signatoryDesignation}
                    />
                    <DetailField
                      label={fields.signatoryFatherName}
                      value={location.signatoryFatherName}
                    />
                    <DetailField label={fields.employeeLinkage} value={location.employeeLinkage} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function FilingDetailsTab() {
  const [subTab, setSubTab] = useState<FilingSubTab>('income-tax');
  const [panel, setPanel] = useState<FilingPanel>(null);
  const [editPf, setEditPf] = useState<StatutoryFilingEntry | undefined>();
  const [editEsi, setEditEsi] = useState<StatutoryFilingEntry | undefined>();
  const [editPtLocation, setEditPtLocation] = useState<PtLocation | undefined>();
  const [selectedPtStateId, setSelectedPtStateId] = useState(filingDetailsPtStates[0]?.id ?? '');

  const subTabs: { id: FilingSubTab; label: string }[] = [
    { id: 'income-tax', label: copy.incomeTaxTab },
    { id: 'pf', label: copy.pfTab },
    { id: 'esi', label: copy.esiTab },
    { id: 'pt', label: copy.ptTab },
  ];

  const selectedPtState =
    filingDetailsPtStates.find((s) => s.id === selectedPtStateId) ?? filingDetailsPtStates[0];

  const closePanel = () => {
    setPanel(null);
    setEditPf(undefined);
    setEditEsi(undefined);
    setEditPtLocation(undefined);
  };

  return (
    <>
      <div className="space-y-4">
        <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-surface-200 bg-surface-50 p-1">
          {subTabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-all sm:px-4',
                subTab === id
                  ? 'bg-white shadow-sm text-surface-900'
                  : 'text-surface-500 hover:text-surface-700',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'income-tax' && <IncomeTaxTab onEdit={() => setPanel('edit-it')} />}

        {subTab === 'pf' && (
          <StatutoryTab
            title={copy.pfTitle}
            addLabel={copy.addPfButton}
            entries={filingDetailsPfEntries}
            onAdd={() => setPanel('add-pf')}
            onEdit={(entry) => {
              setEditPf(entry);
              setPanel('edit-pf');
            }}
          />
        )}

        {subTab === 'esi' && (
          <StatutoryTab
            title={copy.esiTitle}
            addLabel={copy.addEsiButton}
            entries={filingDetailsEsiEntries}
            onAdd={() => setPanel('add-esi')}
            onEdit={(entry) => {
              setEditEsi(entry);
              setPanel('edit-esi');
            }}
          />
        )}

        {subTab === 'pt' && (
          <ProfessionalTaxTab
            states={filingDetailsPtStates}
            selectedStateId={selectedPtStateId}
            onSelectState={setSelectedPtStateId}
            onAddState={() => setPanel('add-pt-state')}
            onAddLocation={() => setPanel('add-pt-location')}
            onEditLocation={(location) => {
              setEditPtLocation(location);
              setPanel('edit-pt-location');
            }}
          />
        )}
      </div>

      <EditIncomeTaxDrawer
        open={panel === 'edit-it'}
        onClose={closePanel}
        data={filingDetailsIncomeTax}
      />
      <StatutoryInfoDrawer
        open={panel === 'add-pf'}
        onClose={closePanel}
        title={copy.addPfDrawerTitle}
      />
      <StatutoryInfoDrawer
        open={panel === 'edit-pf'}
        onClose={closePanel}
        title={copy.editPfDrawerTitle}
        entry={editPf}
      />
      <StatutoryInfoDrawer
        open={panel === 'add-esi'}
        onClose={closePanel}
        title={copy.addEsiDrawerTitle}
      />
      <StatutoryInfoDrawer
        open={panel === 'edit-esi'}
        onClose={closePanel}
        title={copy.editEsiDrawerTitle}
        entry={editEsi}
      />
      <AddPtStateDrawer open={panel === 'add-pt-state'} onClose={closePanel} />
      <PtLocationDrawer
        open={panel === 'add-pt-location'}
        onClose={closePanel}
        title={formatFilingDetailsCopy(copy.addPtLocationDrawerTitle, {
          state: selectedPtState?.name ?? '',
        })}
      />
      <PtLocationDrawer
        open={panel === 'edit-pt-location'}
        onClose={closePanel}
        title={formatFilingDetailsCopy(copy.editPtLocationDrawerTitle, {
          state: selectedPtState?.name ?? '',
        })}
        location={editPtLocation}
      />
    </>
  );
}
