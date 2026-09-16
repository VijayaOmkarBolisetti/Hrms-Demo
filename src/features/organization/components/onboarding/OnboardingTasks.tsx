import { useEffect, useMemo, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  DataTable,
  Select,
  StatusChip,
  Tabs,
} from '@/components/ui';
import {
  getOnboardingStatusOrder,
  getOrgModuleUiCopy,
  onboardingStatusCopyKey,
  updateOnboardingTaskStatus,
  useOnboardingTasksQuery,
  useSession,
  useTaskTemplatesQuery,
  type OnboardingTaskEmployee,
  type OnboardingTaskStatus,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { OnboardingTaskDetailDrawer } from './OnboardingTaskDetailDrawer';

export function OnboardingTasks() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const cols = copy.onboardingTasks.tableColumns;
  const statusOrder = getOnboardingStatusOrder();
  const { data, isLoading } = useOnboardingTasksQuery(session);
  const { data: templatesData } = useTaskTemplatesQuery(session);

  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [joiningMonth, setJoiningMonth] = useState('');
  const [statusTab, setStatusTab] = useState<OnboardingTaskStatus>(statusOrder[0]!);
  const [rows, setRows] = useState<OnboardingTaskEmployee[]>([]);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [selected, setSelected] = useState<OnboardingTaskEmployee | null>(null);

  useEffect(() => {
    if (data) setRows(data.employees);
  }, [data]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (department && r.department !== department) return false;
      if (location && r.location !== location) return false;
      if (joiningMonth && !r.joiningDate.startsWith(joiningMonth)) return false;
      return r.status === statusTab;
    });
  }, [rows, department, location, joiningMonth, statusTab]);

  const stats = useMemo(() => {
    const counts: Record<OnboardingTaskStatus, number> = {
      'Not Initiated': 0,
      'In Progress': 0,
      Completed: 0,
      Skipped: 0,
    };
    for (const r of rows) counts[r.status as OnboardingTaskStatus] += 1;
    return statusOrder.map((id) => ({
      id,
      label: copy.onboardingTaskStatuses[onboardingStatusCopyKey(id)],
      value: counts[id],
    }));
  }, [rows, copy, statusOrder]);

  const setStatus = (row: OnboardingTaskEmployee, status: OnboardingTaskStatus) => {
    updateOnboardingTaskStatus(
      session.organization.id,
      row.id,
      status,
      data?.employees ?? [],
    );
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== row.id) return r;
        return {
          ...r,
          status,
          tasksDone:
            status === 'Completed'
              ? r.tasksTotal
              : status === 'Not Initiated'
                ? 0
                : r.tasksDone,
        };
      }),
    );
    setMenuId(null);
  };

  const renderActions = (r: OnboardingTaskEmployee) => {
    if (statusTab === 'Completed' || statusTab === 'Skipped') return null;

    const primaryAction =
      statusTab === 'Not Initiated'
        ? { label: copy.buttons.initiate, next: 'In Progress' as const }
        : { label: copy.buttons.complete, next: 'Completed' as const };

    return (
      <div className="relative">
        <button
          type="button"
          className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-surface-700"
          onClick={() => setMenuId((m) => (m === r.id ? null : r.id))}
          aria-label={copy.onboardingTasks.actionsAriaLabel}
        >
          <MoreVertical className="h-4 w-4" />
        </button>
        {menuId === r.id && (
          <div className="absolute right-0 z-20 mt-1 w-36 rounded-xl border border-surface-200 bg-white py-1 shadow-lg">
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-surface-700 hover:bg-surface-50"
              onClick={() => setStatus(r, primaryAction.next)}
            >
              {primaryAction.label}
            </button>
            <button
              type="button"
              className="block w-full px-3 py-2 text-left text-sm text-surface-700 hover:bg-surface-50"
              onClick={() => setStatus(r, 'Skipped')}
            >
              {copy.buttons.skip}
            </button>
          </div>
        )}
      </div>
    );
  };

  const columns: TableColumn<OnboardingTaskEmployee>[] = [
    {
      key: 'name',
      header: cols.employee,
      render: (r) => (
        <div>
          <p className="font-medium text-surface-800">{r.name}</p>
          <p className="text-xs text-surface-500">{r.employeeId}</p>
        </div>
      ),
    },
    { key: 'department', header: cols.department, render: (r) => r.department },
    { key: 'location', header: cols.location, render: (r) => r.location },
    {
      key: 'joiningDate',
      header: cols.joining,
      render: (r) => formatDate(r.joiningDate),
    },
    {
      key: 'progress',
      header: cols.tasks,
      render: (r) => (
        <button
          type="button"
          className="font-medium text-brand-700 hover:underline"
          onClick={() => setSelected(r)}
        >
          {r.tasksDone}/{r.tasksTotal}
        </button>
      ),
    },
    { key: 'owner', header: cols.owner, render: (r) => r.owner },
    {
      key: 'status',
      header: cols.status,
      render: (r) => <StatusChip status={r.status} />,
    },
    {
      key: 'actions',
      header: '',
      render: (r) => renderActions(r),
    },
  ];

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">{copy.onboardingTasks.loading}</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-base font-semibold text-surface-900">
          {copy.onboardingTasks.title}
        </h3>
        <p className="text-sm text-surface-500">{copy.onboardingTasks.description}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.id}>
            <CardContent className="flex items-center justify-between pt-5">
              <p className="text-sm text-surface-600">{s.label}</p>
              <p className="font-display text-2xl font-semibold text-surface-900">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 rounded-2xl border border-surface-200 bg-white p-4 sm:grid-cols-3">
        <Select
          label={copy.onboardingTasks.filterLabels.department}
          options={data.filterOptions.departments}
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
        />
        <Select
          label={copy.onboardingTasks.filterLabels.location}
          options={data.filterOptions.locations}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
        <Select
          label={copy.onboardingTasks.filterLabels.joiningMonth}
          options={data.filterOptions.joiningMonths}
          value={joiningMonth}
          onChange={(e) => setJoiningMonth(e.target.value)}
        />
        <div className="flex items-end gap-2 sm:col-span-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setDepartment('');
              setLocation('');
              setJoiningMonth('');
            }}
          >
            {copy.buttons.resetFilters}
          </Button>
        </div>
      </div>

      <Tabs
        variant="underline"
        activeId={statusTab}
        onChange={(id) => setStatusTab(id as OnboardingTaskStatus)}
        items={statusOrder.map((id) => ({
          id,
          label: copy.onboardingTaskStatuses[onboardingStatusCopyKey(id)],
          content: <DataTable columns={columns} data={filtered} />,
        }))}
      />

      <OnboardingTaskDetailDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        employee={selected}
        templates={templatesData?.items ?? []}
        onEmployeeUpdate={(employeeId, patch) => {
          setRows((prev) =>
            prev.map((r) => (r.id === employeeId ? { ...r, ...patch } : r)),
          );
          setSelected((prev) => (prev?.id === employeeId ? { ...prev, ...patch } : prev));
        }}
        onStatusChange={(row, status) => {
          setStatus(row, status);
          setSelected((prev) => (prev?.id === row.id ? { ...prev, status } : prev));
        }}
      />
    </div>
  );
}
