import { useMemo, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Button,
  Select,
  StatusChip,
} from '@/components/ui';
import {
  fillTeamSummary,
  formatProjectCurrency,
  projectTeamCopy,
  type ProjectTeamMember,
} from '@/shared/data';
import { formatDate } from '@/shared/utils/cn';
import type { Project } from '@/shared/types';
import { AddTeamMemberModal } from './AddTeamMemberModal';

export function ProjectTeamTab({
  project,
  members,
  onAddMember,
}: {
  project: Project;
  members: ProjectTeamMember[];
  onAddMember: (member: ProjectTeamMember) => void;
}) {
  const copy = projectTeamCopy;
  const [filter, setFilter] = useState('overall');
  const [pageSize, setPageSize] = useState('10');
  const [addOpen, setAddOpen] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'active') return members.filter((m) => m.status === 'Active');
    if (filter === 'exited') return members.filter((m) => m.status !== 'Active');
    return members;
  }, [members, filter]);

  const pageMembers = filtered.slice(0, Number(pageSize) || 10);
  const totalCtc = pageMembers.reduce((s, m) => s + m.ctc, 0);
  const totalCtp = pageMembers.reduce((s, m) => s + m.ctp, 0);
  const cols = copy.columns;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-surface-900">{copy.title}</h2>
          <p className="mt-1 text-sm text-surface-500">{copy.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<DownloadOutlinedIcon className="!text-[16px]" />}>
            {copy.downloadButton}
          </Button>
          <div className="w-[130px]">
            <Select
              options={copy.filterOptions}
              value={filter}
              onChange={(e) => setFilter(e.target.value || 'overall')}
            />
          </div>
          <Button
            size="sm"
            leftIcon={<AddIcon className="!text-[16px]" />}
            onClick={() => setAddOpen(true)}
          >
            {copy.addButton}
          </Button>
        </div>
      </div>

      <p className="mb-3 text-sm text-surface-600">
        {fillTeamSummary(copy.summaryTemplate, filtered)}
      </p>

      <div className="md:hidden space-y-3">
        {pageMembers.map((m) => (
          <div
            key={m.employeeId}
            className="rounded-xl border border-surface-200 bg-white p-4 dark:bg-surface-50"
          >
            <div className="mb-3 flex items-center gap-2 border-b border-surface-100 pb-3">
              <Avatar name={m.name} size="sm" />
              <div className="min-w-0 flex-1">
                <Link
                  to={`/employees/${m.employeeId}`}
                  className="font-medium text-brand-700 hover:underline"
                >
                  {m.name}
                </Link>
                <p className="text-xs text-surface-500">{m.employeeCode}</p>
              </div>
              <StatusChip status={m.status} />
            </div>
            <dl className="space-y-2 text-sm">
              <div className="grid grid-cols-[minmax(0,42%)_1fr] gap-2">
                <dt className="text-surface-500">{cols.onBoardDate}</dt>
                <dd className="text-right text-surface-700">{formatDate(m.onBoardDate)}</dd>
              </div>
              <div className="grid grid-cols-[minmax(0,42%)_1fr] gap-2">
                <dt className="text-surface-500">{cols.exitDate}</dt>
                <dd className="text-right text-surface-500">
                  {m.exitDate ? formatDate(m.exitDate) : '—'}
                </dd>
              </div>
              <div className="grid grid-cols-[minmax(0,42%)_1fr] gap-2">
                <dt className="text-surface-500">{cols.allocation}</dt>
                <dd className="text-right text-surface-700">{m.allocationPct}%</dd>
              </div>
              <div className="grid grid-cols-[minmax(0,42%)_1fr] gap-2">
                <dt className="text-surface-500">{cols.ctc}</dt>
                <dd className="text-right text-surface-700">{formatProjectCurrency(m.ctc)}</dd>
              </div>
              <div className="grid grid-cols-[minmax(0,42%)_1fr] gap-2">
                <dt className="text-surface-500">{cols.ctp}</dt>
                <dd className="text-right text-surface-700">{formatProjectCurrency(m.ctp)}</dd>
              </div>
            </dl>
          </div>
        ))}
        <div className="rounded-xl border border-surface-200 bg-surface-50/60 p-4 font-semibold text-surface-800">
          <p className="mb-2 text-sm">{copy.totalLabel}</p>
          <div className="flex justify-between text-sm">
            <span>{cols.ctc}</span>
            <span>{formatProjectCurrency(totalCtc)}</span>
          </div>
          <div className="mt-1 flex justify-between text-sm">
            <span>{cols.ctp}</span>
            <span>{formatProjectCurrency(totalCtp)}</span>
          </div>
        </div>
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-surface-200 bg-white dark:bg-surface-50 md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-surface-100 bg-surface-50/80 text-xs uppercase tracking-wide text-surface-500">
            <tr>
              <th className="px-4 py-3 font-medium">{cols.name}</th>
              <th className="px-4 py-3 font-medium">{cols.employeeId}</th>
              <th className="px-4 py-3 font-medium">{cols.onBoardDate}</th>
              <th className="px-4 py-3 font-medium">{cols.exitDate}</th>
              <th className="px-4 py-3 font-medium">{cols.status}</th>
              <th className="px-4 py-3 font-medium">{cols.allocation}</th>
              <th className="px-4 py-3 font-medium">{cols.ctc}</th>
              <th className="px-4 py-3 font-medium">{cols.ctp}</th>
            </tr>
          </thead>
          <tbody>
            {pageMembers.map((m) => (
              <tr key={m.employeeId} className="border-b border-surface-50 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={m.name} size="sm" />
                    <Link
                      to={`/employees/${m.employeeId}`}
                      className="font-medium text-brand-700 hover:underline"
                    >
                      {m.name}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3 text-surface-700">{m.employeeCode}</td>
                <td className="px-4 py-3 text-surface-700">{formatDate(m.onBoardDate)}</td>
                <td className="px-4 py-3 text-surface-500">
                  {m.exitDate ? formatDate(m.exitDate) : '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusChip status={m.status} />
                </td>
                <td className="px-4 py-3 text-surface-700">{m.allocationPct}%</td>
                <td className="px-4 py-3 text-surface-700">{formatProjectCurrency(m.ctc)}</td>
                <td className="px-4 py-3 text-surface-700">{formatProjectCurrency(m.ctp)}</td>
              </tr>
            ))}
            <tr className="bg-surface-50/60 font-semibold text-surface-800">
              <td className="px-4 py-3" colSpan={6}>
                {copy.totalLabel}
              </td>
              <td className="px-4 py-3">{formatProjectCurrency(totalCtc)}</td>
              <td className="px-4 py-3">{formatProjectCurrency(totalCtp)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm text-surface-600">
        <span>{copy.rowsPerPageLabel}</span>
        <div className="w-[80px]">
          <Select
            options={copy.rowsPerPageOptions}
            value={pageSize}
            onChange={(e) => setPageSize(e.target.value || '10')}
          />
        </div>
        <span>Page 1 of 1</span>
      </div>

      <AddTeamMemberModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        project={project}
        existingIds={members.map((m) => m.employeeId)}
        onAdd={onAddMember}
      />
    </div>
  );
}
