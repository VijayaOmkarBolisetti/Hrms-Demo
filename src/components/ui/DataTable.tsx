import { cn } from '@/shared/utils/cn';
import type { TableColumn } from '@/shared/types';
import { EmptyState } from './Feedback';
import { Button } from './Button';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

export interface DataTableProps<T extends { id?: string }> {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}

function cellContent<T>(row: T, col: TableColumn<T>) {
  if (col.render) return col.render(row);
  return String((row as Record<string, unknown>)[col.key] ?? '—');
}

function MobileTableCards<T extends { id?: string }>({
  columns,
  data,
  keyExtractor,
  onRowClick,
}: {
  columns: TableColumn<T>[];
  data: T[];
  keyExtractor?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
}) {
  const primaryColumn = columns[0];

  return (
    <div className="space-y-3 p-3 md:hidden">
      {data.map((row, index) => {
        const key = keyExtractor?.(row, index) ?? row.id ?? String(index);
        const Wrapper = onRowClick ? 'button' : 'div';
        return (
          <Wrapper
            key={key}
            type={onRowClick ? 'button' : undefined}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(
              'w-full rounded-xl border border-surface-200 bg-white p-4 text-left',
              onRowClick && 'transition hover:border-brand-200 hover:shadow-sm',
            )}
          >
            {primaryColumn && (
              <div className="mb-3 border-b border-surface-100 pb-3">
                <div className="text-sm font-semibold text-surface-900">
                  {cellContent(row, primaryColumn)}
                </div>
              </div>
            )}
            <dl className="space-y-2">
              {columns.slice(primaryColumn ? 1 : 0).map((col) => (
                <div key={col.key} className="grid grid-cols-[minmax(0,42%)_1fr] gap-2 text-sm">
                  <dt className="text-surface-500">{col.header}</dt>
                  <dd
                    className={cn(
                      'text-right text-surface-800',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                    )}
                  >
                    {cellContent(row, col)}
                  </dd>
                </div>
              ))}
            </dl>
          </Wrapper>
        );
      })}
    </div>
  );
}

export function DataTable<T extends { id?: string }>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting filters or search criteria.',
  className,
  pagination,
}: DataTableProps<T>) {
  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
    : 1;

  if (data.length === 0) {
    return (
      <div className={cn('overflow-hidden rounded-2xl border border-surface-200 bg-white', className)}>
        <EmptyState
          icon={<InboxOutlinedIcon />}
          title={emptyTitle}
          description={emptyDescription}
          className="py-16"
        />
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-surface-200 bg-white', className)}>
      <MobileTableCards
        columns={columns}
        data={data}
        keyExtractor={keyExtractor}
        onRowClick={onRowClick}
      />

      <div className="hidden overflow-x-auto scrollbar-thin md:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-[1] bg-surface-50/95 backdrop-blur-sm">
            <tr className="border-b border-surface-200">
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width }}
                  className={cn(
                    'px-4 py-3 text-xs font-semibold uppercase tracking-wide text-surface-500',
                    col.align === 'center' && 'text-center',
                    col.align === 'right' && 'text-right',
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr
                key={keyExtractor?.(row, index) ?? row.id ?? String(index)}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b border-surface-100 last:border-0 transition-colors duration-150',
                  onRowClick && 'cursor-pointer hover:bg-brand-50/40',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3.5 text-surface-700',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                    )}
                  >
                    {cellContent(row, col)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="flex flex-col gap-3 border-t border-surface-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-surface-500">
            Showing {(pagination.page - 1) * pagination.pageSize + 1}–
            {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{' '}
            {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              leftIcon={<ChevronLeftIcon className="!text-[16px]" />}
            >
              Prev
            </Button>
            <span className="min-w-16 text-center text-xs font-medium text-surface-600">
              {pagination.page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page >= totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              rightIcon={<ChevronRightIcon className="!text-[16px]" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
