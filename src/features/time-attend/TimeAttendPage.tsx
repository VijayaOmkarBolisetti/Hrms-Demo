import { useEffect, useMemo, useState, type ReactNode } from 'react';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import {
  Button,
  Card,
  CardContent,
  Input,
  Modal,
  PageHeader,
  SearchBox,
  Select,
  StatCard,
  StatusChip,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  addTimeAttendLeavePlan,
  addTimeAttendShift,
  formatShiftHours,
  getApprovalCounts,
  getApprovalsByCategory,
  getLeaveTypeName,
  getTimeAttendLeavePlans,
  getTimeAttendShifts,
  getVisibleBranches,
  TIME_ATTEND_APPROVAL_SUBS,
  TIME_ATTEND_DASHBOARD_SUBS,
  TIME_ATTEND_LEAVE_SUBS,
  TIME_ATTEND_SHIFT_INNER,
  TIME_ATTEND_SHIFT_SUBS,
  TIME_ATTEND_TABS,
  timeAttendAnalyticsPills,
  timeAttendCopy,
  timeAttendLeaveAnalyticsPills,
  timeAttendLeaveBalances,
  timeAttendLeavePastStats,
  timeAttendLeaveTodayStats,
  timeAttendLeaveTypes,
  timeAttendPastStats,
  timeAttendTodayStats,
  timeAttendWeeklyOffs,
  getAttendanceAnalytics,
  getLeaveAnalytics,
  useSession,
  type TimeAttendAnalyticsGroupBy,
  type TimeAttendLeavePlan,
} from '@/shared/data';
import type { Shift } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import { usePathTab, useQueryTab } from '@/shared/hooks/useRoutedTab';
import { HolidaysAdminPanel } from '@/features/organization/components';
import {
  ArrivalStackedChart,
  HoursLeaderboardChart,
  LeaveAnalyticsChart,
  LeaveByTypePieChart,
  LeaveDailyBarChart,
  WfhStackedChart,
} from './TimeAttendCharts';

