import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, MoreHorizontal, Eye, Pencil, Trash2, UserPlus, Gift, Wallet, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge, subscriberStatusTone } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatCurrency, formatDateOnly, truncate } from '@/utils/cn';
import { subscribersApi } from '@/api/subscribers';
import { productsApi } from '@/api/products';
import type { Product, ProductOffering, BucketBalance } from '@/types';
import { useForm } from 'react-hook-form';

function deriveStatus(p: Product): 'Active' | 'Suspended' | 'Terminated' | 'Pending' {
  const chars = p.characteristic ?? [];
  const statusChar = chars.find((c) => /status|state/i.test(c.name));
  if (statusChar) {
    const v = String(statusChar.value).toLowerCase();
    if (v.includes('suspend')) return 'Suspended';
    if (v.includes('termin')) return 'Terminated';
    if (v.includes('pend')) return 'Pending';
  }
  return 'Active';
}

function getChar(p: Product, names: string[]): string | undefined {
  for (const name of names) {
    const c = p.characteristic?.find((x) => new RegExp(name, 'i').test(x.name));
    if (c) return c.value;
  }
  return undefined;
}

export default function SubscribersPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [grantOpen, setGrantOpen] = useState(false);
  const [topupOpen, setTopupOpen] = useState(false);

  const offset = (page - 1) * pageSize;

  const q = useQuery({
    queryKey: ['subscribers', offset, pageSize, search],
    queryFn: () =>
      subscribersApi.listProducts({
        offset,
        limit: pageSize,
      }),
    staleTime: 30_000,
  });

  const offerings = useQuery({
    queryKey: ['offerings-select'],
    queryFn: () => productsApi.listOfferings({ limit: 200 }),
    staleTime: 5 * 60_000,
  });

  const buckets = useQuery({
    queryKey: ['buckets-summary'],
    queryFn: () => subscribersApi.listBuckets({ limit: 1000 }),
    staleTime: 30_000,
  });

  const offeringsById = useMemo(() => {
    const m = new Map<string, ProductOffering>();
    (offerings.data?.data ?? []).forEach((o) => m.set(o.id, o));
    return m;
  }, [offerings]);

  const bucketsByProductId = useMemo(() => {
    const m = new Map<string, BucketBalance[]>();
    (buckets.data?.data ?? []).forEach((b) => {
      b.product?.forEach((ref) => {
        const list = m.get(ref.id) ?? [];
        list.push(b);
        m.set(ref.id, list);
      });
    });
    return m;
  }, [buckets]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => subscribersApi.deleteProduct(id),
    onSuccess: () => {
      toast.success('Subscriber deleted', { description: 'Product subscription removed.' });
      void qc.invalidateQueries({ queryKey: ['subscribers'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const columns: Column<Product>[] = [
    {
      key: 'imsi',
      header: 'IMSI',
      cell: (p) => {
        const imsi = getChar(p, ['imsi']);
        return <span className="font-mono text-xs text-slate-200">{imsi ?? '-'}</span>;
      },
      width: '140px',
    },
    {
      key: 'msisdn',
      header: 'MSISDN',
      cell: (p) => {
        const msisdn = getChar(p, ['msisdn', 'phone', 'mobile']);
        return <span className="font-mono text-xs text-slate-200">{msisdn ?? '-'}</span>;
      },
      width: '140px',
    },
    {
      key: 'name',
      header: 'Name',
      cell: (p) => {
        const name = getChar(p, ['name', 'customer', 'subscriber']) ?? p.productOffering?.name;
        return (
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {(name ?? '?').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm text-slate-200 truncate">
                <Link to={`/subscribers/${encodeURIComponent(p.id)}`} className="hover:text-accent-blue">
                  {truncate(name ?? '(unassigned)', 26)}
                </Link>
              </div>
              <div className="text-[10px] text-slate-500 font-mono">{truncate(p.id, 20)}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      cell: (p) => {
        const s = deriveStatus(p);
        return <Badge tone={subscriberStatusTone[s] ?? 'default'}>{s}</Badge>;
      },
      width: '110px',
    },
    {
      key: 'product',
      header: 'Product',
      cell: (p) => {
        const name = p.productOffering?.name;
        const ref = p.productOffering?.id
          ? offeringsById.get(p.productOffering.id)
          : undefined;
        return (
          <span className="text-xs text-slate-300">
            {name ?? ref?.name ?? p.productOffering?.id ?? '-'}
          </span>
        );
      },
      width: '180px',
    },
    {
      key: 'balance',
      header: 'Balance',
      cell: (p) => {
        const list = bucketsByProductId.get(p.id) ?? [];
        if (list.length === 0) return <span className="text-slate-500 text-xs">-</span>;
        let monetary = 0;
        for (const b of list) {
          const amt = Number(b.remainedAmount?.amount ?? 0);
          const units = (b.remainedAmount?.units ?? '').toLowerCase();
          if (units === '' || /usd|eur|zar|zwg|$/i.test(units) || /cent/i.test(units)) {
            monetary += amt;
          }
        }
        const totalBuckets = list.length;
        return (
          <div className="text-xs">
            <div className="text-slate-200 font-medium">
              {monetary !== 0 ? formatCurrency(monetary) : `${totalBuckets} bucket${totalBuckets === 1 ? '' : 's'}`}
            </div>
          </div>
        );
      },
      align: 'right',
      width: '140px',
    },
    {
      key: 'created',
      header: 'Created',
      cell: (p) => (
        <span className="text-xs text-slate-400">{formatDateOnly(String((p as unknown as { startDate?: string }).startDate ?? Date.now()))}</span>
      ),
      width: '120px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
        <RowActions
          onView={() => navigate(`/subscribers/${encodeURIComponent(p.id)}`)}
          onEdit={() => {
            setSelected(p);
            setAddOpen(true);
          }}
          onGrant={() => {
            setSelected(p);
            setGrantOpen(true);
          }}
          onTopup={() => {
            setSelected(p);
            setTopupOpen(true);
          }}
          onDelete={() => deleteMut.mutateAsync(p.id)}
          imsi={getChar(p, ['imsi', 'msisdn']) ?? p.id}
        />
      ),
      width: '120px',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Subscribers</h2>
          <p className="text-sm text-slate-400">Product subscriptions, services and balances</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSelected(null);
              setAddOpen(true);
            }}
          >
            <UserPlus className="h-4 w-4" />
            Add Subscriber
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard label="Total Subscribers" value={q.data?.total ?? 0} icon={<Search className="h-4 w-4" />} />
        <StatCard
          label="Active Products"
          value={offerings.data?.total ?? 0}
          icon={<Gift className="h-4 w-4" />}
          tone="green"
        />
        <StatCard
          label="Balance Buckets"
          value={buckets.data?.total ?? 0}
          icon={<Wallet className="h-4 w-4" />}
          tone="purple"
        />
        <StatCard label="Total Offerings" value={offerings.data?.total ?? 0} icon={<Plus className="h-4 w-4" />} tone="amber" />
      </div>

      <DataTable<Product>
        data={q.data?.data ?? []}
        columns={columns}
        total={q.data?.total ?? 0}
        loading={q.isLoading || q.isFetching}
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
        searchPlaceholder="Search IMSI, MSISDN, name..."
        emptyTitle="No subscribers found"
        emptyDescription={
          offerings.data && offerings.data.data.length === 0
            ? 'Create a product offering first, then assign it to new subscribers.'
            : 'Try adjusting your filters or add a new subscriber.'
        }
        rowKey={(r) => r.id}
      />

      <AddSubscriberModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        existing={selected}
        offerings={offerings.data?.data ?? []}
        onSuccess={() => {
          setAddOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['subscribers'] });
        }}
      />

      <GrantBundleModal
        open={grantOpen}
        onClose={() => setGrantOpen(false)}
        subscriber={selected}
        offerings={offerings.data?.data ?? []}
        onSuccess={() => {
          setGrantOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['subscribers'] });
          void qc.invalidateQueries({ queryKey: ['buckets-summary'] });
        }}
      />

      <TopupModal
        open={topupOpen}
        onClose={() => setTopupOpen(false)}
        subscriber={selected}
        onSuccess={() => {
          setTopupOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['buckets-summary'] });
        }}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone = 'blue',
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: 'blue' | 'green' | 'purple' | 'amber';
}) {
  const tones = {
    blue: 'bg-blue-500/15 text-blue-400',
    green: 'bg-emerald-500/15 text-emerald-400',
    purple: 'bg-purple-500/15 text-purple-400',
    amber: 'bg-amber-500/15 text-amber-400',
  };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="kpi-label">{label}</div>
          <div className="text-2xl font-bold text-slate-100 mt-1">{value.toLocaleString()}</div>
        </div>
        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${tones[tone]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function RowActions({
  onView,
  onEdit,
  onGrant,
  onTopup,
  onDelete,
  imsi,
}: {
  onView: () => void;
  onEdit: () => void;
  onGrant: () => void;
  onTopup: () => void;
  onDelete: () => Promise<unknown>;
  imsi: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <div className="flex items-center gap-1 justify-end">
        <button type="button" className="btn-icon h-8 w-8" onClick={onView} title="View details">
          <Eye className="h-4 w-4" />
        </button>
        <div className="relative">
          <button
            type="button"
            className="btn-icon h-8 w-8"
            onClick={() => setOpen((o) => !o)}
            title="More actions"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {open && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <div className="absolute right-0 z-20 mt-1 w-48 card p-1 shadow-card-hover">
                <MenuItem icon={<Pencil className="h-3.5 w-3.5" />} label="Edit" onClick={() => { setOpen(false); onEdit(); }} />
                <MenuItem icon={<Gift className="h-3.5 w-3.5" />} label="Grant bundle" onClick={() => { setOpen(false); onGrant(); }} />
                <MenuItem icon={<Wallet className="h-3.5 w-3.5" />} label="Add balance" onClick={() => { setOpen(false); onTopup(); }} />
                <div className="divider my-1" />
                <div className="px-2 py-1">
                  <ConfirmButton
                    label="Delete subscriber"
                    tone="danger"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    confirmTitle="Delete subscriber?"
                    confirmDescription="This will remove the product subscription."
                    confirmText="Delete"
                    onClick={async () => { setOpen(false); await onDelete(); }}
                    details={[{ label: 'IMSI / ID', value: imsi }]}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-slate-200 hover:bg-surface-800"
    >
      {icon}
      {label}
    </button>
  );
}

interface SubForm {
  offeringId: string;
  imsi: string;
  msisdn: string;
  name: string;
  password?: string;
  status: string;
}

function AddSubscriberModal({
  open,
  onClose,
  existing,
  offerings,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  existing: Product | null;
  offerings: ProductOffering[];
  onSuccess: () => void;
}) {
  const qc = useQueryClient();
  const isEdit = !!existing;
  const defaultOfferingId = existing?.productOffering?.id ?? offerings[0]?.id ?? '';
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SubForm>({
    defaultValues: {
      offeringId: defaultOfferingId,
      imsi: getChar(existing ?? ({} as Product), ['imsi']) ?? '',
      msisdn: getChar(existing ?? ({} as Product), ['msisdn', 'phone']) ?? '',
      name: getChar(existing ?? ({} as Product), ['name']) ?? '',
      status: deriveStatus(existing ?? ({} as Product)),
    },
  });

  const onSubmit = async (data: SubForm) => {
    try {
      const body: Partial<Product> = {
        productOffering: { id: data.offeringId, name: offerings.find((o) => o.id === data.offeringId)?.name, href: '' },
        characteristic: [
          { name: 'IMSI', value: data.imsi },
          { name: 'MSISDN', value: data.msisdn },
          { name: 'Name', value: data.name },
          { name: 'Status', value: data.status },
        ],
      };
      if (isEdit) {
        await subscribersApi.updateProduct(existing!.id, body);
        toast.success('Subscriber updated');
      } else {
        await subscribersApi.createProduct(body);
        toast.success('Subscriber created');
      }
      onSuccess();
      reset();
    } catch (e) {
      toast.error(isEdit ? 'Failed to update subscriber' : 'Failed to create subscriber');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Subscriber' : 'Add Subscriber'}
      description={isEdit ? 'Update subscriber details' : 'Create new product subscription'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button
            type="submit"
            form="sub-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isEdit ? 'Save changes' : 'Add subscriber'}
          </button>
        </>
      }
    >
      <form id="sub-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Product Offering</label>
            <select
              className="input"
              {...register('offeringId', { required: 'Select an offering' })}
              aria-invalid={!!errors.offeringId}
            >
              <option value="">-- select --</option>
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
            {errors.offeringId && <p className="text-xs text-red-400 mt-1">{errors.offeringId.message}</p>}
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" {...register('status')}>
              {['Active', 'Suspended', 'Pending', 'Terminated'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">IMSI</label>
            <input className="input font-mono" {...register('imsi', { required: 'IMSI is required' })} placeholder="e.g. 263771234567890" />
            {errors.imsi && <p className="text-xs text-red-400 mt-1">{errors.imsi.message}</p>}
          </div>
          <div>
            <label className="label">MSISDN</label>
            <input className="input font-mono" {...register('msisdn')} placeholder="e.g. 263771234567" />
          </div>
          <div className="col-span-2">
            <label className="label">Subscriber / Account Name</label>
            <input className="input" {...register('name')} placeholder="Customer name or reference" />
          </div>
        </div>
        {offerings.length === 0 && (
          <div className="text-sm p-3 rounded border border-amber-500/30 bg-amber-500/5 text-amber-400">
            No product offerings available. Create offerings first in the Products page.
          </div>
        )}
      </form>
    </Modal>
  );
}

interface GrantForm {
  offeringId: string;
  validityDays: number;
}

function GrantBundleModal({
  open,
  onClose,
  subscriber,
  offerings,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  subscriber: Product | null;
  offerings: ProductOffering[];
  onSuccess: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GrantForm>({ defaultValues: { validityDays: 30 } });

  const onSubmit = async (data: GrantForm) => {
    if (!subscriber) return;
    try {
      await subscribersApi.createProduct({
        productOffering: { id: data.offeringId, name: offerings.find((o) => o.id === data.offeringId)?.name, href: '' },
        characteristic: [
          { name: 'Granted From', value: subscriber.id },
          { name: 'Validity (days)', value: String(data.validityDays) },
        ],
      });
      toast.success('Bundle granted successfully');
      reset();
      onSuccess();
    } catch {
      toast.error('Failed to grant bundle');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Grant Bundle"
      description="Assign a new product offering to this subscriber."
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="grant-form" className="btn-primary" disabled={isSubmitting}>
            Grant Bundle
          </button>
        </>
      }
    >
      <form id="grant-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Subscriber</label>
          <div className="input bg-surface-800 text-slate-300">
            {subscriber ? `${subscriber.id} - ${truncate(getChar(subscriber, ['name']) ?? '', 24)}` : '-'}
          </div>
        </div>
        <div>
          <label className="label">Product</label>
          <select className="input" {...register('offeringId', { required: 'Select a product' })} aria-invalid={!!errors.offeringId}>
            <option value="">-- select offering --</option>
            {offerings.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
          {errors.offeringId && <p className="text-xs text-red-400 mt-1">{errors.offeringId.message}</p>}
        </div>
        <div>
          <label className="label">Validity (days)</label>
          <input type="number" min={1} className="input" {...register('validityDays', { valueAsNumber: true, min: 1 })} />
        </div>
      </form>
    </Modal>
  );
}

interface TopupForm { amount: number; units: string; }

function TopupModal({
  open,
  onClose,
  subscriber,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  subscriber: Product | null;
  onSuccess: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TopupForm>({ defaultValues: { amount: 10, units: 'USD' } });

  const onSubmit = async (data: TopupForm) => {
    if (!subscriber) return;
    try {
      await subscribersApi.topupBalance(subscriber.id, { amount: String(data.amount), units: data.units });
      toast.success('Balance topped up');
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
      title="Add Balance"
      description="Top-up a subscriber's monetary balance bucket."
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="topup-form" className="btn-success" disabled={isSubmitting}>
            Add Balance
          </button>
        </>
      }
    >
      <form id="topup-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Subscriber</label>
          <div className="input bg-surface-800 text-slate-300">
            {subscriber ? `${subscriber.id} - ${truncate(getChar(subscriber, ['name']) ?? '', 24)}` : '-'}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="label">Amount</label>
            <input
              type="number"
              step="0.01"
              min={0}
              className="input"
              {...register('amount', { valueAsNumber: true, required: 'Required', min: { value: 0.01, message: 'Must be positive' } })}
            />
            {errors.amount && <p className="text-xs text-red-400 mt-1">{errors.amount.message}</p>}
          </div>
          <div>
            <label className="label">Currency / Unit</label>
            <input className="input" {...register('units')} placeholder="USD" />
          </div>
        </div>
        <div>
          <label className="label">Note (optional)</label>
          <input className="input" placeholder="Top-up via BSS" />
        </div>
        <p className="text-[11px] text-slate-500">
          Top-up via BSS API: <code className="font-mono text-slate-400">POST balanceManagement/v1/product/{'{id}'}/balanceTopup</code>
        </p>
      </form>
    </Modal>
  );
}
