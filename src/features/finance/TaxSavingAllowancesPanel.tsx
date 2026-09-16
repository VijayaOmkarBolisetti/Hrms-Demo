import { useMemo, useState } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import { Input, Select } from '@/components/ui';
import {
  formatManageTaxCopy,
  formatTaxInr,
  getTaxSavingAllowancesItems,
  getTaxSavingAllowancesSummary,
  manageTaxCopy,
  section150kStatusFilters,
} from '@/shared/data';

const copy = manageTaxCopy;

export function TaxSavingAllowancesPanel() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const items = useMemo(() => getTaxSavingAllowancesItems(), []);
  const summary = useMemo(() => getTaxSavingAllowancesSummary(items), [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!item.name.toLowerCase().includes(q) && !item.section.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [items, statusFilter, search]);

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-base font-semibold text-surface-900">{copy.taxSavingAllowancesTitle}</h4>
        <p className="mt-0.5 text-xs text-surface-500">{copy.taxSavingAllowancesSubtitle}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            [copy.amountDeclared, summary.amountDeclared],
            [copy.autoApprovalAmount, summary.autoApproved],
            [copy.amountAccepted, summary.amountAccepted],
            [copy.amountRejected, summary.amountRejected],
          ] as const
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-surface-200 bg-surface-50 px-3 py-2.5"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wide text-surface-500">
              {label}
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-surface-900">
              {formatTaxInr(value)}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        {copy.taxSavingAllowancesBanner}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-44">
          <Select
            label={copy.statusFilterLabel}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={section150kStatusFilters}
          />
        </div>
        <div className="min-w-[180px] flex-1">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={copy.searchPlaceholder}
            leftIcon={<SearchIcon />}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-surface-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-surface-50 text-[11px] font-semibold uppercase tracking-wide text-surface-500">
            <tr>
              <th className="px-3 py-2.5">{copy.columns.section}</th>
              <th className="px-3 py-2.5">{copy.columns.deductionName}</th>
              <th className="px-3 py-2.5">{copy.maxExemptionLimit}</th>
              <th className="px-3 py-2.5">{copy.columns.declaration}</th>
              <th className="px-3 py-2.5">{copy.columns.proof}</th>
              <th className="px-3 py-2.5">{copy.columns.status}</th>
              <th className="px-3 py-2.5">{copy.columns.actions}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-sm text-surface-500">
                  {copy.noRecordsFound}
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} className="border-t border-surface-100">
                  <td className="px-3 py-3">{row.section}</td>
                  <td className="px-3 py-3 font-medium">{row.name}</td>
                  <td className="px-3 py-3">{row.maxExemptionLimit}</td>
                  <td className="px-3 py-3">
                    {row.declared > 0 ? formatTaxInr(row.declared) : copy.statusNotDeclared}
                  </td>
                  <td className="px-3 py-3">{copy.noProof}</td>
                  <td className="px-3 py-3">{copy.statusNotDeclared}</td>
                  <td className="px-3 py-3">—</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-surface-500">
        {formatManageTaxCopy(copy.paginationLabel, {
          from: filtered.length ? 1 : 0,
          to: filtered.length,
          total: filtered.length,
        })}{' '}
        ·{' '}
        {formatManageTaxCopy(copy.pageLabel, {
          page: filtered.length ? 1 : 0,
          pages: filtered.length ? 1 : 0,
        })}
      </p>
    </div>
  );
}
