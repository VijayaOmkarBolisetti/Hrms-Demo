import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Button, Drawer, Input, Modal, Select, StatusChip } from '@/components/ui';
import {
  addAsset,
  addAssetRequest,
  findAssetById,
  findRequestForAcknowledgement,
  getAssetCategories,
  getAssetTypeBreakdown,
  getAssetTypes,
  getAssetsByTypeKey,
  getVisibleBranches,
  getVisibleEmployees,
  toEmployeeSelectOptions,
  type AppSession,
} from '@/shared/data';
import type {
  Asset,
  AssetAcknowledgement,
  AssetCondition,
  AssetRequest,
  AssetStatus,
} from '@/shared/types';
import { cn, formatDate } from '@/shared/utils/cn';
import { AssetTypeIcon } from './AssetShared';

export function AddAssetModal({
  open,
  onClose,
  session,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  session: AppSession;
  onCreated: (asset: Asset) => void;
}) {
  const orgId = session.organization.id;
  const categories = useMemo(() => {
    if (!open) return getAssetCategories(orgId);
    return getAssetCategories(orgId);
  }, [orgId, open]);
  const branches = useMemo(
    () => getVisibleBranches(session).filter((b) => b.status === 'Active'),
    [session],
  );

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [typeId, setTypeId] = useState('');
  const [serial, setSerial] = useState('');
  const [assetCode, setAssetCode] = useState('');
  const [condition, setCondition] = useState<AssetCondition>('Excellent');
  const [status, setStatus] = useState<AssetStatus>('Available');
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [warranty, setWarranty] = useState('');
  const [branchId, setBranchId] = useState(
    session.isBranchAdmin ? (session.branchId ?? '') : '',
  );
  const [error, setError] = useState('');

  const types = useMemo(
    () => getAssetTypes(orgId, categoryId || null),
    [orgId, categoryId],
  );

  const activeTypeId = typeId && types.some((t) => t.id === typeId) ? typeId : types[0]?.id ?? '';

  const reset = () => {
    setName('');
    setCategoryId(categories[0]?.id ?? '');
    setTypeId('');
    setSerial('');
    setAssetCode('');
    setCondition('Excellent');
    setStatus('Available');
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setWarranty('');
    setBranchId(session.isBranchAdmin ? (session.branchId ?? '') : '');
    setError('');
  };

  const submit = () => {
    if (!name.trim()) {
      setError('Enter asset name');
      return;
    }
    if (!activeTypeId) {
      setError('Select an asset type');
      return;
    }
    if (!serial.trim()) {
      setError('Enter serial number');
      return;
    }
    const category = categories.find((c) => c.id === categoryId);
    const type = types.find((t) => t.id === activeTypeId);
    if (!category || !type) {
      setError('Select category and type');
      return;
    }
    const branch = branches.find((b) => b.id === branchId);
    const created = addAsset({
      organizationId: orgId,
      name,
      categoryId: category.id,
      categoryName: category.name,
      typeId: type.id,
      typeName: type.name,
      serialNumber: serial,
      assetCode: assetCode || undefined,
      condition,
      status,
      purchaseDate,
      warranty: warranty || undefined,
      branchId: branchId || undefined,
      location: branch?.name,
    });
    onCreated(created);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Add asset"
      description="Register a new device or equipment in the inventory."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button onClick={submit}>Save asset</Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label="Asset name"
            placeholder="e.g. Dell Latitude 7440"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Select
          label="Category"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setTypeId('');
          }}
        />
        <Select
          label="Asset type"
          options={types.map((t) => ({ label: t.name, value: t.id }))}
          value={activeTypeId}
          onChange={(e) => setTypeId(e.target.value)}
          placeholder={types.length ? 'Select type…' : 'No types in category'}
        />
        <Input
          label="Serial number"
          placeholder="Manufacturer serial"
          value={serial}
          onChange={(e) => setSerial(e.target.value)}
        />
        <Input
          label="Asset ID (optional)"
          placeholder="Auto-generated if empty"
          value={assetCode}
          onChange={(e) => setAssetCode(e.target.value)}
        />
        <Select
          label="Condition"
          options={[
            { label: 'Excellent', value: 'Excellent' },
            { label: 'Good', value: 'Good' },
            { label: 'Fair', value: 'Fair' },
            { label: 'Poor', value: 'Poor' },
          ]}
          value={condition}
          onChange={(e) => setCondition(e.target.value as AssetCondition)}
        />
        <Select
          label="Status"
          options={[
            { label: 'Available', value: 'Available' },
            { label: 'Assigned', value: 'Assigned' },
            { label: 'Under Repair', value: 'Under Repair' },
            { label: 'Not Available', value: 'Not Available' },
            { label: 'Retired', value: 'Retired' },
          ]}
          value={status}
          onChange={(e) => setStatus(e.target.value as AssetStatus)}
        />
        <Input
          label="Purchase date"
          type="date"
          value={purchaseDate}
          onChange={(e) => setPurchaseDate(e.target.value)}
        />
        <Input
          label="Warranty until"
          type="date"
          value={warranty}
          onChange={(e) => setWarranty(e.target.value)}
        />
        <div className="sm:col-span-2">
          <Select
            label="Branch / location"
            options={[
              { label: 'Select branch…', value: '' },
              ...branches.map((b) => ({ label: b.name, value: b.id })),
            ]}
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            disabled={session.isBranchAdmin}
          />
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-danger-600">{error}</p> : null}
    </Modal>
  );
}

