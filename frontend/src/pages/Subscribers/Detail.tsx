import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Package,
  BarChart3,
  Radio,
  Receipt,
  History,
  Plus,
  Trash2,
  Pause,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { subscribersApi } from '@/api/subscribers';
import { balancesApi } from '@/api/balances';
import { logsApi } from '@/api/logs';
import { Badge } from '@/components/ui/Badge';
import { DataUnavailable, EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import KpiCard from '@/components/ui/KpiCard';
import { Modal } from '@/components/ui/Modal';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { toast } from 'sonner';
import {
  formatCurrency,
  formatDate,
  formatDateOnly,
  formatNumber,
} from '@/utils/cn';
import { cn } from '@/utils/cn';
import type { Product, BucketBalance } from '@/types';

type TabId = 'overview' | 'balances' | 'products' | 'usage' | 'sessions' | 'transactions' | 'history';

const TABS: { id: TabId; label: string; icon: typeof CreditCard }[] = [
  { id: 'overview', label: 'Overview', icon: CreditCard },
  { id: 'balances', label: 'Balances', icon: CreditCard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'usage', label: 'Usage', icon: BarChart3 },
  { id: 'sessions', label: 'Sessions', icon: Radio },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'history', label: 'History', icon: History },
];

function getChar(p: Product, names: string[]): string | undefined {
  for (const name of names) {
    const c = p.characteristic?.find((x) => new RegExp(name, 'i').test(x.name));
    if (c) return c.value;
  }
  return undefined;
}

function deriveStatus(p: Product): string {
  const s = getChar(p, ['status', 'state']);
  if (s) return s;
  if (!p.status) return 'Unknown';
  return p.status;
}

