import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  WalletCards,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  DollarSign,
  Layers,
  AlertTriangle,
  ArrowUpCircle,
  ArrowDownCircle,
  Gauge,
  Search,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import KpiCard from '@/components/ui/KpiCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCardSkeleton } from '@/components/ui/Skeleton';
import {
  cn,
  formatCurrency,
  formatDate,
  formatNumber,
  truncate,
} from '@/utils/cn';
import { balancesApi } from '@/api/balances';
import type { BucketBalance, Quantity } from '@/types';

type StatusFilter = 'all' | 'active' | 'expired' | 'low';

function bucketStatus(b: BucketBalance): 'active' | 'expired' | 'low' {
  const now = new Date();
  const end = b.validFor?.endDateTime ? new Date(b.validFor.endDateTime) : null;
  if (end && end < now) return 'expired';
  const amt = Number(b.remainedAmount?.amount ?? 0);
  const units = String(b.remainedAmount?.units ?? '').toLowerCase();
  const isMonetary =
    units === '' ||
    /usd|eur|zar|zwg|$/i.test(units) ||
    /cent|unit/i.test(units);
  if (isMonetary && amt < 1) return 'low';
  if (!isMonetary && amt < 100) return 'low';
  return 'active';
}

function bucketStatusBadge(status: 'active' | 'expired' | 'low') {
  switch (status) {
    case 'active':
      return <Badge tone="success">Active</Badge>;
    case 'expired':
      return <Badge tone="danger">Expired</Badge>;
    case 'low':
      return <Badge tone="warning">Low</Badge>;
  }
}

function formatAmount(q: Quantity | undefined): { text: string; numeric: number; isMonetary: boolean; units: string } {
  const amt = Number(q?.amount ?? 0);
  const rawUnits = String(q?.units ?? '').trim();
  const unitsLow = rawUnits.toLowerCase();
  const isMonetary =
    rawUnits === '' ||
    /usd|eur|zar|zwg|gbp|$/i.test(rawUnits) ||
    /cent|unit/i.test(unitsLow);
  let text = '-';
  if (isMonetary) {
    text = formatCurrency(amt, rawUnits || 'USD');
  } else if (rawUnits) {
    text = `${formatNumber(amt)} ${rawUnits}`;
  } else {
    text = formatNumber(amt);
  }
  return { text, numeric: amt, isMonetary, units: rawUnits };
}

