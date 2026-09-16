import FilterListIcon from '@mui/icons-material/FilterList';
import type { Employee } from '@/shared/types';
import { cn } from '@/shared/utils/cn';
import {
  cellValue,
  employeeColumnMeta,
  type EmployeeColumnFilters,
  type EmployeeColumnKey,
} from './employeeDirectoryColumns';

function EmployeeMobileCard({
  employee,
  visibleColumns,
  onClick,
}: {
  employee: Employee;
  visibleColumns: EmployeeColumnKey[];
  onClick: () => void;
}) {
  const primary = visibleColumns.filter((c) =>
    ['employeeNumber', 'nameAadhaar', 'status'].includes(c),
  );
  const details = visibleColumns.filter((c) => !primary.includes(c));

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-xl border border-surface-200 bg-white p-4 text-left transition hover:border-brand-200 hover:shadow-sm"
    >
      <div className="space-y-2">
        {primary.map((column) => {
          const value = cellValue(employee, column);
          if (column === 'employeeNumber') {
            return (
              <p key={column} className="text-sm font-semibold text-brand-700">
                {value || '—'}
              </p>
            );
          }
          if (column === 'nameAadhaar') {
            return (
              <p key={column} className="font-display text-base font-semibold text-surface-900">
                {value || '—'}
              </p>
            );
          }
          if (column === 'status') {
            return (
              <p key={column} className="text-sm text-surface-600">
                {value || '—'}
              </p>
            );
          }
          return null;
        })}
      </div>

      {details.length > 0 && (
        <dl className="mt-3 space-y-2 border-t border-surface-100 pt-3">
          {details.map((column) => {
            const value = cellValue(employee, column);
            return (
              <div key={column} className="grid grid-cols-[minmax(0,42%)_1fr] gap-2 text-sm">
                <dt className="text-surface-500">{employeeColumnMeta[column].label}</dt>
                <dd className="text-right font-medium text-surface-800">{value || '—'}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </button>
  );
}

export function EmployeeDirectoryTable({
  data,
  visibleColumns,
  columnFilters,
  onColumnFilterChange,
  onFilterIconClick,
  onRowClick,
  emptyTitle = 'No employees match your filters.',
}: {
  data: Employee[];
  visibleColumns: EmployeeColumnKey[];
  columnFilters: EmployeeColumnFilters;
  onColumnFilterChange: (column: EmployeeColumnKey, value: string) => void;
  onFilterIconClick?: (column: EmployeeColumnKey) => void;
  onRowClick: (employee: Employee) => void;
  emptyTitle?: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-surface-200 bg-white">
      {/* Mobile: card list */}
      <div className="space-y-3 p-3 md:hidden">
        {data.length === 0 ? (
          <p className="py-10 text-center text-sm text-surface-500">{emptyTitle}</p>
        ) : (
          data.map((employee) => (
            <EmployeeMobileCard
              key={employee.id}
              employee={employee}
              visibleColumns={visibleColumns}
              onClick={() => onRowClick(employee)}
            />
          ))
        )}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto scrollbar-thin md:block">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-surface-200 bg-[#f8fafc]">
              {visibleColumns.map((column) => {
                const meta = employeeColumnMeta[column];
                return (
                  <th key={column} className="px-3 py-2 align-top">
                    <div className="flex min-w-[120px] flex-col gap-1.5">
                      <div
                        className={cn(
                          'flex items-center gap-1',
                          meta.filterIconRight && 'justify-between',
                        )}
                      >
                        <span className="text-xs font-semibold text-surface-600">{meta.label}</span>
                        {meta.filterIconOnly && (
                          <button
                            type="button"
                            onClick={() => onFilterIconClick?.(column)}
                            className="rounded p-0.5 text-surface-400 transition hover:bg-surface-100 hover:text-brand-600"
                            aria-label={`Filter ${meta.label}`}
                          >
                            <FilterListIcon className="!text-[14px]" />
                          </button>
                        )}
                      </div>
                      {!meta.filterIconOnly && (
                        <input
                          type="text"
                          value={columnFilters[column]}
                          placeholder={meta.filterPlaceholder}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => onColumnFilterChange(column, e.target.value)}
                          className="h-7 w-full rounded border border-surface-200 bg-white px-2 text-xs text-surface-700 outline-none transition focus:border-brand-400 focus:ring-1 focus:ring-brand-100"
                        />
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(visibleColumns.length, 1)}
                  className="px-3 py-16 text-center text-sm text-surface-500"
                >
                  {emptyTitle}
                </td>
              </tr>
            ) : (
              data.map((employee, index) => (
                <tr
                  key={employee.id}
                  onClick={() => onRowClick(employee)}
                  className={cn(
                    'cursor-pointer border-b border-surface-100 transition hover:bg-brand-50/30',
                    index % 2 === 1 && 'bg-brand-50/15',
                  )}
                >
                  {visibleColumns.map((column) => {
                    const value = cellValue(employee, column);
                    return (
                      <td key={column} className="px-3 py-3 text-surface-700">
                        {column === 'employeeNumber' ? (
                          <span className="font-medium text-brand-700">{value || '—'}</span>
                        ) : value ? (
                          value
                        ) : (
                          '—'
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export {
  allEmployeeColumns,
  defaultEmployeeColumns,
  emptyColumnFilters,
  matchesColumnFilters,
  employeeColumnLabels,
  type EmployeeColumnFilters,
  type EmployeeColumnKey,
} from './employeeDirectoryColumns';
