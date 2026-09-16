import { useMemo, useState } from 'react';
import BeachAccessOutlinedIcon from '@mui/icons-material/BeachAccessOutlined';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DatePicker,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  StatusChip,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  leaveBalances,
  getVisibleLeaveRequests,
  leaveTypeOptions,
  defaultLeaveType,
  leaveHeatmapIndexes,
  appToday,
  useSession,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import { usePathTab } from '@/shared/hooks/useRoutedTab';

export function LeavePage() {
  const { session } = useSession();
  const [tab, setTab] = usePathTab({
    basePath: '/leave',
    validIds: ['dashboard', 'calendar'],
    defaultId: 'dashboard',
  });
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyType, setApplyType] = useState(defaultLeaveType);

  const leaveRequests = useMemo(
    () => getVisibleLeaveRequests(session).filter((r) => r.employeeId === session.user.id),
    [session],
  );
  const upcomingLeaves = useMemo(
    () =>
      leaveRequests
        .filter((request) => request.status === 'Approved' && request.fromDate >= appToday)
        .sort((a, b) => (a.fromDate > b.fromDate ? 1 : -1)),
    [leaveRequests],
  );
  const takenLeaves = useMemo(
    () =>
      leaveRequests
        .filter((request) => request.status === 'Approved' && request.toDate < appToday)
        .sort((a, b) => (a.fromDate < b.fromDate ? 1 : -1)),
    [leaveRequests],
  );
  const pendingCount = leaveRequests.filter((r) => r.status === 'Pending').length;

  const isWfh = applyType === 'Work From Home';

  return (
    <PageLayout>
      <PageHeader
        title="Leave Management"
        subtitle="Your leave & WFH balances, history, and calendar"
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Leave' }]}
        actions={
          <Button
            leftIcon={<BeachAccessOutlinedIcon className="!text-[18px]" />}
            onClick={() => {
              setApplyType('Casual Leave');
              setApplyOpen(true);
            }}
          >
            Apply Leave / WFH
          </Button>
        }
      />

      <Tabs
        activeId={tab}
        onChange={setTab}
        items={[
          {
            id: 'dashboard',
            label: 'Dashboard',
            content: (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                  {leaveBalances.map((b) => (
                    <Card key={b.type} className="p-5">
                      <p className="text-sm text-surface-500">{b.type}</p>
                      <p className="mt-2 font-display text-3xl font-semibold text-surface-900">
                        {b.available}
                      </p>
                      <p className="mt-1 text-xs text-surface-400">
                        of {b.total} · used {b.used}
                      </p>
                      <ProgressBar
                        value={Math.round((b.used / Math.max(b.total, 1)) * 100)}
                        showValue={false}
                        className="mt-3"
                        color={b.used / Math.max(b.total, 1) > 0.6 ? 'warning' : 'brand'}
                      />
                    </Card>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <StatCard
                    label="My pending"
                    value={pendingCount}
                    change="Includes WFH"
                    changeType="neutral"
                  />
                  <StatCard
                    label="My upcoming"
                    value={upcomingLeaves.length}
                    change="Approved ahead"
                    changeType="up"
                  />
                  <StatCard
                    label="My requests"
                    value={leaveRequests.length}
                    change="All statuses"
                    changeType="neutral"
                  />
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>My upcoming leave / WFH</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {upcomingLeaves.length === 0 ? (
                      <EmptyState
                        title="No upcoming leave"
                        description="Your approved leave or WFH starting today or later will show here."
                        className="py-8"
                      />
                    ) : (
                      upcomingLeaves.map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between rounded-xl bg-surface-50 px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-surface-800">{l.leaveType}</p>
                            <p className="text-xs text-surface-500">
                              {formatDate(l.fromDate)} – {formatDate(l.toDate)} · {l.days}d
                            </p>
                          </div>
                          <StatusChip status={l.status} />
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <div>
                      <CardTitle>My taken leave / WFH</CardTitle>
                      <p className="mt-0.5 text-xs text-surface-500">
                        Your past approved requests that count toward used balance
                      </p>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {takenLeaves.length === 0 ? (
                      <EmptyState
                        title="No taken leave yet"
                        description="Your completed leave and WFH history will appear here."
                        className="py-8"
                      />
                    ) : (
                      takenLeaves.map((l) => (
                        <div
                          key={l.id}
                          className="flex items-center justify-between rounded-xl bg-surface-50 px-4 py-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-surface-800">{l.leaveType}</p>
                            <p className="text-xs text-surface-500">
                              {formatDate(l.fromDate)} – {formatDate(l.toDate)} · {l.days}d
                            </p>
                            {l.reason ? (
                              <p className="mt-0.5 text-xs text-surface-400">{l.reason}</p>
                            ) : null}
                          </div>
                          <StatusChip status="Taken" />
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            ),
          },
          {
            id: 'calendar',
            label: 'Calendar',
            content: (
              <Card>
                <CardHeader>
                  <CardTitle>July – August leave & WFH heatmap</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-4 flex flex-wrap gap-3 text-xs text-surface-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-info-500" /> Leave
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> WFH
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {Array.from({ length: 35 }, (_, i) => {
                      const hasLeave = leaveHeatmapIndexes.leaveCellIndexes.includes(i);
                      const hasWfh = leaveHeatmapIndexes.wfhCellIndexes.includes(i);
                      return (
                        <div
                          key={i}
                          className={`min-h-10 rounded-lg border p-1 sm:min-h-16 sm:rounded-xl sm:p-2 ${
                            hasWfh
                              ? 'border-brand-100 bg-brand-50'
                              : hasLeave
                                ? 'border-info-100 bg-info-50'
                                : 'border-surface-100 bg-white'
                          }`}
                        >
                          <p className="text-[10px] font-semibold text-surface-600 sm:text-xs">
                            {(i % 31) + 1}
                          </p>
                          {hasLeave && (
                            <p className="mt-0.5 text-[9px] font-medium text-info-600 sm:mt-2 sm:text-[10px]">
                              On leave
                            </p>
                          )}
                          {hasWfh && (
                            <p className="mt-0.5 text-[9px] font-medium text-brand-700 sm:mt-2 sm:text-[10px]">
                              WFH
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ),
          },
        ]}
      />

      <Modal
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title="Apply Leave / WFH"
        description="Submit leave or work-from-home for manager approval"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setApplyOpen(false)}
            >
              Cancel
            </Button>
            <Button className="w-full sm:w-auto" onClick={() => setApplyOpen(false)}>
              Submit {isWfh ? 'WFH' : 'leave'}
            </Button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Request Type"
            options={leaveTypeOptions}
            value={applyType}
            onChange={(e) => setApplyType(e.target.value)}
          />
          <Input label="Days" type="number" defaultValue={1} />
          <DatePicker label="From" />
          <DatePicker label="To" />
          <Input
            label="Reason"
            className="sm:col-span-2"
            placeholder={
              isWfh ? 'Why are you working from home?' : 'Brief reason for leave'
            }
          />
        </div>
      </Modal>
    </PageLayout>
  );
}
