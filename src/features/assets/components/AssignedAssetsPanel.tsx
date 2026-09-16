import { useMemo, useState } from 'react';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { Link } from 'react-router-dom';
import { SearchBox, Select, StatusChip } from '@/components/ui';
import { getAssignedAssetsByEmployee } from '@/shared/data';
import type { AppSession } from '@/shared/data';
import type { Asset } from '@/shared/types';
import { AssetMiniCard, AssetsFilterBar, SectionTitle } from './AssetShared';

export function AssignedAssetsPanel({
  session,
  onSelectAsset,
}: {
  session: AppSession;
  onSelectAsset: (asset: Asset) => void;
}) {
  const rows = useMemo(() => getAssignedAssetsByEmployee(session), [session]);
  const [status, setStatus] = useState('');
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [q, setQ] = useState('');

  const departments = useMemo(
    () =>
      [...new Set(rows.map((r) => r.department).filter(Boolean))].sort().map((d) => ({
        label: d,
        value: d,
      })),
    [rows],
  );
  const locations = useMemo(
    () =>
      [...new Set(rows.map((r) => r.location).filter(Boolean))].sort().map((l) => ({
        label: l,
        value: l,
      })),
    [rows],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (status && r.status !== status) return false;
      if (department && r.department !== department) return false;
      if (location && r.location !== location) return false;
      if (!query) return true;
      return (
        r.employeeName.toLowerCase().includes(query) ||
        r.employeeNumber.toLowerCase().includes(query) ||
        r.assets.some(
          (a) =>
            a.name.toLowerCase().includes(query) ||
            a.assetCode.toLowerCase().includes(query),
        )
      );
    });
  }, [rows, status, department, location, q]);

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Assigned assets to employees"
        description="The following are the employees for whom assets have been assigned."
      />

      <AssetsFilterBar
        left={
          <>
            <div className="w-40">
              <Select
                label="Employee Status"
                options={[
                  { label: 'All statuses', value: '' },
                  { label: 'Active', value: 'Active' },
                  { label: 'On Leave', value: 'On Leave' },
                  { label: 'Probation', value: 'Probation' },
                ]}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                label="Department"
                options={[{ label: 'All departments', value: '' }, ...departments]}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
            <div className="w-44">
              <Select
                label="Location"
                options={[{ label: 'All locations', value: '' }, ...locations]}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="min-w-[200px] flex-1">
              <SearchBox value={q} onChange={setQ} placeholder="Search employee or asset…" />
            </div>
          </>
        }
        right={
          <>
            <span className="text-sm font-medium text-surface-600">Total: {filtered.length}</span>
            <button
              type="button"
              className="rounded-lg border border-surface-200 p-2 text-surface-500 transition hover:bg-surface-50 hover:text-surface-800"
              aria-label="Export"
            >
              <FileDownloadOutlinedIcon className="!text-[18px]" />
            </button>
          </>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-surface-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
              <tr>
                <th className="px-4 py-3">Employee name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Sub department</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Employee status</th>
                <th className="px-4 py-3">Assets assigned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {filtered.map((row) => (
                <tr key={row.employeeId} className="align-top transition hover:bg-surface-50/60">
                  <td className="px-4 py-3">
                    <Link
                      to={`/employees/${row.employeeId}/profile`}
                      className="font-semibold text-brand-700 hover:underline"
                    >
                      {row.employeeName}
                    </Link>
                    <p className="text-xs text-surface-500">{row.employeeNumber}</p>
                  </td>
                  <td className="px-4 py-3 text-surface-700">{row.department}</td>
                  <td className="px-4 py-3 text-surface-500">{row.subDepartment}</td>
                  <td className="px-4 py-3 text-surface-700">{row.location}</td>
                  <td className="px-4 py-3">
                    <StatusChip status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {row.assets.map((asset) => (
                        <AssetMiniCard
                          key={asset.id}
                          asset={asset}
                          onMenu={() => onSelectAsset(asset)}
                        />
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-surface-500">
                    No assigned assets match your filters
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
