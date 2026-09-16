import { useMemo, useState, type ReactNode } from 'react';
import { addWeeks, format, parseISO, subWeeks } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Tooltip, TooltipProvider } from '@/components/ui';
import {
  aggregateWeeklyTimesheetData,
  canNavigateToNextTimesheetWeek,
  canNavigateToPrevTimesheetWeek,
  formatTimesheetWeekRange,
  getAppTodayDate,
  getEarliestTimesheetDate,
  getMyTimesheetEntries,
  getTimesheetWeekStart,
  type TimesheetDayProject,
  type TimesheetWeekDay,
  last30DaysTimesheet,
  useSession,
} from '@/shared/data';
import { cn } from '@/shared/utils/cn';

const BAR_MAX_HEIGHT = 128;
const BAR_HEIGHT = Math.round(BAR_MAX_HEIGHT * 0.94);
const BAR_WIDTH = 7;
const NAV_ICON_SIZE = 22;

const BAR_COLORS = {
  weekday: '#e8e6ef',
  weekend: '#8b929e',
  leave: '#fef9c3',
} as const;

function SlideDots({
  count,
  active,
  onSelect,
}: {
  count: number;
  active: number;
  onSelect: (i: number) => void;
}) {
  return (
    <div className="mt-3 flex justify-center gap-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i)}
          className={cn(
            'h-1.5 w-1.5 rounded-full transition',
            i === active ? 'bg-brand-500' : 'bg-surface-300 hover:bg-surface-400',
          )}
          aria-label={`Show chart ${i + 1}`}
        />
      ))}
    </div>
  );
}

function getBarColor(
  projects: TimesheetDayProject[] | undefined,
  isWeekend: boolean,
): string {
  const hasLeave = projects?.some((project) => project.name === 'Leave');
  if (hasLeave) return BAR_COLORS.leave;
  if (isWeekend) return BAR_COLORS.weekend;
  return BAR_COLORS.weekday;
}