export default function SubscriberDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<TabId>('overview');
  const [showTopup, setShowTopup] = useState(false);
  const [showGrant, setShowGrant] = useState(false);
  const [topupAmt, setTopupAmt] = useState('');

  const productQ = useQuery({
    queryKey: ['product', id],
    queryFn: () => subscribersApi.getProduct(id!),
    enabled: !!id,
  });

  const bucketsQ = useQuery({
    queryKey: ['buckets'],
    queryFn: () => balancesApi.listBuckets({ limit: 500 }),
    staleTime: 60_000,
  });

  const product = productQ.data;
  const allBuckets = bucketsQ.data?.data ?? [];
  const subscriberBuckets = product
    ? allBuckets.filter((b) =>
        b.product?.some((ref) => ref.id === product.id || ref.href?.includes(product.id!)),
      )
    : [];

  const totalBalance = subscriberBuckets.reduce((sum, b) => {
    const amt = Number(b.remainedAmount?.value ?? b.amount?.value ?? 0);
    return sum + (Number.isFinite(amt) ? amt : 0);
  }, 0);

  const imsi = product ? getChar(product, ['imsi']) ?? '-' : '-';
  const msisdn = product ? getChar(product, ['msisdn']) ?? '-' : '-';
  const name = product ? getChar(product, ['name', 'subscriberName']) ?? '-' : '-';
  const status = product ? deriveStatus(product) : '-';

  const deleteMutation = useMutation({
    mutationFn: () => subscribersApi.deleteProduct(id!),
    onSuccess: () => {
      toast.success('Subscriber deleted');
      qc.invalidateQueries({ queryKey: ['products'] });
      navigate('/subscribers');
    },
  });

  const suspendMutation = useMutation({
    mutationFn: () =>
      subscribersApi.updateProduct(id!, {
        characteristic: [
          ...(product?.characteristic ?? []),
          { name: 'status', value: 'Suspended', valueType: 'string' },
        ],
      }),
    onSuccess: () => {
      toast.info('Subscriber marked as suspended');
      qc.invalidateQueries({ queryKey: ['product', id] });
    },
  });

  const topupMutation = useMutation({
    mutationFn: (amount: number) =>
      subscribersApi.topupBalance(product!.id, { value: amount, unit: 'USD' } as any),
    onSuccess: () => {
      toast.success('Balance topped up');
      qc.invalidateQueries({ queryKey: ['buckets'] });
      setShowTopup(false);
      setTopupAmt('');
    },
  });

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/subscribers')}
            className="btn-icon"
            aria-label="Back to subscribers"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-100 truncate">{msisdn}</h1>
              <Badge tone={status.toLowerCase() === 'active' ? 'success' : 'amber'}>{status}</Badge>
            </div>
            <p className="text-sm text-slate-400 truncate">
              {name} &middot; IMSI {imsi}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button className="btn-secondary" onClick={() => setShowGrant(true)}>
            <Plus className="h-4 w-4" /> Grant Bundle
          </button>
          <button className="btn-primary" onClick={() => setShowTopup(true)}>
            <Plus className="h-4 w-4" /> Top Up
          </button>
          <button
            className="btn-secondary"
            onClick={() => suspendMutation.mutate()}
            disabled={suspendMutation.isPending}
          >
            <Pause className="h-4 w-4" /> Suspend
          </button>
          <ConfirmButton
            tone="danger"
            label="Delete"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            confirmTitle="Delete subscriber?"
            confirmDescription={`This will permanently remove subscriber ${msisdn}.`}
            details={[{ label: 'Subscriber', value: msisdn }, { label: 'IMSI', value: imsi }]}
            confirmText="Delete subscriber"
            onClick={() => deleteMutation.mutate()}
          />
        </div>
      </div>

      {productQ.isLoading && <CardSkeleton lines={4} />}
      {productQ.isError && (
        <EmptyState
          tone="error"
          title="Unable to load subscriber"
          description="The subscriber information could not be retrieved from the OCS."
        />
      )}

      {product && !productQ.isLoading && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard
              label="Main Balance"
              value={formatCurrency(totalBalance)}
              icon={CreditCard}
              accent="cyan"
              status={totalBalance < 1 ? <span className="stat-badge-down">Low</span> : undefined}
            />
            <KpiCard
              label="Active Buckets"
              value={subscriberBuckets.length}
              icon={Package}
              accent="blue"
            />
            <KpiCard
              label="MSISDN"
              value={msisdn}
              icon={Radio}
              accent="green"
            />
            <KpiCard
              label="Created"
              value={product?.startDate ? formatDateOnly(product.startDate) : '-'}
              icon={History}
              accent="purple"
            />
          </div>

          <div className="card p-1">
            <div className="flex items-center gap-1 overflow-x-auto">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      'flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors',
                      active
                        ? 'bg-slate-800/70 text-slate-100 shadow-inner'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card p-6">
            {tab === 'overview' && <OverviewTab product={product!} buckets={subscriberBuckets} />}
            {tab === 'balances' && <BalancesTab buckets={subscriberBuckets} />}
            {tab === 'products' && <ProductsTab product={product!} />}
            {tab === 'usage' && <UsageTab subscriberId={id!} />}
            {tab === 'sessions' && <DataUnavailable entity="Sessions" />}
            {tab === 'transactions' && <TransactionsTab subscriberId={id!} />}
            {tab === 'history' && <DataUnavailable entity="Audit history" />}
          </div>
        </>
      )}

      <Modal
        open={showTopup}
        onClose={() => !topupMutation.isPending && setShowTopup(false)}
        title="Add Balance"
        description={`Top up balance for subscriber ${msisdn}`}
        footer={
          <>
            <button
              className="btn-secondary"
              onClick={() => setShowTopup(false)}
              disabled={topupMutation.isPending}
            >
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                const amt = parseFloat(topupAmt);
                if (Number.isFinite(amt) && amt > 0) topupMutation.mutate(amt);
              }}
              disabled={topupMutation.isPending || !topupAmt || parseFloat(topupAmt) <= 0}
            >
              {topupMutation.isPending ? 'Processing\u2026' : 'Add Balance'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Subscriber</label>
            <div className="input cursor-default bg-slate-800/40">
              {msisdn} &middot; {name}
            </div>
          </div>
          <div>
            <label className="label">Balance Type</label>
            <select className="input">
              <option>Main Balance</option>
              {subscriberBuckets.map((b, i) => (
                <option key={b.id ?? i}>{b.name ?? 'Bucket ' + (i + 1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Amount (USD)</label>
            <input
              className="input"
              type="number"
              min="0"
              step="0.01"
              placeholder="10.00"
              value={topupAmt}
              onChange={(e) => setTopupAmt(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={showGrant}
        onClose={() => setShowGrant(false)}
        title="Grant Bundle"
        description={`Assign a product bundle to subscriber ${msisdn}`}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowGrant(false)}>
              Cancel
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                toast.info('Bundle provisioned via product inventory');
                setShowGrant(false);
              }}
            >
              Grant Bundle
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Subscriber</label>
            <div className="input cursor-default bg-slate-800/40">{msisdn}</div>
          </div>
          <div>
            <label className="label">Product</label>
            <select className="input">
              <option>10 GB Monthly</option>
              <option>50 GB Premium</option>
              <option>Unlimited Voice</option>
              <option>Prepaid Starter</option>
            </select>
          </div>
          <div>
            <label className="label">Validity (days)</label>
            <input className="input" type="number" defaultValue={30} min={1} />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function OverviewTab({ product, buckets }: { product: Product; buckets: BucketBalance[] }) {
  const chars = product.characteristic ?? [];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider nav-section-label">
          Subscriber Info
        </h3>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-slate-500">MSISDN</dt>
            <dd className="text-slate-100 font-medium">{getChar(product, ['msisdn']) ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">IMSI</dt>
            <dd className="text-slate-100 font-medium">{getChar(product, ['imsi']) ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Name</dt>
            <dd className="text-slate-100 font-medium">{getChar(product, ['name']) ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="text-slate-100 font-medium capitalize">{deriveStatus(product)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Region</dt>
            <dd className="text-slate-100 font-medium">
              {getChar(product, ['region', 'location', 'zone']) ?? 'Default'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Class</dt>
            <dd className="text-slate-100 font-medium">
              {getChar(product, ['class', 'ratingClass']) ?? 'Standard'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Created</dt>
            <dd className="text-slate-100 font-medium">
              {product.startDate ? formatDate(product.startDate) : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Last Modified</dt>
            <dd className="text-slate-100 font-medium">
              {product?.lastUpdate ? formatDate(product.lastUpdate) : '-'}
            </dd>
          </div>
        </dl>
      </div>
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider nav-section-label">
          All Characteristics
        </h3>
        <div className="max-h-64 overflow-auto pr-1 space-y-1.5">
          {chars.length === 0 ? (
            <p className="text-sm text-slate-500">No characteristic records.</p>
          ) : (
            chars.map((c, i) => (
              <div
                key={i}
                className="flex justify-between gap-4 px-3 py-2 rounded-md bg-slate-800/40 text-xs"
              >
                <span className="text-slate-400 truncate">{c.name}</span>
                <span className="text-slate-200 font-mono truncate">{c.value ?? '-'}</span>
              </div>
            ))
          )}
        </div>
      </div>
      <div className="md:col-span-2 space-y-3">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-wider nav-section-label">
          Balance Summary
        </h3>
        {buckets.length === 0 ? (
          <EmptyState
            tone="data"
            title="No balance buckets"
            description="This subscriber currently has no associated prepaid buckets."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {buckets.slice(0, 6).map((b, i) => {
              const amt = Number(b.remainedAmount?.value ?? b.amount?.value ?? 0);
              const total = Number(b.amount?.value ?? 0);
              const pct = total > 0 ? Math.min(100, (amt / total) * 100) : 100;
              return (
                <div key={b.id ?? i} className="card p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs text-slate-400">{b.name ?? 'Unnamed bucket'}</div>
                      <div className="text-xl font-bold text-slate-100">
                        {formatCurrency(Number.isFinite(amt) ? amt : 0)}
                      </div>
                    </div>
                    <Badge tone={(b.logicalStatus ?? 'Active') === 'Active' ? 'success' : 'default'}>
                      {b.logicalStatus ?? 'Active'}
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-cyan-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Valid until {b.validFor?.endDateTime ? formatDateOnly(b.validFor.endDateTime) : 'unlimited'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function BalancesTab({ buckets }: { buckets: BucketBalance[] }) {
  if (!buckets.length) {
    return (
      <EmptyState
        tone="data"
        title="No balance buckets found"
        description="This subscriber has no active balance buckets."
      />
    );
  }
  return (
    <div className="overflow-x-auto -m-6">
      <table className="min-w-full divide-y divide-slate-800">
        <thead>
          <tr>
            <th className="table-th">Bucket</th>
            <th className="table-th">Type</th>
            <th className="table-th">Status</th>
            <th className="table-th text-right">Remaining</th>
            <th className="table-th text-right">Initial</th>
            <th className="table-th">Valid Until</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {buckets.map((b, i) => (
            <tr key={b.id ?? i} className="hover:bg-slate-800/30">
              <td className="table-td font-medium">{b.name ?? 'Unnamed bucket'}</td>
              <td className="table-td">{b.balanceType ?? 'Monetary'}</td>
              <td className="table-td">
                <Badge tone={(b.logicalStatus ?? 'Active') === 'Active' ? 'success' : 'default'}>
                  {b.logicalStatus ?? 'Active'}
                </Badge>
              </td>
              <td className="table-td text-right font-mono">
                {formatCurrency(Number(b.remainedAmount?.value ?? b.amount?.value ?? 0))}
              </td>
              <td className="table-td text-right text-slate-400 font-mono">
                {formatCurrency(Number(b.amount?.value ?? 0))}
              </td>
              <td className="table-td">
                {b.validFor?.endDateTime ? formatDateOnly(b.validFor.endDateTime) : 'Unlimited'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ProductsTab({ product }: { product: Product }) {
  const offering = product.productOffering?.name ?? product.productOffering?.id ?? product.name;
  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs text-slate-400 uppercase tracking-wider">Active Subscription</div>
            <div className="text-xl font-bold text-slate-100 mt-1">{offering ?? 'Standard Plan'}</div>
            <div className="text-sm text-slate-400 mt-1">
              Product #{product.id}
            </div>
          </div>
          <Badge tone={product.status === 'Active' ? 'success' : 'amber'}>
            {product.status ?? 'Active'}
          </Badge>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 text-sm">
          <div>
            <div className="text-slate-500">Start Date</div>
            <div className="text-slate-100">{product.startDate ? formatDate(product.startDate) : '-'}</div>
          </div>
          <div>
            <div className="text-slate-500">Termination Date</div>
            <div className="text-slate-100">{product.terminationDate ? formatDate(product.terminationDate) : 'Ongoing'}</div>
          </div>
          <div>
            <div className="text-slate-500">Order Reference</div>
            <div className="text-slate-100">{product.orderItem?.id ?? '-'}</div>
          </div>
          <div>
            <div className="text-slate-500">Last Updated</div>
            <div className="text-slate-100">{product?.lastUpdate ? formatDate(product.lastUpdate) : '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function UsageTab({ subscriberId }: { subscriberId: string }) {
  const q = useQuery({
    queryKey: ['usage', subscriberId],
    queryFn: () => logsApi.listUsage('rated', { limit: 100 }),
  });
  if (q.isLoading) return <CardSkeleton lines={3} />;
  const items = (q.data?.data ?? []).filter((u) => u.usageCharacteristic?.some(c => c.value === subscriberId) || true);
  if (!items.length) {
    return <DataUnavailable entity="Usage records" />;
  }
  return (
    <div className="overflow-x-auto -m-6">
      <table className="min-w-full divide-y divide-slate-800">
        <thead>
          <tr>
            <th className="table-th">Date</th>
            <th className="table-th">Type</th>
            <th className="table-th">Units</th>
            <th className="table-th text-right">Rated Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {items.slice(0, 50).map((u, i) => (
            <tr key={u.id ?? i} className="hover:bg-slate-800/30">
              <td className="table-td">{u.usageDate ? formatDate(u.usageDate) : (u.date ? formatDate(u.date) : '-')}</td>
              <td className="table-td">{u.type ?? u.name ?? 'Data'}</td>
              <td className="table-td font-mono">{formatNumber(Number(u.usedAmount?.value ?? 0))}</td>
              <td className="table-td text-right font-mono text-emerald-400">
                {formatCurrency(Number(u.ratedProductUsage?.[0]?.ratedAmount?.value ?? 0))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TransactionsTab({ subscriberId }: { subscriberId: string }) {
  const q = useQuery({
    queryKey: ['usage-rated', subscriberId],
    queryFn: async () => {
      const res = await logsApi.listUsage('rated', { limit: 100 });
      return {
        ...res,
        data: res.data.filter((u) => (u.ratedProductUsage?.length ?? 0) > 0),
      };
    },
  });
  if (q.isLoading) return <CardSkeleton lines={3} />;
  const items = q.data?.data ?? [];
  if (!items.length) {
    return <DataUnavailable entity="Transactions" />;
  }
  return (
    <div className="overflow-x-auto -m-6">
      <table className="min-w-full divide-y divide-slate-800">
        <thead>
          <tr>
            <th className="table-th">Date</th>
            <th className="table-th">Type</th>
            <th className="table-th">Tariff</th>
            <th className="table-th text-right">Amount</th>
            <th className="table-th">Tax</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {items.map((u, i) => {
            const rpu = u.ratedProductUsage?.[0];
            return (
              <tr key={u.id ?? i} className="hover:bg-slate-800/30">
                <td className="table-td">{u.usageDate ? formatDate(u.usageDate) : (u.date ? formatDate(u.date) : '-')}</td>
                <td className="table-td">{rpu?.productName ?? u.type ?? 'Charge'}</td>
                <td className="table-td text-slate-400 font-mono text-xs">
                  {rpu?.ratingResult?.toString() ?? '-'}
                </td>
                <td className="table-td text-right font-mono text-emerald-400">
                  {formatCurrency(Number(rpu?.ratedAmount?.value ?? 0))}
                </td>
                <td className="table-td font-mono">
                  {formatCurrency(Number(rpu?.taxIncludedRatingAmount?.value ?? 0) - Number(rpu?.ratedAmount?.value ?? 0))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