function SubNav({
  items,
  activeId,
  onChange,
}: {
  items: Array<{ id: string; label: string; badge?: number }>;
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-surface-200 pb-px">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'relative inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition',
            activeId === item.id
              ? 'border-brand-500 text-brand-700'
              : 'border-transparent text-surface-500 hover:text-surface-700',
          )}
        >
          {item.label}
          {typeof item.badge === 'number' && item.badge > 0 && (
            <span className="rounded-full bg-danger-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {item.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function PillNav({
  items,
  activeId,
  onChange,
}: {
  items: Array<{ id: string; label: string }>;
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={cn(
            'rounded-full px-3 py-1.5 text-sm font-medium transition',
            activeId === item.id
              ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200'
              : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
      {children}
    </div>
  );
}

const ATTENDANCE_ANALYTICS_METRICS = ['most-hours', 'overtime', 'shortage', 'breaks'] as const;
const LEAVE_ANALYTICS_METRICS = ['most', 'unplanned', 'balance'] as const;

function GroupByToggle({
  value,
  onChange,
}: {
  value: TimeAttendAnalyticsGroupBy;
  onChange: (v: TimeAttendAnalyticsGroupBy) => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-surface-200 bg-surface-50 p-0.5">
      {(
        [
          { id: 'department', label: 'Department wise' },
          { id: 'project', label: 'Project wise' },
        ] as const
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={cn(
            'rounded-full px-3 py-1.5 text-xs font-semibold transition',
            value === opt.id
              ? 'bg-white text-brand-800 shadow-sm'
              : 'text-surface-500 hover:text-surface-700',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function DashboardPanel() {
  const [sub, setSub] = useQueryTab('view', [...TIME_ATTEND_DASHBOARD_SUBS], 'attendance-summary');
  const [analyticsMetric, setAnalyticsMetric] = useQueryTab(
    'metric',
    ATTENDANCE_ANALYTICS_METRICS,
    'most-hours',
  );
  const [leaveMetric, setLeaveMetric] = useQueryTab(
    'leaveMetric',
    LEAVE_ANALYTICS_METRICS,
    'most',
  );
  const [attendanceGroupBy, setAttendanceGroupBy] = useState<TimeAttendAnalyticsGroupBy>('department');
  const [leaveGroupBy, setLeaveGroupBy] = useState<TimeAttendAnalyticsGroupBy>('department');
  const { session } = useSession();
  const copy = timeAttendCopy;
  const attendanceChart = getAttendanceAnalytics(analyticsMetric, attendanceGroupBy, session);
  const leaveAnalytics = getLeaveAnalytics(leaveMetric, leaveGroupBy, session);

  return (
    <div className="space-y-4">
      <SubNav
        activeId={sub}
        onChange={setSub}
        items={[
          { id: 'attendance-summary', label: copy.dashboardSubs.attendanceSummary },
          { id: 'attendance-analytics', label: copy.dashboardSubs.attendanceAnalytics },
          { id: 'leave-summary', label: copy.dashboardSubs.leaveSummary },
          { id: 'leave-analytics', label: copy.dashboardSubs.leaveAnalytics },
        ]}
      />

      {sub === 'attendance-summary' && (
        <div className="space-y-5">
          <div>
            <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
              {copy.todayAttendanceTitle}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total Employees" value={String(timeAttendTodayStats.totalEmployees)} />
              <StatCard label="Early / On Time Arrivals" value={String(timeAttendTodayStats.onTime)} />
              <StatCard label="Late Arrivals" value={String(timeAttendTodayStats.late)} />
              <StatCard label="Not In Yet" value={String(timeAttendTodayStats.notInYet)} />
              <StatCard label="Work From Home" value={String(timeAttendTodayStats.wfh)} />
              <StatCard label="On Duty" value={String(timeAttendTodayStats.onDuty)} />
              <StatCard label="Remote Clock-In" value={String(timeAttendTodayStats.remote)} />
              <StatCard label="Holiday / Weekly Off" value={String(timeAttendTodayStats.holidayOff)} />
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
              {copy.pastAttendanceTitle}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Employees Present"
                value={`${timeAttendPastStats.presentPct}%`}
                change={timeAttendPastStats.presentChange}
                changeType={timeAttendPastStats.presentChangeType as 'up' | 'down' | 'neutral'}
              />
              <StatCard
                label="Avg. Work Hours"
                value={timeAttendPastStats.avgWorkHours}
                change={timeAttendPastStats.workHoursChange}
                changeType={timeAttendPastStats.workHoursChangeType as 'up' | 'down' | 'neutral'}
              />
              <StatCard
                label="Avg. Overtime Hours"
                value={timeAttendPastStats.avgOvertime}
                change={timeAttendPastStats.overtimeChange}
                changeType={timeAttendPastStats.overtimeChangeType as 'up' | 'down' | 'neutral'}
              />
              <StatCard
                label="Attendance Discrepancies"
                value={String(timeAttendPastStats.discrepancies)}
                change={timeAttendPastStats.discrepancyChange}
                changeType={timeAttendPastStats.discrepancyChangeType as 'up' | 'down' | 'neutral'}
              />
            </div>
          </div>
          <Card>
            <CardContent className="pt-5">
              <p className="text-sm font-semibold text-surface-800">{copy.arrivalChartTitle}</p>
              <p className="mt-1 text-sm text-surface-500">{copy.arrivalChartHint}</p>
              <div className="mt-3">
                <ArrivalStackedChart />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-sm font-semibold text-surface-800">{copy.wfhChartTitle}</p>
              <p className="mt-1 text-sm text-surface-500">{copy.wfhChartHint}</p>
              <div className="mt-3">
                <WfhStackedChart />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {sub === 'attendance-analytics' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PillNav
              activeId={analyticsMetric}
              onChange={setAnalyticsMetric}
              items={[...timeAttendAnalyticsPills]}
            />
            <GroupByToggle value={attendanceGroupBy} onChange={setAttendanceGroupBy} />
          </div>
          <Card>
            <CardContent className="pt-5">
              <h3 className="font-display text-base font-semibold text-surface-900">
                {attendanceChart.title}
              </h3>
              <p className="mt-1 text-sm text-surface-500">
                Showing {attendanceGroupBy === 'project' ? 'project' : 'department'} wise trends
              </p>
              <div className="mt-4">
                <HoursLeaderboardChart metricId={analyticsMetric} groupBy={attendanceGroupBy} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {sub === 'leave-summary' && (
        <div className="space-y-5">
          <div>
            <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
              {copy.todayLeaveTitle}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Paid Leave" value={String(timeAttendLeaveTodayStats.paid)} />
              <StatCard label="Unpaid Leave" value={String(timeAttendLeaveTodayStats.unpaid)} />
              <StatCard label="Sick Leave" value={String(timeAttendLeaveTodayStats.sick)} />
              <StatCard label="AWOL" value={String(timeAttendLeaveTodayStats.awol)} />
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
              {copy.pastLeaveTitle}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Employees on Leave"
                value={`${timeAttendLeavePastStats.onLeavePct}%`}
              />
              <StatCard
                label="Avg. Leave Taken"
                value={`${timeAttendLeavePastStats.avgLeaveDays} Days`}
              />
              <StatCard
                label="Total Leave Balance"
                value={`${timeAttendLeavePastStats.totalBalance} Days`}
              />
              <StatCard
                label="Unplanned Leave Taken"
                value={`${timeAttendLeavePastStats.unplannedDays} Days`}
              />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardContent className="pt-5">
                <p className="mb-3 text-sm font-semibold text-surface-800">{copy.leaveDailyTitle}</p>
                <LeaveDailyBarChart />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="mb-3 text-sm font-semibold text-surface-800">{copy.leaveByTypeTitle}</p>
                <LeaveByTypePieChart />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {sub === 'leave-analytics' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PillNav
              activeId={leaveMetric}
              onChange={setLeaveMetric}
              items={[...timeAttendLeaveAnalyticsPills]}
            />
            <GroupByToggle value={leaveGroupBy} onChange={setLeaveGroupBy} />
          </div>
          <Card>
            <CardContent className="pt-5">
              <h3 className="mb-1 font-display text-base font-semibold text-surface-900">
                {leaveAnalytics.title}
              </h3>
              <p className="mb-4 text-sm text-surface-500">
                Showing {leaveGroupBy === 'project' ? 'project' : 'department'} wise breakdown
              </p>
              <LeaveAnalyticsChart metricId={leaveMetric} groupBy={leaveGroupBy} />
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-200 bg-surface-50">
                      {[
                        'Employee',
                        leaveAnalytics.groupLabel,
                        'Location',
                        'Leave Instances',
                        'Total',
                      ].map((h) => (
                        <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {leaveAnalytics.rows.map((row) => (
                      <tr key={`${row.name}-${row.department}`} className="border-b border-surface-100">
                        <td className="px-3 py-3">
                          <p className="font-medium text-surface-800">{row.name}</p>
                          <p className="text-xs text-surface-500">{row.designation}</p>
                        </td>
                        <td className="px-3 py-3 text-surface-700">{row.department}</td>
                        <td className="px-3 py-3 text-surface-700">{row.location}</td>
                        <td className="px-3 py-3 text-surface-700">{row.instances}</td>
                        <td className="px-3 py-3 text-surface-700">{row.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function ApprovalsPanel() {
  const [sub, setSub] = useQueryTab('approval', [...TIME_ATTEND_APPROVAL_SUBS], 'leave');
  const [search, setSearch] = useState('');
  const counts = getApprovalCounts();
  const copy = timeAttendCopy.approvalSubs;
  const labels: Record<(typeof TIME_ATTEND_APPROVAL_SUBS)[number], string> = {
    leave: copy.leave,
    compOffs: copy.compOffs,
    regularizations: copy.regularizations,
    wfh: copy.wfh,
    remote: copy.remote,
    partial: copy.partial,
    overtime: copy.overtime,
    shiftWeekly: copy.shiftWeekly,
  };

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return getApprovalsByCategory(sub).filter((r) => {
      if (!q) return true;
      return (
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeNumber.toLowerCase().includes(q) ||
        r.requestType.toLowerCase().includes(q) ||
        (r.reason ?? '').toLowerCase().includes(q)
      );
    });
  }, [sub, search]);

  return (
    <div className="space-y-4">
      <SubNav
        activeId={sub}
        onChange={setSub}
        items={TIME_ATTEND_APPROVAL_SUBS.map((id) => ({
          id,
          label: labels[id],
          badge: counts[id] ?? 0,
        }))}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Button size="sm" variant="primary">
            {timeAttendCopy.approve}
          </Button>
          <Button size="sm" variant="outline">
            {timeAttendCopy.reject}
          </Button>
        </div>
        <div className="w-full max-w-xs">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder={timeAttendCopy.search}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyHint>{timeAttendCopy.emptyApprovals}</EmptyHint>
      ) : (
        <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50">
                  {[
                    'Employee',
                    'Employee Number',
                    'Department',
                    'Location',
                    'Legal Entity',
                    'Date / Duration',
                    'Request Type',
                    'Reason',
                    'Requested On',
                    'Actions',
                  ].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-surface-100">
                    <td className="px-3 py-3">
                      <p className="font-medium text-surface-800">{r.employeeName}</p>
                      <p className="text-xs text-surface-500">{r.designation}</p>
                    </td>
                    <td className="px-3 py-3 text-surface-700">{r.employeeNumber}</td>
                    <td className="px-3 py-3 text-surface-700">{r.department}</td>
                    <td className="px-3 py-3 text-surface-700">{r.location}</td>
                    <td className="px-3 py-3 text-surface-700">{r.legalEntity}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-surface-700">{r.dateLabel}</td>
                    <td className="px-3 py-3">
                      <StatusChip status={r.requestType} />
                    </td>
                    <td className="max-w-[220px] px-3 py-3 text-surface-700">
                      <p className="line-clamp-2" title={r.reason}>
                        {r.reason || '—'}
                      </p>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-surface-700">{r.requestedOn}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-success-600 hover:bg-success-50"
                          aria-label="Approve"
                        >
                          <CheckIcon className="!text-[18px]" />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-danger-600 hover:bg-danger-50"
                          aria-label="Reject"
                        >
                          <CloseIcon className="!text-[18px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-surface-100 px-3 py-2 text-right text-xs text-surface-500">
            Total: {rows.length}
          </div>
        </div>
      )}
    </div>
  );
}

export function ShiftsAdminPanel({ compact }: { compact?: boolean }) {
  const { session } = useSession();
  const [sub, setSub] = useQueryTab('shiftTab', [...TIME_ATTEND_SHIFT_SUBS], 'shiftWeekly');
  const [inner, setInner] = useQueryTab('shiftInner', [...TIME_ATTEND_SHIFT_INNER], 'shifts');
  const [selectedId, setSelectedId] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const [name, setName] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const branches = getVisibleBranches(session);
  const [branchId, setBranchId] = useState(session.branchId || branches[0]?.id || '');

  const shifts = useMemo(() => {
    void tick;
    return getTimeAttendShifts(session);
  }, [session, tick]);

  const selected = shifts.find((s) => s.id === selectedId) ?? shifts[0];

  const saveShift = () => {
    if (!name.trim() || !branchId) return;
    const created = addTimeAttendShift({
      organizationId: session.organization.id,
      branchId,
      name,
      startTime,
      endTime,
    });
    setSelectedId(created.id);
    setName('');
    setAddOpen(false);
    setTick((n) => n + 1);
  };

  const body = (
    <div className="space-y-4">
      {!compact && (
        <SubNav
          activeId={sub}
          onChange={setSub}
          items={[
            { id: 'shiftWeekly', label: timeAttendCopy.shiftSubs.shiftWeekly },
            { id: 'allowance', label: timeAttendCopy.shiftSubs.allowance },
            { id: 'assignments', label: timeAttendCopy.shiftSubs.assignments },
            { id: 'holidays', label: timeAttendCopy.shiftSubs.holidays },
          ]}
        />
      )}

      {(compact || sub === 'shiftWeekly') && (
        <div className="space-y-4">
          <PillNav
            activeId={inner}
            onChange={setInner}
            items={[
              { id: 'shifts', label: timeAttendCopy.shiftInner.shifts },
              { id: 'weeklyOffs', label: timeAttendCopy.shiftInner.weeklyOffs },
              { id: 'rules', label: timeAttendCopy.shiftInner.rules },
            ]}
          />

          {inner === 'shifts' && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-surface-900">Shifts</h3>
                  <p className="text-sm text-surface-500">{timeAttendCopy.shiftsHint}</p>
                </div>
                <Button
                  size="sm"
                  leftIcon={<AddIcon className="!text-[16px]" />}
                  onClick={() => setAddOpen(true)}
                >
                  {timeAttendCopy.addShift}
                </Button>
              </div>

              <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
                <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
                  <ul className="divide-y divide-surface-100">
                    {shifts.map((shift) => (
                      <li key={shift.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(shift.id)}
                          className={cn(
                            'flex w-full flex-col items-start px-3 py-3 text-left transition',
                            (selected?.id === shift.id ? 'bg-brand-50' : 'hover:bg-surface-50'),
                          )}
                        >
                          <span className="text-sm font-semibold text-surface-800">{shift.name}</span>
                          <span className="text-xs text-surface-500">
                            {formatShiftHours(shift)}
                          </span>
                        </button>
                      </li>
                    ))}
                    {shifts.length === 0 && (
                      <li className="px-3 py-6 text-center text-sm text-surface-500">
                        No shifts yet. Add one to use in onboarding.
                      </li>
                    )}
                  </ul>
                </div>

                <Card>
                  <CardContent className="pt-5">
                    {selected ? (
                      <ShiftDetail shift={selected} />
                    ) : (
                      <EmptyHint>Select a shift to view details.</EmptyHint>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {inner === 'weeklyOffs' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {timeAttendWeeklyOffs.map((wo) => (
                <Card key={wo.id}>
                  <CardContent className="pt-5">
                    <p className="font-semibold text-surface-800">{wo.name}</p>
                    <p className="mt-1 text-sm text-surface-500">
                      {wo.employeeCount} {timeAttendCopy.employeesLabel}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {inner === 'rules' && (
            <EmptyHint>
              Shift & weekly off assignment rules can be configured here. Rule-based auto-assignment
              coming soon.
            </EmptyHint>
          )}
        </div>
      )}

      {!compact && sub === 'holidays' && <HolidaysAdminPanel />}

      {!compact && sub !== 'shiftWeekly' && sub !== 'holidays' && (
        <EmptyHint>
          {`${timeAttendCopy.shiftSubs[sub as keyof typeof timeAttendCopy.shiftSubs]} configuration coming soon.`}
        </EmptyHint>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={timeAttendCopy.addShift}
        description="New shifts become available for employee onboarding."
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={saveShift} disabled={!name.trim() || !branchId}>
              Save shift
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Shift name" value={name} onChange={(e) => setName(e.target.value)} />
          <Select
            label="Branch"
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            options={branches.map((b) => ({ label: b.name, value: b.id }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <Input
              label="End time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );

  return body;
}

function ShiftDetail({ shift }: { shift: Shift }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-semibold text-surface-900">{shift.name}</h3>
        <p className="text-sm text-surface-500">{formatShiftHours(shift)}</p>
      </div>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-surface-200">
            {['Days', 'Gross hours', 'Grace period'].map((h) => (
              <th key={h} className="px-2 py-2 text-xs font-semibold text-surface-600">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="px-2 py-3 text-surface-700">
              {shift.workDays[0]} to {shift.workDays[shift.workDays.length - 1]}
            </td>
            <td className="px-2 py-3 text-surface-700">{formatShiftHours(shift)}</td>
            <td className="px-2 py-3 text-surface-700">{shift.gracePeriod}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function LeavePlansAdminPanel({ compact }: { compact?: boolean }) {
  const { session } = useSession();
  const [sub, setSub] = useQueryTab('leaveAdmin', [...TIME_ATTEND_LEAVE_SUBS], 'plans');
  const [plans, setPlans] = useState(() => getTimeAttendLeavePlans(session));
  const [selectedId, setSelectedId] = useState(plans[0]?.id ?? '');
  const [addOpen, setAddOpen] = useState(false);
  const [planName, setPlanName] = useState('');
  const branches = getVisibleBranches(session).filter((b) => b.status === 'Active');
  const [planBranchId, setPlanBranchId] = useState(
    session.isBranchAdmin ? (session.branchId ?? '') : '',
  );
  const selected = plans.find((p) => p.id === selectedId) ?? plans[0];

  useEffect(() => {
    const next = getTimeAttendLeavePlans(session);
    setPlans(next);
    setSelectedId((prev) => (next.some((p) => p.id === prev) ? prev : (next[0]?.id ?? '')));
    setPlanBranchId(session.isBranchAdmin ? (session.branchId ?? '') : '');
  }, [session]);

  const createPlan = () => {
    const branch = planBranchId ? branches.find((b) => b.id === planBranchId) : null;
    const created = addTimeAttendLeavePlan({
      organizationId: session.organization.id,
      name: planName,
      branchId: planBranchId || null,
      branchName: branch?.name ?? null,
    });
    setPlans(getTimeAttendLeavePlans(session));
    setSelectedId(created.id);
    setPlanName('');
    if (!session.isBranchAdmin) setPlanBranchId('');
    setAddOpen(false);
  };

  return (
    <div className="space-y-4">
      {!compact && (
        <SubNav
          activeId={sub}
          onChange={setSub}
          items={[
            { id: 'plans', label: timeAttendCopy.leaveSubs.plans },
            { id: 'types', label: timeAttendCopy.leaveSubs.types },
            { id: 'balances', label: timeAttendCopy.leaveSubs.balances },
            { id: 'adjustments', label: timeAttendCopy.leaveSubs.adjustments },
          ]}
        />
      )}

      {(compact || sub === 'plans') && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-surface-900">Leave plans</h3>
              <p className="text-sm text-surface-500">{timeAttendCopy.leavePlansHint}</p>
            </div>
            <Button
              size="sm"
              leftIcon={<AddIcon className="!text-[16px]" />}
              onClick={() => setAddOpen(true)}
            >
              {timeAttendCopy.addLeavePlan}
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
            <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
              <ul className="divide-y divide-surface-100">
                {plans.map((plan) => (
                  <li key={plan.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(plan.id)}
                      className={cn(
                        'flex w-full flex-col items-start px-3 py-3 text-left transition',
                        selected?.id === plan.id ? 'bg-brand-50' : 'hover:bg-surface-50',
                      )}
                    >
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-surface-800">
                        {plan.name}
                        {plan.isDefault && (
                          <span className="rounded bg-surface-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-surface-600">
                            {timeAttendCopy.defaultBadge}
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-surface-500">
                        {plan.branchName || 'All branches'} · {plan.employeeCount}{' '}
                        {timeAttendCopy.employeesLabel}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <Card>
              <CardContent className="pt-5">
                {selected ? <LeavePlanDetail plan={selected} /> : <EmptyHint>Select a plan.</EmptyHint>}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {!compact && sub === 'types' && (
        <div className="space-y-3">
          <div className="flex justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-surface-900">Leave types</h3>
            <Button size="sm" leftIcon={<AddIcon className="!text-[16px]" />}>
              {timeAttendCopy.addLeaveType}
            </Button>
          </div>
          <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50">
                  {['Name', 'Type', 'Is Paid', 'Code'].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeAttendLeaveTypes.map((t) => (
                  <tr key={t.id} className="border-b border-surface-100">
                    <td className="px-3 py-3 font-medium text-surface-800">{t.name}</td>
                    <td className="px-3 py-3 text-surface-700">{t.type}</td>
                    <td className="px-3 py-3 text-surface-700">{t.isPaid ? 'Paid' : 'Unpaid'}</td>
                    <td className="px-3 py-3 text-surface-700">{t.code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!compact && sub === 'balances' && (
        <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50">
                {[
                  'Employee Name',
                  'Employee Number',
                  'Department',
                  'Location',
                  'Sick Leave',
                  'Paid Leave',
                  'Unpaid Leave',
                  'Floater Leave',
                ].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeAttendLeaveBalances.map((r) => (
                <tr key={r.employeeNumber} className="border-b border-surface-100">
                  <td className="px-3 py-3">
                    <p className="font-medium text-surface-800">{r.name}</p>
                    <p className="text-xs text-surface-500">{r.designation}</p>
                  </td>
                  <td className="px-3 py-3 text-surface-700">{r.employeeNumber}</td>
                  <td className="px-3 py-3 text-surface-700">{r.department}</td>
                  <td className="px-3 py-3 text-surface-700">{r.location}</td>
                  <td className="px-3 py-3 text-surface-700">{r.sick}</td>
                  <td className="px-3 py-3 text-surface-700">{r.paid}</td>
                  <td className="px-3 py-3 text-surface-700">{r.unpaid}</td>
                  <td className="px-3 py-3 text-surface-700">{r.floater}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!compact && sub === 'adjustments' && (
        <EmptyHint>Initial leave balance adjustments can be configured here.</EmptyHint>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={timeAttendCopy.addLeavePlan}
        description="Plans created here appear in Add Employee onboarding for the selected branch (or all branches)."
        footer={
          <>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={createPlan} disabled={!planName.trim()}>
              Save plan
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input
            label="Plan name"
            value={planName}
            onChange={(e) => setPlanName(e.target.value)}
            placeholder="e.g. Executive Leave Plan"
          />
          {session.isBranchAdmin ? (
            <div className="rounded-xl bg-surface-50 px-4 py-3">
              <p className="text-xs text-surface-500">Branch</p>
              <p className="mt-1 text-sm font-medium text-surface-800">
                {session.branchName ?? 'Your branch'}
              </p>
            </div>
          ) : (
            <Select
              label="Branch scope"
              value={planBranchId}
              onChange={(e) => setPlanBranchId(e.target.value)}
              options={[
                { label: 'All branches', value: '' },
                ...branches.map((b) => ({ label: b.name, value: b.id })),
              ]}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}

function LeavePlanDetail({ plan }: { plan: TimeAttendLeavePlan }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-surface-900">{plan.name}</h3>
          <p className="text-sm text-surface-500">
            {plan.yearRange} · {plan.branchName || 'All branches'}
          </p>
        </div>
        <span className="text-xs text-surface-500">
          {plan.employeeCount} {timeAttendCopy.employeesLabel}
        </span>
      </div>
      {plan.types.length === 0 ? (
        <EmptyHint>No leave types configured on this plan yet.</EmptyHint>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-surface-200">
              {['Leave type', 'Quota', 'End of year processing'].map((h) => (
                <th key={h} className="px-2 py-2 text-xs font-semibold text-surface-600">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plan.types.map((t) => (
              <tr key={t.leaveTypeId} className="border-b border-surface-100">
                <td className="px-2 py-3 text-surface-800">{getLeaveTypeName(t.leaveTypeId)}</td>
                <td className="px-2 py-3 text-surface-700">{t.quota}</td>
                <td className="px-2 py-3 text-surface-700">{t.yearEnd}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function TimeAttendPage() {
  const approvalTotal = Object.values(getApprovalCounts()).reduce((a, b) => a + b, 0);
  const [tab, setTab] = usePathTab({
    basePath: '/time-attend',
    validIds: TIME_ATTEND_TABS,
    defaultId: 'dashboard',
  });

  const tabItems = [
    { id: 'dashboard', label: timeAttendCopy.tabs.dashboard },
    {
      id: 'approvals',
      label:
        approvalTotal > 0
          ? `${timeAttendCopy.tabs.approvals} (${approvalTotal})`
          : timeAttendCopy.tabs.approvals,
    },
    { id: 'shifts', label: timeAttendCopy.tabs.shifts },
    { id: 'tracking', label: timeAttendCopy.tabs.tracking },
    { id: 'overtime', label: timeAttendCopy.tabs.overtime },
    { id: 'leave', label: timeAttendCopy.tabs.leave },
    { id: 'reports', label: timeAttendCopy.tabs.reports },
    { id: 'settings', label: timeAttendCopy.tabs.settings },
  ];

  return (
    <PageLayout>
      <PageHeader
        title={timeAttendCopy.pageTitle}
        subtitle={timeAttendCopy.pageSubtitle}
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Time Attend' }]}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-white px-3 py-2 text-xs font-medium text-surface-600">
            <ScheduleOutlinedIcon className="!text-[16px]" />
            Admin module
          </span>
        }
      />

      <Tabs
        activeId={tab}
        onChange={setTab}
        variant="underline"
        items={tabItems.map((item) => ({
          id: item.id,
          label: item.label,
          content:
            item.id === 'dashboard' ? (
              <DashboardPanel />
            ) : item.id === 'approvals' ? (
              <ApprovalsPanel />
            ) : item.id === 'shifts' ? (
              <ShiftsAdminPanel />
            ) : item.id === 'leave' ? (
              <LeavePlansAdminPanel />
            ) : item.id === 'tracking' ? (
              <EmptyHint>
                Attendance tracking calendar and discrepancy tools will appear here. Use Dashboard →
                Attendance Summary for today&apos;s snapshot.
              </EmptyHint>
            ) : item.id === 'overtime' ? (
              <EmptyHint>Overtime policies and approvals will appear here.</EmptyHint>
            ) : item.id === 'reports' ? (
              <EmptyHint>Attendance and leave reports export will appear here.</EmptyHint>
            ) : (
              <EmptyHint>
                Time Attend settings (policies, notifications, defaults) will appear here.
              </EmptyHint>
            ),
        }))}
      />
    </PageLayout>
  );
}
