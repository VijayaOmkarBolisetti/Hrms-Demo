import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  DataTable,
  Input,
  StatusChip,
} from '@/components/ui';
import {
  getOrgModuleUiCopy,
  usePreOnboardingQuery,
  useSession,
  type PreOnboardingEmployee,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';

export function PreOnboarding() {
  const { session } = useSession();
  const copy = getOrgModuleUiCopy(session);
  const cols = copy.preOnboarding.tableColumns;
  const navigate = useNavigate();
  const { data, isLoading } = usePreOnboardingQuery(session);
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.employees;
    return data.employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q),
    );
  }, [data, search]);

  const columns: TableColumn<PreOnboardingEmployee>[] = [
    {
      key: 'name',
      header: cols.candidate,
      render: (r) => (
        <div>
          <p className="font-medium text-surface-800">{r.name}</p>
          <p className="text-xs text-surface-500">{r.email}</p>
        </div>
      ),
    },
    { key: 'department', header: cols.department, render: (r) => r.department },
    { key: 'designation', header: cols.role, render: (r) => r.designation },
    {
      key: 'joiningDate',
      header: cols.joining,
      render: (r) => formatDate(r.joiningDate),
    },
    {
      key: 'status',
      header: cols.status,
      render: (r) => <StatusChip status={r.status} />,
    },
    {
      key: 'progress',
      header: cols.progress,
      render: (r) => `${r.progress}%`,
    },
  ];

  if (isLoading || !data) {
    return <p className="text-sm text-surface-500">{copy.preOnboarding.loading}</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-surface-900">
            {copy.preOnboarding.title}
          </h3>
          <p className="text-sm text-surface-500">{copy.preOnboarding.description}</p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => navigate('/employees/new')}>
          {copy.buttons.addEmployee}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {data.statusCounts.map((s) => (
          <Card key={s.id}>
            <CardContent className="flex items-center justify-between pt-5">
              <p className="text-sm text-surface-600">{s.label}</p>
              <p className="font-display text-2xl font-semibold text-surface-900">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={copy.buttons.searchPlaceholder}
          className="pl-9"
        />
      </div>

      <DataTable columns={columns} data={rows} />
    </div>
  );
}
