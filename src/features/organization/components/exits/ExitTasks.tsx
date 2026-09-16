import { useEffect, useMemo, useState } from 'react';
import { Eye, MoreVertical } from 'lucide-react';
import {
  Avatar,
  DataTable,
  Drawer,
  StatusChip,
  Tabs,
} from '@/components/ui';
import {
  getOrgModuleUiCopy,
  useExitsQuery,
  useSession,
  type ExitEmployee,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { ExitTaskTemplatePanel } from './ExitTaskTemplatePanel';

type ExitTab = 'noticePeriod' | 'exitProcess' | 'exitCompleted' | 'exitSkipped' | 'taskTemplate';

export function ExitTasks() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const { data, isLoading } = useExitsQuery(session);
  const [tab, setTab] = useState<ExitTab>('noticePeriod');
  const [selected, setSelected] = useState<ExitEmployee | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  useEffect(() => {
    setSelected(null);
    setMenuId(null);
  }, [tab]);

  const employeeColumns: TableColumn<ExitEmployee>[] = useMemo(
    () => [
      {
        key: 'name',
        header: 'Name & Job Title',
        render: (r) => (
          <div className="flex items-center gap-3">
            <Avatar name={r.name} size="sm" />
            <div>
              <p className="font-medium text-surface-800">{r.name}</p>
              <p className="text-xs text-surface-500">{r.designation || '—'}</p>
              <p className="text-[11px] text-surface-400">{r.employeeId}</p>
            </div>
          </div>
        ),
      },
      { key: 'designation', header: 'Designation', render: (r) => r.designation || '—' },
      {
        key: 'noticeStart',
        header: 'Resignation Date',
        render: (r) => formatDate(r.noticeStart),
      },
      {
        key: 'lastWorkingDay',
        header: 'Last Working Date',
        render: (r) => formatDate(r.lastWorkingDay),
      },
      {
        key: 'status',
        header: 'Status',
        render: (r) => <StatusChip status={r.status} />,
      },
      {
        key: 'actions',
        header: 'Actions',
        render: (r) => (
          <div className="relative">
            <button
              type="button"
              className="rounded-lg p-1.5 text-surface-500 hover:bg-surface-100"
              onClick={() => setMenuId((id) => (id === r.id ? null : r.id))}
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {menuId === r.id && (
              <div className="absolute right-0 z-20 mt-1 w-40 rounded-lg border border-surface-200 bg-white py-1 shadow-lg">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-surface-700 hover:bg-surface-50"
                  onClick={() => {
                    setSelected(r);
                    setMenuId(null);
                  }}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {copy.buttons.viewDetails}
                </button>
                <button
                  type="button"
                  className="flex w-full px-3 py-2 text-left text-sm text-surface-700 hover:bg-surface-50"
                  onClick={() => setMenuId(null)}
                >
                  Exit Skip
                </button>
              </div>
            )}
          </div>
        ),
      },
    ],
    [copy.buttons.viewDetails, menuId],
  );

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">Loading exits…</p>;
  }

  const listForTab = (id: ExitTab): ExitEmployee[] => {
    if (id === 'noticePeriod') return data.noticePeriod;
    if (id === 'exitProcess') return data.exitProcess;
    if (id === 'exitCompleted') return data.exitCompleted;
    if (id === 'exitSkipped') return data.exitSkipped;
    return [];
  };

  const countLabel = (label: string, n: number) => `${label} (${n})`;

  return (
    <div className="space-y-5">
      <Tabs
        variant="underline"
        activeId={tab}
        onChange={(id) => setTab(id as ExitTab)}
        items={[
          {
            id: 'noticePeriod',
            label: countLabel(copy.exitSubTabs.noticePeriod, data.noticePeriod.length),
            content: (
              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-surface-900">
                    Notice Period Management
                  </h3>
                  <p className="text-sm text-surface-500">
                    Manage employees who are in their notice period and track their exit timeline.
                  </p>
                </div>
                <DataTable columns={employeeColumns} data={listForTab('noticePeriod')} />
              </div>
            ),
          },
          {
            id: 'exitProcess',
            label: countLabel(copy.exitSubTabs.exitProcess, data.exitProcess.length),
            content: <DataTable columns={employeeColumns} data={listForTab('exitProcess')} />,
          },
          {
            id: 'exitCompleted',
            label: countLabel(copy.exitSubTabs.exitCompleted, data.exitCompleted.length),
            content: <DataTable columns={employeeColumns} data={listForTab('exitCompleted')} />,
          },
          {
            id: 'exitSkipped',
            label: countLabel(copy.exitSubTabs.exitSkipped, data.exitSkipped.length),
            content: <DataTable columns={employeeColumns} data={listForTab('exitSkipped')} />,
          },
          {
            id: 'taskTemplate',
            label: copy.exitSubTabs.taskTemplate,
            content: <ExitTaskTemplatePanel />,
          },
        ]}
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? selected.name : copy.exits.drawerTitle}
        description={selected ? `${selected.employeeId} · ${selected.designation}` : undefined}
      >
        {selected && (
          <div className="space-y-5">
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                [copy.exits.detailFields.department, selected.department],
                [copy.exits.detailFields.manager, selected.manager],
                [copy.exits.detailFields.reason, selected.reason],
                [copy.exits.detailFields.noticeStart, formatDate(selected.noticeStart)],
                [copy.exits.detailFields.lastWorkingDay, formatDate(selected.lastWorkingDay)],
                [copy.exits.detailFields.status, selected.status],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-surface-50 px-3 py-2.5">
                  <dt className="text-xs text-surface-500">{label}</dt>
                  <dd className="mt-0.5 text-sm font-medium text-surface-800">{value}</dd>
                </div>
              ))}
            </dl>

            <div>
              <h4 className="mb-3 text-sm font-semibold text-surface-800">
                {copy.exits.checklistTitle}
              </h4>
              <ul className="space-y-2">
                {selected.checklist.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-surface-100 px-3 py-2 text-sm"
                  >
                    <span className="text-surface-700">{item.label}</span>
                    <StatusChip status={item.done ? 'Completed' : 'Pending'} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
