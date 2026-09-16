import { useEffect, useRef } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import { Button, Checkbox } from '@/components/ui';
import { cn } from '@/shared/utils/cn';
import {
  allEmployeeColumns,
  employeeColumnLabels,
  type EmployeeColumnKey,
} from './employeeDirectoryColumns';

export type { EmployeeColumnKey } from './employeeDirectoryColumns';

export type EmployeeFilterTab = 'status' | 'columns';

export function EmployeeFilterPopover({
  open,
  onClose,
  tab,
  onTabChange,
  statusOptions,
  designationOptions,
  departmentOptions,
  selectedStatuses,
  selectedDesignations,
  selectedDepartments,
  visibleColumns,
  onToggleStatus,
  onToggleDesignation,
  onToggleDepartment,
  onToggleColumn,
  onToggleAllColumns,
  onClearAll,
}: {
  open: boolean;
  onClose: () => void;
  tab: EmployeeFilterTab;
  onTabChange: (tab: EmployeeFilterTab) => void;
  statusOptions: string[];
  designationOptions: string[];
  departmentOptions: string[];
  selectedStatuses: string[];
  selectedDesignations: string[];
  selectedDepartments: string[];
  visibleColumns: EmployeeColumnKey[];
  onToggleStatus: (status: string) => void;
  onToggleDesignation: (designation: string) => void;
  onToggleDepartment: (department: string) => void;
  onToggleColumn: (column: EmployeeColumnKey) => void;
  onToggleAllColumns: (checked: boolean) => void;
  onClearAll: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const allColumnsSelected = visibleColumns.length === allEmployeeColumns.length;

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const tabs: Array<{ id: EmployeeFilterTab; label: string }> = [
    { id: 'status', label: 'Status' },
    { id: 'columns', label: 'Columns' },
  ];

  return (
    <div
      ref={ref}
      className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(100vw-2rem,340px)] overflow-hidden rounded-xl border border-surface-200 bg-white shadow-[var(--shadow-elevated)]"
    >
      <div className="flex items-center justify-between bg-surface-100 px-3 py-2">
        <div className="flex flex-1 gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={cn(
                'flex-1 rounded-lg px-3 py-2 text-sm font-medium transition',
                tab === t.id
                  ? 'bg-white text-surface-900 shadow-sm'
                  : 'text-surface-500 hover:text-surface-700',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 rounded-lg p-1 text-surface-400 hover:bg-white hover:text-surface-700"
        >
          <CloseIcon className="!text-[18px]" />
        </button>
      </div>

      <div className="max-h-80 overflow-y-auto p-4 scrollbar-thin">
        {tab === 'status' && (
          <>
            {statusOptions.map((status) => (
              <div key={status} className="py-2">
                <Checkbox
                  label={status}
                  checked={selectedStatuses.includes(status)}
                  onCheckedChange={() => onToggleStatus(status)}
                  align="center"
                />
              </div>
            ))}

            {departmentOptions.length > 0 && (
              <div className="mt-4 border-t border-surface-100 pt-3">
                <p className="mb-1 text-sm font-semibold text-surface-800">Department</p>
                {departmentOptions.map((department) => (
                  <div key={department} className="py-2">
                    <Checkbox
                      label={department}
                      checked={selectedDepartments.includes(department)}
                      onCheckedChange={() => onToggleDepartment(department)}
                      align="center"
                    />
                  </div>
                ))}
              </div>
            )}

            {designationOptions.length > 0 && (
              <div className="mt-4 border-t border-surface-100 pt-3">
                <p className="mb-1 text-sm font-semibold text-surface-800">Designation</p>
                {designationOptions.map((designation) => (
                  <div key={designation} className="py-2">
                    <Checkbox
                      label={designation}
                      checked={selectedDesignations.includes(designation)}
                      onCheckedChange={() => onToggleDesignation(designation)}
                      align="center"
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'columns' && (
          <div>
            <p className="mb-2 text-sm font-semibold text-surface-800">Visible Columns</p>
            <div className="py-2">
              <Checkbox
                label="All"
                checked={allColumnsSelected}
                onCheckedChange={onToggleAllColumns}
                align="center"
              />
            </div>
            {allEmployeeColumns.map((column) => (
              <div key={column} className="py-2">
                <Checkbox
                  label={employeeColumnLabels[column]}
                  checked={visibleColumns.includes(column)}
                  onCheckedChange={() => onToggleColumn(column)}
                  align="center"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end border-t border-surface-100 px-4 py-3">
        <Button variant="outline" size="sm" onClick={onClearAll}>
          Clear All Filters
        </Button>
      </div>
    </div>
  );
}
