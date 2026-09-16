import { useEffect, useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import {
  eachDayOfInterval,
  endOfWeek,
  format,
  parseISO,
  startOfWeek,
} from 'date-fns';
import { Button, DatePicker, Modal, Select } from '@/components/ui';
import type { SelectOption } from '@/shared/types';
import { appToday, projectPageCopy, timesheetEntries } from '@/shared/data';
import { cn } from '@/shared/utils/cn';

type EntryRow = {
  id: string;
  projectId: string;
  description: string;
  hours: string;
};

function emptyRow(): EntryRow {
  return {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId: '',
    description: '',
    hours: '',
  };
}

export function LogTimeModal({
  open,
  onClose,
  onSubmit,
  projectOptions,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    mode: 'daily' | 'weekly';
    date: string;
    rows: { projectId: string; description: string; hours: number }[];
  }) => void;
  projectOptions: SelectOption[];
}) {
  const [mode, setMode] = useState<'daily' | 'weekly'>('daily');
  const [date, setDate] = useState(appToday);
  const [rows, setRows] = useState<EntryRow[]>([emptyRow()]);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode('daily');
    setDate(appToday);
    setRows([emptyRow()]);
    setToast('');
  }, [open]);

  const totalHours = useMemo(
    () =>
      rows.reduce((sum, r) => {
        const n = Number(r.hours);
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0),
    [rows],
  );

  const weekDays = useMemo(() => {
    const base = parseISO(date || appToday);
    const start = startOfWeek(base, { weekStartsOn: 1 });
    const end = endOfWeek(base, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end })
      .filter((d) => d.getDay() !== 0 && d.getDay() !== 6)
      .map((d) => ({
        key: format(d, 'yyyy-MM-dd'),
        label: format(d, 'EEE'),
        day: format(d, 'd'),
      }));
  }, [date]);

  const weekLabel = useMemo(() => {
    if (weekDays.length === 0) return '';
    const first = parseISO(weekDays[0].key);
    const last = parseISO(weekDays[weekDays.length - 1].key);
    return `Week of ${format(first, 'MMM d')} – ${format(last, 'MMM d, yyyy')}`;
  }, [weekDays]);

  const loggedDates = useMemo(() => {
    const keys = new Set(weekDays.map((d) => d.key));
    return new Set(
      timesheetEntries.filter((e) => keys.has(e.date)).map((e) => e.date),
    );
  }, [weekDays]);

  const projects = [
    { label: projectPageCopy.selectProjectPlaceholder, value: '' },
    ...projectOptions,
  ];

  const updateRow = (id: string, patch: Partial<EntryRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSubmit = () => {
    const valid = rows.filter((r) => r.projectId && r.description.trim() && Number(r.hours) > 0);
    if (valid.length === 0) {
      setToast('Add at least one row with project, description, and hours');
      return;
    }
    onSubmit({
      mode,
      date,
      rows: valid.map((r) => ({
        projectId: r.projectId,
        description: r.description.trim(),
        hours: Number(r.hours),
      })),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Time"
      size="xl"
      compact
      footerClassName="flex-col gap-3 sm:flex-row sm:justify-between sm:items-center"
      footer={
        <>
          <p className="w-full text-center text-sm text-surface-500 sm:w-auto sm:text-left">
            {mode === 'daily'
              ? `Total Hours (Including Existing): ${totalHours}`
              : `Selected Day Hours: ${totalHours}`}
          </p>
          <Button
            className="w-full sm:w-auto"
            leftIcon={<TaskAltOutlinedIcon className="!text-[18px]" />}
            onClick={handleSubmit}
          >
            Submit Timesheet
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-display text-lg font-semibold text-surface-900">Time Entry</h3>
        <div className="flex items-center justify-center gap-2 text-sm sm:justify-end">
          <span className={cn('font-semibold', mode === 'daily' ? 'text-brand-700' : 'text-surface-400')}>
            Daily
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={mode === 'weekly'}
            onClick={() => setMode((m) => (m === 'daily' ? 'weekly' : 'daily'))}
            className={cn(
              'relative h-6 w-11 rounded-full transition',
              mode === 'weekly' ? 'bg-brand-600' : 'bg-surface-200',
            )}
          >
            <span
              className={cn(
                'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition',
                mode === 'weekly' ? 'left-[22px]' : 'left-0.5',
              )}
            />
          </button>
          <span className={cn('font-semibold', mode === 'weekly' ? 'text-brand-700' : 'text-surface-400')}>
            Weekly
          </span>
        </div>
      </div>

      {toast && (
        <div className="mb-3 rounded-xl border border-warning-200 bg-warning-50 px-3 py-2 text-xs text-warning-800">
          {toast}
        </div>
      )}

      {mode === 'daily' ? (
        <div className="mb-4 max-w-xs">
          <DatePicker label="Select Date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      ) : (
        <div className="mb-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-surface-800">{weekLabel}</p>
              <button
                type="button"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
              >
                <CalendarMonthOutlinedIcon className="!text-[14px]" />
                Change Week
              </button>
            </div>
            <Button variant="outline" size="sm">
              Copy to All Days
            </Button>
          </div>
          <div className="mb-2 flex flex-wrap gap-2">
            {weekDays.map((d) => {
              const selected = date === d.key;
              const logged = loggedDates.has(d.key);
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDate(d.key)}
                  className={cn(
                    'relative min-w-[64px] rounded-xl border px-3 py-2 text-center transition',
                    selected
                      ? 'border-brand-400 bg-brand-50 text-brand-800'
                      : logged
                        ? 'border-warning-300 text-surface-800'
                        : 'border-surface-200 text-surface-500',
                  )}
                >
                  {logged && (
                    <span className="absolute left-1/2 top-1 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-warning-500" />
                  )}
                  <p className="text-[10px] font-medium uppercase">{d.label}</p>
                  <p className="text-sm font-semibold tabular-nums">{d.day}</p>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-surface-500">
            {new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {rows.map((row) => (
          <div
            key={row.id}
            className="grid gap-2 rounded-xl border border-surface-100 bg-surface-50/40 p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_88px_36px] lg:items-start"
          >
            <Select
              options={projects}
              value={row.projectId}
              onChange={(e) => updateRow(row.id, { projectId: e.target.value })}
            />
            <div>
              <div className="relative">
                <input
                  value={row.description}
                  maxLength={600}
                  onChange={(e) => updateRow(row.id, { description: e.target.value })}
                  placeholder="What did you work on?"
                  className="w-full rounded-xl border border-surface-200 bg-white py-2.5 pl-3 pr-9 text-sm text-surface-800 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
                />
                <EditOutlinedIcon className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 !text-[16px] text-surface-400" />
              </div>
              <p className="mt-1 text-right text-[10px] text-surface-400">
                {row.description.length}/600 characters
              </p>
            </div>
            <input
              type="number"
              min={0}
              max={24}
              step={0.5}
              value={row.hours}
              onChange={(e) => updateRow(row.id, { hours: e.target.value })}
              placeholder="Hrs"
              className="h-10 w-full rounded-xl border border-surface-200 bg-white px-2 text-center text-sm tabular-nums text-surface-800 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
            <button
              type="button"
              onClick={() =>
                setRows((prev) => (prev.length === 1 ? [emptyRow()] : prev.filter((r) => r.id !== row.id)))
              }
              className="flex h-10 w-9 items-center justify-center rounded-xl text-danger-600 hover:bg-danger-50"
              aria-label="Remove row"
            >
              <DeleteOutlineIcon className="!text-[18px]" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, emptyRow()])}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-surface-300 py-2.5 text-sm font-semibold text-surface-600 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
        >
          <AddIcon className="!text-[18px]" />
          Add Row
        </button>
      </div>
    </Modal>
  );
}
