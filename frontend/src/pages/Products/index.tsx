import { useMemo, useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Package,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  ChevronDown,
  X,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  cn,
  formatNumber,
  truncate,
} from '@/utils/cn';
import { productsApi } from '@/api/products';
import type {
  ProductOffering,
} from '@/types';

const OFFERING_STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'default' | 'info' | 'purple' | 'amber'> = {
  Active: 'success',
  active: 'success',
  'In Study': 'info',
  'In Design': 'info',
  'In Test': 'info',
  Inactive: 'warning',
  inactive: 'warning',
  Rejected: 'danger',
  rejected: 'danger',
  Retired: 'danger',
  retired: 'danger',
  Obsolete: 'danger',
  obsolete: 'danger',
  Pending: 'info',
  pending: 'info',
  Launched: 'purple',
  launched: 'purple',
};

export default function ProductsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<ProductOffering | null>(null);

  const offset = (page - 1) * pageSize;

  const offeringsQ = useQuery({
    queryKey: ['offerings', offset, pageSize, search],
    queryFn: () => productsApi.listOfferings({ offset, limit: pageSize }),
    staleTime: 30_000,
  });

  const filteredOfferings = useMemo(() => {
    const all = offeringsQ.data?.data ?? [];
    if (!search) return all;
    const q = search.toLowerCase();
    return all.filter((o) =>
      o.name.toLowerCase().includes(q) ||
      (o.description ?? '').toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q),
    );
  }, [offeringsQ.data, search]);

  const totalOfferings = offeringsQ.data?.total ?? 0;

  const deleteMut = useMutation({
    mutationFn: (id: string) => productsApi.deleteOffering(id),
    onSuccess: () => {
      toast.success('Offering deleted');
      void qc.invalidateQueries({ queryKey: ['offerings'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const columns: Column<ProductOffering>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (o) => (
        <span className="text-sm font-medium text-slate-100 truncate">{o.name}</span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      cell: (o) => (
        <span className="text-xs text-slate-400">
          {truncate(o.description ?? '—', 60)}
        </span>
      ),
    },
    {
      key: 'startDate',
      header: 'Start Date',
      cell: (o) => {
        const s = o.validFor?.startDateTime ?? o.startDate;
        if (!s) return <span className="text-slate-500 text-xs">—</span>;
        const justDate = String(s).split('T')[0];
        return <span className="text-xs text-slate-300 font-mono whitespace-nowrap">{justDate}</span>;
      },
      width: '130px',
    },
    {
      key: 'endDate',
      header: 'End Date',
      cell: (o) => {
        const e = o.validFor?.endDateTime ?? o.endDate;
        if (!e) return <span className="text-slate-500 text-xs">—</span>;
        const justDate = String(e).split('T')[0];
        return <span className="text-xs text-slate-300 font-mono whitespace-nowrap">{justDate}</span>;
      },
      width: '130px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (o) => {
        const s = o.lifecycleStatus ?? 'Active';
        return (
          <Badge tone={OFFERING_STATUS_TONE[s] ?? 'default'}>
            {s}
          </Badge>
        );
      },
      width: '120px',
    },
    {
      key: 'price',
      header: 'Price',
      cell: (o) => {
        if (o.productOfferingPrice && Array.isArray(o.productOfferingPrice) && o.productOfferingPrice.length > 0) {
          const names = o.productOfferingPrice
            .map((p) => p.name)
            .filter(Boolean)
            .join(', ');
          if (names) return <span className="text-xs text-slate-300 whitespace-nowrap">{names}</span>;
        }
        return <span className="text-slate-500 text-xs">—</span>;
      },
      width: '200px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (o) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            type="button"
            onClick={() => {
              setSelected(o);
              setAddOpen(true);
            }}
            className="btn-icon h-8 w-8"
            title="Edit offering"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <ConfirmButton
            tone="danger"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            confirmTitle="Delete offering?"
            confirmDescription="This will remove the product offering from the catalog."
            confirmText="Delete"
            details={[
              { label: 'Name', value: o.name },
              { label: 'ID', value: o.id },
            ]}
            onClick={() => deleteMut.mutateAsync(o.id)}
          />
        </div>
      ),
      width: '110px',
    },
  ];

  const loading = offeringsQ.isLoading || offeringsQ.isFetching;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Product Offerings</h2>
          <p className="text-sm text-slate-400">TMF620 product catalog offerings</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost h-9"
            onClick={() => offeringsQ.refetch()}
            title="Refresh"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSelected(null);
              setAddOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Offering
          </button>
        </div>
      </div>

      {offeringsQ.isLoading ? (
        <EmptyState
          tone="data"
          title="Loading offerings"
          description="Fetching product offerings from the catalog..."
        />
      ) : (
        <DataTable<ProductOffering>
          data={filteredOfferings}
          columns={columns}
          total={totalOfferings}
          loading={loading}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
          onRefresh={() => offeringsQ.refetch()}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search offerings by name, ID..."
          emptyTitle="No product offerings"
          emptyDescription="Create your first product offering to sell products and services."
          emptyAction={
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setSelected(null);
                setAddOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Create Offering
            </button>
          }
          rowKey={(r) => r.id}
        />
      )}

      <OfferingModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSelected(null);
        }}
        existing={selected}
        onSuccess={() => {
          setAddOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['offerings'] });
        }}
      />
    </div>
  );
}

