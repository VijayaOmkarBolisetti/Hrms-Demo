import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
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
} from '@/components/ui';
import {
  createSalaryStructure,
  deleteSalaryStructure,
  duplicateSalaryStructure,
  formatSalaryStructuresCopy,
  formatStructureTimestamp,
  getAssignedEmployeesForStructure,
  getSalaryStructures,
  salaryStructuresCopy,
  updateSalaryStructure,
  useSession,
  type SalaryStructure,
  type SalaryStructureDraft,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { SalaryStructureFormModal } from './SalaryStructureModals';

const copy = salaryStructuresCopy;

function actorName(session: ReturnType<typeof useSession>['session']) {
  const first = session.user.firstName?.trim() || '';
  const last = session.user.lastName?.trim() || '';
  const name = `${first} ${last}`.trim();
  return name || session.user.email || 'Admin';
}

export function SalaryStructuresPanel() {
  const { session } = useSession();
  const [rows, setRows] = useState(() => getSalaryStructures(session));
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editing, setEditing] = useState<SalaryStructure | null>(null);
  const [assignedStructure, setAssignedStructure] = useState<SalaryStructure | null>(null);

  useEffect(() => {
    setRows(getSalaryStructures(session));
  }, [session]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.trim().toLowerCase();
    return rows.filter((row) => row.name.toLowerCase().includes(q));
  }, [rows, search]);

  const assignedEmployees = useMemo(
    () => (assignedStructure ? getAssignedEmployeesForStructure(assignedStructure) : []),
    [assignedStructure],
  );

  const openCreate = () => {
    setEditing(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const openEdit = (row: SalaryStructure) => {
    setEditing(row);
    setModalMode('edit');
    setModalOpen(true);
  };

  const saveDraft = (draft: SalaryStructureDraft) => {
    const actor = actorName(session);
    if (modalMode === 'edit' && editing) {
      setRows(updateSalaryStructure(session, editing.id, draft, actor));
      return;
    }
    setRows(createSalaryStructure(session, draft, actor));
  };

  const columns: TableColumn<SalaryStructure>[] = [
    {
      key: 'name',
      header: copy.columns.name,
      render: (row) => (
        <div>
          <p className="font-semibold text-surface-900">{row.name}</p>
          {row.description ? (
            <p className="mt-0.5 line-clamp-1 text-xs text-surface-500">{row.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'employees',
      header: copy.columns.employeesAssigned,
      render: (row) => (
        <button
          type="button"
          className="font-semibold text-brand-700 hover:underline"
          onClick={() => setAssignedStructure(row)}
        >
          {row.assignedEmployeeIds.length}
        </button>
      ),
    },
    {
      key: 'created',
      header: copy.columns.created,
      render: (row) => (
        <span className="text-sm text-surface-700">
          {row.createdBy}, {formatStructureTimestamp(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'modified',
      header: copy.columns.lastModified,
      render: (row) => (
        <span className="text-sm text-surface-700">
          {row.modifiedBy}, {formatStructureTimestamp(row.modifiedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: copy.columns.actions,
      render: (row) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={copy.actions.edit}
            className="rounded-lg p-1.5 text-surface-500 hover:bg-brand-50 hover:text-brand-700"
            onClick={() => openEdit(row)}
          >
            <EditOutlinedIcon className="!text-[18px]" />
          </button>
          <button
            type="button"
            title={copy.actions.duplicate}
            className="rounded-lg p-1.5 text-surface-500 hover:bg-brand-50 hover:text-brand-700"
            onClick={() => setRows(duplicateSalaryStructure(session, row.id, actorName(session)))}
          >
            <ContentCopyOutlinedIcon className="!text-[18px]" />
          </button>
          <button
            type="button"
            title={copy.actions.delete}
            className="rounded-lg p-1.5 text-surface-500 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => setRows(deleteSalaryStructure(session, row.id))}
          >
            <DeleteOutlineIcon className="!text-[18px]" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="text-base font-semibold text-surface-900">{copy.pageTitle}</h4>
          <div className="mt-3 w-full sm:w-56">
            <Select
              label={copy.structureTypeLabel}
              value="basic"
              options={[{ label: copy.basicStructureLabel, value: 'basic' }]}
              onChange={() => undefined}
            />
          </div>
        </div>
        <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />} onClick={openCreate}>
          {copy.createButton}
        </Button>
      </div>

      <div className="flex justify-end">
        <div className="relative w-full max-w-xs">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 !-translate-y-1/2 !text-[18px] text-surface-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="pl-9"
          />
        </div>
      </div>

      <Card className="border-surface-200/80 shadow-sm">
        <CardContent className="pt-4">
          <DataTable columns={columns} data={filtered} emptyTitle={copy.emptyTitle} />
        </CardContent>
      </Card>

      <SalaryStructureFormModal
        open={modalOpen}
        mode={modalMode}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={saveDraft}
      />

      <Drawer
        open={Boolean(assignedStructure)}
        onClose={() => setAssignedStructure(null)}
        title={copy.employeesDrawer.title}
        description={
          assignedStructure
            ? formatSalaryStructuresCopy(copy.employeesDrawer.subtitle, {
                name: assignedStructure.name,
              })
            : undefined
        }
      >
        {assignedEmployees.length === 0 ? (
          <p className="text-sm text-surface-500">{copy.employeesDrawer.empty}</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-50 text-xs uppercase tracking-wide text-surface-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">{copy.employeesDrawer.employeeIdHeader}</th>
                  <th className="px-3 py-2 font-semibold">{copy.employeesDrawer.nameHeader}</th>
                </tr>
              </thead>
              <tbody>
                {assignedEmployees.map((employee) => (
                  <tr key={employee.id} className="border-t border-surface-100">
                    <td className="px-3 py-2 font-medium text-surface-800">{employee.employeeId}</td>
                    <td className="px-3 py-2 text-surface-700">{employee.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <Button variant="secondary" onClick={() => setAssignedStructure(null)}>
            {copy.employeesDrawer.close}
          </Button>
        </div>
      </Drawer>
    </div>
  );
}
