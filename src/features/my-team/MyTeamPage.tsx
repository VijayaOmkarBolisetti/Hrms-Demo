import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import {
  Avatar,
  Card,
  CardContent,
  Drawer,
  PageHeader,
  SearchBox,
  StatusChip,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  ATTENDANCE_BUCKET_LABELS,
  approveMyTeamClaim,
  canAccessMyTeamAdminTabs,
  canAccessOrganizationTeam,
  canApproveMyTeamClaim,
  canApproveMyTeamLeave,
  canRejectMyTeamClaim,
  decideMyTeamLeave,
  getAttendanceBucketEmployees,
  getMyTeamAttendanceStatsForTeam,
  getMyTeamClaimsByStatus,
  getMyTeamPeers,
  getMyTeamScopeMembers,
  getPendingMyTeamLeaves,
  getScopedApprovals,
  getScopedTeamRows,
  hasModuleAccess,
  myTeamCopy,
  myTeamLeaveOverview,
  myTeamMemberLabel,
  MY_TEAM_ADMIN_TAB_IDS,
  MY_TEAM_EMPLOYEE_TAB_IDS,
  MY_TEAM_REIMBURSEMENT_SUBTABS,
  MY_TEAM_TIMESHEET_SUBTABS,
  rejectMyTeamClaim,
  appToday,
  useModuleAccessRevision,
  useSession,
  type MyTeamAttendanceBucket,
  type MyTeamAttendanceRow,
  type MyTeamClaim,
  type MyTeamReimbursementSubtab,
  type MyTeamScope,
  type MyTeamTimesheetSubtab,
} from '@/shared/data';
import type { Employee, TimesheetApprovalItem } from '@/shared/types';
import { cn, formatDate, fullName } from '@/shared/utils/cn';
import { usePathTab, useQueryTab } from '@/shared/hooks/useRoutedTab';
import { MyApprovalsPanel, MyTeamPanel } from '@/features/timesheets/components';
import { TeamCalendar } from './TeamCalendar';

function UnderlineSubNav({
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

function InfoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
      {children}
    </div>
  );
}

function ToastBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
      {message}
    </div>
  );
}