function TimesheetProgressBar({
  value,
  projects,
  index = 0,
  isWeekend = false,
  date,
}: {
  value: number;
  projects?: TimesheetDayProject[];
  index?: number;
  isWeekend?: boolean;
  date: string;
}) {
  const tooltipSide = index < 4 ? 'right' : 'left';
  const barColor = getBarColor(projects, isWeekend);

  const tooltipContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontWeight: 600 }}>
        {format(parseISO(date), 'EEE, dd MMM yyyy')}
      </span>
      <span>{value > 0 ? `${value}h logged` : 'No hours logged'}</span>
      {projects && projects.length > 0 ? (
        projects.map((project) => (
          <span key={project.name}>
            {project.name}: {project.hours}h
          </span>
        ))
      ) : null}
    </div>
  );

  return (
    <Tooltip content={tooltipContent} side={tooltipSide}>
      <div
        tabIndex={0}
        role="img"
        aria-label={`${format(parseISO(date), 'EEEE')}: ${value > 0 ? `${value} hours` : 'no hours'}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          height: BAR_MAX_HEIGHT,
          cursor: 'default',
        }}
      >
        <div
          style={{
            width: BAR_WIDTH,
            height: BAR_HEIGHT,
            borderRadius: 9999,
            backgroundColor: barColor,
            transition: 'background-color 0.2s ease',
          }}
        />
      </div>
    </Tooltip>
  );
}

function NavCircle({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full text-white"
      style={{
        width: NAV_ICON_SIZE,
        height: NAV_ICON_SIZE,
        backgroundColor: enabled ? 'var(--color-brand-500)' : 'var(--color-surface-200)',
        color: enabled ? '#fff' : 'var(--color-surface-400)',
      }}
    >
      {children}
    </span>
  );
}

function WeeklyBarSlide({
  weekDays,
  weekStart,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
}: {
  weekDays: TimesheetWeekDay[];
  weekStart: Date;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex h-full min-h-[248px] flex-col justify-center">
      {/* Bars + day labels — centered */}
      <div className="flex items-end justify-center gap-2">
        {weekDays.map((day, index) => (
          <div
            key={day.date}
            className="flex w-5 flex-col items-center"
          >
            <TimesheetProgressBar
              value={day.hours}
              projects={day.projects}
              index={index}
              isWeekend={day.isWeekend}
              date={day.date}
            />
            <span className="pt-1 text-[10px] font-medium text-surface-900">
              {day.day}
            </span>
          </div>
        ))}
      </div>

      {/* Date range — centered under chart, above nav */}
      <p className="mt-4 text-center text-sm font-bold tracking-tight text-surface-900">
        {formatTimesheetWeekRange(weekStart)}
      </p>

      {/* Prev / Next — centered under date (icon outside text) */}
      <div className="mt-3 flex items-center justify-center gap-6">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => canGoPrev && onPrev()}
          className={cn(
            'inline-flex items-center gap-1.5 text-xs font-medium transition active:scale-[0.97]',
            canGoPrev ? 'text-surface-900' : 'cursor-not-allowed text-surface-300',
          )}
        >
          <NavCircle enabled={canGoPrev}>
            <ChevronLeft size={12} strokeWidth={2.5} />
          </NavCircle>
          Prev 7 days
        </button>

        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => canGoNext && onNext()}
          className={cn(
            'inline-flex items-center gap-1.5 text-xs font-medium transition active:scale-[0.97]',
            canGoNext ? 'text-surface-900' : 'cursor-not-allowed text-surface-300',
          )}
        >
          Next 7 days
          <NavCircle enabled={canGoNext}>
            <ChevronRight size={12} strokeWidth={2.5} />
          </NavCircle>
        </button>
      </div>
    </div>
  );
}

function TimesheetRing({
  cx,
  cy,
  radius,
  stroke,
  pct,
  color,
  trackColor,
}: {
  cx: number;
  cy: number;
  radius: number;
  stroke: number;
  pct: number;
  color: string;
  trackColor: string;
}) {
  const normalized = radius - stroke / 2;
  const circumference = 2 * Math.PI * normalized;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <>
      <circle
        cx={cx}
        cy={cy}
        r={normalized}
        fill="none"
        stroke={trackColor}
        strokeWidth={stroke}
        opacity={0.55}
      />
      <circle
        cx={cx}
        cy={cy}
        r={normalized}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </>
  );
}

function TimesheetDonutSlide() {
  const data = last30DaysTimesheet;
  const centerPct = Math.round(data.submittedPct);
  const { pending, projects } = data;
  const chartSize = 172;
  const center = chartSize / 2;

  const tooltipContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, lineHeight: 1.45 }}>
      <span style={{ fontWeight: 600, color: '#0f172a' }}>Pending timesheets</span>
      <span>
        {pending.daysPending} of {pending.workingDays} working days
      </span>
      <span style={{ fontWeight: 600, marginTop: 2, color: '#0f172a' }}>Pending hours</span>
      <span>
        {pending.hoursPending.toFixed(1)}h of {pending.hoursTotal.toFixed(1)}h
      </span>
      <span style={{ fontWeight: 600, marginTop: 2, color: '#0f172a' }}>Pending percentage</span>
      <span>{pending.pct.toFixed(1)}%</span>
    </div>
  );

  const ringConfigs = [
    {
      radius: 78,
      stroke: 10,
      pct: projects[0]?.pct ?? 0,
      color: projects[0]?.color ?? '#a78bfa',
      trackColor: projects[0]?.trackColor ?? '#ede9fe',
    },
    {
      radius: 60,
      stroke: 10,
      pct: projects[1]?.pct ?? 0,
      color: projects[1]?.color ?? '#fb7185',
      trackColor: projects[1]?.trackColor ?? '#ffe4e6',
    },
    {
      radius: 42,
      stroke: 10,
      pct: pending.pct,
      color: pending.color,
      trackColor: pending.trackColor,
    },
  ];

  const legendItems = [
    ...projects.map((project) => ({
      key: project.code,
      label: project.label,
      pct: project.pct,
      color: project.color,
    })),
    {
      key: pending.label,
      label: pending.label,
      pct: pending.pct,
      color: pending.color,
    },
  ];

  return (
    <div className="flex h-full min-h-[248px] flex-col justify-center">
      <div className="flex flex-col items-center gap-4">
        <Tooltip content={tooltipContent} side="top">
          <div
            tabIndex={0}
            role="img"
            aria-label={`Last 30 days timesheet: ${centerPct}% submitted, ${pending.pct}% pending`}
            className="relative cursor-default"
            style={{ width: chartSize, height: chartSize }}
          >
            <svg width={chartSize} height={chartSize} viewBox={`0 0 ${chartSize} ${chartSize}`}>
              <g transform={`rotate(-90 ${center} ${center})`}>
                {ringConfigs.map((ring) => (
                  <TimesheetRing
                    key={ring.radius}
                    cx={center}
                    cy={center}
                    radius={ring.radius}
                    stroke={ring.stroke}
                    pct={ring.pct}
                    color={ring.color}
                    trackColor={ring.trackColor}
                  />
                ))}
              </g>
              <text
                x={center}
                y={center}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--color-surface-900)"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                {centerPct}%
              </text>
            </svg>
          </div>
        </Tooltip>

        <div className="grid w-full max-w-[260px] grid-cols-3 gap-1">
          {legendItems.map((item) => (
            <div
              key={item.key}
              className="flex flex-col items-center gap-1 rounded-xl px-1 py-1.5"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-[10px] font-semibold text-surface-500">
                {item.label}
              </span>
              <span
                className="text-[11px] font-bold tabular-nums"
                style={{ color: item.color }}
              >
                {item.pct.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WeeklyHoursCard() {
  const { session } = useSession();
  const [slide, setSlide] = useState(0);
  const [weekStart, setWeekStart] = useState(() => getTimesheetWeekStart());

  const myEntries = useMemo(() => getMyTimesheetEntries(session), [session]);
  const minDate = useMemo(() => getEarliestTimesheetDate(myEntries), [myEntries]);
  const today = useMemo(() => getAppTodayDate(), []);

  const weekDays = useMemo(
    () => aggregateWeeklyTimesheetData(myEntries, weekStart),
    [myEntries, weekStart],
  );

  const canGoPrev = useMemo(
    () => canNavigateToPrevTimesheetWeek(weekStart, minDate),
    [weekStart, minDate],
  );

  const canGoNext = useMemo(
    () => canNavigateToNextTimesheetWeek(weekStart, today),
    [weekStart, today],
  );

  return (
    <TooltipProvider>
      <div>
        <h2 className="mb-3 flex h-8 items-center font-display text-lg font-semibold text-surface-900">
          {slide === 0 ? 'Weekly Timesheet' : 'Last 30 Days'}
        </h2>
        <div className="dashboard-timesheet-card flex flex-col rounded-2xl bg-white px-5 py-5">
          <div className="min-h-[248px]">
            {slide === 0 ? (
              <WeeklyBarSlide
                weekDays={weekDays}
                weekStart={weekStart}
                canGoPrev={canGoPrev}
                canGoNext={canGoNext}
                onPrev={() => setWeekStart((current) => subWeeks(current, 1))}
                onNext={() => setWeekStart((current) => addWeeks(current, 1))}
              />
            ) : (
              <TimesheetDonutSlide />
            )}
          </div>
          <SlideDots count={2} active={slide} onSelect={setSlide} />
        </div>
      </div>
    </TooltipProvider>
  );
}
