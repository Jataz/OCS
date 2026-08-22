import { ChevronLeft, ChevronRight, RefreshCw, Search, Columns, Download, Filter } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { cn, formatNumber } from '@/utils/cn';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './Skeleton';

export interface Column<T> {
  key: string;
  header: string | ReactNode;
  cell: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  hidden?: boolean;
  width?: string;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  loading?: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  onRefresh?: () => void;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  actions?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  filterButton?: ReactNode;
  rowKey?: (row: T, idx: number) => string | number;
  className?: string;
  stickyHeader?: boolean;
}

export function DataTable<T>({
  data,
  columns,
  loading,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onRefresh,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  actions,
  emptyTitle = 'No results found',
  emptyDescription,
  emptyAction,
  filterButton,
  rowKey,
  className,
}: DataTableProps<T>) {
  const [columnMenuOpen, setColumnMenuOpen] = useState<Record<string, boolean>>({});
  const visibleColumns = useMemo(() => columns.filter((c) => !c.hidden && !columnMenuOpen[c.key]), [columns, columnMenuOpen]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className={cn('card flex flex-col', className)}>
      <div className="flex flex-wrap items-center gap-2 p-3 border-b border-surface-700/60">
        {onSearchChange !== undefined && (
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchValue ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="input pl-9"
            />
          </div>
        )}
        <div className="flex items-center gap-1 ml-auto">
          {filterButton}
          {!filterButton && (
            <button className="btn-secondary" type="button" title="Filter">
              <Filter className="h-4 w-4" />
              Filter
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="btn-icon"
              title="Refresh"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            title="Columns"
            onClick={() => {
              const firstHidden = columns.find((c) => c.hidden);
              if (firstHidden) {
                setColumnMenuOpen((s) => ({ ...s, [firstHidden.key]: !s[firstHidden.key] }));
              }
            }}
          >
            <Columns className="h-4 w-4" />
          </button>
          <button type="button" className="btn-secondary" title="Export">
            <Download className="h-4 w-4" />
            Export
          </button>
          {actions}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-surface-900/50">
              {visibleColumns.map((c) => (
                <th
                  key={c.key}
                  className={cn(
                    'table-th',
                    c.align === 'right' && 'text-right',
                    c.align === 'center' && 'text-center',
                  )}
                  style={{ width: c.width }}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && data.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length} className="p-0">
                  <TableSkeleton rows={5} cols={Math.max(3, visibleColumns.length)} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length} className="p-6">
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                    tone={searchValue ? 'search' : 'default'}
                  />
                </td>
              </tr>
            ) : (
              data.map((row, i) => (
                <tr key={rowKey ? rowKey(row, i) : i} className="hover:bg-surface-900/50 transition-colors">
                  {visibleColumns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        'table-td',
                        c.align === 'right' && 'text-right',
                        c.align === 'center' && 'text-center',
                      )}
                    >
                      {c.cell(row, i)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-t border-surface-700/60 text-sm">
        <div className="text-slate-400">
          Showing <span className="text-slate-200 font-medium">{formatNumber(start)}</span>
          {' - '}
          <span className="text-slate-200 font-medium">{formatNumber(end)}</span>
          {' of '}
          <span className="text-slate-200 font-medium">{formatNumber(total)}</span> results
        </div>
        <div className="flex items-center gap-3">
          {onPageSizeChange && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Rows</label>
              <select
                className="input py-1 w-24 text-xs"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
              >
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-center gap-1">
            <button
              className="btn-icon h-8 w-8"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-400 w-16 text-center">
              Page {page} / {totalPages}
            </span>
            <button
              className="btn-icon h-8 w-8"
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
