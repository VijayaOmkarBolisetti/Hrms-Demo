import { useEffect, useMemo, useRef, useState } from 'react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import FreeBreakfastOutlinedIcon from '@mui/icons-material/FreeBreakfastOutlined';
import HomeWorkOutlinedIcon from '@mui/icons-material/HomeWorkOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import PolicyOutlinedIcon from '@mui/icons-material/PolicyOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import SouthWestIcon from '@mui/icons-material/SouthWest';
import NorthEastIcon from '@mui/icons-material/NorthEast';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import BeachAccessOutlinedIcon from '@mui/icons-material/BeachAccessOutlined';
import TimelapseOutlinedIcon from '@mui/icons-material/TimelapseOutlined';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  Checkbox,
  DatePicker,
  Drawer,
  Input,
  Modal,
  PageHeader,
  StatusChip,
  Tabs,
} from '@/components/ui';
import { PageLayout } from '@/layouts';
import {
  appToday,
  attendanceCalendarLegend,
  attendancePeriodOptions,
  attendancePulseStats,
  getAttendanceMonthPrefix,
  getAttendanceRequests,
  getAttendanceWeekDays,
  getEmployeeById,
  getMyDayLogs,
  getTeamAttendanceRows,
  getVisibleEmployees,
  useSession,
} from '@/shared/data';
import type { DayAttendanceLog } from '@/shared/types';
import { cn, formatDate, fullName } from '@/shared/utils/cn';
import { usePathTab } from '@/shared/hooks/useRoutedTab';

const WEEK_DAYS = getAttendanceWeekDays();
const PERIODS = attendancePeriodOptions;

function formatClock(date: Date, use24: boolean) {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !use24,
  });
}

function daySpanLabel(from: string, to: string) {
  if (!from || !to) return 0;
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to + 'T00:00:00');
  const diff = Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
  return Math.max(0, diff);
}

