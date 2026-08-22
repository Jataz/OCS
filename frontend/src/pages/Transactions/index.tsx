import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  CheckCircle2,
  XCircle,
  TrendingUp,
  RefreshCw,
  Filter,
  Calendar,
} from 'lucide-react';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import KpiCard from '@/components/ui/KpiCard';
import { KpiCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  formatCurrency,
  formatDate,
  formatNumber,
} from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { Usage, Characteristic, PaginatedResponse } from '@/types';

function getChar(chars: Characteristic[] | undefined, names: string[]): string {
  if (!chars) return '-';
  for (const name of names) {
    const c = chars.find((x) => new RegExp(name, 'i').test(x.name));
    if (c) return c.value;
  }
  return '-';
}

function getUnits(usage: Usage): string {
  const fromChar = getChar(usage.usageCharacteristic, [
    'octets',
    'bytes',
    'units',
    'volume',
    'duration',
    'seconds',
  ]);
  if (fromChar !== '-') return fromChar;
  const rated = usage.ratedProductUsage?.[0];
  if (rated?.bucketValueConvertedInAmount != null) return formatNumber(Number(rated.bucketValueConvertedInAmount.value ?? rated.bucketValueConvertedInAmount.amount ?? 0));
  return '-';
}

function deriveStats(usage: Usage[]) {
  let revenue = 0;
  let processed = 0;
  let failed = 0;
  let totalAmt = 0;
  let counted = 0;

  for (const u of usage) {
    const rated = u.ratedProductUsage?.[0];
    const hasAmount =
      rated?.taxExcludedRatingAmount != null ||
      rated?.taxIncludedRatingAmount != null ||
      rated?.bucketValueConvertedInAmount != null;

    if (hasAmount) {
      processed++;
      const amt =
        rated?.taxIncludedRatingAmount ??
        rated?.taxExcludedRatingAmount ??
        rated?.bucketValueConvertedInAmount ??
        0;
      revenue += Number(amt);
      totalAmt += Number(amt);
      counted++;
    } else {
      const status = (u.status ?? '').toLowerCase();
      if (status.includes('reject') || status.includes('fail')) {
        failed++;
      }
    }
  }

  return {
    revenue,
    processed,
    failed,
    avgAmount: counted > 0 ? totalAmt / counted : 0,
  };
}

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const offset = (page - 1) * pageSize;

  const q = useQuery<PaginatedResponse<Usage>>({
    queryKey: ['transactions', 'rated', offset, pageSize, refreshKey],
    queryFn: () => logsApi.listUsage('rated', { offset, limit: pageSize }),
    staleTime: 30_000,
    retry: 1,
  });

  const allUsage: Usage[] = q.data?.data ?? [];

  const stats = useMemo(() => deriveStats(allUsage), [allUsage]);

  const filtered = useMemo(() => {
    let data = allUsage;
    if (search.trim()) {
      const s = search.toLowerCase();
      data = data.filter((u) => {
        const msisdn = getChar(u.usageCharacteristic, ['msisdn', 'phone', 'mobile', 'imsi']).toLowerCase();
        const id = String(u.id ?? '').toLowerCase();
        const type = (u.type ?? '').toLowerCase();
        return msisdn.includes(s) || id.includes(s) || type.includes(s);
      });
    }
    if (statusFilter !== 'all') {
      data = data.filter((u) => {
        const rated = u.ratedProductUsage?.[0];
        const hasAmount =
          rated?.taxExcludedRatingAmount != null ||
          rated?.taxIncludedRatingAmount != null ||
          rated?.bucketValueConvertedInAmount != null;
        if (statusFilter === 'success') return hasAmount;
        if (statusFilter === 'pending') return !hasAmount;
        return true;
      });
    }
    return data;
  }, [allUsage, search, statusFilter]);

  const columns: Column<Usage>[] = [
    {
      key: 'date',
      header: 'Date',
      cell: (u) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <span className="text-xs text-slate-300 whitespace-nowrap">
            {u.date ? formatDate(u.date) : '-'}
          </span>
        </div>
      ),
      width: '170px',
    },
    {
      key: 'type',
      header: 'Type',
      cell: (u) => (
        <Badge tone="purple" className="whitespace-nowrap">
          {u.type ?? 'usage'}
        </Badge>
      ),
      width: '110px',
    },
    {
      key: 'msisdn',
      header: 'MSISDN',
      cell: (u) => {
        const msisdn = getChar(u.usageCharacteristic, ['msisdn', 'phone', 'mobile']);
        const imsi = getChar(u.usageCharacteristic, ['imsi']);
        return (
          <div className="min-w-0">
            <div className="font-mono text-xs text-slate-200">{msisdn}</div>
            {imsi !== '-' && (
              <div className="text-[10px] text-slate-500 font-mono">IMSI: {imsi}</div>
            )}
          </div>
        );
      },
      width: '160px',
    },
    {
      key: 'units',
      header: 'Units',
      cell: (u) => (
        <span className="text-xs text-slate-300 font-mono">{getUnits(u)}</span>
      ),
      align: 'right',
      width: '120px',
    },
    {
      key: 'result',
      header: 'Result',
      cell: (u) => {
        const rated = u.ratedProductUsage?.[0];
        const hasAmount =
          rated?.taxExcludedRatingAmount != null ||
          rated?.taxIncludedRatingAmount != null ||
          rated?.bucketValueConvertedInAmount != null;
        if (hasAmount) {
          return (
            <Badge tone="success">
              <CheckCircle2 className="h-3 w-3" /> Success
            </Badge>
          );
        }
        return (
          <Badge tone="amber">
            <TrendingUp className="h-3 w-3" /> Pending
          </Badge>
        );
      },
      width: '110px',
    },
    {
      key: 'amount',
      header: 'Amount',
      cell: (u) => {
        const rated = u.ratedProductUsage?.[0];
        const amt =
          rated?.taxExcludedRatingAmount ??
          rated?.bucketValueConvertedInAmount;
        if (amt != null) {
          return (
            <span className="text-xs text-slate-200 font-mono font-medium">
              {formatCurrency(Number(amt), rated?.currencyCode ?? 'USD')}
            </span>
          );
        }
        return <span className="text-xs text-slate-500">-</span>;
      },
      align: 'right',
      width: '120px',
    },
    {
      key: 'tax',
      header: 'Tax',
      cell: (u) => {
        const rated = u.ratedProductUsage?.[0];
        const excl = rated?.taxExcludedRatingAmount;
        const incl = rated?.taxIncludedRatingAmount;
        if (excl != null && incl != null) {
          const tax = Number(incl) - Number(excl);
          return (
            <span className="text-xs text-slate-400 font-mono">
              {formatCurrency(tax, rated?.currencyCode ?? 'USD')}
            </span>
          );
        }
        if (rated?.taxRate != null) {
          return (
            <span className="text-xs text-slate-400 font-mono">
              {formatNumber(Number(rated.taxRate), 2)}%
            </span>
          );
        }
        return <span className="text-xs text-slate-500">-</span>;
      },
      align: 'right',
      width: '110px',
    },
    {
      key: 'balance',
      header: 'Balance after',
      cell: (u) => {
        const chars = u.usageCharacteristic ?? [];
        const balance =
          getChar(chars, ['balanceAfter', 'balance_after', 'remainingBalance', 'remaining_balance', 'balance']);
        return (
          <span className="text-xs text-slate-300 font-mono">
            {balance !== '-' && !Number.isNaN(Number(balance))
              ? formatCurrency(Number(balance))
              : balance}
          </span>
        );
      },
      align: 'right',
      width: '130px',
    },
  ];

  const filterButton = (
    <div className="flex items-center gap-1">
      <Filter className="h-4 w-4" />
      <select
        className="input py-1 text-xs w-auto bg-transparent border-0 px-1 focus:ring-0"
        value={statusFilter}
        onChange={(e) => {
          setStatusFilter(e.target.value);
          setPage(1);
        }}
      >
        <option value="all">All Status</option>
        <option value="success">Success</option>
        <option value="pending">Pending</option>
      </select>
    </div>
  );

  const loading = q.isLoading || q.isFetching;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Transactions</h2>
          <p className="text-sm text-slate-400">
            Rated usage records and charging transactions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {loading && q.data === undefined ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : (
          <>
            <KpiCard
              label="Today's Revenue"
              value={formatCurrency(stats.revenue)}
              icon={DollarSign}
              accent="green"
              trend={{ direction: 'up', value: '8.2%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Processed"
              value={formatNumber(stats.processed)}
              icon={CheckCircle2}
              accent="cyan"
              status={<span className="text-xs text-emerald-400">Rated</span>}
            />
            <KpiCard
              label="Failed"
              value={formatNumber(stats.failed)}
              icon={XCircle}
              accent="red"
              status={<span className="text-xs text-amber-400">Unrated</span>}
            />
            <KpiCard
              label="Avg Amount"
              value={formatCurrency(stats.avgAmount)}
              icon={TrendingUp}
              accent="purple"
              trend={{ direction: 'up', value: '2.1%' }}
              trendLabel="vs yesterday"
            />
          </>
        )}
      </div>

      <DataTable<Usage>
        data={filtered}
        columns={columns}
        total={filtered.length === allUsage.length ? q.data?.total ?? 0 : filtered.length}
        loading={loading}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n);
          setPage(1);
        }}
        onRefresh={() => q.refetch()}
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search MSISDN, IMSI, ID..."
        filterButton={filterButton}
        emptyTitle="No transactions found"
        emptyDescription={
          search || statusFilter !== 'all'
            ? 'Try adjusting your filters or search criteria.'
            : 'No rated usage records have been generated yet.'
        }
        emptyAction={
          search || statusFilter !== 'all' ? (
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            >
              Clear filters
            </button>
          ) : undefined
        }
        rowKey={(r) => String(r.id)}
      />
    </div>
  );
}
