import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SearchIcon from '@mui/icons-material/Search';
import {
  Button,
  Card,
  CardContent,
  DataTable,
  Drawer,
  Input,
  Select,
  Tabs,
} from '@/components/ui';
import {
  createSalaryComponent,
  deleteSalaryComponent,
  formatSalaryComponentsCopy,
  getEligibleEmployeesForComponent,
  getSalaryAccountingMappings,
  getSalaryComponents,
  reorderSalaryComponents,
  salaryComponentsCopy,
  salaryComponentStatusOptions,
  salaryComponentTaxabilityOptions,
  salaryComponentTypeOptions,
  updateSalaryComponent,
  useSession,
  type SalaryComponent,
  type SalaryComponentKind,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { SalaryComponentFormModal } from './SalaryComponentModals';

const copy = salaryComponentsCopy;

function StatusDot({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={cn(
        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
        enabled ? 'bg-emerald-500' : 'bg-surface-300',
      )}
    />
  );
}

function ComponentsToolbar({
  kind,
  typeFilter,
  statusFilter,
  taxFilter,
  search,
  onTypeChange,
  onStatusChange,
  onTaxChange,
  onSearchChange,
  onAdd,
}: {
  kind: SalaryComponentKind;
  typeFilter: string;
  statusFilter: string;
  taxFilter: string;
  search: string;
  onTypeChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onTaxChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
}) {
  const section = kind === 'recurring' ? copy.recurring : copy.adhoc;
  const typeOptions = [
    { label: copy.filters.allTypes, value: 'all' },
    ...salaryComponentTypeOptions.filter((option) =>
      kind === 'recurring'
        ? option.value === 'Fixed' ||
          option.value === 'Allowance' ||
          option.value === 'Deduction'
        : option.value === 'Ad hoc Allowance' || option.value === 'Deduction',
    ),
  ];
  const statusOptions = [
    { label: copy.filters.allStatuses, value: 'all' },
    ...salaryComponentStatusOptions,
  ];
  const taxOptions = [
    { label: copy.filters.allTaxability, value: 'all' },
    ...salaryComponentTaxabilityOptions,
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="text-base font-semibold text-surface-900">{section.title}</h4>
          <p className="mt-1 text-sm text-surface-500">{section.subtitle}</p>
          <button type="button" className="mt-1 text-xs font-semibold text-brand-700 hover:underline">
            {section.whatAreLink}
          </button>
        </div>
        <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />} onClick={onAdd}>
          {section.addButton}
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-44">
          <Select
            label={copy.filters.componentType}
            value={typeFilter}
            onChange={(e) => onTypeChange(e.target.value)}
            options={typeOptions}
          />
        </div>
        {kind === 'recurring' && (
          <div className="w-full sm:w-44">
            <Select
              label={copy.filters.componentStatus}
              value={statusFilter}
              onChange={(e) => onStatusChange(e.target.value)}
              options={statusOptions}
            />
          </div>
        )}
        <div className="w-full sm:w-48">
          <Select
            label={copy.filters.taxability}
            value={taxFilter}
            onChange={(e) => onTaxChange(e.target.value)}
            options={taxOptions}
          />
        </div>
        <div className="relative min-w-[180px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-[34px] !text-[18px] text-surface-400" />
          <Input
            label={copy.filters.searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={copy.filters.searchPlaceholder}
            className="pl-9"
          />
        </div>
      </div>

      {kind === 'recurring' && (
        <div className="flex items-center gap-4 text-xs text-surface-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {copy.recurring.enableLegend}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-surface-300" />
            {copy.recurring.disableLegend}
          </span>
        </div>
      )}
    </div>
  );
}

function ComponentsList({
  kind,
}: {
  kind: SalaryComponentKind;
}) {
  const { session } = useSession();
  const [rows, setRows] = useState(() => getSalaryComponents(session, kind));
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [taxFilter, setTaxFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editing, setEditing] = useState<SalaryComponent | null>(null);
  const [eligibleComponent, setEligibleComponent] = useState<SalaryComponent | null>(null);

  useEffect(() => {
    setRows(getSalaryComponents(session, kind));
  }, [session, kind]);

  const eligibleEmployees = useMemo(
    () => (eligibleComponent ? getEligibleEmployeesForComponent(eligibleComponent) : []),
    [eligibleComponent],
  );

  const eligibleCopy = (
    copy as typeof copy & {
      eligibleEmployees: {
        drawerTitle: string;
        drawerSubtitle: string;
        employeeIdHeader: string;
        nameHeader: string;
        empty: string;
        close: string;
        countLabel: string;
        countSeparator: string;
      };
    }
  ).eligibleEmployees;

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (typeFilter !== 'all' && row.type !== typeFilter) return false;
      if (statusFilter === 'enabled' && !row.enabled) return false;
      if (statusFilter === 'disabled' && row.enabled) return false;
      if (taxFilter !== 'all' && row.taxability !== taxFilter) return false;
      if (search && !row.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [rows, typeFilter, statusFilter, taxFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setModalMode('add');
    setModalOpen(true);
  };

  const openEdit = (row: SalaryComponent) => {
    setEditing(row);
    setModalMode('edit');
    setModalOpen(true);
  };

  const columns: TableColumn<SalaryComponent>[] =
    kind === 'recurring'
      ? [
          {
            key: 'name',
            header: copy.columns.componentName,
            render: (row) => (
              <div className="flex items-start gap-2">
                <StatusDot enabled={row.enabled} />
                <div>
                  <p className="font-semibold text-surface-900">{row.name}</p>
                  {row.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-surface-500">{row.description}</p>
                  )}
                </div>
              </div>
            ),
          },
          { key: 'type', header: copy.columns.type, render: (row) => row.type },
          { key: 'taxability', header: copy.columns.taxability, render: (row) => row.taxability },
          {
            key: 'maxLimit',
            header: copy.columns.maxLimitYear,
            render: (row) =>
              row.maxLimitAuto || row.maxLimitYear == null
                ? copy.status.autoCalculated
                : row.maxLimitYear.toLocaleString('en-IN'),
          },
          {
            key: 'docs',
            header: copy.columns.requireDocs,
            render: (row) => (row.requireDocs ? copy.status.yes : copy.status.no),
          },
          {
            key: 'present',
            header: copy.columns.presentInStructure,
            render: (row) => {
              if (!row.presentInStructures) return copy.status.no;
              const count = row.eligibleEmployeeIds?.length || row.structureCount;
              return (
                <button
                  type="button"
                  className="text-left text-sm font-medium text-brand-700 hover:underline"
                  onClick={() => setEligibleComponent(row)}
                >
                  {eligibleCopy.countLabel}
                  {eligibleCopy.countSeparator}
                  {count}
                </button>
              );
            },
          },
          {
            key: 'actions',
            header: copy.columns.actions,
            render: (row) => (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-surface-500 hover:bg-brand-50 hover:text-brand-700"
                  onClick={() => openEdit(row)}
                >
                  <EditOutlinedIcon className="!text-[18px]" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-surface-500 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => {
                    const updated = deleteSalaryComponent(session, kind, row.id);
                    setRows(updated);
                  }}
                >
                  <DeleteOutlineIcon className="!text-[18px]" />
                </button>
              </div>
            ),
          },
        ]
      : [
          {
            key: 'name',
            header: copy.columns.componentName,
            render: (row) => <span className="font-semibold text-surface-900">{row.name}</span>,
          },
          {
            key: 'type',
            header: copy.columns.componentType,
            render: (row) => row.type,
          },
          { key: 'taxability', header: copy.columns.taxability, render: (row) => row.taxability },
          {
            key: 'actions',
            header: copy.columns.actions,
            render: (row) => (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-surface-500 hover:bg-brand-50 hover:text-brand-700"
                  onClick={() => openEdit(row)}
                >
                  <EditOutlinedIcon className="!text-[18px]" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-surface-500 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => {
                    const updated = deleteSalaryComponent(session, kind, row.id);
                    setRows(updated);
                  }}
                >
                  <DeleteOutlineIcon className="!text-[18px]" />
                </button>
              </div>
            ),
          },
        ];

  return (
    <div className="space-y-4">
      <ComponentsToolbar
        kind={kind}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        taxFilter={taxFilter}
        search={search}
        onTypeChange={setTypeFilter}
        onStatusChange={setStatusFilter}
        onTaxChange={setTaxFilter}
        onSearchChange={setSearch}
        onAdd={openAdd}
      />

      {kind === 'adhoc' && (
        <div className="flex justify-end text-sm font-medium text-surface-600">
          {formatSalaryComponentsCopy(copy.adhoc.totalLabel, { count: filtered.length })}
        </div>
      )}

      <Card className="border-surface-200/80 shadow-sm">
        <CardContent className="pt-4">
          <DataTable
            columns={columns}
            data={filtered}
            emptyTitle={kind === 'recurring' ? copy.recurring.emptyTitle : copy.adhoc.emptyTitle}
          />
        </CardContent>
      </Card>

      <SalaryComponentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        kind={kind}
        mode={modalMode}
        initial={editing}
        onSave={(value) => {
          if (modalMode === 'edit' && editing) {
            setRows(updateSalaryComponent(session, kind, editing.id, value));
            return;
          }
          const payload = { ...value } as Omit<SalaryComponent, 'id'> & { id?: string };
          delete payload.id;
          setRows(createSalaryComponent(session, kind, payload));
        }}
      />

      <Drawer
        open={Boolean(eligibleComponent)}
        onClose={() => setEligibleComponent(null)}
        title={eligibleCopy.drawerTitle}
        description={
          eligibleComponent
            ? formatSalaryComponentsCopy(eligibleCopy.drawerSubtitle, {
                component: eligibleComponent.name,
              })
            : undefined
        }
        width="max-w-md"
        footer={
          <Button variant="outline" onClick={() => setEligibleComponent(null)}>
            {eligibleCopy.close}
          </Button>
        }
      >
        {eligibleEmployees.length === 0 ? (
          <p className="py-10 text-center text-sm text-surface-500">{eligibleCopy.empty}</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface-200">
            <div className="grid grid-cols-2 gap-3 bg-surface-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-surface-400">
              <span>{eligibleCopy.employeeIdHeader}</span>
              <span>{eligibleCopy.nameHeader}</span>
            </div>
            <ul className="divide-y divide-surface-100">
              {eligibleEmployees.map((employee) => (
                <li key={employee.id} className="grid grid-cols-2 gap-3 px-4 py-3 text-sm">
                  <span className="font-medium tabular-nums text-surface-700">
                    {employee.employeeId}
                  </span>
                  <span className="font-semibold text-surface-900">{employee.name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Drawer>
    </div>
  );
}

function OrderOfComponentsPanel() {
  const { session } = useSession();
  const [rows, setRows] = useState(() => getSalaryComponents(session, 'recurring'));

  useEffect(() => {
    setRows(getSalaryComponents(session, 'recurring'));
  }, [session]);

  const move = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= rows.length) return;
    const next = [...rows];
    const [item] = next.splice(index, 1);
    next.splice(nextIndex, 0, item!);
    setRows(next);
    reorderSalaryComponents(
      session,
      'recurring',
      next.map((row) => row.id),
    );
  };

  return (
    <Card className="border-surface-200/80 shadow-sm">
      <CardContent className="space-y-4 pt-5">
        <div>
          <h4 className="text-base font-semibold text-surface-900">{copy.order.title}</h4>
          <p className="mt-1 text-sm text-surface-500">{copy.order.subtitle}</p>
        </div>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-surface-500">{copy.order.emptyTitle}</p>
        ) : (
          <ul className="divide-y divide-surface-100 rounded-xl border border-surface-200">
            {rows.map((row, index) => (
              <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2">
                  <StatusDot enabled={row.enabled} />
                  <span className="text-sm font-medium text-surface-800">{row.name}</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={index === 0} onClick={() => move(index, -1)}>
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={index === rows.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function AccountingCodePanel() {
  const { session } = useSession();
  const recurring = getSalaryComponents(session, 'recurring');
  const mappings = getSalaryAccountingMappings(session);
  const rows = mappings.map((mapping) => ({
    id: mapping.componentId,
    ...mapping,
    name: recurring.find((item) => item.id === mapping.componentId)?.name ?? mapping.componentId,
  }));

  const columns: TableColumn<(typeof rows)[number]>[] = [
    { key: 'name', header: copy.accounting.columns.component, render: (row) => row.name },
    { key: 'code', header: copy.accounting.columns.code, render: (row) => row.code },
  ];

  return (
    <Card className="border-surface-200/80 shadow-sm">
      <CardContent className="space-y-4 pt-5">
        <div>
          <h4 className="text-base font-semibold text-surface-900">{copy.accounting.title}</h4>
          <p className="mt-1 text-sm text-surface-500">{copy.accounting.subtitle}</p>
        </div>
        <DataTable columns={columns} data={rows} emptyTitle={copy.accounting.emptyTitle} />
      </CardContent>
    </Card>
  );
}

export function SalaryComponentsPanel() {
  const [subTab, setSubTab] = useState(copy.defaultSubTab);

  const panels: Record<string, React.ReactNode> = {
    recurring: <ComponentsList kind="recurring" />,
    adhoc: <ComponentsList kind="adhoc" />,
    order: <OrderOfComponentsPanel />,
    accounting: <AccountingCodePanel />,
  };

  return (
    <Tabs
      variant="pills"
      activeId={subTab}
      onChange={setSubTab}
      items={copy.subTabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
        content: panels[tab.id] ?? null,
      }))}
    />
  );
}