export default function BalancesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [topupOpen, setTopupOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [selectedBucket, setSelectedBucket] = useState<BucketBalance | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const offset = (page - 1) * pageSize;

  const bucketsQ = useQuery({
    queryKey: ['buckets', offset, pageSize],
    queryFn: () => balancesApi.listBuckets({ offset, limit: pageSize, fields: 'id,remainedAmount,validFor,product,price' }),
    staleTime: 30_000,
  });

  const allBucketsForStats = useQuery({
    queryKey: ['buckets-stats'],
    queryFn: () => balancesApi.listBuckets({ limit: 1000, fields: 'id,remainedAmount,validFor,product' }),
    staleTime: 60_000,
    retry: false,
  });

  const buckets = useMemo(() => {
    const list = bucketsQ.data?.data ?? [];
    let result = list;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((b) => {
        if (b.id.toLowerCase().includes(q)) return true;
        const productNames = (b.product ?? []).map((p) => p.name ?? p.id).join(' ').toLowerCase();
        if (productNames.includes(q)) return true;
        if (b.price && String(b.price).toLowerCase().includes(q)) return true;
        return false;
      });
    }
    if (statusFilter !== 'all') {
      result = result.filter((b) => bucketStatus(b) === statusFilter);
    }
    return result;
  }, [bucketsQ.data, search, statusFilter]);

  const displayTotal = search || statusFilter !== 'all' ? buckets.length : bucketsQ.data?.total ?? 0;

  const totalBalance = useMemo(() => {
    const list = allBucketsForStats.data?.data ?? bucketsQ.data?.data ?? [];
    let sum = 0;
    for (const b of list) {
      const { numeric, isMonetary } = formatAmount(b.remainedAmount);
      if (isMonetary) sum += numeric;
    }
    return sum;
  }, [allBucketsForStats.data, bucketsQ.data]);

  const totalBuckets = allBucketsForStats.data?.total ?? bucketsQ.data?.total ?? 0;

  const lowBalanceCount = useMemo(() => {
    const list = allBucketsForStats.data?.data ?? bucketsQ.data?.data ?? [];
    return list.filter((b) => bucketStatus(b) === 'low').length;
  }, [allBucketsForStats.data, bucketsQ.data]);

  const expiredCount = useMemo(() => {
    const list = allBucketsForStats.data?.data ?? bucketsQ.data?.data ?? [];
    return list.filter((b) => bucketStatus(b) === 'expired').length;
  }, [allBucketsForStats.data, bucketsQ.data]);

  const statsLoading = allBucketsForStats.isLoading && bucketsQ.isLoading;

  const deleteMut = useMutation({
    mutationFn: (id: string) => balancesApi.deleteBucket(id),
    onSuccess: () => {
      toast.success('Bucket deleted');
      void qc.invalidateQueries({ queryKey: ['buckets'] });
      void qc.invalidateQueries({ queryKey: ['buckets-stats'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const columns: Column<BucketBalance>[] = [
    {
      key: 'id',
      header: 'Bucket',
      cell: (b) => (
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <WalletCards className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm text-slate-200 font-mono font-medium truncate">
              {truncate(b.id, 22)}
            </div>
            <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
              {b.product && b.product.length > 0
                ? b.product.map((p) => p.name ?? p.id).slice(0, 2).join(', ')
                : 'Not assigned'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Remaining',
      cell: (b) => {
        const { text, isMonetary } = formatAmount(b.remainedAmount);
        return (
          <div>
            <div className={cn('text-sm font-medium', isMonetary ? 'text-emerald-400' : 'text-slate-200')}>
              {text}
            </div>
          </div>
        );
      },
      align: 'right',
      width: '150px',
    },
    {
      key: 'price',
      header: 'Price',
      cell: (b) => {
        if (!b.price) return <span className="text-slate-500 text-xs">—</span>;
        const num = Number(b.price);
        if (!Number.isNaN(num)) {
          return <span className="text-xs text-slate-300 font-mono">{formatCurrency(num)}</span>;
        }
        return <span className="text-xs text-slate-300 font-mono">{b.price}</span>;
      },
      align: 'right',
      width: '110px',
    },
    {
      key: 'validFor',
      header: 'Validity',
      cell: (b) => {
        const start = b.validFor?.startDateTime;
        const end = b.validFor?.endDateTime;
        if (!start && !end) return <span className="text-xs text-slate-500">—</span>;
        return (
          <div className="text-xs">
            {start && (
              <div className="text-slate-400">From {formatDate(start)}</div>
            )}
            {end && (
              <div className={cn(bucketStatus(b) === 'expired' ? 'text-red-400' : 'text-slate-400')}>
                Until {formatDate(end)}
              </div>
            )}
          </div>
        );
      },
      width: '200px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => bucketStatusBadge(bucketStatus(b)),
      width: '100px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (b) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            type="button"
            onClick={() => {
              setSelectedBucket(b);
              setTopupOpen(true);
            }}
            className="btn-icon h-8 w-8 text-emerald-400 hover:text-emerald-300"
            title="Top-up bucket"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedBucket(b);
              setAdjustOpen(true);
            }}
            className="btn-icon h-8 w-8"
            title="Adjust balance"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <ConfirmButton
            tone="danger"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            confirmTitle="Delete balance bucket?"
            confirmDescription="This will permanently remove the bucket and its remaining balance."
            confirmText="Delete"
            details={[
              { label: 'Bucket ID', value: b.id },
              { label: 'Remaining', value: formatAmount(b.remainedAmount).text },
            ]}
            onClick={() => deleteMut.mutateAsync(b.id)}
          />
        </div>
      ),
      width: '140px',
    },
  ];

  const FilterChip = ({ label, value, icon: Icon, tone }: { label: string; value: StatusFilter; icon: typeof Gauge; tone?: string }) => (
    <button
      type="button"
      onClick={() => {
        setStatusFilter(value);
        setPage(1);
      }}
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border',
        statusFilter === value
          ? 'bg-accent-blue/15 text-accent-blue border-accent-blue/30'
          : 'bg-surface-800/60 text-slate-300 border-surface-700/70 hover:bg-surface-800 hover:text-white',
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
      {tone && (
        <span
          className={cn(
            'ml-1 px-1.5 rounded text-[10px] font-semibold',
            tone,
          )}
        >
          {value === 'all'
            ? formatNumber(totalBuckets)
            : value === 'low'
            ? formatNumber(lowBalanceCount)
            : value === 'expired'
            ? formatNumber(expiredCount)
            : formatNumber(totalBuckets - lowBalanceCount - expiredCount)}
        </span>
      )}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Balance Management</h2>
          <p className="text-sm text-slate-400">Buckets, top-ups and balance adjustments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statsLoading ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : (
          <>
            <KpiCard
              label="Total Balance (Monetary)"
              value={formatCurrency(totalBalance)}
              icon={DollarSign}
              accent="green"
              status={<span className="text-[11px] text-slate-500">Across {formatNumber(totalBuckets)} buckets</span>}
            />
            <KpiCard
              label="Balance Buckets"
              value={formatNumber(totalBuckets)}
              icon={Layers}
              accent="blue"
              trend={
                expiredCount > 0
                  ? { direction: 'down', value: formatNumber(expiredCount) + ' expired' }
                  : null
              }
              trendLabel="Total buckets"
            />
            <KpiCard
              label="Low Balance Count"
              value={formatNumber(lowBalanceCount)}
              icon={AlertTriangle}
              accent={lowBalanceCount > 0 ? 'amber' : 'blue'}
              status={
                lowBalanceCount > 0 ? (
                  <Badge tone="warning">Needs attention</Badge>
                ) : (
                  <Badge tone="success">All healthy</Badge>
                )
              }
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterChip label="All" value="all" icon={Gauge} tone="bg-surface-700/60 text-slate-300" />
        <FilterChip label="Active" value="active" icon={WalletCards} />
        <FilterChip label="Low" value="low" icon={AlertTriangle} tone="bg-amber-500/15 text-amber-300" />
        <FilterChip label="Expired" value="expired" icon={Trash2} tone="bg-red-500/15 text-red-300" />
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTopupOpen(true)}
            className="btn-success"
          >
            <ArrowUpCircle className="h-4 w-4" />
            Top-up
          </button>
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="btn-secondary"
          >
            <ArrowDownCircle className="h-4 w-4" />
            Adjust
          </button>
        </div>
      </div>

      <DataTable<BucketBalance>
        data={buckets}
        columns={columns}
        total={displayTotal}
        loading={bucketsQ.isLoading || bucketsQ.isFetching}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(n) => {
          setPageSize(n);
          setPage(1);
        }}
        onRefresh={() => {
          void bucketsQ.refetch();
          void allBucketsForStats.refetch();
        }}
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search bucket ID, product name..."
        emptyTitle={search || statusFilter !== 'all' ? 'No matching buckets' : 'No balance buckets'}
        emptyDescription={
          search || statusFilter !== 'all'
            ? 'Try adjusting your filters or search query.'
            : 'Create balance buckets to track subscriber credit and allowances.'
        }
        filterButton={
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            className={cn(
              'btn-secondary',
              statusFilter !== 'all' && 'ring-1 ring-accent-blue/30 border-accent-blue/30',
            )}
          >
            <Filter className="h-4 w-4" />
            Filters
            {statusFilter !== 'all' && (
              <Badge tone="info" className="ml-1">1</Badge>
            )}
          </button>
        }
        rowKey={(r) => r.id}
      />

      <TopupModal
        open={topupOpen}
        onClose={() => {
          setTopupOpen(false);
          setSelectedBucket(null);
        }}
        bucket={selectedBucket}
        allBuckets={bucketsQ.data?.data ?? []}
        onSuccess={() => {
          setTopupOpen(false);
          setSelectedBucket(null);
          void qc.invalidateQueries({ queryKey: ['buckets'] });
          void qc.invalidateQueries({ queryKey: ['buckets-stats'] });
        }}
      />

      <AdjustModal
        open={adjustOpen}
        onClose={() => {
          setAdjustOpen(false);
          setSelectedBucket(null);
        }}
        bucket={selectedBucket}
        allBuckets={bucketsQ.data?.data ?? []}
        onSuccess={() => {
          setAdjustOpen(false);
          setSelectedBucket(null);
          void qc.invalidateQueries({ queryKey: ['buckets'] });
          void qc.invalidateQueries({ queryKey: ['buckets-stats'] });
        }}
      />
    </div>
  );
}

interface TopupForm {
  bucketId: string;
  amount: number;
  units: string;
}

function TopupModal({
  open,
  onClose,
  bucket,
  allBuckets,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  bucket: BucketBalance | null;
  allBuckets: BucketBalance[];
  onSuccess: () => void;
}) {
  const defaultBucketId = bucket?.id ?? (allBuckets.length > 0 ? allBuckets[0].id : '');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TopupForm>({
    defaultValues: {
      bucketId: defaultBucketId,
      amount: 10,
      units: 'USD',
    },
  });

  const onSubmit = async (data: TopupForm) => {
    try {
      await balancesApi.createBucket({
        remainedAmount: { amount: String(data.amount), units: data.units },
      });
      toast.success('Top-up successful', { description: `Added ${formatCurrency(data.amount, data.units || 'USD')} to bucket.` });
      reset();
      onSuccess();
    } catch {
      toast.error('Top-up failed');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Top-up Balance"
      description="Credit a balance bucket with additional units."
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="topup-form"
            className="btn-success"
            disabled={isSubmitting}
          >
            <ArrowUpCircle className="h-4 w-4" />
            Top-up
          </button>
        </>
      }
    >
      <form
        id="topup-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <div>
          <label className="label">Target Bucket</label>
          <select
            className="input"
            {...register('bucketId', { required: 'Select a bucket' })}
            aria-invalid={!!errors.bucketId}
          >
            <option value="">-- select bucket --</option>
            {allBuckets.map((b) => {
              const { text } = formatAmount(b.remainedAmount);
              return (
                <option key={b.id} value={b.id}>
                  {truncate(b.id, 20)} — {text}
                </option>
              );
            })}
          </select>
          {errors.bucketId && (
            <p className="text-xs text-red-400 mt-1">{errors.bucketId.message}</p>
          )}
          {allBuckets.length === 0 && (
            <p className="text-xs text-amber-400 mt-1">No buckets available. A new bucket will be created.</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="label">Amount</label>
            <input
              type="number"
              step="any"
              min={0}
              className="input"
              {...register('amount', {
                valueAsNumber: true,
                required: 'Amount is required',
                min: { value: 0.01, message: 'Amount must be positive' },
              })}
            />
            {errors.amount && (
              <p className="text-xs text-red-400 mt-1">{errors.amount.message}</p>
            )}
          </div>
          <div>
            <label className="label">Units</label>
            <input
              className="input"
              {...register('units')}
              placeholder="USD"
            />
          </div>
        </div>

        <div>
          <label className="label">Preview</label>
          <div className="input bg-surface-800 text-slate-300 flex items-center justify-between">
            <span className="text-slate-400 text-xs">Top-up amount</span>
            <span className="font-semibold text-emerald-400">
              + {formatCurrency(0, 'USD').replace('0.00', String(0))}
              <span className="ml-1 text-slate-400">enter amount</span>
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          <Search className="h-3 w-3 inline mr-1" />
          Use units like <code className="text-slate-300">MB</code>, <code className="text-slate-300">GB</code>,
          <code className="text-slate-300"> SMS</code>, <code className="text-slate-300">min</code>, or a currency code.
        </p>
      </form>
    </Modal>
  );
}

interface AdjustForm {
  bucketId: string;
  amount: number;
  units: string;
  type: string;
}

function AdjustModal({
  open,
  onClose,
  bucket,
  allBuckets,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  bucket: BucketBalance | null;
  allBuckets: BucketBalance[];
  onSuccess: () => void;
}) {
  const defaultBucketId = bucket?.id ?? (allBuckets.length > 0 ? allBuckets[0].id : '');
  const currentUnits = bucket?.remainedAmount?.units ?? 'USD';
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdjustForm>({
    defaultValues: {
      bucketId: defaultBucketId,
      amount: 0,
      units: currentUnits,
      type: 'debit',
    },
  });

  const watchType = watch('type');

  const onSubmit = async (data: AdjustForm) => {
    try {
      const signedAmount = data.type === 'debit' ? -Math.abs(data.amount) : Math.abs(data.amount);
      await balancesApi.adjust({
        type: data.type,
        amount: { amount: String(signedAmount), units: data.units },
      });
      toast.success('Balance adjusted', {
        description: `${data.type === 'credit' ? 'Credited' : 'Debited'} ${formatCurrency(Math.abs(data.amount), data.units || 'USD')}.`,
      });
      reset();
      onSuccess();
    } catch {
      toast.error('Adjustment failed');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Adjust Balance"
      description="Credit or debit a balance bucket for corrections or BSS adjustments."
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="adjust-form"
            className={watchType === 'credit' ? 'btn-primary' : 'btn-warning'}
            disabled={isSubmitting}
          >
            {watchType === 'credit' ? (
              <ArrowUpCircle className="h-4 w-4" />
            ) : (
              <ArrowDownCircle className="h-4 w-4" />
            )}
            Apply Adjustment
          </button>
        </>
      }
    >
      <form
        id="adjust-form"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <div>
          <label className="label">Adjustment Type</label>
          <div className="grid grid-cols-2 gap-2">
            <label
              className={cn(
                'flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors',
                watchType === 'credit'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-surface-800/60 border-surface-700 text-slate-300 hover:bg-surface-800',
              )}
            >
              <input
                type="radio"
                value="credit"
                className="hidden"
                {...register('type')}
              />
              <ArrowUpCircle className="h-4 w-4" />
              <div>
                <div className="text-sm font-medium">Credit</div>
                <div className="text-[11px] opacity-70">Add balance</div>
              </div>
            </label>
            <label
              className={cn(
                'flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors',
                watchType === 'debit'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-surface-800/60 border-surface-700 text-slate-300 hover:bg-surface-800',
              )}
            >
              <input
                type="radio"
                value="debit"
                className="hidden"
                {...register('type')}
              />
              <ArrowDownCircle className="h-4 w-4" />
              <div>
                <div className="text-sm font-medium">Debit</div>
                <div className="text-[11px] opacity-70">Subtract balance</div>
              </div>
            </label>
          </div>
        </div>

        <div>
          <label className="label">Bucket</label>
          <select
            className="input"
            {...register('bucketId', { required: 'Select a bucket' })}
          >
            <option value="">-- select bucket --</option>
            {allBuckets.map((b) => {
              const { text } = formatAmount(b.remainedAmount);
              return (
                <option key={b.id} value={b.id}>
                  {truncate(b.id, 20)} — {text}
                </option>
              );
            })}
          </select>
          {errors.bucketId && (
            <p className="text-xs text-red-400 mt-1">{errors.bucketId.message}</p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="label">Amount (absolute)</label>
            <input
              type="number"
              step="any"
              min={0}
              className="input"
              {...register('amount', {
                valueAsNumber: true,
                required: 'Amount is required',
                min: { value: 0.01, message: 'Amount must be positive' },
              })}
            />
            {errors.amount && (
              <p className="text-xs text-red-400 mt-1">{errors.amount.message}</p>
            )}
          </div>
          <div>
            <label className="label">Units</label>
            <input
              className="input"
              {...register('units')}
              placeholder="USD"
            />
          </div>
        </div>

        <div>
          <label className="label">Result</label>
          <div
            className={cn(
              'input flex items-center justify-between',
              watchType === 'credit'
                ? 'bg-emerald-500/5 border-emerald-500/20'
                : 'bg-amber-500/5 border-amber-500/20',
            )}
          >
            <span className="text-xs text-slate-400">Net change</span>
            <span
              className={cn(
                'font-semibold font-mono',
                watchType === 'credit' ? 'text-emerald-400' : 'text-amber-400',
              )}
            >
              {watchType === 'credit' ? '+' : '−'}{' '}
              {watch('amount') > 0
                ? formatCurrency(watch('amount'), watch('units') || 'USD').replace(/-/g, '')
                : formatCurrency(0, watch('units') || 'USD')}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          <RefreshCw className="h-3 w-3 inline mr-1" />
          Adjustments are recorded via{' '}
          <code className="text-slate-300">POST balanceManagement/v1/balanceAdjustment</code>
        </p>
      </form>
    </Modal>
  );
}
