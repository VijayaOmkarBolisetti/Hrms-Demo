import { useEffect, useMemo, useState } from 'react';
import {
  Button,
  DatePicker,
  Modal,
  Select,
  StatusChip,
} from '@/components/ui';
import type { LeaveRequest } from '@/shared/types';
import {
  defaultLeaveType,
  leaveTypeOptions,
  useSession,
} from '@/shared/data';
import { cn, formatDate } from '@/shared/utils/cn';

function dayCount(from: string, to: string) {
  if (!from || !to) return 0;
  const a = new Date(from + 'T00:00:00');
  const b = new Date(to + 'T00:00:00');
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000) + 1);
}

export type LeaveIntimatePayload = {
  leaveType: string;
  from: string;
  to: string;
  reason: string;
  intimateVia: 'branch' | 'project';
  intimateTargetId: string;
  intimateTargetName: string;
};

export function LeaveIntimationModal({
  open,
  onClose,
  onSubmit,
  upcomingLeaves,
  initialType = defaultLeaveType,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: LeaveIntimatePayload) => void;
  upcomingLeaves: LeaveRequest[];
  initialType?: string;
}) {
  const { session } = useSession();
  const branchId = session.branchId ?? session.user.branchId ?? '';
  const branchName = session.branchName ?? session.user.branch ?? 'My branch';

  const [tab, setTab] = useState<'intimate' | 'leaves'>('intimate');
  const [leaveType, setLeaveType] = useState(initialType);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');

  const days = useMemo(() => dayCount(from, to), [from, to]);

  useEffect(() => {
    if (!open) return;
    setLeaveType(initialType);
    setFrom('');
    setTo('');
    setReason('');
    setTab('intimate');
  }, [open, initialType]);

  const handleSubmit = () => {
    if (!from || !to || !reason.trim() || !branchId) return;
    onSubmit({
      leaveType,
      from,
      to,
      reason: reason.trim(),
      intimateVia: 'branch',
      intimateTargetId: branchId,
      intimateTargetName: branchName,
    });
    onClose();
  };

  const canSubmit = Boolean(from && to && reason.trim() && branchId && days > 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Intimate Leave / WFH"
      size="lg"
      footer={
        tab === 'intimate' ? (
          <>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!canSubmit}>
              Submit
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="mb-4 flex gap-2 border-b border-surface-100 pb-3">
        {(
          [
            { id: 'intimate', label: 'Intimate' },
            { id: 'leaves', label: 'My leaves' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition',
              tab === t.id
                ? 'bg-brand-50 text-brand-800'
                : 'text-surface-500 hover:bg-surface-50 hover:text-surface-700',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'intimate' ? (
        <div className="space-y-4">
          <Select
            label="Leave type"
            required
            options={leaveTypeOptions}
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value)}
          />

          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
            <DatePicker label="From" value={from} onChange={(e) => setFrom(e.target.value)} />
            <div className="flex h-10 items-center justify-center rounded-xl bg-surface-50 px-3 sm:mb-1 sm:min-w-[3.75rem] sm:px-2">
              <span className="text-xs font-semibold tabular-nums text-surface-700">
                {days}d
              </span>
            </div>
            <DatePicker label="To" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>

          <div className="rounded-xl border border-surface-100 bg-surface-50 px-3 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-surface-500">
              Intimate via
            </p>
            <p className="mt-1 text-xs text-surface-500">
              Leave/WFH intimations are sent to your branch.
            </p>
            <p className="mt-3 text-sm font-medium text-surface-800">
              Will intimate: <span className="text-brand-700">{branchName}</span>
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-surface-700">
              Reason <span className="text-danger-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-surface-200 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
              placeholder="Share a short reason…"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {upcomingLeaves.length === 0 ? (
            <p className="py-8 text-center text-sm text-surface-500">No upcoming leave yet.</p>
          ) : (
            upcomingLeaves.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-surface-100 px-3 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-surface-900">{r.leaveType}</p>
                  <p className="mt-0.5 text-xs text-surface-500">
                    {formatDate(r.fromDate)} – {formatDate(r.toDate)} · {r.days} day
                    {r.days === 1 ? '' : 's'}
                    {r.intimateTargetName ? ` · via branch ${r.intimateTargetName}` : null}
                  </p>
                </div>
                <StatusChip status={r.status} />
              </div>
            ))
          )}
        </div>
      )}
    </Modal>
  );
}
