import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StarIcon from '@mui/icons-material/Star';
import { Button, Card, CardContent, Checkbox, DataTable, Input, Modal, Select } from '@/components/ui';
import {
  createPayGroup,
  formatPayGroupsCopy,
  getBranchById,
  getEmployeePayGroupMap,
  payGroupDefaults,
  payGroupsCopy,
  readPayGroups,
  updatePayGroup,
  useSession,
  type PayGroup,
} from '@/shared/data';
import { getVisibleBranches, getVisibleEmployees } from '@/shared/data/session';
import { useQueryParam } from '@/shared/hooks/useRoutedTab';
import type { TableColumn } from '@/shared/types';
import { cn, fullName } from '@/shared/utils/cn';
import { PayGroupConfigureView } from './PayGroupConfigureView';

const copy = payGroupsCopy.list;
const addCopy = payGroupsCopy.addModal;
const common = payGroupsCopy.common;

function AddPayGroupModal({
  open,
  onClose,
  onSave,
  groups,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    legalEntity: string;
    country: string;
    payCycle: string;
    employeeIds: string[];
  }) => void;
  groups: PayGroup[];
}) {
  const { session } = useSession();
  const employees = useMemo(() => getVisibleEmployees(session), [session]);
  const branches = useMemo(() => getVisibleBranches(session), [session]);
  const assignmentMap = useMemo(() => getEmployeePayGroupMap(groups), [groups]);

  const [name, setName] = useState('');
  const [legalEntity, setLegalEntity] = useState(session.organization.legalName);
  const [country, setCountry] = useState(payGroupDefaults.group.defaultCountry);
  const [payCycle, setPayCycle] = useState(payGroupDefaults.group.payCycle);
  const [branchFilter, setBranchFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const reset = () => {
    setName('');
    setLegalEntity(session.organization.legalName);
    setCountry(payGroupDefaults.group.defaultCountry);
    setPayCycle(payGroupDefaults.group.payCycle);
    setBranchFilter('all');
    setSelectedIds([]);
  };

  const branchOptions = [
    { label: addCopy.allBranchesLabel, value: 'all' },
    ...branches.map((branch) => ({ label: branch.name, value: branch.id })),
  ];

  const visibleEmployees = employees.filter(
    (employee) => branchFilter === 'all' || employee.branchId === branchFilter,
  );

  const toggleEmployee = (employeeId: string) => {
    if (assignmentMap.has(employeeId)) return;
    setSelectedIds((prev) =>
      prev.includes(employeeId) ? prev.filter((id) => id !== employeeId) : [...prev, employeeId],
    );
  };

  const selectAllVisible = () => {
    const selectable = visibleEmployees
      .filter((employee) => !assignmentMap.has(employee.id))
      .map((employee) => employee.id);
    setSelectedIds((prev) => [...new Set([...prev, ...selectable])]);
  };

  const handleSave = () => {
    if (!name.trim() || selectedIds.length === 0) return;
    onSave({
      name: name.trim(),
      legalEntity,
      country,
      payCycle,
      employeeIds: selectedIds,
    });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={addCopy.title}
      description={addCopy.description}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {common.cancel}
          </Button>
          <Button onClick={handleSave} disabled={!name.trim() || selectedIds.length === 0}>
            {addCopy.createButton}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label={addCopy.nameLabel} value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label={addCopy.legalEntityLabel}
            value={legalEntity}
            onChange={(e) => setLegalEntity(e.target.value)}
          />
          <Select
            label={addCopy.countryLabel}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            options={addCopy.countryOptions}
          />
          <Select
            label={addCopy.payCycleLabel}
            value={payCycle}
            onChange={(e) => setPayCycle(e.target.value)}
            options={addCopy.payCycleOptions}
          />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:w-56">
            <Select
              label={addCopy.branchFilterLabel}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              options={branchOptions}
            />
          </div>
          <Button size="sm" variant="outline" onClick={selectAllVisible}>
            {addCopy.selectAllAvailable}
          </Button>
        </div>

        <div className="max-h-72 overflow-y-auto rounded-xl border border-surface-200">
          {visibleEmployees.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-surface-500">{addCopy.noEmployees}</p>
          ) : (
            <ul className="divide-y divide-surface-100">
              {visibleEmployees.map((employee) => {
                const assignedGroupId = assignmentMap.get(employee.id);
                const assignedGroup = groups.find((group) => group.id === assignedGroupId);
                const disabled = Boolean(assignedGroupId);
                const checked = selectedIds.includes(employee.id);
                const branch = getBranchById(employee.branchId);

                return (
                  <li key={employee.id}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-start gap-3 px-4 py-3',
                        disabled && 'cursor-not-allowed bg-surface-50/80 opacity-70',
                      )}
                    >
                      <Checkbox
                        className="mt-1"
                        checked={checked}
                        disabled={disabled}
                        onCheckedChange={() => toggleEmployee(employee.id)}
                        aria-label={fullName(employee.firstName, employee.lastName)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-surface-900">
                          {fullName(employee.firstName, employee.lastName)}
                        </span>
                        <span className="mt-0.5 block text-xs text-surface-500">
                          {employee.employeeId} · {branch?.name ?? '—'}
                        </span>
                        {disabled && assignedGroup && (
                          <span className="mt-1 block text-xs font-medium text-amber-700">
                            {formatPayGroupsCopy(addCopy.alreadyInGroup, {
                              groupName: assignedGroup.name,
                            })}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="text-xs text-surface-500">
          {formatPayGroupsCopy(addCopy.selectedCount, {
            count: selectedIds.length,
            plural: selectedIds.length === 1 ? '' : 's',
          })}
        </p>
      </div>
    </Modal>
  );
}

export function PayGroupsPanel() {
  const { session } = useSession();
  const [groups, setGroups] = useState<PayGroup[]>(() => readPayGroups(session));
  const [configureGroupId, setConfigureGroupId] = useQueryParam('group');
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    setGroups(readPayGroups(session));
  }, [session]);

  const configureGroup = groups.find((group) => group.id === configureGroupId) ?? null;

  const columns: TableColumn<PayGroup>[] = [
    {
      key: 'name',
      header: copy.columns.name,
      render: (row) => (
        <div>
          <div className="flex items-center gap-1.5">
            {row.isDefault && <StarIcon className="!text-[16px] text-amber-500" />}
            <span className="font-semibold text-brand-700">{row.name}</span>
          </div>
          <p className="mt-0.5 text-xs text-surface-500">{row.legalEntity}</p>
        </div>
      ),
    },
    { key: 'country', header: copy.columns.country, render: (row) => row.country },
    {
      key: 'employees',
      header: copy.columns.employees,
      render: (row) => (
        <button type="button" className="font-semibold text-brand-700 hover:underline">
          {row.employeeIds.length}
        </button>
      ),
    },
    { key: 'payCycle', header: copy.columns.payCycle, render: (row) => row.payCycle },
    {
      key: 'lastRun',
      header: copy.columns.lastPayrollRun,
      render: (row) => <span className="text-sm text-surface-600">{row.lastPayrollRunLabel}</span>,
    },
    {
      key: 'actions',
      header: copy.columns.actions,
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={copy.configureTitle}
            onClick={() => setConfigureGroupId(row.id)}
            className="rounded-lg p-1.5 text-surface-500 transition hover:bg-brand-50 hover:text-brand-700"
          >
            <SettingsOutlinedIcon className="!text-[18px]" />
          </button>
          <button
            type="button"
            className="rounded-lg p-1.5 text-surface-400 transition hover:bg-surface-100"
          >
            <MoreVertIcon className="!text-[18px]" />
          </button>
        </div>
      ),
    },
  ];

  if (configureGroup) {
    return (
      <PayGroupConfigureView
        group={configureGroup}
        onBack={() => setConfigureGroupId(null)}
        onSaveConfig={(config) => {
          const updated = updatePayGroup(session, configureGroup.id, { config });
          setGroups(updated);
        }}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-surface-900">{copy.title}</h3>
          <p className="mt-1 text-sm text-surface-500">{copy.subtitle}</p>
        </div>
        <Button
          size="sm"
          leftIcon={<AddIcon className="!text-[16px]" />}
          onClick={() => setAddOpen(true)}
        >
          {copy.addButton}
        </Button>
      </div>

      <Card className="border-surface-200/80 shadow-sm">
        <CardContent className="pt-4">
          <DataTable columns={columns} data={groups} emptyTitle={copy.emptyTitle} />
        </CardContent>
      </Card>

      <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-4 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-surface-900">{copy.upgradeTitle}</p>
          <p className="mt-1 text-xs text-surface-600">{copy.upgradeSubtitle}</p>
        </div>
        <Button size="sm" variant="outline" className="mt-3 shrink-0 sm:mt-0">
          {copy.upgradeButton}
        </Button>
      </div>

      <AddPayGroupModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        groups={groups}
        onSave={(payload) => {
          const updated = createPayGroup(session, payload);
          setGroups(updated);
        }}
      />
    </div>
  );
}