const LIFECYCLE_STATUSES = [
  'In Study',
  'In Design',
  'In Test',
  'Active',
  'Rejected',
  'Launched',
  'Retired',
  'Obsolete',
] as const;

const PRODUCT_SPECS = ['Prepaid Data', 'Prepaid Voice', 'Prepaid SMS'] as const;

const PRICE_TYPES = ['Recurring', 'One Time', 'Usage', 'Tariff'] as const;
const ALTERATION_PRICE_TYPES = ['Recurring', 'One Time', 'Usage'] as const;

const UNIT_OPTIONS = ['Bytes', 'Cents', 'Seconds', 'Messages'] as const;
const PERIOD_OPTIONS = ['Hourly', 'Daily', 'Weekly', 'Monthly', 'Yearly'] as const;

type OfferingPrice = {
  id?: string;
  name: string;
  description?: string;
  start?: string;
  end?: string;
  priceType?: string;
  pla?: string;
  size?: string;
  unit?: string;
  amount?: string;
  currency?: string;
  period?: string;
  alterationName?: string;
  fixedPriceBucket?: boolean;
  priceTodStart?: string;
  priceTodEnd?: string;
  callDirectionIn?: boolean;
  callDirectionOut?: boolean;
  reserveTime?: string;
  reserveOctets?: string;
  prefixTariff?: string;
  roamingTable?: string;
  chargingKey?: string;
};

type OfferingAlteration = {
  id?: string;
  name: string;
  description?: string;
  startdate?: string;
  terminationDate?: string;
  type?: string;
  size?: string;
  unit?: string;
  amount?: string;
  currency?: string;
  period?: string;
};

const EMPTY_PRICE: OfferingPrice = {
  name: '',
  description: '',
  start: '',
  end: '',
  priceType: 'Usage',
  pla: '',
  size: '',
  unit: 'Cents',
  amount: '',
  currency: 'USD',
  period: 'Monthly',
  alterationName: '',
  fixedPriceBucket: false,
  priceTodStart: '',
  priceTodEnd: '',
  callDirectionIn: false,
  callDirectionOut: false,
  reserveTime: '',
  reserveOctets: '',
  prefixTariff: '',
  roamingTable: '',
  chargingKey: '',
};

const EMPTY_ALTERATION: OfferingAlteration = {
  name: '',
  description: '',
  startdate: '',
  terminationDate: '',
  type: 'Usage',
  size: '',
  unit: 'Cents',
  amount: '',
  currency: 'USD',
  period: 'Monthly',
};

const PROD_SPEC_ID: Record<string, { id: string; href: string }> = {
  'Prepaid Data': { id: '8', href: '/catalogManagement/v2/productSpecification/8' },
  'Prepaid Voice': { id: '9', href: '/catalogManagement/v2/productSpecification/9' },
  'Prepaid SMS': { id: '11', href: '/catalogManagement/v2/productSpecification/11' },
};

function SectionHeader({
  label,
  open,
  onToggle,
}: {
  label: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-surface-800 transition-colors group"
    >
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <ChevronDown
        className={cn(
          'h-4 w-4 text-slate-500 transition-transform',
          open && 'rotate-180 text-slate-300',
        )}
      />
    </button>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
        active
          ? 'text-accent-blue border-accent-blue'
          : 'text-slate-400 border-transparent hover:text-slate-200',
      )}
    >
      {children}
    </button>
  );
}