/** Slim effective meter — hours + hairline bar */
function EffectiveMeter({
  hours,
  pct,
  incomplete,
}: {
  hours?: string;
  pct: number;
  incomplete?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const fill =
    clamped >= 95
      ? 'bg-brand-600'
      : clamped >= 70
        ? 'bg-brand-500'
        : clamped >= 40
          ? 'bg-warning-500'
          : 'bg-surface-300';

  return (
    <div className="w-[108px]">
      <p className="text-[13px] font-semibold tabular-nums tracking-tight text-surface-900">
        {hours || '—'}
        {incomplete && <span className="ml-0.5 text-warning-600">+</span>}
      </p>
      <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-surface-100">
        <div
          className={cn('h-full rounded-full transition-[width] duration-300 ease-out', fill)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

/** Ultra-thin day map — sparkline for the shift window */
function DayMap({ log }: { log: DayAttendanceLog }) {
  if (log.dayType === 'weekly_off' || log.dayType === 'holiday') {
    return (
      <div className="flex h-4 w-[200px] items-center">
        <span className="text-[11px] text-surface-400">{log.note || 'Weekly-off'}</span>
      </div>
    );
  }

  if (log.dayType === 'leave') {
    return (
      <div className="flex h-4 w-[200px] items-center">
        <span className="text-[11px] font-medium text-info-600">On leave</span>
      </div>
    );
  }

  return (
    <div className="w-[200px]" title={`${log.shiftLabel} · ${log.effectiveHours || ''}`}>
      <div
        className={cn(
          'relative h-[5px] w-full overflow-hidden rounded-full',
          log.dayType === 'wfh' ? 'bg-cyan-100' : 'bg-surface-100',
        )}
      >
        {log.segments.map((seg, i) => (
          <div
            key={i}
            className={cn(
              'absolute top-0 h-full rounded-full',
              seg.kind === 'work'
                ? log.dayType === 'wfh'
                  ? 'bg-cyan-500'
                  : 'bg-brand-500'
                : 'bg-warning-300/90',
            )}
            style={{
              left: `${seg.startPct}%`,
              width: `${Math.max(seg.endPct - seg.startPct, 1.5)}%`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

function ArrivalCell({ log }: { log: DayAttendanceLog }) {
  if (log.dayType === 'weekly_off' || log.dayType === 'holiday' || log.arrivalStatus === 'na') {
    return <span className="text-xs text-surface-400">—</span>;
  }
  if (log.arrivalStatus === 'late') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning-700">
        <ScheduleOutlinedIcon className="!text-[16px] text-warning-500" />
        {log.lateBy}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-success-700">
      <CheckCircleOutlineIcon className="!text-[16px] text-success-500" />
      On time
    </span>
  );
}

export function AttendancePage() {
  const { session } = useSession();
  const isEmployee = session.isEmployee;
  const [use24, setUse24] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(appToday);
  const [period, setPeriod] = useState('30d');
  const [viewTab, setViewTab] = usePathTab({
    basePath: '/attendance',
    validIds: ['log', 'team', 'calendar', 'requests'],
    defaultId: session.isEmployee
      ? 'log'
      : session.isBranchAdmin || session.isOrgAdmin
        ? 'team'
        : 'log',
  });
  const [detail, setDetail] = useState<DayAttendanceLog | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [wfhOpen, setWfhOpen] = useState(false);
  const [partialOpen, setPartialOpen] = useState(false);
  const [wfhFrom, setWfhFrom] = useState('');
  const [wfhTo, setWfhTo] = useState('');
  const [wfhNote, setWfhNote] = useState('');
  const [wfhNotify, setWfhNotify] = useState('');
  const [partialDate, setPartialDate] = useState(appToday);
  const [partialKind, setPartialKind] = useState<'late' | 'early'>('late');
  const [partialMins, setPartialMins] = useState('30');
  const [partialNote, setPartialNote] = useState('');
  const [partialNotify, setPartialNotify] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuId(null);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const myLogs = useMemo(() => getMyDayLogs(session.user.id), [session.user.id]);
  const todayLog = myLogs.find((l) => l.date === selectedDay) ?? myLogs[0];
  const branchPeople = useMemo(() => getVisibleEmployees(session), [session]);
  const teamRows = useMemo(
    () => getTeamAttendanceRows(branchPeople, selectedDay),
    [branchPeople, selectedDay],
  );
  const scopedRequests = useMemo(
    () => getAttendanceRequests(new Set([session.user.id])),
    [session.user.id],
  );

  const shiftProgress = todayLog?.dayType === 'working' || todayLog?.dayType === 'wfh'
    ? Math.min(100, todayLog.effectivePct)
    : 0;

  const flash = (msg: string) => {
    setToast(msg);
    setMenuId(null);
    setDetail(null);
  };

  const openWfh = (prefillDate?: string) => {
    setMenuId(null);
    if (prefillDate) {
      setWfhFrom(prefillDate);
      setWfhTo(prefillDate);
    }
    setWfhOpen(true);
  };

  const openPartial = (prefillDate?: string) => {
    setMenuId(null);
    if (prefillDate) setPartialDate(prefillDate);
    setPartialOpen(true);
  };

  const wfhDays = daySpanLabel(wfhFrom, wfhTo);

  return (
    <PageLayout>
      <PageHeader
        title="Attendance pulse"
        subtitle={
          session.isEmployee
            ? `Your attendance · ${session.branchName || session.user.branch}`
            : session.isBranchAdmin
              ? `${session.branchName} · see every employee’s attendance`
              : `${session.organization.name} · attendance across all branches`
        }
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Attendance' }]}
        actions={
          <Checkbox
            label="24-hour format"
            checked={use24}
            onCheckedChange={setUse24}
            align="center"
          />
        }
      />

      {toast && (
        <div className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          {toast}
        </div>
      )}

      {/* Bento overview — unique composition */}
      <div className="mb-6 grid gap-4 xl:grid-cols-12">
        {/* Me vs Team pulse */}
        <Card className="overflow-hidden xl:col-span-4">
          <CardContent className="pt-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">
                Rhythm · {attendancePulseStats.periodLabel}
              </p>
              <select className="rounded-lg border border-surface-200 bg-surface-50 px-2 py-1 text-xs text-surface-600">
                <option>Last week</option>
                <option>This month</option>
              </select>
            </div>
            <div className="space-y-3">
              {(isEmployee
                ? [{ label: 'You', ...attendancePulseStats.me, accent: true }]
                : [
                    { label: 'You', ...attendancePulseStats.me, accent: true },
                    {
                      label: session.isBranchAdmin ? 'Branch' : 'Team',
                      ...attendancePulseStats.team,
                      accent: false,
                    },
                  ]
              ).map((row) => (
                <div
                  key={row.label}
                  className={cn(
                    'grid grid-cols-1 gap-2 rounded-2xl px-3 py-3 sm:grid-cols-[72px_1fr_1fr] sm:items-center sm:gap-3',
                    row.accent ? 'bg-brand-50/80' : 'bg-surface-50',
                  )}
                >
                  <p className="text-sm font-semibold text-surface-800">{row.label}</p>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">Avg / day</p>
                    <p className="font-display text-lg font-semibold text-surface-900">{row.avgHrs}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-surface-400">On-time</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                        <div
                          className={cn('h-full rounded-full', row.accent ? 'bg-brand-600' : 'bg-surface-400')}
                          style={{ width: `${row.onTimePct}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-surface-800">{row.onTimePct}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Shift ribbon */}
        <Card className="xl:col-span-5">
          <CardContent className="pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-surface-400">
              This week · shift flow
            </p>
            <div className="-mx-1 mb-5 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-thin sm:mx-0 sm:gap-2 sm:px-0">
              {WEEK_DAYS.map((d) => {
                const active = d.key === selectedDay;
                const isFuture = d.key > appToday;
                return (
                  <button
                    key={d.key}
                    type="button"
                    disabled={isFuture}
                    onClick={() => setSelectedDay(d.key)}
                    className={cn(
                      'flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-2xl text-xs font-semibold transition sm:h-11 sm:w-11',
                      active && 'bg-brand-700 text-white shadow-sm',
                      !active && !isFuture && 'bg-surface-50 text-surface-600 hover:bg-brand-50',
                      isFuture && 'cursor-not-allowed bg-surface-50/50 text-surface-300',
                    )}
                  >
                    <span className="text-[10px] opacity-70">{d.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl border border-surface-100 bg-gradient-to-br from-surface-50 to-white p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium text-surface-800">
                  {todayLog?.shiftLabel ?? 'No shift'}
                </span>
                <span className="tabular-nums text-surface-500">
                  {todayLog?.effectiveHours ?? '—'} logged
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-surface-100">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-brand-600 to-cyan-400 transition-[width] duration-500 ease-out"
                  style={{ width: `${shiftProgress}%` }}
                />
                {todayLog?.segments
                  ?.filter((s) => s.kind === 'break')
                  .map((s, i) => (
                    <div
                      key={i}
                      className="absolute top-1/2 z-10 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-surface-200"
                      style={{ left: `${(s.startPct + s.endPct) / 2}%` }}
                      title="Break"
                    >
                      <FreeBreakfastOutlinedIcon className="!text-[12px] text-surface-500" />
                    </div>
                  ))}
              </div>
              <div className="mt-3 flex justify-between text-[11px] text-surface-400">
                <span>{todayLog?.shiftStart || '09:00'}</span>
                <span className="inline-flex items-center gap-1">
                  <FreeBreakfastOutlinedIcon className="!text-[12px]" />
                  Break {todayLog?.breakTaken ?? '0h 0m'}
                </span>
                <span>{todayLog?.shiftEnd || '18:00'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Live actions */}
        <Card className="relative overflow-hidden xl:col-span-3">
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-brand-100/60" />
          <CardContent className="relative flex h-full flex-col justify-between pt-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-surface-400">Now</p>
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums tracking-tight text-surface-900">
                {formatClock(now, use24)}
              </p>
              <p className="mt-1 text-sm text-surface-500">
                {now.toLocaleDateString('en-GB', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
              <p className="mt-2 text-xs text-surface-400">
                {fullName(session.user.firstName, session.user.lastName)}
              </p>
            </div>
            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => openWfh(appToday)}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-medium text-brand-700 transition hover:bg-brand-50 active:scale-[0.98]"
              >
                <HomeWorkOutlinedIcon className="!text-[18px]" /> Work From Home
              </button>
              <button
                type="button"
                onClick={() => openPartial(appToday)}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-medium text-brand-700 transition hover:bg-brand-50 active:scale-[0.98]"
              >
                <TimelapseOutlinedIcon className="!text-[18px]" /> Partial day
              </button>
              <button
                type="button"
                onClick={() => flash('Attendance policy · mock preview')}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-medium text-surface-600 transition hover:bg-surface-50 active:scale-[0.98]"
              >
                <PolicyOutlinedIcon className="!text-[18px]" /> Attendance policy
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Log / calendar / requests */}
      <Card>
        <Tabs
          activeId={viewTab}
          onChange={setViewTab}
          items={[
            {
              id: 'log',
              label: 'My log',
              content: (
                <div className="space-y-4 p-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {PERIODS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPeriod(p.id)}
                          className={cn(
                            'rounded-full px-3 py-1.5 text-xs font-semibold transition',
                            period === p.id
                              ? 'bg-brand-700 text-white'
                              : 'bg-surface-50 text-surface-600 hover:bg-surface-100',
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-surface-400">
                      Showing {myLogs.length} days · personal clock-ins
                    </p>
                  </div>

                  <div className="space-y-3 md:hidden">
                    {myLogs.map((log) => {
                      const off = log.dayType === 'weekly_off' || log.dayType === 'holiday';
                      return (
                        <div
                          key={log.id}
                          className={cn(
                            'rounded-xl border border-surface-200 bg-white p-4',
                            off && 'bg-amber-50/40',
                          )}
                        >
                          <div className="mb-3 flex items-start justify-between gap-2 border-b border-surface-100 pb-3">
                            <div>
                              <p className="font-medium text-surface-800">
                                {new Date(log.date + 'T12:00:00').toLocaleDateString('en-GB', {
                                  weekday: 'short',
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </p>
                              {log.dayType === 'wfh' && (
                                <p className="mt-0.5 text-[11px] font-medium text-brand-700">WFH</p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setDetail(log)}
                              className="rounded-lg p-1.5 text-surface-500 transition hover:bg-surface-100 hover:text-brand-700"
                              title="View punches"
                            >
                              <EventNoteOutlinedIcon className="!text-[18px]" />
                            </button>
                          </div>
                          <dl className="space-y-2 text-sm">
                            <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                              <dt className="text-surface-500">Day map</dt>
                              <dd className="text-right"><DayMap log={log} /></dd>
                            </div>
                            <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                              <dt className="text-surface-500">Effective</dt>
                              <dd className="text-right">
                                {off ? '—' : (
                                  <EffectiveMeter
                                    hours={log.effectiveHours}
                                    pct={log.effectivePct}
                                    incomplete={log.incomplete}
                                  />
                                )}
                              </dd>
                            </div>
                            {!off && (
                              <>
                                <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                                  <dt className="text-surface-500">Break</dt>
                                  <dd className="text-right tabular-nums text-surface-700">{log.breakTaken}</dd>
                                </div>
                                <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                                  <dt className="text-surface-500">Gross</dt>
                                  <dd className="text-right tabular-nums text-surface-700">{log.grossHours}</dd>
                                </div>
                                <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                                  <dt className="text-surface-500">Arrival</dt>
                                  <dd className="text-right"><ArrivalCell log={log} /></dd>
                                </div>
                              </>
                            )}
                          </dl>
                          {!off && (
                            <div className="mt-3 flex flex-wrap gap-2 border-t border-surface-100 pt-3">
                              <Button variant="outline" size="sm" onClick={() => openWfh(log.date)}>
                                WFH
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openPartial(log.date)}>
                                Partial
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden overflow-x-auto rounded-2xl border border-surface-100 md:block">
                    <table className="w-full min-w-[980px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-surface-100 bg-surface-50/80 text-[11px] uppercase tracking-wide text-surface-500">
                          <th className="px-4 py-3 font-semibold">Date</th>
                          <th className="px-4 py-3 font-semibold">Day map</th>
                          <th className="px-4 py-3 font-semibold">Effective</th>
                          <th className="px-4 py-3 font-semibold">Break</th>
                          <th className="px-4 py-3 font-semibold">Gross</th>
                          <th className="px-4 py-3 font-semibold">Arrival</th>
                          <th className="px-4 py-3 font-semibold">Log</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myLogs.map((log) => {
                          const off = log.dayType === 'weekly_off' || log.dayType === 'holiday';
                          return (
                            <tr
                              key={log.id}
                              className={cn(
                                'border-b border-surface-50 transition hover:bg-brand-50/30',
                                off && 'bg-amber-50/40',
                              )}
                            >
                              <td className="px-4 py-3.5">
                                <p className="font-medium text-surface-800">
                                  {new Date(log.date + 'T12:00:00').toLocaleDateString('en-GB', {
                                    weekday: 'short',
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </p>
                                {log.dayType === 'wfh' && (
                                  <p className="mt-0.5 text-[11px] font-medium text-brand-700">WFH</p>
                                )}
                              </td>
                              <td className="px-4 py-3.5">
                                <DayMap log={log} />
                              </td>
                              <td className="px-4 py-3.5">
                                {off ? (
                                  <span className="text-surface-400">—</span>
                                ) : (
                                  <EffectiveMeter
                                    hours={log.effectiveHours}
                                    pct={log.effectivePct}
                                    incomplete={log.incomplete}
                                  />
                                )}
                              </td>
                              <td className="px-4 py-3.5 tabular-nums text-surface-600">
                                {off ? '—' : log.breakTaken}
                              </td>
                              <td className="px-4 py-3.5 tabular-nums text-surface-600">
                                {off ? '—' : log.grossHours}
                              </td>
                              <td className="px-4 py-3.5">
                                <ArrivalCell log={log} />
                              </td>
                              <td className="relative px-4 py-3.5">
                                <div className="flex items-center gap-1" ref={menuId === log.id ? menuRef : undefined}>
                                  <button
                                    type="button"
                                    onClick={() => setDetail(log)}
                                    className="rounded-lg p-1.5 text-surface-500 transition hover:bg-surface-100 hover:text-brand-700"
                                    title="View punches"
                                  >
                                    <EventNoteOutlinedIcon className="!text-[18px]" />
                                  </button>
                                  {!off && (
                                    <button
                                      type="button"
                                      onClick={() => setMenuId(menuId === log.id ? null : log.id)}
                                      className="rounded-lg p-1.5 text-surface-500 transition hover:bg-surface-100"
                                    >
                                      <MoreHorizIcon className="!text-[18px]" />
                                    </button>
                                  )}
                                  {menuId === log.id && (
                                    <div className="absolute right-4 top-12 z-20 w-52 overflow-hidden rounded-xl border border-surface-200 bg-white py-1 shadow-[var(--shadow-elevated)]">
                                      <button
                                        type="button"
                                        onClick={() => flash('Regularization started (mock)')}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-surface-700 transition hover:bg-surface-50"
                                      >
                                        <EditOutlinedIcon className="!text-[16px] text-surface-400" />
                                        Regularize
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openWfh(log.date)}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-surface-700 transition hover:bg-surface-50"
                                      >
                                        <HomeWorkOutlinedIcon className="!text-[16px] text-surface-400" />
                                        Apply WFH request
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openPartial(log.date)}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-surface-700 transition hover:bg-surface-50"
                                      >
                                        <TimelapseOutlinedIcon className="!text-[16px] text-surface-400" />
                                        Apply partial day
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => flash('Leave request opened (mock)')}
                                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-surface-700 transition hover:bg-surface-50"
                                      >
                                        <BeachAccessOutlinedIcon className="!text-[16px] text-surface-400" />
                                        Request leave
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
            },
            ...(!isEmployee
              ? [
                  {
                    id: 'team',
                    label: session.isBranchAdmin ? 'Branch attendance' : 'Org attendance',
                    content: (
                <div className="space-y-4 p-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-surface-800">
                        {session.isBranchAdmin
                          ? `${session.branchName} · all employees`
                          : `${session.organization.name} · all branches`}
                      </p>
                      <p className="text-xs text-surface-500">
                        {teamRows.length} people · {formatDate(selectedDay)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEK_DAYS.filter((d) => d.key <= appToday).map((d) => (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setSelectedDay(d.key)}
                          className={cn(
                            'rounded-full px-2.5 py-1 text-xs font-semibold transition',
                            selectedDay === d.key
                              ? 'bg-brand-700 text-white'
                              : 'bg-surface-50 text-surface-600 hover:bg-surface-100',
                          )}
                        >
                          {d.full}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 md:hidden">
                    {teamRows.map(({ employee, log }) => {
                      const off = log.dayType === 'weekly_off' || log.dayType === 'holiday';
                      const name = fullName(employee.firstName, employee.lastName);
                      return (
                        <button
                          key={employee.id}
                          type="button"
                          onClick={() => setDetail(log)}
                          className={cn(
                            'w-full rounded-xl border border-surface-200 bg-white p-4 text-left transition hover:border-brand-200 hover:shadow-sm',
                            off && 'bg-amber-50/40',
                          )}
                        >
                          <div className="mb-3 flex items-center gap-2.5 border-b border-surface-100 pb-3">
                            <Avatar name={name} src={employee.avatar} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-surface-800">{name}</p>
                              <p className="text-xs text-surface-500">{employee.department}</p>
                            </div>
                            <StatusChip
                              status={
                                log.dayType === 'wfh'
                                  ? 'Work From Home'
                                  : log.dayType === 'leave'
                                    ? 'On Leave'
                                    : log.dayType === 'weekly_off'
                                      ? 'Weekend'
                                      : log.arrivalStatus === 'late'
                                        ? 'Late'
                                        : 'Present'
                              }
                            />
                          </div>
                          <dl className="space-y-2 text-sm">
                            <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                              <dt className="text-surface-500">Branch</dt>
                              <dd className="text-right text-surface-700">{employee.branch}</dd>
                            </div>
                            <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                              <dt className="text-surface-500">Day map</dt>
                              <dd className="text-right"><DayMap log={log} /></dd>
                            </div>
                            {!off && log.dayType !== 'leave' && (
                              <>
                                <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                                  <dt className="text-surface-500">Effective</dt>
                                  <dd className="flex justify-end">
                                    <EffectiveMeter
                                      hours={log.effectiveHours}
                                      pct={log.effectivePct}
                                      incomplete={log.incomplete}
                                    />
                                  </dd>
                                </div>
                                <div className="grid grid-cols-[minmax(0,38%)_1fr] gap-2">
                                  <dt className="text-surface-500">Arrival</dt>
                                  <dd className="text-right"><ArrivalCell log={log} /></dd>
                                </div>
                              </>
                            )}
                          </dl>
                          <p className="mt-3 border-t border-surface-100 pt-3 text-sm font-medium text-brand-700">
                            View log
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden overflow-x-auto rounded-2xl border border-surface-100 md:block">
                    <table className="w-full min-w-[900px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-surface-100 bg-surface-50/80 text-[11px] uppercase tracking-wide text-surface-500">
                          <th className="px-4 py-3 font-semibold">Employee</th>
                          <th className="px-4 py-3 font-semibold">Branch</th>
                          <th className="px-4 py-3 font-semibold">Day map</th>
                          <th className="px-4 py-3 font-semibold">Effective</th>
                          <th className="px-4 py-3 font-semibold">Arrival</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                          <th className="px-4 py-3 font-semibold">Log</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teamRows.map(({ employee, log }) => {
                          const off = log.dayType === 'weekly_off' || log.dayType === 'holiday';
                          const name = fullName(employee.firstName, employee.lastName);
                          return (
                            <tr
                              key={employee.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => setDetail(log)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setDetail(log);
                                }
                              }}
                              className={cn(
                                'cursor-pointer border-b border-surface-50 transition hover:bg-brand-50/30',
                                off && 'bg-amber-50/40',
                              )}
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <Avatar name={name} src={employee.avatar} size="sm" />
                                  <div>
                                    <p className="font-medium text-surface-800">{name}</p>
                                    <p className="text-xs text-surface-500">{employee.department}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-surface-600">{employee.branch}</td>
                              <td className="px-4 py-3">
                                <DayMap log={log} />
                              </td>
                              <td className="px-4 py-3">
                                {off || log.dayType === 'leave' ? (
                                  <span className="text-surface-400">—</span>
                                ) : (
                                  <EffectiveMeter
                                    hours={log.effectiveHours}
                                    pct={log.effectivePct}
                                    incomplete={log.incomplete}
                                  />
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <ArrivalCell log={log} />
                              </td>
                              <td className="px-4 py-3">
                                <StatusChip
                                  status={
                                    log.dayType === 'wfh'
                                      ? 'Work From Home'
                                      : log.dayType === 'leave'
                                        ? 'On Leave'
                                        : log.dayType === 'weekly_off'
                                          ? 'Weekend'
                                          : log.arrivalStatus === 'late'
                                            ? 'Late'
                                            : 'Present'
                                  }
                                />
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className="inline-flex rounded-lg p-1.5 text-surface-500 transition hover:bg-surface-100 hover:text-brand-700"
                                  title="View punches"
                                >
                                  <EventNoteOutlinedIcon className="!text-[18px]" />
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
                  },
                ]
              : []),
            {
              id: 'calendar',
              label: 'Calendar',
              content: (
                <div className="p-1">
                  <div className="mb-4 flex flex-wrap gap-3">
                    {attendanceCalendarLegend.map((l) => (
                      <span key={l.label} className="inline-flex items-center gap-1.5 text-xs text-surface-600">
                        <span className={`h-2.5 w-2.5 rounded-full ${l.colorClass}`} />
                        {l.label}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                      const date = `${getAttendanceMonthPrefix()}-${String(day).padStart(2, '0')}`;
                      const log = myLogs.find((l) => l.date === date);
                      const tone =
                        log?.dayType === 'weekly_off'
                          ? 'bg-surface-100'
                          : log?.dayType === 'wfh'
                            ? 'border-cyan-200 bg-cyan-50'
                            : log?.arrivalStatus === 'late'
                              ? 'border-warning-200 bg-warning-50/50'
                              : log
                                ? 'border-brand-100 bg-brand-50/40'
                                : 'bg-white';
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => log && setDetail(log)}
                          className={cn(
                            'aspect-square rounded-lg border border-surface-100 p-1 text-left transition hover:shadow-sm sm:rounded-xl sm:p-2',
                            tone,
                          )}
                        >
                          <span className="text-xs font-semibold text-surface-800 sm:text-sm">{day}</span>
                          {log && (
                            <span className="mt-0.5 block truncate text-[9px] text-surface-500 sm:mt-1 sm:text-[10px]">
                              {log.dayType === 'weekly_off'
                                ? 'Off'
                                : log.effectiveHours || log.dayType.toUpperCase()}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ),
            },
            {
              id: 'requests',
              label: 'Requests',
              content: (
                <div className="space-y-3 p-1">
                  <p className="text-sm text-surface-500">
                    My requests · {scopedRequests.length} total (past & upcoming)
                  </p>
                  {scopedRequests.length === 0 && (
                    <p className="py-8 text-center text-sm text-surface-500">
                      You have no attendance requests yet.
                    </p>
                  )}
                  {scopedRequests.map((req) => (
                    <div
                      key={req.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-100 px-4 py-3"
                    >
                      <div>
                        <p className="font-medium text-surface-800">{req.type}</p>
                        <p className="text-xs text-surface-500">
                          {formatDate(req.date)} · {req.reason}
                        </p>
                      </div>
                      <StatusChip status={req.status} />
                    </div>
                  ))}
                </div>
              ),
            },
          ]}
        />
      </Card>

      {/* Punch detail drawer */}
      <Drawer
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={
          detail
            ? (() => {
                const emp = getEmployeeById(detail.employeeId);
                if (emp) return fullName(emp.firstName, emp.lastName);
                return detail.shiftLabel;
              })()
            : 'Day detail'
        }
        description={
          detail
            ? (() => {
                const emp = getEmployeeById(detail.employeeId);
                const parts = [
                  formatDate(detail.date),
                  emp?.department,
                  detail.locationLabel || emp?.branch,
                ].filter(Boolean);
                return parts.join(' · ');
              })()
            : undefined
        }
        footer={
          detail && detail.dayType !== 'weekly_off' && detail.dayType !== 'leave' ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                variant="outline"
                leftIcon={<EditOutlinedIcon className="!text-[16px]" />}
                onClick={() => flash('Regularization started (mock)')}
              >
                Regularize
              </Button>
              <Button
                leftIcon={<TimelapseOutlinedIcon className="!text-[16px]" />}
                onClick={() => {
                  const d = detail.date;
                  setDetail(null);
                  openPartial(d);
                }}
              >
                Partial day
              </Button>
            </div>
          ) : (
            <Button fullWidth onClick={() => setDetail(null)}>
              Close
            </Button>
          )
        }
      >
        {detail && (
          <div className="space-y-5">
            {(() => {
              const emp = getEmployeeById(detail.employeeId);
              const name = emp
                ? fullName(emp.firstName, emp.lastName)
                : detail.shiftLabel;
              return (
                <div className="flex items-center gap-3 rounded-xl border border-surface-100 bg-surface-50/80 px-3 py-3">
                  <Avatar name={name} src={emp?.avatar} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-surface-900">
                      {name}
                    </p>
                    <p className="truncate text-xs text-surface-500">
                      {emp?.designation || detail.shiftLabel}
                      {emp?.branch ? ` · ${emp.branch}` : ''}
                    </p>
                  </div>
                </div>
              );
            })()}

            {detail.dayType === 'weekly_off' ? (
              <p className="rounded-xl bg-surface-50 px-4 py-6 text-center text-sm text-surface-600">
                {detail.note || 'Weekly-off'}
              </p>
            ) : detail.dayType === 'leave' ? (
              <p className="rounded-xl bg-info-50 px-4 py-6 text-center text-sm text-info-800">
                {detail.note || 'On leave'}
              </p>
            ) : (
              <>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
                    Day map
                  </p>
                  <DayMap log={detail} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-surface-100 px-3 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-surface-400">
                      Effective time
                    </p>
                    <div className="mt-2">
                      <EffectiveMeter
                        hours={detail.effectiveHours}
                        pct={detail.effectivePct}
                        incomplete={detail.incomplete}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-surface-100 px-3 py-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-surface-400">
                      Arrival
                    </p>
                    <div className="mt-2">
                      <ArrivalCell log={detail} />
                    </div>
                    {detail.punches.find((p) => p.type === 'in' && !p.missing)?.time ? (
                      <p className="mt-1 text-xs tabular-nums text-surface-500">
                        In · {detail.punches.find((p) => p.type === 'in' && !p.missing)?.time}
                      </p>
                    ) : null}
                  </div>
                </div>

                {(detail.breakTaken || detail.grossHours) && (
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-surface-50 px-3 py-2.5">
                      <p className="text-[11px] text-surface-400">Break</p>
                      <p className="mt-0.5 font-semibold tabular-nums text-surface-800">
                        {detail.breakTaken || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-surface-50 px-3 py-2.5">
                      <p className="text-[11px] text-surface-400">Gross</p>
                      <p className="mt-0.5 font-semibold tabular-nums text-surface-800">
                        {detail.grossHours || '—'}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-surface-400">
                    Punch trail
                  </p>
                  <ul className="space-y-2">
                    {detail.punches.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center gap-3 rounded-xl border border-surface-100 px-3 py-2.5"
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg',
                            p.type === 'in' ? 'bg-success-50 text-success-600' : 'bg-danger-50 text-danger-600',
                          )}
                        >
                          {p.type === 'in' ? (
                            <SouthWestIcon className="!text-[16px]" />
                          ) : (
                            <NorthEastIcon className="!text-[16px]" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-surface-800">
                            {p.type === 'in' ? 'Punch in' : 'Punch out'}
                          </p>
                          <p className="truncate text-xs text-surface-500">{p.location}</p>
                        </div>
                        {p.missing ? (
                          <span className="text-xs font-semibold uppercase text-danger-600">Missing</span>
                        ) : (
                          <span className="tabular-nums text-sm text-surface-700">{p.time}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                {detail.note && (
                  <p className="rounded-xl bg-warning-50 px-3 py-2 text-xs text-warning-800">{detail.note}</p>
                )}
              </>
            )}
          </div>
        )}
      </Drawer>

      {/* WFH request — unique composition */}
      <Modal
        open={wfhOpen}
        onClose={() => setWfhOpen(false)}
        title="Remote day request"
        description="Plan WFH within policy windows"
        size="md"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => setWfhOpen(false)}>
              Cancel
            </Button>
            <Button
              className="w-full sm:w-auto"
              onClick={() => {
                setWfhOpen(false);
                flash(`WFH submitted · ${wfhDays || 0} day(s) (mock)`);
                setWfhNote('');
              }}
            >
              Submit request
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:gap-3">
            <DatePicker
              label="From"
              value={wfhFrom}
              onChange={(e) => setWfhFrom(e.target.value)}
            />
            <div className="flex h-10 items-center justify-center rounded-xl bg-brand-50 px-3 sm:mb-1 sm:min-w-[4.5rem]">
              <span className="font-display text-sm font-semibold tabular-nums text-brand-800">
                {wfhDays}d
              </span>
            </div>
            <DatePicker
              label="To"
              value={wfhTo}
              onChange={(e) => setWfhTo(e.target.value)}
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-surface-100">
            <div className="bg-gradient-to-r from-brand-800 to-cyan-700 px-4 py-3 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-100">
                Branch policy
              </p>
              <p className="mt-1 text-sm leading-relaxed">
                WFH counts on Tue · Wed · Thu · Fri only. Clock-in is still required remotely.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 bg-surface-50 px-4 py-2.5 text-[11px] text-surface-500">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => {
                const ok = ['Tue', 'Wed', 'Thu', 'Fri'].includes(d);
                return (
                  <span
                    key={d}
                    className={cn(
                      'rounded-lg px-2 py-1 font-semibold',
                      ok ? 'bg-brand-100 text-brand-800' : 'bg-white text-surface-400 line-through',
                    )}
                  >
                    {d}
                  </span>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Note</label>
            <textarea
              rows={3}
              value={wfhNote}
              onChange={(e) => setWfhNote(e.target.value)}
              placeholder="Why are you working remotely?"
              className="w-full resize-none rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm text-surface-800 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </div>
          <Input
            label="Notify"
            placeholder="Search manager or teammate"
            value={wfhNotify}
            onChange={(e) => setWfhNotify(e.target.value)}
          />
        </div>
      </Modal>

      {/* Partial day — unique composition */}
      <Modal
        open={partialOpen}
        onClose={() => setPartialOpen(false)}
        title="Short day adjust"
        description="Late arrival or early exit"
        size="md"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:justify-end">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => setPartialOpen(false)}>
              Cancel
            </Button>
            <Button
              className="w-full sm:w-auto"
              onClick={() => {
                setPartialOpen(false);
                flash(
                  `Partial day · ${partialKind === 'late' ? 'late by' : 'leave early'} ${partialMins}m (mock)`,
                );
                setPartialNote('');
              }}
            >
              Submit request
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <DatePicker
            label="Select date"
            value={partialDate}
            onChange={(e) => setPartialDate(e.target.value)}
          />

          <div>
            <p className="mb-2 text-sm font-medium text-surface-700">Adjustment type</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  { id: 'late' as const, title: 'Late arrival', hint: 'Coming in after shift start' },
                  { id: 'early' as const, title: 'Leaving early', hint: 'Checkout before shift end' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPartialKind(opt.id)}
                  className={cn(
                    'rounded-2xl border px-3 py-3 text-left transition',
                    partialKind === opt.id
                      ? 'border-brand-400 bg-brand-50 shadow-sm'
                      : 'border-surface-200 bg-white hover:border-surface-300',
                  )}
                >
                  <p className="text-sm font-semibold text-surface-800">{opt.title}</p>
                  <p className="mt-0.5 text-[11px] text-surface-500">{opt.hint}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface-50 px-4 py-3 text-sm text-surface-700">
            <span>
              {partialKind === 'late' ? 'Will come late by' : 'Will leave early by'}
            </span>
            <input
              type="number"
              min={5}
              max={240}
              value={partialMins}
              onChange={(e) => setPartialMins(e.target.value)}
              className="w-16 rounded-lg border border-surface-200 bg-white px-2 py-1.5 text-center font-semibold tabular-nums text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <span>minutes</span>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">Note</label>
            <textarea
              rows={3}
              value={partialNote}
              onChange={(e) => setPartialNote(e.target.value)}
              placeholder="Brief reason for the manager"
              className="w-full resize-none rounded-xl border border-surface-200 bg-white px-3 py-2.5 text-sm text-surface-800 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </div>
          <Input
            label="Notify"
            placeholder="Search manager or teammate"
            value={partialNotify}
            onChange={(e) => setPartialNotify(e.target.value)}
          />
        </div>
      </Modal>
    </PageLayout>
  );
}
