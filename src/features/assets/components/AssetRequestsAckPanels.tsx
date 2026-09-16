import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Button, SearchBox, Select, StatusChip } from '@/components/ui';
import { getAssetAcknowledgements, getAssetRequests } from '@/shared/data';
import type { AppSession } from '@/shared/data';
import type { AssetAcknowledgement, AssetRequest } from '@/shared/types';
import { formatDate } from '@/shared/utils/cn';
import { cn } from '@/shared/utils/cn';
import { AssetsFilterBar, SectionTitle } from './AssetShared';

export function AssetRequestsPanel({
  session,
  onViewRequest,
  onNewRequest,
  refreshKey = 0,
}: {
  session: AppSession;
  onViewRequest: (request: AssetRequest) => void;
  onNewRequest?: () => void;
  refreshKey?: number;
}) {
  const requests = useMemo(() => {
    void refreshKey;
    return getAssetRequests(session);
  }, [session, refreshKey]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return requests.filter((r) => {
      if (status && r.status !== status) return false;
      if (!query) return true;
      return (
        r.employeeName.toLowerCase().includes(query) ||
        r.assetTypeName.toLowerCase().includes(query) ||
        r.reason.toLowerCase().includes(query)
      );
    });
  }, [requests, status, q]);

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Asset requests"
        description={
          session.isEmployee
            ? 'Track your asset requests and their status.'
            : 'Review and fulfil employee requests for new or replacement assets.'
        }
        actions={
          onNewRequest ? (
            <Button size="sm" onClick={onNewRequest}>
              New request
            </Button>
          ) : undefined
        }
      />

      <AssetsFilterBar
        left={
          <>
            <div className="w-40">
              <Select
                label="Status"
                options={[
                  { label: 'All statuses', value: '' },
                  { label: 'Pending', value: 'Pending' },
                  { label: 'Approved', value: 'Approved' },
                  { label: 'Rejected', value: 'Rejected' },
                  { label: 'Fulfilled', value: 'Fulfilled' },
                ]}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
            <div className="min-w-[220px] flex-1">
              <SearchBox value={q} onChange={setQ} placeholder="Search requests…" />
            </div>
          </>
        }
        right={<span className="text-sm font-medium text-surface-600">{filtered.length} requests</span>}
      />

      <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Asset type</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Requested on</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {filtered.map((r) => (
              <tr
                key={r.id}
                className="cursor-pointer transition hover:bg-surface-50/60"
                onClick={() => onViewRequest(r)}
              >
                <td className="px-4 py-3">
                  <Link
                    to={`/employees/${r.employeeId}/profile`}
                    className="font-semibold text-brand-700 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {r.employeeName}
                  </Link>
                </td>
                <td className="px-4 py-3 font-medium text-surface-800">{r.assetTypeName}</td>
                <td className="px-4 py-3 text-surface-600">{r.categoryName}</td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-semibold',
                      r.priority === 'High' && 'bg-danger-50 text-danger-700',
                      r.priority === 'Medium' && 'bg-warning-50 text-warning-700',
                      r.priority === 'Low' && 'bg-surface-100 text-surface-600',
                    )}
                  >
                    {r.priority}
                  </span>
                </td>
                <td className="px-4 py-3 text-surface-600">{formatDate(r.requestedOn)}</td>
                <td className="px-4 py-3">
                  <StatusChip status={r.status} />
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-surface-500">{r.reason}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-surface-500">
                  No asset requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AssetAckPanel({
  session,
  onViewRequest,
}: {
  session: AppSession;
  onViewRequest: (ack: AssetAcknowledgement) => void;
}) {
  const all = useMemo(() => getAssetAcknowledgements(session), [session]);
  const [inner, setInner] = useState<'pending' | 'completed'>('pending');
  const [assignedTo, setAssignedTo] = useState('');
  const [condition, setCondition] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const people = useMemo(
    () =>
      [...new Set(all.map((a) => a.employeeName))].sort().map((n) => ({ label: n, value: n })),
    [all],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return all.filter((a) => {
      if (inner === 'pending' && a.status !== 'Pending') return false;
      if (inner === 'completed' && a.status !== 'Completed') return false;
      if (assignedTo && a.employeeName !== assignedTo) return false;
      if (condition && a.condition !== condition) return false;
      if (!query) return true;
      return (
        a.assetName.toLowerCase().includes(query) ||
        a.assetCode.toLowerCase().includes(query) ||
        a.employeeName.toLowerCase().includes(query)
      );
    });
  }, [all, inner, assignedTo, condition, q]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((f) => f.id)));
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        title={inner === 'pending' ? 'Pending acknowledgements' : 'Completed acknowledgements'}
        description={
          inner === 'pending'
            ? 'These are assigned assets yet to be acknowledged by employees.'
            : 'Assets that employees have already acknowledged.'
        }
      />

      <div className="flex gap-1 border-b border-surface-200">
        {(
          [
            ['pending', 'Pending Acknowledgements'],
            ['completed', 'Completed Acknowledgements'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setInner(id)}
            className={cn(
              'border-b-2 px-3 py-2 text-sm font-medium transition',
              inner === id
                ? 'border-brand-500 text-brand-700'
                : 'border-transparent text-surface-500 hover:text-surface-700',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <AssetsFilterBar
        left={
          <>
            <div className="w-44">
              <Select
                label="Assigned To"
                options={[{ label: 'All employees', value: '' }, ...people]}
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
              />
            </div>
            <div className="w-40">
              <Select
                label="Condition"
                options={[
                  { label: 'All conditions', value: '' },
                  { label: 'Excellent', value: 'Excellent' },
                  { label: 'Good', value: 'Good' },
                  { label: 'Fair', value: 'Fair' },
                  { label: 'Poor', value: 'Poor' },
                ]}
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              />
            </div>
            <div className="min-w-[200px] flex-1">
              <SearchBox value={q} onChange={setQ} placeholder="Search…" />
            </div>
          </>
        }
        right={
          <>
            {inner === 'pending' && !session.isEmployee ? (
              <Button size="sm" disabled={selected.size === 0}>
                Remind{selected.size ? ` (${selected.size})` : ''}
              </Button>
            ) : null}
            <button
              type="button"
              className="rounded-lg border border-surface-200 p-2 text-surface-500 transition hover:bg-surface-50"
              aria-label="Export"
            >
              <FileDownloadOutlinedIcon className="!text-[18px]" />
            </button>
          </>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
            <tr>
              {inner === 'pending' && !session.isEmployee ? (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selected.size === filtered.length}
                    onChange={toggleAll}
                    aria-label="Select all"
                  />
                </th>
              ) : null}
              <th className="px-4 py-3">Asset ID</th>
              <th className="px-4 py-3">Asset name</th>
              <th className="px-4 py-3">Assigned to</th>
              <th className="px-4 py-3">Assigned on</th>
              <th className="px-4 py-3">Asset condition</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {filtered.map((row) => (
              <tr key={row.id} className="transition hover:bg-surface-50/60">
                {inner === 'pending' && !session.isEmployee ? (
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(row.id)}
                      onChange={() => toggle(row.id)}
                      aria-label={`Select ${row.assetCode}`}
                    />
                  </td>
                ) : null}
                <td className="px-4 py-3 font-mono text-xs text-surface-700">{row.assetCode}</td>
                <td className="px-4 py-3 font-medium text-surface-900">{row.assetName}</td>
                <td className="px-4 py-3">
                  <Link
                    to={`/employees/${row.employeeId}/profile`}
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    {row.employeeName}
                  </Link>
                </td>
                <td className="px-4 py-3 text-surface-600">{formatDate(row.assignedOn)}</td>
                <td className="px-4 py-3 text-surface-700">{row.condition}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onViewRequest(row)}
                    className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                    View Request
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={inner === 'pending' && !session.isEmployee ? 7 : 6}
                  className="px-4 py-10 text-center text-surface-500"
                >
                  No acknowledgements in this view
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