function OfferingModal({
  open,
  onClose,
  existing,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  existing: ProductOffering | null;
  onSuccess: () => void;
}) {
  const isEdit = !!existing;

  const existingPrices: OfferingPrice[] = useMemo(() => {
    if (!existing?.productOfferingPrice?.length) return [];
    return existing.productOfferingPrice.map((p) => ({
      id: p.id,
      name: p.name ?? '',
      description: p.description ?? '',
      start: p.validFor?.startDateTime ?? '',
      end: p.validFor?.endDateTime ?? '',
      priceType: p.priceType ?? 'Usage',
      pla: Array.isArray(p.pricingLogicAlgorithm) ? p.pricingLogicAlgorithm[0]?.href ?? '' : '',
      size: p.unitOfMeasure
        ? (String(p.unitOfMeasure).replace(/[0-9]/g, '').length > 0
          ? String(p.unitOfMeasure).replace(/[^0-9kmg]/g, '') || ''
          : '')
        : '',
      unit: (() => {
        const u = String(p.unitOfMeasure ?? '').toLowerCase();
        if (u.includes('msg')) return 'Messages';
        if (u.includes('s')) return 'Seconds';
        if (u.includes('b')) return 'Bytes';
        return 'Cents';
      })(),
      amount: p.price?.taxIncludedAmount !== undefined ? String(p.price.taxIncludedAmount) : '',
      currency: p.price?.currencyCode ?? 'USD',
      period: p.recurringChargePeriod ?? 'Monthly',
      alterationName: p.productOfferPriceAlteration?.name ?? '',
      prefixTariff: '',
      roamingTable: '',
      chargingKey: '',
      reserveTime: '',
      reserveOctets: '',
      fixedPriceBucket: false,
      callDirectionIn: false,
      callDirectionOut: false,
      priceTodStart: '',
      priceTodEnd: '',
    }));
  }, [existing]);

  const existingStart =
    existing?.validFor?.startDateTime ??
    existing?.startDate ??
    '';
  const existingEnd =
    existing?.validFor?.endDateTime ??
    existing?.endDate ??
    '';
  const existingSpecName = (() => {
    const sid = existing?.productSpecification?.id;
    if (!sid) return '';
    const entry = Object.entries(PROD_SPEC_ID).find(([, v]) => v.id === sid);
    return entry ? entry[0] : '';
  })();

  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [charsOpen, setCharsOpen] = useState(false);
  const [bundleOpen, setBundleOpen] = useState(false);
  const [priceCharsOpen, setPriceCharsOpen] = useState(false);
  const [todOpen, setTodOpen] = useState(false);
  const [callDirOpen, setCallDirOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm({
    defaultValues: {
      name: existing?.name ?? '',
      description: existing?.description ?? '',
      productSpec: existingSpecName || '',
      startDate: existingStart ? existingStart.slice(0, 16) : '',
      endDate: existingEnd ? existingEnd.slice(0, 16) : '',
      lifecycleStatus: existing?.lifecycleStatus ?? 'In Study',
      reserveSessionTime: '',
      reserveSessionOctets: '',
      redirectAddress: '',
      policyTable: '',
      prices: existingPrices.length ? existingPrices : [{ ...EMPTY_PRICE }],
      alterations: [{ ...EMPTY_ALTERATION }],
    },
  });

  useEffect(() => {
    if (open) {
      setTab(0);
      setCharsOpen(false);
      setBundleOpen(false);
      setPriceCharsOpen(false);
      setTodOpen(false);
      setCallDirOpen(false);
      reset({
        name: existing?.name ?? '',
        description: existing?.description ?? '',
        productSpec: existingSpecName || '',
        startDate: existingStart ? existingStart.slice(0, 16) : '',
        endDate: existingEnd ? existingEnd.slice(0, 16) : '',
        lifecycleStatus: existing?.lifecycleStatus ?? 'In Study',
        reserveSessionTime: '',
        reserveSessionOctets: '',
        redirectAddress: '',
        policyTable: '',
        prices: existingPrices.length ? existingPrices : [{ ...EMPTY_PRICE }],
        alterations: [{ ...EMPTY_ALTERATION }],
      });
    }
  }, [open, existing?.id, existingPrices, existingSpecName, existingStart, existingEnd]);

  const pricesArray = useFieldArray({ control, name: 'prices' });
  const alterationsArray = useFieldArray({ control, name: 'alterations' });
  const prices = watch('prices');
  const alterations = watch('alterations');

  const submitMut = useMutation({
    mutationFn: async (payload: Partial<ProductOffering>) => {
      if (isEdit) return productsApi.updateOffering(existing!.id, payload);
      return productsApi.createOffering(payload);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Offering updated' : 'Offering created');
      onSuccess();
      reset();
    },
    onError: () => toast.error(isEdit ? 'Failed to update offering' : 'Failed to create offering'),
  });

  const onSubmit = async (data: typeof watch extends () => infer T ? T : never) => {
    void data;
    const form = watch();
    const body: Partial<ProductOffering> = {
      name: form.name,
      description: form.description || undefined,
      lifecycleStatus: form.lifecycleStatus,
    };
    if (form.startDate || form.endDate) {
      body.validFor = {};
      if (form.startDate) body.validFor.startDateTime = form.startDate;
      if (form.endDate) body.validFor.endDateTime = form.endDate;
    }
    if (form.productSpec && PROD_SPEC_ID[form.productSpec]) {
      body.productSpecification = { ...PROD_SPEC_ID[form.productSpec] };
    }
    const charUses: unknown[] = [];
    if (form.reserveSessionTime) {
      const raw = String(form.reserveSessionTime);
      const last = raw.slice(-1);
      const value = parseInt(raw, 10) || 0;
      charUses.push({
        name: 'radiusReserveSessionTime',
        minCardinality: 0,
        maxCardinality: 1,
        productSpecCharacteristicValue: [{
          default: true,
          value,
          unitOfMeasure: last === 'm' ? 'minutes' : 'seconds',
        }],
        productSpecification: { id: '1', href: '/catalogManagement/v2/productSpecification/1' },
      });
    }
    if (form.reserveSessionOctets) {
      const raw = String(form.reserveSessionOctets);
      const last = raw.slice(-1);
      const value = parseInt(raw, 10) || 0;
      const unitOfMeasure =
        last === 'k' ? 'kilobytes' :
        last === 'm' ? 'megabytes' :
        last === 'g' ? 'gigabytes' : 'bytes';
      charUses.push({
        name: 'radiusReserveSessionOctets',
        minCardinality: 0,
        maxCardinality: 1,
        productSpecCharacteristicValue: [{ default: true, value, unitOfMeasure }],
        productSpecification: { id: '1', href: '/catalogManagement/v2/productSpecification/1' },
      });
    }
    if (form.redirectAddress) {
      charUses.push({
        name: 'redirectServer',
        minCardinality: 0,
        maxCardinality: 1,
        productSpecCharacteristicValue: [{ value: form.redirectAddress }],
        productSpecification: { id: '8', href: '/productCatalogManagement/v2/productSpecification/8' },
      });
    }
    if (form.policyTable) {
      charUses.push({
        name: 'policyTable',
        minCardinality: 0,
        maxCardinality: 1,
        productSpecCharacteristicValue: [{ default: true, value: form.policyTable }],
        productSpecification: { id: '5', href: '/catalogManagement/v2/productSpecification/5' },
      });
    }
    if (charUses.length) (body as any).prodSpecCharValueUse = charUses;

    const cleanedPrices = (form.prices as OfferingPrice[])
      .filter((p) => p.name?.trim())
      .map((p) => {
        const out: Record<string, unknown> = { name: p.name };
        if (p.description) out.description = p.description;
        if (p.start || p.end) {
          out.validFor = {};
          if (p.start) (out.validFor as Record<string, unknown>).startDateTime = p.start;
          if (p.end) (out.validFor as Record<string, unknown>).endDateTime = p.end;
        }
        if (p.priceType) out.priceType = p.priceType.toLowerCase().replace(/ /g, '_');
        if (p.pla) out.pricingLogicAlgorithm = [{ href: p.pla }];
        if (p.unit && p.size) {
          const rawSize = String(p.size);
          const suffix = rawSize.slice(-1);
          const hasSuffix = /[a-z]/i.test(suffix);
          const numPart = hasSuffix ? rawSize.slice(0, -1) : rawSize;
          const n = Number(numPart || 0);
          let unitStr = '';
          switch (p.unit) {
            case 'Bytes': {
              const mult = suffix === 'k' ? 1000 : suffix === 'm' ? 1_000_000 : suffix === 'g' ? 1_000_000_000 : 1;
              unitStr = String(n * mult) + 'b';
              break;
            }
            case 'Seconds': {
              const sMult = suffix === 'm' ? 60 : suffix === 'h' ? 3600 : 1;
              unitStr = String(n * sMult) + 's';
              break;
            }
            case 'Messages':
              unitStr = numPart + 'msg';
              break;
            default:
              unitStr = String(p.amount || '');
          }
          if (unitStr) out.unitOfMeasure = unitStr;
        }
        if (p.amount || p.currency) {
          out.price = {};
          if (p.amount !== undefined && p.amount !== '') (out.price as Record<string, unknown>).taxIncludedAmount = Number(p.amount);
          if (p.currency) (out.price as Record<string, unknown>).currencyCode = p.currency;
        }
        if (p.period) out.recurringChargePeriod = p.period.toLowerCase();
        if (p.alterationName) out.productOfferPriceAlteration = { name: p.alterationName };
        const priceChars: unknown[] = [];
        if (p.prefixTariff) priceChars.push({
          name: 'destPrefixTariffTable',
          productSpecCharacteristicValue: [{ default: true, value: p.prefixTariff }],
          productSpecification: { id: '5', href: '/catalogManagement/v2/productSpecification/5' },
        });
        if (p.roamingTable) priceChars.push({
          name: 'roamingTable',
          productSpecCharacteristicValue: [{ default: true, value: p.roamingTable }],
          productSpecification: { id: '5', href: '/catalogManagement/v2/productSpecification/5' },
        });
        if (p.chargingKey) priceChars.push({
          name: 'chargingKey',
          productSpecCharacteristicValue: [{ value: parseInt(p.chargingKey, 10) || 0 }],
          productSpecification: { id: '3', href: '/catalogManagement/v2/productSpecification/3' },
        });
        if (p.reserveTime) {
          const rt = String(p.reserveTime);
          const rtLast = rt.slice(-1);
          priceChars.push({
            name: 'radiusReserveTime',
            valueType: 'Number',
            minCardinality: 1,
            maxCardinality: 1,
            productSpecCharacteristicValue: [{
              default: true,
              value: parseInt(rt, 10) || 0,
              unitOfMeasure: rtLast === 'm' ? 'minutes' : 'seconds',
            }],
            productSpecification: { id: '1', href: '/catalogManagement/v2/productSpecification/1' },
          });
        }
        if (p.reserveOctets) {
          const ro = String(p.reserveOctets);
          const roLast = ro.slice(-1);
          const value = parseInt(ro, 10) || 0;
          const unitOfMeasure =
            roLast === 'k' ? 'kilobytes' :
            roLast === 'm' ? 'megabytes' :
            roLast === 'g' ? 'gigabytes' : 'bytes';
          priceChars.push({
            name: 'radiusReserveOctets',
            valueType: 'Number',
            minCardinality: 1,
            maxCardinality: 1,
            productSpecCharacteristicValue: [{ default: true, value, unitOfMeasure }],
            productSpecification: { id: '1', href: '/catalogManagement/v2/productSpecification/1' },
          });
        }
        if (p.priceTodStart || p.priceTodEnd) priceChars.push({
          name: 'timeOfDayRange',
          valueType: 'Range',
          minCardinality: 0,
          maxCardinality: 1,
          productSpecCharacteristicValue: [{
            value: {
              lowerValue: { amount: p.priceTodStart || '00:00', units: 'hours' },
              upperValue: { amount: p.priceTodEnd || '23:59', units: 'hours' },
            },
          }],
          productSpecification: { id: '3', href: '/catalogManagement/v2/productSpecification/3' },
        });
        if (p.callDirectionIn || p.callDirectionOut) {
          if (p.callDirectionIn) priceChars.push({
            name: 'callDirection',
            minCardinality: 1,
            maxCardinality: 1,
            productSpecCharacteristicValue: [{ default: true, value: 'answer' }],
            productSpecification: { id: '5', href: '/catalogManagement/v2/productSpecification/5' },
          });
          if (p.callDirectionOut) priceChars.push({
            name: 'callDirection',
            minCardinality: 1,
            maxCardinality: 1,
            productSpecCharacteristicValue: [{ default: true, value: 'originate' }],
            productSpecification: { id: '5', href: '/catalogManagement/v2/productSpecification/5' },
          });
        }
        if (priceChars.length) out.productSpecCharValueUse = priceChars;
        return out;
      });
    if (cleanedPrices.length) body.productOfferingPrice = cleanedPrices as any;

    const cleanedAlts = (form.alterations as OfferingAlteration[])
      .filter((a) => a.name?.trim());
    if (cleanedAlts.length) {
      body.productOfferingPrice = body.productOfferingPrice ?? [];
      for (const a of cleanedAlts) {
        const altRefPrice: Record<string, unknown> = {
          name: `${a.name}-wrapper`,
          productOfferPriceAlteration: { name: a.name },
        };
        if (a.description) (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).description = a.description;
        if (a.startdate || a.terminationDate) {
          (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).validFor = {};
          if (a.startdate) ((altRefPrice.productOfferPriceAlteration as Record<string, unknown>).validFor as Record<string, unknown>).startDateTime = a.startdate;
          if (a.terminationDate) ((altRefPrice.productOfferPriceAlteration as Record<string, unknown>).validFor as Record<string, unknown>).endDateTime = a.terminationDate;
        }
        if (a.type) (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).priceType = a.type.toLowerCase().replace(/ /g, '_');
        if (a.unit && a.size) {
          const suffix = String(a.size).slice(-1);
          const hasSuffix = /[a-z]/i.test(suffix);
          const numPart = hasSuffix ? String(a.size).slice(0, -1) : String(a.size);
          const n = Number(numPart || 0);
          let unitStr = '';
          switch (a.unit) {
            case 'Bytes': {
              const mult = suffix === 'k' ? 1000 : suffix === 'm' ? 1_000_000 : suffix === 'g' ? 1_000_000_000 : 1;
              unitStr = String(n * mult) + 'b'; break;
            }
            case 'Seconds': {
              const sm = suffix === 'm' ? 60 : suffix === 'h' ? 3600 : 1;
              unitStr = String(n * sm) + 's'; break;
            }
            case 'Messages': unitStr = numPart + 'msg'; break;
            default: unitStr = String(a.amount || '');
          }
          if (unitStr) (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).unitOfMeasure = unitStr;
        }
        if (a.amount || a.currency) {
          (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).price = {};
          if (a.amount !== undefined && a.amount !== '') ((altRefPrice.productOfferPriceAlteration as Record<string, unknown>).price as Record<string, unknown>).taxIncludedAmount = Number(a.amount);
          if (a.currency) ((altRefPrice.productOfferPriceAlteration as Record<string, unknown>).price as Record<string, unknown>).currencyCode = a.currency;
        }
        if (a.period) (altRefPrice.productOfferPriceAlteration as Record<string, unknown>).recurringChargePeriod = a.period.toLowerCase();
        (body.productOfferingPrice as any[]).push(altRefPrice as any);
      }
    }

    await submitMut.mutateAsync(body);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Product Offering' : 'Add Product Offering'}
      description={isEdit ? 'Update product offering details, prices and alterations' : 'Create a new product offering with prices and alterations'}
      size="2xl"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="offering-form"
            className="btn-primary"
            disabled={isSubmitting || submitMut.isPending}
          >
            {isEdit ? 'Save changes' : 'Create offering'}
          </button>
        </>
      }
    >
      <form
        id="offering-form"
        onSubmit={handleSubmit(onSubmit as any)}
        className="space-y-0"
      >
        <div className="flex border-b border-surface-700/60 -mx-6 px-6 -mt-4 mb-5 overflow-x-auto">
          <TabButton active={tab === 0} onClick={() => setTab(0)}>Offering</TabButton>
          <TabButton active={tab === 1} onClick={() => setTab(1)}>Prices</TabButton>
          <TabButton active={tab === 2} onClick={() => setTab(2)}>Alterations</TabButton>
        </div>

        {tab === 0 && (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 -mr-2">
            <div>
              <label className="label">Name <span className="text-red-400">*</span></label>
              <input
                className="input"
                placeholder="e.g. Voice Calling"
                {...register('name', { required: 'Name is required', disabled: isEdit })}
                disabled={isEdit}
              />
              {isEdit && <p className="text-[11px] text-slate-500 mt-1">The offering ID/Name cannot be changed after creation.</p>}
              {!isEdit && errors.name && (
                <p className="text-xs text-red-400 mt-1">{String(errors.name.message ?? '')}</p>
              )}
              {!isEdit && <p className="text-[11px] text-slate-500 mt-1">Name of the Product Offering.</p>}
            </div>
            <div>
              <label className="label">Description</label>
              <textarea
                rows={2}
                className="input resize-none"
                placeholder="Describe what the offering includes..."
                {...register('description')}
              />
              <p className="text-[11px] text-slate-500 mt-1">Description of the Product Offering.</p>
            </div>

            <div>
              <SectionHeader label="Bundled Products" open={bundleOpen} onToggle={() => setBundleOpen((v) => !v)} />
              {bundleOpen && (
                <div className="mt-2 p-3 rounded-lg bg-surface-800/40 text-xs text-slate-400 italic">
                  Expand to bundle other Product Offerings together into a compound offering.
                </div>
              )}
            </div>

            <div>
              <label className="label">Product Specification</label>
              <select className="input" {...register('productSpec')}>
                <option value="">—</option>
                {PRODUCT_SPECS.map((s) => <option key={s}>{s}</option>)}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">Product Specification provides characteristics and values to charge service types.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Start Date</label>
                <input type="datetime-local" className="input" {...register('startDate')} />
                <p className="text-[11px] text-slate-500 mt-1">Start of Product Offering validity period.</p>
              </div>
              <div>
                <label className="label">End Date</label>
                <input type="datetime-local" className="input" {...register('endDate')} />
                <p className="text-[11px] text-slate-500 mt-1">End of Product Offering validity period.</p>
              </div>
            </div>

            <div>
              <label className="label">Status</label>
              <select className="input" {...register('lifecycleStatus')}>
                {LIFECYCLE_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <SectionHeader label="Characteristics" open={charsOpen} onToggle={() => setCharsOpen((v) => !v)} />
              {charsOpen && (
                <div className="mt-2 p-4 rounded-lg bg-surface-800/40 space-y-3">
                  <div>
                    <label className="label">RADIUS Reserve Session Time</label>
                    <input
                      className="input font-mono"
                      placeholder="e.g. 60s or 2m"
                      {...register('reserveSessionTime')}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Reserve an amount of time at session start (seconds or minutes).</p>
                  </div>
                  <div>
                    <label className="label">RADIUS Reserve Session Bytes</label>
                    <input
                      className="input font-mono"
                      placeholder="e.g. 100m or 1g"
                      {...register('reserveSessionOctets')}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Reserve an amount of bytes at session start (b/k/m/g).</p>
                  </div>
                  <div>
                    <label className="label">Redirect Server</label>
                    <input
                      className="input font-mono"
                      placeholder="IPv4, http:// URL or sip: URI"
                      {...register('redirectAddress')}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">An IPv4/IPv6 address, HTTP URL or SIP URI to redirect traffic to when out of credit.</p>
                  </div>
                  <div>
                    <label className="label">Policy Table</label>
                    <input
                      className="input"
                      placeholder="Policy table name"
                      {...register('policyTable')}
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Name of a Policy table of rules to install/activate on PCEF.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 -mr-2">
            {pricesArray.fields.map((field, i) => (
              <div key={field.id} className="card p-4 space-y-4 relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-slate-200">Price #{i + 1}</span>
                  {pricesArray.fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => pricesArray.remove(i)}
                      className="btn-icon h-7 w-7 text-red-400 hover:text-red-300"
                      aria-label="Remove price"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Name</label>
                    <input className="input" placeholder="e.g. Usage" {...register(`prices.${i}.name`)} />
                    <p className="text-[11px] text-slate-500 mt-1">Name of the Product Offering Price.</p>
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <input className="input" {...register(`prices.${i}.description`)} />
                  </div>
                  <div>
                    <label className="label">Start Date</label>
                    <input type="datetime-local" className="input" {...register(`prices.${i}.start`)} />
                  </div>
                  <div>
                    <label className="label">End Date</label>
                    <input type="datetime-local" className="input" {...register(`prices.${i}.end`)} />
                  </div>
                  <div>
                    <label className="label">Price Type</label>
                    <select className="input" {...register(`prices.${i}.priceType`)}>
                      {PRICE_TYPES.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Pricing Logic Algorithm</label>
                    <input
                      className="input font-mono"
                      placeholder="https://..."
                      {...register(`prices.${i}.pla`)}
                    />
                  </div>
                  <div>
                    <label className="label">Unit Size</label>
                    <input
                      className="input font-mono"
                      placeholder="e.g. 100m"
                      {...register(`prices.${i}.size`)}
                    />
                  </div>
                  <div>
                    <label className="label">Units</label>
                    <select className="input" {...register(`prices.${i}.unit`)}>
                      {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Amount</label>
                    <input
                      className="input font-mono"
                      placeholder="0.00"
                      {...register(`prices.${i}.amount`)}
                    />
                  </div>
                  <div>
                    <label className="label">Currency</label>
                    <input
                      className="input font-mono"
                      placeholder="USD"
                      {...register(`prices.${i}.currency`)}
                    />
                  </div>
                  <div>
                    <label className="label">Period</label>
                    <select className="input" {...register(`prices.${i}.period`)}>
                      {PERIOD_OPTIONS.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Alteration</label>
                    <input className="input" placeholder="Alteration name" {...register(`prices.${i}.alterationName`)} />
                  </div>
                </div>

                <div>
                  <SectionHeader
                    label="Characteristics"
                    open={priceCharsOpen}
                    onToggle={() => setPriceCharsOpen((v) => !v)}
                  />
                  {priceCharsOpen && (
                    <div className="mt-2 p-4 rounded-lg bg-surface-800/40 space-y-3">
                      <div className="flex items-center gap-2">
                        <Controller
                          control={control}
                          name={`prices.${i}.fixedPriceBucket`}
                          render={({ field }) => (
                            <input
                              id={`fixed-${i}`}
                              type="checkbox"
                              className="h-4 w-4 rounded border-surface-700 bg-surface-900 text-accent-blue"
                              checked={!!field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            />
                          )}
                        />
                        <label htmlFor={`fixed-${i}`} className="text-sm text-slate-300">Fixed Price Bucket</label>
                      </div>

                      <div>
                        <SectionHeader
                          label="Time of Day Range"
                          open={todOpen}
                          onToggle={() => setTodOpen((v) => !v)}
                        />
                        {todOpen && (
                          <div className="mt-2 grid grid-cols-2 gap-3">
                            <div>
                              <label className="label">Start Time</label>
                              <input type="time" className="input" {...register(`prices.${i}.priceTodStart`)} />
                            </div>
                            <div>
                              <label className="label">End Time</label>
                              <input type="time" className="input" {...register(`prices.${i}.priceTodEnd`)} />
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <SectionHeader
                          label="Call Direction"
                          open={callDirOpen}
                          onToggle={() => setCallDirOpen((v) => !v)}
                        />
                        {callDirOpen && (
                          <div className="mt-2 space-y-2">
                            <div className="flex items-center gap-2">
                              <Controller
                                control={control}
                                name={`prices.${i}.callDirectionIn`}
                                render={({ field }) => (
                                  <input
                                    id={`cdin-${i}`}
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-surface-700 bg-surface-900 text-accent-blue"
                                    checked={!!field.value}
                                    onChange={(e) => field.onChange(e.target.checked)}
                                  />
                                )}
                              />
                              <label htmlFor={`cdin-${i}`} className="text-sm text-slate-300">Incoming</label>
                            </div>
                            <div className="flex items-center gap-2">
                              <Controller
                                control={control}
                                name={`prices.${i}.callDirectionOut`}
                                render={({ field }) => (
                                  <input
                                    id={`cdout-${i}`}
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-surface-700 bg-surface-900 text-accent-blue"
                                    checked={!!field.value}
                                    onChange={(e) => field.onChange(e.target.checked)}
                                  />
                                )}
                              />
                              <label htmlFor={`cdout-${i}`} className="text-sm text-slate-300">Outgoing</label>
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="label">RADIUS Reserve Time</label>
                        <input
                          className="input font-mono"
                          placeholder="e.g. 60s or 2m"
                          {...register(`prices.${i}.reserveTime`)}
                        />
                      </div>
                      <div>
                        <label className="label">RADIUS Reserve Data</label>
                        <input
                          className="input font-mono"
                          placeholder="e.g. 100m or 1g"
                          {...register(`prices.${i}.reserveOctets`)}
                        />
                      </div>
                      <div>
                        <label className="label">Prefix Tariff Table</label>
                        <input
                          className="input"
                          placeholder="Tariff table name"
                          {...register(`prices.${i}.prefixTariff`)}
                        />
                      </div>
                      <div>
                        <label className="label">Roaming Table</label>
                        <input
                          className="input"
                          placeholder="Roaming table name"
                          {...register(`prices.${i}.roamingTable`)}
                        />
                      </div>
                      <div>
                        <label className="label">Charging Key</label>
                        <input
                          type="number"
                          className="input font-mono"
                          {...register(`prices.${i}.chargingKey`)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => pricesArray.append({ ...EMPTY_PRICE })}
              className="btn-secondary w-full justify-center"
            >
              <Plus className="h-4 w-4" /> Add another Price
            </button>
          </div>
        )}

        {tab === 2 && (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 -mr-2">
            {alterationsArray.fields.map((field, i) => (
              <div key={field.id} className="card p-4 space-y-4 relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-slate-200">Alteration #{i + 1}</span>
                  {alterationsArray.fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => alterationsArray.remove(i)}
                      className="btn-icon h-7 w-7 text-red-400 hover:text-red-300"
                      aria-label="Remove alteration"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Name</label>
                    <input className="input" placeholder="e.g. Off-Peak Discount" {...register(`alterations.${i}.name`)} />
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <input className="input" {...register(`alterations.${i}.description`)} />
                  </div>
                  <div>
                    <label className="label">Start Date</label>
                    <input type="datetime-local" className="input" {...register(`alterations.${i}.startdate`)} />
                  </div>
                  <div>
                    <label className="label">End Date</label>
                    <input type="datetime-local" className="input" {...register(`alterations.${i}.terminationDate`)} />
                  </div>
                  <div>
                    <label className="label">Price Type</label>
                    <select className="input" {...register(`alterations.${i}.type`)}>
                      {ALTERATION_PRICE_TYPES.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Unit Size</label>
                    <input
                      className="input font-mono"
                      placeholder="e.g. 100m"
                      {...register(`alterations.${i}.size`)}
                    />
                  </div>
                  <div>
                    <label className="label">Units</label>
                    <select className="input" {...register(`alterations.${i}.unit`)}>
                      {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Amount</label>
                    <input
                      className="input font-mono"
                      placeholder="0.00"
                      {...register(`alterations.${i}.amount`)}
                    />
                  </div>
                  <div>
                    <label className="label">Currency</label>
                    <input
                      className="input font-mono"
                      placeholder="USD"
                      {...register(`alterations.${i}.currency`)}
                    />
                  </div>
                  <div>
                    <label className="label">Period</label>
                    <select className="input" {...register(`alterations.${i}.period`)}>
                      {PERIOD_OPTIONS.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => alterationsArray.append({ ...EMPTY_ALTERATION })}
              className="btn-secondary w-full justify-center"
            >
              <Plus className="h-4 w-4" /> Add another Alteration
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