export function RequestAssetModal({
  open,
  onClose,
  session,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  session: AppSession;
  onCreated?: (request: AssetRequest) => void;
}) {
  const orgId = session.organization.id;
  const isAdmin = session.isOrgAdmin || session.isBranchAdmin || session.role === 'hr';
  const categories = useMemo(() => getAssetCategories(orgId), [orgId, open]);
  const employees = useMemo(
    () =>
      toEmployeeSelectOptions(getVisibleEmployees(session), {
        activeOnly: true,
      }),
    [session, open],
  );

  const [employeeId, setEmployeeId] = useState(session.user.id);
  const [categoryId, setCategoryId] = useState('');
  const [typeId, setTypeId] = useState('');
  const [priority, setPriority] = useState<AssetRequest['priority']>('Medium');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const activeCategoryId = categoryId || categories[0]?.id || '';
  const activeTypes = useMemo(
    () => getAssetTypes(orgId, activeCategoryId || null),
    [orgId, activeCategoryId],
  );
  const activeTypeId =
    typeId && activeTypes.some((t) => t.id === typeId) ? typeId : activeTypes[0]?.id ?? '';
  const activeEmployeeId = isAdmin
    ? employeeId || employees[0]?.value || session.user.id
    : session.user.id;

  const reset = () => {
    setEmployeeId(session.user.id);
    setCategoryId('');
    setTypeId('');
    setPriority('Medium');
    setReason('');
    setError('');
  };

  const submit = () => {
    const category = categories.find((c) => c.id === activeCategoryId) ?? categories[0];
    const type = activeTypes.find((t) => t.id === activeTypeId);
    if (!category || !type) {
      setError('Select category and asset type');
      return;
    }
    if (isAdmin && !activeEmployeeId) {
      setError('Select an employee');
      return;
    }
    if (!reason.trim()) {
      setError('Enter a reason for this request');
      return;
    }
    const empOpt = employees.find((e) => e.value === activeEmployeeId);
    const employeeName =
      empOpt?.label || `${session.user.firstName} ${session.user.lastName}`;

    const created = addAssetRequest({
      organizationId: orgId,
      employeeId: activeEmployeeId,
      employeeName,
      assetTypeName: type.name,
      categoryName: category.name,
      reason,
      priority,
    });
    onCreated?.(created);
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Request asset"
      description={
        isAdmin
          ? 'Create an asset request on behalf of an employee.'
          : 'Submit a request for a new or replacement asset. Your manager / admin will review it.'
      }
      size="md"
      footer={
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button onClick={submit}>Submit request</Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {isAdmin ? (
          <div className="sm:col-span-2">
            <Select
              label="Employee"
              options={[
                { label: 'Select employee…', value: '' },
                ...employees,
              ]}
              value={activeEmployeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              required
            />
          </div>
        ) : null}
        <Select
          label="Category"
          options={categories.map((c) => ({ label: c.name, value: c.id }))}
          value={activeCategoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setTypeId('');
          }}
        />
        <Select
          label="Asset type"
          options={activeTypes.map((t) => ({ label: t.name, value: t.id }))}
          value={activeTypeId}
          onChange={(e) => setTypeId(e.target.value)}
          placeholder={activeTypes.length ? 'Select type…' : 'No types available'}
        />
        <Select
          label="Priority"
          options={[
            { label: 'Low', value: 'Low' },
            { label: 'Medium', value: 'Medium' },
            { label: 'High', value: 'High' },
          ]}
          value={priority}
          onChange={(e) => setPriority(e.target.value as AssetRequest['priority'])}
        />
        <div className="sm:col-span-2">
          <Input
            label="Reason"
            placeholder="Why is this asset needed?"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
      </div>
      {error ? <p className="mt-3 text-sm font-medium text-danger-600">{error}</p> : null}
    </Modal>
  );
}

export function TotalAssetsDrawer({
  open,
  onClose,
  assets,
  onSelectAsset,
}: {
  open: boolean;
  onClose: () => void;
  assets: Asset[];
  onSelectAsset: (asset: Asset) => void;
}) {
  const breakdown = useMemo(() => getAssetTypeBreakdown(assets), [assets]);
  const [typeKey, setTypeKey] = useState<string | null>(null);

  const typeAssets = useMemo(
    () => (typeKey ? getAssetsByTypeKey(assets, typeKey) : []),
    [assets, typeKey],
  );

  const selectedType = breakdown.find((b) => b.typeId === typeKey);

  const handleClose = () => {
    setTypeKey(null);
    onClose();
  };

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={typeKey && selectedType ? selectedType.typeName : 'Total assets'}
      description={
        typeKey && selectedType
          ? `${selectedType.total} items · ${selectedType.categoryName}`
          : `${assets.length} assets across all types`
      }
      width="max-w-md"
      footer={
        typeKey ? (
          <Button
            variant="outline"
            leftIcon={<ArrowBackIcon className="!text-[16px]" />}
            onClick={() => setTypeKey(null)}
          >
            All types
          </Button>
        ) : undefined
      }
    >
      {!typeKey ? (
        <div className="space-y-2">
          <p className="mb-3 text-sm text-surface-500">
            Breakdown by type — Laptops, Mouse, TVs, OTGs, and more.
          </p>
          {breakdown.map((row) => (
            <button
              key={row.typeId}
              type="button"
              onClick={() => setTypeKey(row.typeId)}
              className="flex w-full items-center gap-3 rounded-xl border border-surface-200 bg-white px-3 py-3 text-left transition hover:border-brand-200 hover:bg-brand-50/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50">
                <AssetTypeIcon type={row.typeName} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-surface-900">{row.typeName}</p>
                <p className="text-xs text-surface-500">
                  {row.available} available · {row.assigned} assigned
                  {row.notAvailable ? ` · ${row.notAvailable} other` : ''}
                </p>
              </div>
              <span className="font-display text-lg font-semibold text-surface-900">
                {row.total}
              </span>
              <ChevronRightIcon className="!text-[18px] text-surface-400" />
            </button>
          ))}
          {breakdown.length === 0 && (
            <p className="py-8 text-center text-sm text-surface-500">No assets yet</p>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {typeAssets.map((asset) => (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => onSelectAsset(asset)}
                className="flex w-full items-start gap-3 rounded-xl border border-surface-200 px-3 py-3 text-left transition hover:bg-surface-50"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50">
                  <AssetTypeIcon type={asset.typeName || asset.category} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-surface-900">{asset.name}</p>
                  <p className="truncate font-mono text-[11px] text-surface-500">
                    {asset.assetCode}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusChip status={asset.status} />
                    <span className="text-xs text-surface-500">{asset.condition}</span>
                  </div>
                  {asset.status === 'Assigned' && asset.assignedTo ? (
                    <p className="mt-1.5 text-xs font-medium text-brand-700">
                      Assigned to {asset.assignedTo}
                    </p>
                  ) : null}
                </div>
              </button>
            </li>
          ))}
          {typeAssets.length === 0 && (
            <p className="py-8 text-center text-sm text-surface-500">No assets in this type</p>
          )}
        </ul>
      )}
    </Drawer>
  );
}

export function ViewRequestDrawer({
  open,
  onClose,
  session,
  request,
  acknowledgement,
}: {
  open: boolean;
  onClose: () => void;
  session: AppSession;
  request?: AssetRequest | null;
  acknowledgement?: AssetAcknowledgement | null;
}) {
  const linkedRequest =
    request ||
    (acknowledgement ? findRequestForAcknowledgement(session, acknowledgement) : undefined);
  const asset = acknowledgement ? findAssetById(acknowledgement.assetId) : undefined;

  const title = linkedRequest
    ? 'Asset request'
    : acknowledgement
      ? 'Assignment details'
      : 'Request';

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={
        linkedRequest
          ? `${linkedRequest.assetTypeName} · ${linkedRequest.status}`
          : acknowledgement?.assetCode
      }
      width="max-w-md"
    >
      <div className="space-y-5 text-sm">
        {linkedRequest ? (
          <dl className="space-y-3">
            <Row label="Employee">
              <Link
                to={`/employees/${linkedRequest.employeeId}/profile`}
                className="font-semibold text-brand-700 hover:underline"
              >
                {linkedRequest.employeeName}
              </Link>
            </Row>
            <Row label="Asset type">{linkedRequest.assetTypeName}</Row>
            <Row label="Category">{linkedRequest.categoryName}</Row>
            <Row label="Priority">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-xs font-semibold',
                  linkedRequest.priority === 'High' && 'bg-danger-50 text-danger-700',
                  linkedRequest.priority === 'Medium' && 'bg-warning-50 text-warning-700',
                  linkedRequest.priority === 'Low' && 'bg-surface-100 text-surface-600',
                )}
              >
                {linkedRequest.priority}
              </span>
            </Row>
            <Row label="Requested on">{formatDate(linkedRequest.requestedOn)}</Row>
            <Row label="Status">
              <StatusChip status={linkedRequest.status} />
            </Row>
            <div>
              <dt className="mb-1 text-surface-500">Reason</dt>
              <dd className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-2 text-surface-800">
                {linkedRequest.reason}
              </dd>
            </div>
          </dl>
        ) : null}

        {acknowledgement ? (
          <div className={cn(linkedRequest && 'border-t border-surface-100 pt-4')}>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-surface-400">
              Linked assignment
            </p>
            <dl className="space-y-3">
              <Row label="Asset ID">
                <span className="font-mono text-xs">{acknowledgement.assetCode}</span>
              </Row>
              <Row label="Asset">{acknowledgement.assetName}</Row>
              <Row label="Assigned to">
                <Link
                  to={`/employees/${acknowledgement.employeeId}/profile`}
                  className="font-semibold text-brand-700 hover:underline"
                >
                  {acknowledgement.employeeName}
                </Link>
              </Row>
              <Row label="Assigned on">{formatDate(acknowledgement.assignedOn)}</Row>
              <Row label="Condition">{acknowledgement.condition}</Row>
              <Row label="Ack status">
                <StatusChip status={acknowledgement.status} />
              </Row>
              {asset ? (
                <Row label="Serial">{asset.serialNumber}</Row>
              ) : null}
              {!linkedRequest ? (
                <p className="rounded-xl border border-warning-100 bg-warning-50 px-3 py-2 text-xs text-warning-800">
                  No matching open request was found for this assignment. Showing assignment
                  details only.
                </p>
              ) : null}
            </dl>
          </div>
        ) : null}

        {!linkedRequest && !acknowledgement ? (
          <p className="text-surface-500">Nothing to show.</p>
        ) : null}
      </div>
    </Drawer>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-surface-500">{label}</dt>
      <dd className="text-right font-medium text-surface-800">{children}</dd>
    </div>
  );
}