function SectionBlock({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-display text-base font-semibold text-surface-900">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-surface-500">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function TeamMemberCard({
  employee,
  onClick,
}: {
  employee: Employee;
  onClick: () => void;
}) {
  const name = fullName(employee.firstName, employee.lastName);
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl border border-surface-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-200 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <Avatar name={name} src={employee.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-semibold text-surface-900">{name}</p>
          <p className="truncate text-xs text-surface-500">{employee.designation}</p>
        </div>
      </div>
      <dl className="mt-3 space-y-1.5 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-surface-400">Location</dt>
          <dd className="truncate font-medium text-surface-700">{employee.location || '—'}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-surface-400">Department</dt>
          <dd className="truncate font-medium text-surface-700">{employee.department || '—'}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-surface-400">Email</dt>
          <dd className="truncate font-medium text-surface-700">
            {employee.workEmail || employee.email || '—'}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-surface-400">Mobile</dt>
          <dd className="truncate font-medium text-surface-700">{employee.phone || '—'}</dd>
        </div>
      </dl>
    </button>
  );
}

function ClaimsTable({
  claims,
  emptyMessage,
  showActions = false,
  onApprove,
  onReject,
}: {
  claims: MyTeamClaim[];
  emptyMessage: string;
  showActions?: boolean;
  onApprove?: (claimId: string) => void;
  onReject?: (claimId: string) => void;
}) {
  const { session } = useSession();

  if (claims.length === 0) {
    return <InfoBanner>{emptyMessage}</InfoBanner>;
  }

  const headers = [
    'Claim Number',
    'Claim',
    'Employee Number',
    'Employee',
    'Department',
    'Location',
    'Expenses',
    'Approved Amount',
    'Claim Status',
    'Waiting On',
    ...(showActions ? ['Actions'] : []),
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-surface-200 bg-surface-50">
              {headers.map((h) => (
                <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {claims.map((claim, index) => {
              const canApprove = showActions && canApproveMyTeamClaim(claim, session);
              const canReject = showActions && canRejectMyTeamClaim(claim, session);
              return (
                <tr
                  key={claim.id}
                  className={cn(
                    'border-b border-surface-100',
                    index % 2 === 1 && 'bg-surface-50/60',
                  )}
                >
                  <td className="px-3 py-3 font-medium text-brand-700">{claim.claimNumber}</td>
                  <td className="px-3 py-3 text-surface-700">{claim.title}</td>
                  <td className="px-3 py-3 text-surface-700">{claim.employeeId}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-surface-800">{claim.employeeName}</p>
                    <p className="text-xs text-surface-500">{claim.designation}</p>
                  </td>
                  <td className="px-3 py-3 text-surface-700">{claim.department}</td>
                  <td className="px-3 py-3 text-surface-700">{claim.location}</td>
                  <td className="px-3 py-3 text-surface-700">{claim.expenses}</td>
                  <td className="px-3 py-3 text-surface-700">{claim.approvedAmount}</td>
                  <td className="px-3 py-3">
                    <StatusChip status={claim.claimStatus} />
                  </td>
                  <td className="px-3 py-3 text-surface-700">{claim.waitingOn}</td>
                  {showActions ? (
                    <td className="px-3 py-3">
                      {canApprove || canReject ? (
                        <div className="flex items-center gap-1">
                          {canApprove ? (
                            <button
                              type="button"
                              className="rounded-lg p-1.5 text-success-600 hover:bg-success-50"
                              aria-label="Approve claim"
                              title="Approve"
                              onClick={() => onApprove?.(claim.id)}
                            >
                              <CheckIcon className="!text-[18px]" />
                            </button>
                          ) : null}
                          {canReject ? (
                            <button
                              type="button"
                              className="rounded-lg p-1.5 text-danger-600 hover:bg-danger-50"
                              aria-label="Reject claim"
                              title="Reject"
                              onClick={() => onReject?.(claim.id)}
                            >
                              <CloseIcon className="!text-[18px]" />
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-surface-400">—</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-surface-100 px-3 py-2 text-right text-xs text-surface-500">
        1 to {claims.length} of {claims.length}
      </div>
    </div>
  );
}

function AttendanceBucketDrawer({
  open,
  bucket,
  rows,
  onClose,
  onSelect,
}: {
  open: boolean;
  bucket: MyTeamAttendanceBucket | null;
  rows: MyTeamAttendanceRow[];
  onClose: () => void;
  onSelect: (employee: Employee) => void;
}) {
  const title = bucket ? ATTENDANCE_BUCKET_LABELS[bucket] : '';
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={`${rows.length} employee${rows.length === 1 ? '' : 's'}`}
      width="max-w-md"
    >
      {rows.length === 0 ? (
        <InfoBanner>{myTeamCopy.drawerEmpty}</InfoBanner>
      ) : (
        <ul className="divide-y divide-surface-100">
          {rows.map((row) => {
            const emp = row.employee;
            return (
              <li key={emp.id}>
                <button
                  type="button"
                  onClick={() => onSelect(emp)}
                  className="flex w-full gap-3 px-1 py-3 text-left transition hover:bg-surface-50"
                >
                  <Avatar name={myTeamMemberLabel(emp)} src={emp.avatar} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-surface-900">
                      {myTeamMemberLabel(emp)}
                    </p>
                    <p className="truncate text-xs text-surface-500">{emp.designation}</p>
                    <p className="mt-0.5 truncate text-xs text-surface-400">
                      {emp.employeeId} · {emp.department}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      <p className="text-surface-500">
                        {myTeamCopy.scheduledIn}:{' '}
                        <span className="font-medium text-surface-700">{row.scheduledIn}</span>
                      </p>
                      <p className="text-surface-500">
                        {myTeamCopy.arrivedAt}:{' '}
                        <span className="font-medium text-surface-700">{row.arrivedAt}</span>
                      </p>
                      <p className="col-span-2">
                        {row.lateBy ? (
                          <span className="inline-flex rounded-full bg-warning-50 px-2 py-0.5 font-medium text-warning-700">
                            {myTeamCopy.lateBy} {row.lateBy}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-success-50 px-2 py-0.5 font-medium text-success-700">
                            {myTeamCopy.onTimeLabel}
                          </span>
                        )}
                        {row.note ? (
                          <span className="ml-2 text-surface-400">· {row.note}</span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}

function ClickableStatCard({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-2xl border border-surface-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-200 hover:ring-1 hover:ring-brand-100"
    >
      <p className="text-xs font-medium text-surface-500">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-surface-900">
        {value}
      </p>
      <p className="mt-2 text-xs font-semibold text-brand-700">{myTeamCopy.viewEmployees}</p>
    </button>
  );
}

function SummaryTab({
  members,
  peers,
  isEmployee,
  onOpenBucket,
}: {
  members: Employee[];
  peers: Employee[];
  isEmployee: boolean;
  onOpenBucket: (bucket: MyTeamAttendanceBucket) => void;
}) {
  const navigate = useNavigate();
  const [scope, setScope] = useState<'direct' | 'peers'>(isEmployee ? 'peers' : 'direct');
  const list = scope === 'peers' && isEmployee ? peers : members;
  const stats = useMemo(() => getMyTeamAttendanceStatsForTeam(members), [members]);

  return (
    <div className="space-y-5">
      {isEmployee && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setScope('direct')}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition',
              scope === 'direct'
                ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {myTeamCopy.directReports}
          </button>
          <button
            type="button"
            onClick={() => setScope('peers')}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition',
              scope === 'peers'
                ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200'
                : 'bg-surface-100 text-surface-600 hover:bg-surface-200',
            )}
          >
            {myTeamCopy.peers}
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm font-semibold text-surface-800">{myTeamCopy.whoIsOff}</p>
            <div className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {myTeamCopy.whoIsOffEmpty}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm font-semibold text-surface-800">{myTeamCopy.notInYet}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {list.slice(0, 4).map((emp) => (
                <Avatar
                  key={emp.id}
                  name={myTeamMemberLabel(emp)}
                  src={emp.avatar}
                  size="sm"
                />
              ))}
              {list.length > 4 && (
                <span className="text-xs font-semibold text-brand-700">
                  +{list.length - 4} more
                </span>
              )}
              {list.length === 0 && (
                <p className="text-sm text-surface-500">{myTeamCopy.emptyTeam}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ClickableStatCard
          label={myTeamCopy.onTime}
          value={String(stats.onTime)}
          onClick={() => onOpenBucket('onTime')}
        />
        <ClickableStatCard
          label={myTeamCopy.lateArrivals}
          value={String(stats.late)}
          onClick={() => onOpenBucket('late')}
        />
        <ClickableStatCard
          label={myTeamCopy.wfhOnDuty}
          value={String(stats.wfh)}
          onClick={() => onOpenBucket('wfh')}
        />
        <ClickableStatCard
          label={myTeamCopy.remoteClockIns}
          value={String(stats.remote)}
          onClick={() => onOpenBucket('remote')}
        />
      </div>

      <TeamCalendar members={list} initialMonth={`${appToday.slice(0, 7)}-01`} />

      <div>
        <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
          {scope === 'peers' ? myTeamCopy.peers : myTeamCopy.directReports} ({list.length})
        </h3>
        {list.length === 0 ? (
          <InfoBanner>{myTeamCopy.emptyTeam}</InfoBanner>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((emp) => (
              <TeamMemberCard
                key={emp.id}
                employee={emp}
                onClick={() => navigate(`/employees/${emp.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AttendanceTab({
  members,
  onOpenBucket,
}: {
  members: Employee[];
  onOpenBucket: (bucket: MyTeamAttendanceBucket) => void;
}) {
  const stats = useMemo(() => getMyTeamAttendanceStatsForTeam(members), [members]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-surface-500">{myTeamCopy.attendanceHint}</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ClickableStatCard
          label={myTeamCopy.onTime}
          value={String(stats.onTime)}
          onClick={() => onOpenBucket('onTime')}
        />
        <ClickableStatCard
          label={myTeamCopy.lateArrivals}
          value={String(stats.late)}
          onClick={() => onOpenBucket('late')}
        />
        <ClickableStatCard
          label={myTeamCopy.wfhOnDuty}
          value={String(stats.wfh)}
          onClick={() => onOpenBucket('wfh')}
        />
        <ClickableStatCard
          label={myTeamCopy.remoteClockIns}
          value={String(stats.remote)}
          onClick={() => onOpenBucket('remote')}
        />
      </div>
      <Card>
        <CardContent className="pt-5">
          <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
            {myTeamCopy.attendanceTitle}
          </h3>
          <div className="divide-y divide-surface-100">
            {members.slice(0, 10).map((emp) => (
              <div key={emp.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={myTeamMemberLabel(emp)} src={emp.avatar} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-surface-800">
                      {myTeamMemberLabel(emp)}
                    </p>
                    <p className="truncate text-xs text-surface-500">{emp.designation}</p>
                  </div>
                </div>
                <StatusChip status={emp.status === 'Active' ? 'Present' : emp.status} />
              </div>
            ))}
            {members.length === 0 && (
              <p className="py-6 text-center text-sm text-surface-500">{myTeamCopy.emptyTeam}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function LeaveTab({ memberIds }: { memberIds: Set<string> }) {
  const { session } = useSession();
  const [sub, setSub] = useQueryTab('leaveView', ['overview', 'approvals'] as const, 'overview');
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState('');
  const pending = useMemo(
    () => getPendingMyTeamLeaves(session, memberIds),
    [session, memberIds, tick],
  );
  const canDecide = canApproveMyTeamLeave(session);
  const overview = myTeamLeaveOverview;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const onLeaveDecision = (id: string, status: 'Approved' | 'Rejected') => {
    const result = decideMyTeamLeave(id, status, session, memberIds);
    showToast(result.message);
    if (result.ok) setTick((n) => n + 1);
  };

  return (
    <div className="space-y-4">
      <UnderlineSubNav
        items={[
          { id: 'overview', label: myTeamCopy.leaveOverview },
          { id: 'approvals', label: myTeamCopy.leaveApprovals },
        ]}
        activeId={sub}
        onChange={setSub}
      />

      <ToastBanner message={toast} />

      {sub === 'overview' ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {overview.totals.map((item) => (
              <Card key={item.id}>
                <CardContent className="pt-4">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-surface-400">
                    {item.label}
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold text-surface-900">
                    {item.count} Leave
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm font-semibold text-surface-800">{myTeamCopy.unplannedLeave}</p>
                {overview.unplanned.length === 0 ? (
                  <p className="mt-2 text-sm text-surface-500">
                    No employees have taken un-planned leave in the selected duration.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {overview.unplanned.map((row) => (
                      <li key={row.employeeId} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-surface-800">{row.name}</p>
                          <p className="truncate text-xs text-surface-500">{row.designation}</p>
                        </div>
                        <div className="shrink-0 text-right text-xs text-surface-600">
                          <p>{row.leaveType}</p>
                          <p className="font-semibold">{row.days}d</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm font-semibold text-surface-800">{myTeamCopy.noLeaveTaken}</p>
                <ul className="mt-3 space-y-3">
                  {overview.noLeaveTaken.map((row) => (
                    <li key={row.employeeId}>
                      <p className="truncate text-sm font-medium text-surface-800">{row.name}</p>
                      <p className="truncate text-xs text-surface-500">{row.designation}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-5">
                <p className="text-sm font-semibold text-surface-800">{myTeamCopy.mostLeaveTaken}</p>
                <ul className="mt-3 space-y-3">
                  {overview.mostLeaveTaken.map((row) => (
                    <li key={row.employeeId} className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-surface-800">{row.name}</p>
                        <p className="truncate text-xs text-surface-500">{row.designation}</p>
                      </div>
                      <p className="shrink-0 text-xs font-semibold text-surface-700">{row.days}d</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="pt-5">
              <h3 className="mb-3 font-display text-base font-semibold text-surface-900">
                {myTeamCopy.leaveBalanceTitle}
              </h3>
              <div className="overflow-x-auto scrollbar-thin">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-200 bg-surface-50">
                      {[
                        'Employee Details',
                        'Department',
                        'Location',
                        'Sick Leave',
                        'Paid Leave',
                        'Unpaid Leave',
                        'Casual Leave',
                        'Comp Offs',
                      ].map((h) => (
                        <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {overview.balances.map((row) => (
                      <tr key={row.employeeId} className="border-b border-surface-100">
                        <td className="px-3 py-3">
                          <p className="font-medium text-surface-800">{row.name}</p>
                          <p className="text-xs text-surface-500">{row.designation}</p>
                        </td>
                        <td className="px-3 py-3 text-surface-700">{row.department}</td>
                        <td className="px-3 py-3 text-surface-700">{row.location}</td>
                        <td className="px-3 py-3 text-surface-700">{row.sick}</td>
                        <td className="px-3 py-3 text-surface-700">{row.paid}</td>
                        <td className="px-3 py-3 text-surface-700">{row.unpaid}</td>
                        <td className="px-3 py-3 text-surface-700">{row.casual}</td>
                        <td className="px-3 py-3 text-surface-700">{row.compOff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <SectionBlock title={myTeamCopy.leavePendingTitle}>
            {pending.length === 0 ? (
              <InfoBanner>{myTeamCopy.leavePendingEmpty}</InfoBanner>
            ) : (
              <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
                <div className="overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-200 bg-surface-50">
                        {[
                          'Employee',
                          'Leave Type',
                          'Dates',
                          'Reason',
                          'Status',
                          ...(canDecide ? ['Actions'] : []),
                        ].map((h) => (
                          <th key={h} className="px-3 py-2.5 text-xs font-semibold text-surface-600">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pending.map((r) => (
                        <tr key={r.id} className="border-b border-surface-100">
                          <td className="px-3 py-3">
                            <p className="font-medium text-surface-800">{r.employeeName}</p>
                            <p className="text-xs text-surface-500">{r.department}</p>
                          </td>
                          <td className="px-3 py-3">
                            <StatusChip status={r.leaveType} />
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-surface-700">
                            {formatDate(r.fromDate)} – {formatDate(r.toDate)}
                          </td>
                          <td className="max-w-[240px] px-3 py-3 text-surface-700">
                            <p className="line-clamp-2" title={r.reason}>
                              {r.reason || '—'}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <StatusChip status={r.status} />
                          </td>
                          {canDecide ? (
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  className="rounded-lg p-1.5 text-success-600 hover:bg-success-50"
                                  aria-label="Approve leave"
                                  title="Approve"
                                  onClick={() => onLeaveDecision(r.id, 'Approved')}
                                >
                                  <CheckIcon className="!text-[18px]" />
                                </button>
                                <button
                                  type="button"
                                  className="rounded-lg p-1.5 text-danger-600 hover:bg-danger-50"
                                  aria-label="Reject leave"
                                  title="Reject"
                                  onClick={() => onLeaveDecision(r.id, 'Rejected')}
                                >
                                  <CloseIcon className="!text-[18px]" />
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </SectionBlock>
          <SectionBlock title="Pending Compensatory off Approvals">
            <InfoBanner>{myTeamCopy.compOffEmpty}</InfoBanner>
          </SectionBlock>
        </div>
      )}
    </div>
  );
}

function ReimbursementTab({ memberIds }: { memberIds: Set<string> }) {
  const { session } = useSession();
  const [sub, setSub] = useQueryTab(
    'claims',
    MY_TEAM_REIMBURSEMENT_SUBTABS,
    'waiting',
  ) as [MyTeamReimbursementSubtab, (id: string) => void];
  const [search, setSearch] = useState('');
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState('');

  const labels: Record<MyTeamReimbursementSubtab, string> = {
    waiting: myTeamCopy.waitingApproval,
    approved: myTeamCopy.approvedClaims,
    past: myTeamCopy.pastClaims,
    'past-advances': myTeamCopy.pastAdvances,
    rejected: myTeamCopy.rejectedClaims,
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const filterClaims = (status: 'waiting' | 'approved' | 'past' | 'rejected') => {
    void tick;
    const q = search.trim().toLowerCase();
    return getMyTeamClaimsByStatus(status, memberIds).filter((c) => {
      if (!q) return true;
      return (
        c.employeeName.toLowerCase().includes(q) ||
        c.claimNumber.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.employeeId.toLowerCase().includes(q)
      );
    });
  };

  const onApproveClaim = (claimId: string) => {
    const result = approveMyTeamClaim(claimId, session);
    showToast(result.message);
    if (result.ok) setTick((n) => n + 1);
  };

  const onRejectClaim = (claimId: string) => {
    const result = rejectMyTeamClaim(claimId, session);
    showToast(result.message);
    if (result.ok) setTick((n) => n + 1);
  };

  return (
    <div className="space-y-5">
      <UnderlineSubNav
        items={MY_TEAM_REIMBURSEMENT_SUBTABS.map((id) => ({ id, label: labels[id] }))}
        activeId={sub}
        onChange={setSub}
      />

      <ToastBanner message={toast} />

      <div className="flex justify-end">
        <div className="w-full max-w-xs">
          <SearchBox value={search} onChange={setSearch} placeholder="Search" />
        </div>
      </div>

      {sub === 'waiting' && (
        <div className="space-y-6">
          <SectionBlock
            title={myTeamCopy.pendingAdvancesTitle}
            description={myTeamCopy.pendingAdvancesDesc}
          >
            <InfoBanner>{myTeamCopy.pendingAdvancesEmpty}</InfoBanner>
          </SectionBlock>
          <SectionBlock
            title={myTeamCopy.pendingClaimsTitle}
            description={myTeamCopy.pendingClaimsDesc}
          >
            <ClaimsTable
              claims={filterClaims('waiting')}
              emptyMessage={myTeamCopy.pendingClaimsEmpty}
              showActions
              onApprove={onApproveClaim}
              onReject={onRejectClaim}
            />
          </SectionBlock>
        </div>
      )}

      {sub === 'approved' && (
        <div className="space-y-6">
          <SectionBlock
            title={myTeamCopy.approvedAdvancesTitle}
            description={myTeamCopy.approvedAdvancesDesc}
          >
            <InfoBanner>{myTeamCopy.pendingAdvancesEmpty}</InfoBanner>
          </SectionBlock>
          <SectionBlock
            title={myTeamCopy.approvedClaimsTitle}
            description={myTeamCopy.approvedClaimsDesc}
          >
            <ClaimsTable
              claims={filterClaims('approved')}
              emptyMessage={myTeamCopy.pendingClaimsEmpty}
            />
          </SectionBlock>
        </div>
      )}

      {sub === 'past' && (
        <SectionBlock title={myTeamCopy.pastClaimsTitle} description={myTeamCopy.pastClaimsDesc}>
          <ClaimsTable claims={filterClaims('past')} emptyMessage={myTeamCopy.pastClaimsEmpty} />
        </SectionBlock>
      )}

      {sub === 'past-advances' && (
        <SectionBlock
          title={myTeamCopy.pastAdvancesTitle}
          description={myTeamCopy.pastAdvancesDesc}
        >
          <InfoBanner>{myTeamCopy.pastClaimsEmpty}</InfoBanner>
        </SectionBlock>
      )}

      {sub === 'rejected' && (
        <SectionBlock title={myTeamCopy.rejectedTitle} description={myTeamCopy.rejectedDesc}>
          <ClaimsTable
            claims={filterClaims('rejected')}
            emptyMessage={myTeamCopy.rejectedEmpty}
          />
        </SectionBlock>
      )}
    </div>
  );
}

function TimesheetsTab({ memberIds }: { memberIds: Set<string> }) {
  const { session } = useSession();
  const [sub, setSub] = useQueryTab(
    'tsView',
    MY_TEAM_TIMESHEET_SUBTABS,
    'team',
  ) as [MyTeamTimesheetSubtab, (id: string) => void];
  const [toast, setToast] = useState('');
  const [approvals, setApprovals] = useState<TimesheetApprovalItem[]>(() =>
    getScopedApprovals(session).filter((a) => memberIds.has(a.employeeId)),
  );

  useEffect(() => {
    setApprovals(getScopedApprovals(session).filter((a) => memberIds.has(a.employeeId)));
  }, [session, memberIds]);

  const teamRows = useMemo(
    () => getScopedTeamRows(session).filter((r) => memberIds.has(r.employeeId)),
    [session, memberIds],
  );
  const teamSummary = useMemo(
    () => ({
      submitted: teamRows.reduce((n, r) => n + r.submitted, 0),
      approved: teamRows.reduce((n, r) => n + r.approved, 0),
      revised: 0,
      pendingLabel: 'Team · Current view',
      pendingCount: teamRows.reduce((n, r) => n + r.pendingDays, 0),
    }),
    [teamRows],
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  return (
    <div className="space-y-4">
      <UnderlineSubNav
        items={[
          { id: 'team', label: 'My Team' },
          { id: 'approvals', label: 'My Approvals' },
        ]}
        activeId={sub}
        onChange={setSub}
      />

      <ToastBanner message={toast} />

      {sub === 'team' ? (
        <MyTeamPanel summary={teamSummary} rows={teamRows} />
      ) : (
        <MyApprovalsPanel
          items={approvals}
          onApprove={(id) => {
            setApprovals((prev) =>
              prev.map((a) => (a.id === id ? { ...a, status: 'Approved' } : a)),
            );
            showToast('Timesheet approved');
          }}
          onReject={(id) => {
            setApprovals((prev) =>
              prev.map((a) => (a.id === id ? { ...a, status: 'Rejected' } : a)),
            );
            showToast('Timesheet rejected');
          }}
        />
      )}
    </div>
  );
}

export function MyTeamPage() {
  const { session } = useSession();
  useModuleAccessRevision();
  const navigate = useNavigate();
  const isAdminTabs = canAccessMyTeamAdminTabs(session);
  const showOrgScope = canAccessOrganizationTeam(session);
  const timesheetsEnabled = hasModuleAccess(session, 'timesheets');
  const validIds = (
    isAdminTabs ? MY_TEAM_ADMIN_TAB_IDS : MY_TEAM_EMPLOYEE_TAB_IDS
  ).filter((id) => id !== 'timesheets' || timesheetsEnabled);
  const [tab, setTab] = usePathTab({
    basePath: '/my-team',
    validIds,
    defaultId: 'summary',
  });
  const [teamScope, setTeamScope] = useQueryTab(
    'scope',
    showOrgScope ? (['my-team', 'organization'] as const) : (['my-team'] as const),
    'my-team',
  ) as [MyTeamScope, (id: string) => void];
  const [bucket, setBucket] = useState<MyTeamAttendanceBucket | null>(null);

  const activeScope: MyTeamScope =
    showOrgScope && teamScope === 'organization' ? 'organization' : 'my-team';

  const members = useMemo(
    () => getMyTeamScopeMembers(session, activeScope),
    [session, activeScope],
  );
  const memberIds = useMemo(() => new Set(members.map((e) => e.id)), [members]);
  const peers = useMemo(() => getMyTeamPeers(session), [session]);
  const bucketRows = useMemo(
    () => (bucket ? getAttendanceBucketEmployees(bucket, members) : []),
    [bucket, members],
  );

  const tabItems = [
    { id: 'summary', label: 'Summary' },
    ...(isAdminTabs
      ? [
          { id: 'attendance', label: 'Attendance' },
          { id: 'leave', label: 'Leave' },
          { id: 'reimbursement', label: 'Reimbursement' },
          ...(timesheetsEnabled ? [{ id: 'timesheets', label: 'Timesheets' }] : []),
        ]
      : []),
  ];

  return (
    <PageLayout>
      <PageHeader
        title={myTeamCopy.pageTitle}
        subtitle={
          session.isEmployee
            ? myTeamCopy.employeeSubtitle
            : activeScope === 'organization'
              ? 'Organization-wide summary, attendance, leave, and reimbursements'
              : myTeamCopy.pageSubtitle
        }
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'My Team' }]}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-surface-200 bg-white px-3 py-2 text-xs font-medium text-surface-600">
            <GroupsOutlinedIcon className="!text-[16px]" />
            {members.length} members
          </span>
        }
      />

      {showOrgScope && (
        <div className="mb-1">
          <UnderlineSubNav
            items={[
              { id: 'my-team', label: 'My Team' },
              { id: 'organization', label: 'Organization Team' },
            ]}
            activeId={activeScope}
            onChange={setTeamScope}
          />
        </div>
      )}

      <Tabs
        activeId={tab}
        onChange={setTab}
        variant="underline"
        items={tabItems.map((item) => ({
          id: item.id,
          label: item.label,
          content:
            item.id === 'summary' ? (
              <SummaryTab
                members={members}
                peers={peers}
                isEmployee={session.isEmployee}
                onOpenBucket={setBucket}
              />
            ) : item.id === 'attendance' ? (
              <AttendanceTab members={members} onOpenBucket={setBucket} />
            ) : item.id === 'leave' ? (
              <LeaveTab memberIds={memberIds} />
            ) : item.id === 'reimbursement' ? (
              <ReimbursementTab memberIds={memberIds} />
            ) : item.id === 'timesheets' ? (
              <TimesheetsTab memberIds={memberIds} />
            ) : null,
        }))}
      />

      <AttendanceBucketDrawer
        open={bucket !== null}
        bucket={bucket}
        rows={bucketRows}
        onClose={() => setBucket(null)}
        onSelect={(employee) => {
          setBucket(null);
          navigate(`/employees/${employee.id}`);
        }}
      />
    </PageLayout>
  );
}
