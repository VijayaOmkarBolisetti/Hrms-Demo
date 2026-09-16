import { useMemo, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  FilterPanel,
  PageHeader,
  Select,
  StatCard,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  getVisibleAttendance,
  getVisibleEmployees,
  getVisibleLeaveRequests,
  useSession,
  reportPeriodOptions,
  reportDefaultPeriod,
  reportAllDepartmentsOption,
  reportAttendanceStatusMix,
  reportStatsCopy,
} from '@/shared/data';
import type { TableColumn } from '@/shared/types';

export function ReportsPage() {
  const { session } = useSession();
  const [department, setDepartment] = useState('');

  const visibleEmployees = useMemo(() => getVisibleEmployees(session), [session]);
  const leaveRequests = useMemo(() => getVisibleLeaveRequests(session), [session]);
  const attendanceRecords = useMemo(() => getVisibleAttendance(session), [session]);

  const headcountByDept = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of visibleEmployees) {
      counts.set(e.department, (counts.get(e.department) || 0) + 1);
    }
    const total = visibleEmployees.length || 1;
    return Array.from(counts.entries()).map(([dept, headcount], i) => ({
      id: `dept-${i}`,
      department: dept,
      headcount,
      share: `${Math.round((headcount / total) * 100)}%`,
    }));
  }, [visibleEmployees]);

  const deptOptions = useMemo(
    () => Array.from(new Set(visibleEmployees.map((e) => e.department))),
    [visibleEmployees],
  );

  const columns: TableColumn<(typeof headcountByDept)[0]>[] = [
    { key: 'department', header: 'Department', render: (r) => r.department },
    { key: 'headcount', header: 'Headcount', render: (r) => r.headcount },
    { key: 'share', header: 'Share', render: (r) => r.share },
  ];

  const maxHead = Math.max(...headcountByDept.map((d) => d.headcount), 1);
  const pendingLeaves = leaveRequests.filter((r) => r.status === 'Pending').length;

  return (
    <PageLayout>
      <PageHeader
        title="Reports & Analytics"
        subtitle={
          session.isBranchAdmin
            ? `Insights for ${session.branchName}`
            : 'Visual insights across people operations'
        }
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Reports' }]}
        actions={<Button variant="outline">Export CSV</Button>}
      />

      <FilterPanel onReset={() => setDepartment('')} onApply={() => undefined}>
        <Select
          label="Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          options={[
            reportAllDepartmentsOption,
            ...deptOptions.map((d) => ({ label: d, value: d })),
          ]}
        />
        <Select
          label="Period"
          options={reportPeriodOptions}
          defaultValue={reportDefaultPeriod}
        />
      </FilterPanel>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Headcount"
          value={visibleEmployees.length}
          change={session.isBranchAdmin ? session.branchName : reportStatsCopy.headcountChangeOrg}
          changeType="up"
        />
        <StatCard
          label="Avg attendance"
          value={reportStatsCopy.avgAttendance}
          change={reportStatsCopy.avgAttendanceChange}
          changeType="up"
        />
        <StatCard
          label="Leave requests"
          value={leaveRequests.length}
          change={`${pendingLeaves} pending`}
          changeType="neutral"
        />
        <StatCard
          label="Attrition (YTD)"
          value={reportStatsCopy.attritionYtd}
          change={reportStatsCopy.attritionChange}
          changeType="up"
        />
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Headcount by department</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {headcountByDept
              .filter((d) => !department || d.department === department)
              .map((d) => (
                <div key={d.id}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium text-surface-700">{d.department}</span>
                    <span className="text-surface-500">{d.headcount}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface-100">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-500"
                      style={{ width: `${(d.headcount / maxHead) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attendance status mix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-40 items-end gap-3">
              {reportAttendanceStatusMix.map((bar) => (
                <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                  <div
                    className={`w-full rounded-t-lg ${bar.color}`}
                    style={{ height: `${bar.value * 1.6}px` }}
                  />
                  <span className="text-[11px] font-medium text-surface-500">{bar.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-surface-400">
              Based on {attendanceRecords.length} recent attendance records (mock)
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Department summary table</CardTitle>
        </CardHeader>
        <CardContent className="!px-0 !pb-0">
          <DataTable
            columns={columns}
            data={headcountByDept.filter((r) => !department || r.department === department)}
            className="border-0 rounded-none"
          />
        </CardContent>
      </Card>
    </PageLayout>
  );
}
