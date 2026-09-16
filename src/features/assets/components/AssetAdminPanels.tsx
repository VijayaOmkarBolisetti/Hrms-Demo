import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  Button,
  Card,
  CardContent,
  DataTable,
  Drawer,
  Input,
  Modal,
  SearchBox,
  Select,
  StatusChip,
} from '@/components/ui';
import {
  addAssetCategory,
  addAssetType,
  countAssetsForType,
  deleteAssetCategory,
  deleteAssetType,
  getAssetCategories,
  getAssetReportRows,
  getAssetSettings,
  getAssetTypes,
  updateAssetCategory,
  updateAssetType,
} from '@/shared/data';
import type { Asset, AssetCategory, AssetTypeDef } from '@/shared/types';
import type { TableColumn } from '@/shared/types';
import { cn, formatDate } from '@/shared/utils/cn';
import { AssetTypeIcon, AssetsFilterBar, SectionTitle } from './AssetShared';

export function AssetListPanel({
  assets,
  onSelect,
  onAdd,
}: {
  assets: Asset[];
  onSelect: (asset: Asset) => void;
  onAdd?: () => void;
}) {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');

  const categories = useMemo(
    () =>
      [...new Set(assets.map((a) => a.category))].sort().map((c) => ({ label: c, value: c })),
    [assets],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return assets.filter((a) => {
      if (status && a.status !== status) return false;
      if (category && a.category !== category) return false;
      if (!query) return true;
      return (
        a.name.toLowerCase().includes(query) ||
        a.assetCode.toLowerCase().includes(query) ||
        a.serialNumber.toLowerCase().includes(query) ||
        (a.assignedTo || '').toLowerCase().includes(query)
      );
    });
  }, [assets, status, category, q]);

  const columns: TableColumn<Asset>[] = [
    {
      key: 'assetCode',
      header: 'Asset ID',
      render: (r) => <span className="font-mono text-xs text-surface-700">{r.assetCode}</span>,
    },
    {
      key: 'name',
      header: 'Asset',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50">
            <AssetTypeIcon type={r.typeName || r.category} />
          </div>
          <div>
            <p className="font-medium text-surface-900">{r.name}</p>
            <p className="text-xs text-surface-500">{r.typeName || r.category}</p>
          </div>
        </div>
      ),
    },
    { key: 'serialNumber', header: 'Serial', render: (r) => r.serialNumber },
    { key: 'assignedTo', header: 'Assigned to', render: (r) => r.assignedTo || '—' },
    { key: 'condition', header: 'Condition', render: (r) => r.condition },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusChip status={r.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Asset list"
        description="Full inventory of company assets across categories and statuses."
        actions={
          <Button
            size="sm"
            leftIcon={<AddIcon className="!text-[16px]" />}
            onClick={onAdd}
          >
            Add asset
          </Button>
        }
      />

      <AssetsFilterBar
        left={
          <>
            <div className="w-40">
              <Select
                label="Status"
                options={[
                  { label: 'All statuses', value: '' },
                  { label: 'Assigned', value: 'Assigned' },
                  { label: 'Available', value: 'Available' },
                  { label: 'Under Repair', value: 'Under Repair' },
                  { label: 'Not Available', value: 'Not Available' },
                  { label: 'Retired', value: 'Retired' },
                ]}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                label="Category"
                options={[{ label: 'All categories', value: '' }, ...categories]}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
            <div className="min-w-[220px] flex-1">
              <SearchBox value={q} onChange={setQ} placeholder="Search assets…" />
            </div>
          </>
        }
        right={<span className="text-sm font-medium text-surface-600">{filtered.length} assets</span>}
      />

      <DataTable columns={columns} data={filtered} onRowClick={onSelect} />
    </div>
  );
}

export function AssetCategoriesPanel({
  organizationId,
  assets,
  onSelectAsset,
}: {
  organizationId: string;
  assets: Asset[];
  onSelectAsset?: (asset: Asset) => void;
}) {
  const [tick, setTick] = useState(0);
  const categories = useMemo(() => {
    void tick;
    return getAssetCategories(organizationId);
  }, [organizationId, tick]);

  const [selectedId, setSelectedId] = useState('');
  const [catQuery, setCatQuery] = useState('');
  const [typeQuery, setTypeQuery] = useState('');

  const [catModal, setCatModal] = useState<'add' | 'edit' | null>(null);
  const [typeModal, setTypeModal] = useState<'add' | 'edit' | null>(null);
  const [editingCat, setEditingCat] = useState<AssetCategory | null>(null);
  const [editingType, setEditingType] = useState<AssetTypeDef | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const [typeDrawerId, setTypeDrawerId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedId && categories[0]) setSelectedId(categories[0].id);
    else if (selectedId && !categories.some((c) => c.id === selectedId)) {
      setSelectedId(categories[0]?.id ?? '');
    }
  }, [categories, selectedId]);

  const filteredCats = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, catQuery]);

  const selected = categories.find((c) => c.id === selectedId) ?? filteredCats[0];

  const types = useMemo(() => {
    void tick;
    if (!selected) return [];
    const list = getAssetTypes(organizationId, selected.id);
    const q = typeQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((t) => t.name.toLowerCase().includes(q));
  }, [organizationId, selected, typeQuery, tick]);

  const drawerType = types.find((t) => t.id === typeDrawerId) ?? getAssetTypes(organizationId).find((t) => t.id === typeDrawerId);
  const drawerAssets = useMemo(
    () => (typeDrawerId ? assets.filter((a) => a.typeId === typeDrawerId) : []),
    [assets, typeDrawerId],
  );

  const refresh = () => setTick((n) => n + 1);

  const openAddCategory = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setFormError('');
    setCatModal('add');
  };

  const openEditCategory = (cat: AssetCategory) => {
    setEditingCat(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setFormError('');
    setCatModal('edit');
  };

  const saveCategory = () => {
    if (!name.trim()) {
      setFormError('Enter category name');
      return;
    }
    if (catModal === 'add') {
      const created = addAssetCategory({
        organizationId,
        name,
        description,
      });
      setSelectedId(created.id);
    } else if (editingCat) {
      updateAssetCategory(editingCat.id, { name, description });
    }
    setCatModal(null);
    refresh();
  };

  const openAddType = () => {
    if (!selected) return;
    setEditingType(null);
    setName('');
    setDescription('');
    setFormError('');
    setTypeModal('add');
  };

  const openEditType = (t: AssetTypeDef) => {
    setEditingType(t);
    setName(t.name);
    setDescription(t.description || '');
    setFormError('');
    setTypeModal('edit');
  };

  const saveType = () => {
    if (!name.trim()) {
      setFormError('Enter type name');
      return;
    }
    if (typeModal === 'add') {
      if (!selected) return;
      addAssetType({
        organizationId,
        categoryId: selected.id,
        name,
        description,
      });
    } else if (editingType) {
      updateAssetType(editingType.id, { name, description });
    }
    setTypeModal(null);
    refresh();
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Asset categories & asset types"
        description="You can define and manage asset categories here. Under asset categories, you can define asset types."
        actions={
          <Button
            size="sm"
            leftIcon={<AddIcon className="!text-[16px]" />}
            onClick={openAddCategory}
          >
            Add Asset Category
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white">
          <div className="border-b border-surface-100 p-3">
            <SearchBox value={catQuery} onChange={setCatQuery} placeholder="Search categories…" />
          </div>
          <ul className="max-h-[420px] divide-y divide-surface-100 overflow-y-auto">
            {filteredCats.map((cat) => {
              const typeCount = getAssetTypes(organizationId, cat.id).length;
              return (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(cat.id)}
                    className={cn(
                      'flex w-full flex-col items-start px-4 py-3 text-left transition',
                      selected?.id === cat.id ? 'bg-brand-50' : 'hover:bg-surface-50',
                    )}
                  >
                    <span className="font-semibold text-surface-900">{cat.name}</span>
                    <span className="text-xs text-surface-500">
                      {typeCount} type{typeCount === 1 ? '' : 's'}
                    </span>
                  </button>
                </li>
              );
            })}
            {filteredCats.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-surface-500">No categories</li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl border border-surface-200 bg-white">
          {selected ? (
            <div className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-display text-base font-semibold text-surface-900">
                    {selected.name}
                  </h4>
                  {selected.description ? (
                    <p className="text-sm text-surface-500">{selected.description}</p>
                  ) : null}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEditCategory(selected)}
                    className="rounded-md p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
                    aria-label="Edit category"
                  >
                    <EditOutlinedIcon className="!text-[18px]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete category “${selected.name}”?`)) return;
                      deleteAssetCategory(selected.id);
                      refresh();
                    }}
                    className="rounded-md p-1.5 text-surface-400 transition hover:bg-danger-50 hover:text-danger-600"
                    aria-label="Delete category"
                  >
                    <DeleteOutlineIcon className="!text-[18px]" />
                  </button>
                </div>
              </div>

              <div className="border-b border-surface-200 pb-px">
                <span className="inline-flex border-b-2 border-brand-500 px-1 pb-2 text-sm font-semibold text-brand-700">
                  Asset Types
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<AddIcon className="!text-[16px]" />}
                  onClick={openAddType}
                >
                  Add Asset Type
                </Button>
                <div className="w-56">
                  <SearchBox value={typeQuery} onChange={setTypeQuery} placeholder="Search types…" />
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-surface-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
                    <tr>
                      <th className="px-4 py-3">Name of asset type</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Assets count</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-100">
                    {types.map((t) => {
                      const count = countAssetsForType(organizationId, t.id);
                      return (
                        <tr key={t.id} className="transition hover:bg-surface-50/60">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-surface-50">
                                <AssetTypeIcon type={t.name} />
                              </div>
                              <span className="font-medium text-surface-900">{t.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-surface-500">{t.description || '—'}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => setTypeDrawerId(t.id)}
                              className="font-semibold text-brand-700 hover:underline"
                              title="View assets of this type"
                            >
                              {count}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditType(t)}
                                className="rounded-md p-1.5 text-surface-400 transition hover:bg-surface-100 hover:text-surface-700"
                                aria-label="Edit"
                              >
                                <EditOutlinedIcon className="!text-[18px]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!window.confirm(`Delete type “${t.name}”?`)) return;
                                  deleteAssetType(t.id);
                                  refresh();
                                }}
                                className="rounded-md p-1.5 text-surface-400 transition hover:bg-danger-50 hover:text-danger-600"
                                aria-label="Delete"
                              >
                                <DeleteOutlineIcon className="!text-[18px]" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {types.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-surface-500">
                          No asset types in this category
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-10 text-center text-sm text-surface-500">Select a category</div>
          )}
        </div>
      </div>

      <Modal
        open={catModal !== null}
        onClose={() => setCatModal(null)}
        title={catModal === 'add' ? 'Add asset category' : 'Edit asset category'}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCatModal(null)}>
              Cancel
            </Button>
            <Button onClick={saveCategory}>Save</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Category name"
            placeholder="e.g. Electronics"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Description"
            placeholder="Optional"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {formError ? <p className="text-sm text-danger-600">{formError}</p> : null}
        </div>
      </Modal>

      <Modal
        open={typeModal !== null}
        onClose={() => setTypeModal(null)}
        title={typeModal === 'add' ? 'Add asset type' : 'Edit asset type'}
        description={selected ? `Under ${selected.name}` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTypeModal(null)}>
              Cancel
            </Button>
            <Button onClick={saveType}>Save</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Type name"
            placeholder="e.g. Laptop, Mouse, TV, OTG"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Description"
            placeholder="Optional"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {formError ? <p className="text-sm text-danger-600">{formError}</p> : null}
        </div>
      </Modal>

      <Drawer
        open={!!typeDrawerId}
        onClose={() => setTypeDrawerId(null)}
        title={drawerType?.name || 'Assets'}
        description={`${drawerAssets.length} items · ${selected?.name || ''}`}
        width="max-w-md"
      >
        <ul className="space-y-2">
          {drawerAssets.map((asset) => (
            <li key={asset.id}>
              <button
                type="button"
                onClick={() => onSelectAsset?.(asset)}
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
          {drawerAssets.length === 0 && (
            <p className="py-8 text-center text-sm text-surface-500">No assets of this type</p>
          )}
        </ul>
      </Drawer>
    </div>
  );
}

export function AssetReportsPanel({ assets }: { assets: Asset[] }) {
  const rows = useMemo(() => getAssetReportRows(assets), [assets]);

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Asset reports"
        description="Category-wise inventory snapshot for audits and planning."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-surface-500">Total assets</p>
          <p className="mt-1 font-display text-2xl font-semibold">{assets.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-surface-500">Assigned</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {assets.filter((a) => a.status === 'Assigned').length}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-surface-500">Available</p>
          <p className="mt-1 font-display text-2xl font-semibold">
            {assets.filter((a) => a.status === 'Available').length}
          </p>
        </Card>
      </div>

      <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Assigned</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Utilisation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {rows.map((r) => {
              const util = r.total ? Math.round((r.assigned / r.total) * 100) : 0;
              return (
                <tr key={r.category}>
                  <td className="px-4 py-3 font-medium text-surface-900">{r.category}</td>
                  <td className="px-4 py-3">{r.total}</td>
                  <td className="px-4 py-3">{r.assigned}</td>
                  <td className="px-4 py-3">{r.available}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-100">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${util}%` }}
                        />
                      </div>
                      <span className="text-xs text-surface-500">{util}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AssetSettingsPanel() {
  const settings = getAssetSettings();
  const [requireAck, setRequireAck] = useState(settings.requireAcknowledgement);
  const [allowRequests, setAllowRequests] = useState(settings.allowEmployeeRequests);
  const [remindDays, setRemindDays] = useState(String(settings.autoRemindDays));
  const [warranty, setWarranty] = useState(String(settings.defaultWarrantyYears));
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Asset settings"
        description="Configure acknowledgement, requests, and default warranty policies."
      />

      <Card>
        <CardContent className="space-y-5 pt-5">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1"
              checked={requireAck}
              onChange={(e) => setRequireAck(e.target.checked)}
            />
            <span>
              <span className="block font-medium text-surface-900">Require acknowledgement</span>
              <span className="text-sm text-surface-500">
                Employees must acknowledge newly assigned assets.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1"
              checked={allowRequests}
              onChange={(e) => setAllowRequests(e.target.checked)}
            />
            <span>
              <span className="block font-medium text-surface-900">Allow employee requests</span>
              <span className="text-sm text-surface-500">
                Employees can raise asset requests from My Assets.
              </span>
            </span>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Auto-remind after (days)"
              type="number"
              value={remindDays}
              onChange={(e) => setRemindDays(e.target.value)}
            />
            <Input
              label="Default warranty (years)"
              type="number"
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-3">
            <Button
              onClick={() => {
                setSaved(true);
                window.setTimeout(() => setSaved(false), 2000);
              }}
            >
              Save settings
            </Button>
            {saved ? (
              <span className="text-sm font-medium text-success-600">Saved (demo)</span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Compact employee “my assets” table */
export function MyAssetsPanel({
  assets,
  onSelect,
}: {
  assets: Asset[];
  onSelect: (asset: Asset) => void;
}) {
  const columns: TableColumn<Asset>[] = [
    {
      key: 'name',
      header: 'Asset',
      render: (r) => (
        <div>
          <p className="font-medium text-surface-900">{r.name}</p>
          <p className="text-xs text-surface-500">{r.assetCode}</p>
        </div>
      ),
    },
    { key: 'serialNumber', header: 'Serial', render: (r) => r.serialNumber },
    {
      key: 'assignedOn',
      header: 'Assigned on',
      render: (r) => (r.assignedOn ? formatDate(r.assignedOn) : '—'),
    },
    { key: 'condition', header: 'Condition', render: (r) => r.condition },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusChip status={r.status} />,
    },
  ];

  return (
    <div className="space-y-4">
      <SectionTitle
        title="My assets"
        description="Devices and equipment currently assigned to you."
      />
      <DataTable columns={columns} data={assets} onRowClick={onSelect} />
    </div>
  );
}
