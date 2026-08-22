import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Gauge,
  CalendarClock,
  Globe2,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  FileJson,
  Table as TableIcon,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  cn,
  formatDate,
  formatDateOnly,
  formatNumber,
  truncate,
} from '@/utils/cn';
import { productsApi } from '@/api/products';
import { useForm } from 'react-hook-form';

type TabKey = 'rate' | 'period' | 'roaming';

type TableItem = { id: string; name?: string; [k: string]: unknown };

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Gauge;
  description: string;
  unit: string;
  accent: 'cyan' | 'blue' | 'purple';
}

const TABS: TabDef[] = [
  {
    key: 'rate',
    label: 'Rate Table',
    icon: Gauge,
    description: 'Tariff rate tables defining charge rates per unit',
    unit: 'rate entries',
    accent: 'cyan',
  },
  {
    key: 'period',
    label: 'Period Table',
    icon: CalendarClock,
    description: 'Time period tables for peak / off-peak rating windows',
    unit: 'period entries',
    accent: 'blue',
  },
  {
    key: 'roaming',
    label: 'Roaming Table',
    icon: Globe2,
    description: 'Roaming zone and partner tariff look-up tables',
    unit: 'roaming entries',
    accent: 'purple',
  },
];

function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: TabDef[];
  active: TabKey;
  onChange: (k: TabKey) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-surface-700/60 -mx-1 px-1">
      {tabs.map((t) => {
        const Icon = t.icon;
        const isActive = active === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              isActive
                ? 'text-accent-blue border-accent-blue'
                : 'text-slate-400 border-transparent hover:text-slate-200',
            )}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

interface TableFormData {
  name: string;
  description?: string;
  payload: string;
}

function TableFormModal({
  open,
  onClose,
  existing,
  unit,
  onSubmit,
  isSubmitting,
  jsonError,
}: {
  open: boolean;
  onClose: () => void;
  existing: TableItem | null;
  unit: string;
  onSubmit: (data: { name: string; description?: string; payload: Record<string, unknown> }) => Promise<void>;
  isSubmitting: boolean;
  jsonError?: string | null;
}) {
  const isEdit = !!existing;
  const existingPayload = useMemo(() => {
    if (!existing) return '';
    const knownKeys = new Set(['id', 'name', 'description', 'lastUpdate', 'lastUpdated', 'entries', 'etag', 'href', '@type', '@baseType']);
    const extra: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(existing)) {
      if (!knownKeys.has(k)) extra[k] = v;
    }
    if (Object.keys(extra).length === 0) return '{\n  "entries": []\n}';
    try {
      return JSON.stringify(extra, null, 2);
    } catch {
      return '{}';
    }
  }, [existing]);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<TableFormData>({
    defaultValues: {
      name: existing?.name ?? '',
      description: (existing?.description as string | undefined) ?? '',
      payload: existingPayload,
    },
  });

  const onFormSubmit = async (data: TableFormData) => {
    clearErrors('payload');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(data.payload || '{}');
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Payload must be a JSON object');
      }
    } catch (e) {
      setError('payload', { message: (e as Error).message || 'Invalid JSON' });
      return;
    }
    await onSubmit({
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      payload: parsed,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${unit.slice(0, -1)} table` : `Add ${unit.slice(0, -1)} table`}
      description={isEdit ? 'Update table definition and JSON payload' : 'Create a new tariff look-up table'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="tariff-table-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isEdit ? 'Save changes' : `Create table`}
          </button>
        </>
      }
    >
      <form id="tariff-table-form" onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label">Table Name</label>
            <input
              className="input font-mono"
              placeholder="e.g. data_standard_rates"
              {...register('name', {
                required: 'Name is required',
                minLength: { value: 2, message: 'Name is too short' },
              })}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <input
              className="input"
              placeholder="Human-readable description"
              {...register('description')}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Payload (JSON)</label>
            <div className="flex items-center gap-2">
              <FileJson className="h-3.5 w-3.5 text-slate-500" />
              <span className="text-[11px] text-slate-500 font-mono">application/json</span>
            </div>
          </div>
          <textarea
            className="input font-mono text-xs min-h-[280px] leading-relaxed"
            spellCheck={false}
            placeholder={`{\n  "description": "Standard data rates",\n  "entries": [\n    { "prefix": "26377", "rate": 0.00005, "currency": "USD" },\n    { "prefix": "26378", "rate": 0.00008, "currency": "USD" }\n  ],\n  "currencyCode": "USD"\n}`}
            {...register('payload', {
              required: 'JSON payload is required',
            })}
            aria-invalid={!!errors.payload || !!jsonError}
          />
          {errors.payload && (
            <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              {errors.payload.message}
            </p>
          )}
          {jsonError && !errors.payload && (
            <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" />
              {jsonError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="col-span-1 card p-3 bg-surface-950/40">
            <div className="kpi-label text-[10px]">Validation</div>
            <div className="text-[11px] text-slate-300 mt-1">
              Object / Array / Primitive values supported. Top-level must be an object.
            </div>
          </div>
          <div className="col-span-1 card p-3 bg-surface-950/40">
            <div className="kpi-label text-[10px]">Entries</div>
            <div className="text-[11px] text-slate-300 mt-1">
              Convention: use <code className="font-mono text-slate-200">"entries"</code> key for array rows.
            </div>
          </div>
          <div className="col-span-1 card p-3 bg-surface-950/40">
            <div className="kpi-label text-[10px]">Currency</div>
            <div className="text-[11px] text-slate-300 mt-1">
              Optionally include <code className="font-mono text-slate-200">"currencyCode"</code> at top level.
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function deriveEntriesCount(item: TableItem): number {
  if (typeof item.entries === 'number') return item.entries;
  if (Array.isArray(item.entries)) return item.entries.length;
  for (const v of Object.values(item)) {
    if (Array.isArray(v)) return v.length;
  }
  return 0;
}

function deriveLastUpdated(item: TableItem): string | undefined {
  const lu = item.lastUpdated ?? item.lastUpdate ?? item.modifiedAt ?? item.updatedAt;
  if (lu) return String(lu);
  return undefined;
}

interface TableSectionProps {
  tab: TabDef;
}

function TableSection({ tab }: TableSectionProps) {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<TableItem | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const queryKey = ['tariff-table', tab.key];

  const q = useQuery({
    queryKey,
    queryFn: () =>
      tab.key === 'rate'
        ? productsApi.listRateTables()
        : tab.key === 'period'
          ? productsApi.listPeriodTables()
          : productsApi.listRoamingTables(),
    staleTime: 60_000,
    retry: 1,
  });

  const loading = q.isLoading || q.isFetching;
  const data: TableItem[] = q.data?.data ?? [];
  const total = q.data?.total ?? 0;

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const s = search.toLowerCase();
    return data.filter((item) => {
      const name = (item.name ?? '').toLowerCase();
      const id = String(item.id ?? '').toLowerCase();
      const desc = String(item.description ?? '').toLowerCase();
      return name.includes(s) || id.includes(s) || desc.includes(s);
    });
  }, [data, search]);

  const createMut = useMutation({
    mutationFn: (body: { name: string; description?: string; payload: Record<string, unknown> }) => {
      const merged = { name: body.name, ...(body.description ? { description: body.description } : {}), ...body.payload };
      return tab.key === 'rate'
        ? productsApi.createRateTable(merged)
        : tab.key === 'period'
          ? productsApi.createPeriodTable(merged)
          : productsApi.createRoamingTable(merged);
    },
    onSuccess: () => {
      toast.success(`${tab.label} created`, { description: 'New tariff table has been saved.' });
      void qc.invalidateQueries({ queryKey });
    },
    onError: (e) => {
      const msg = (e as { message?: string })?.message ?? 'Create failed';
      toast.error('Create failed', { description: msg });
      setJsonError(msg);
    },
  });

  const updateMut = useMutation({
    mutationFn: (args: { id: string; body: { name?: string; description?: string; payload: Record<string, unknown> } }) => {
      const merged = { ...(args.body.name ? { name: args.body.name } : {}), ...(args.body.description ? { description: args.body.description } : {}), ...args.body.payload };
      return tab.key === 'rate'
        ? productsApi.updateRateTable(args.id, merged)
        : tab.key === 'period'
          ? productsApi.updatePeriodTable(args.id, merged)
          : productsApi.updateRoamingTable(args.id, merged);
    },
    onSuccess: () => {
      toast.success(`${tab.label} updated`, { description: 'Tariff table changes saved.' });
      void qc.invalidateQueries({ queryKey });
    },
    onError: (e) => {
      const msg = (e as { message?: string })?.message ?? 'Update failed';
      toast.error('Update failed', { description: msg });
      setJsonError(msg);
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      tab.key === 'rate'
        ? productsApi.deleteRateTable(id)
        : tab.key === 'period'
          ? productsApi.deletePeriodTable(id)
          : productsApi.deleteRoamingTable(id),
    onSuccess: () => {
      toast.success(`${tab.label} deleted`);
      void qc.invalidateQueries({ queryKey });
    },
    onError: () => toast.error('Delete failed'),
  });

  const columns: Column<TableItem>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (item) => {
        const Icon = tab.icon;
        const accentClasses = {
          cyan: 'bg-cyan-500/15 text-cyan-400',
          blue: 'bg-blue-500/15 text-blue-400',
          purple: 'bg-purple-500/15 text-purple-400',
        }[tab.accent];
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0', accentClasses)}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm text-slate-200 font-medium truncate">
                {item.name ?? '(unnamed)'}
              </div>
              <div className="text-[10px] text-slate-500 font-mono truncate">
                ID: {truncate(String(item.id), 28)}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'entries',
      header: 'Entries',
      cell: (item) => {
        const n = deriveEntriesCount(item);
        return (
          <div className="flex items-center gap-1.5">
            <TableIcon className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs text-slate-300 font-mono font-medium">{formatNumber(n)}</span>
            <span className="text-[10px] text-slate-500">{n === 1 ? 'row' : 'rows'}</span>
          </div>
        );
      },
      align: 'right',
      width: '130px',
    },
    {
      key: 'description',
      header: 'Description',
      cell: (item) => {
        const desc = item.description as string | undefined;
        if (!desc) {
          return <span className="text-xs text-slate-600 italic">No description</span>;
        }
        return (
          <span className="text-xs text-slate-400 line-clamp-2" title={desc}>
            {desc}
          </span>
        );
      },
    },
    {
      key: 'lastUpdated',
      header: 'Last Updated',
      cell: (item) => {
        const lu = deriveLastUpdated(item);
        if (!lu) return <span className="text-xs text-slate-600">-</span>;
        return (
          <span className="text-xs text-slate-400 font-mono whitespace-nowrap">
            {formatDateOnly(lu)}
          </span>
        );
      },
      width: '130px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (item) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            type="button"
            className="btn-icon h-8 w-8"
            title="Edit table"
            onClick={() => {
              setSelected(item);
              setAddOpen(true);
              setJsonError(null);
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <ConfirmButton
            label="Delete"
            tone="danger"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            confirmTitle={`Delete ${tab.label.slice(0, -1)}?`}
            confirmDescription="This will permanently remove the table definition from the OCS."
            confirmText="Delete table"
            onClick={() => deleteMut.mutateAsync(item.id)}
            details={[
              { label: 'Name', value: item.name ?? '(unnamed)' },
              { label: 'ID', value: String(item.id) },
            ]}
            className="h-8"
          />
        </div>
      ),
      width: '110px',
    },
  ];

  const actions = (
    <button
      type="button"
      className="btn-primary"
      onClick={() => {
        setSelected(null);
        setJsonError(null);
        setAddOpen(true);
      }}
    >
      <Plus className="h-4 w-4" />
      Add table
    </button>
  );

  const isEmpty = !loading && data.length === 0;

  return (
    <>
      <DataTable<TableItem>
        className="mt-4"
        data={filtered}
        columns={columns}
        total={filtered.length === data.length ? total : filtered.length}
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
        searchPlaceholder={`Search ${tab.label.toLowerCase()} name, ID...`}
        actions={actions}
        emptyTitle={isEmpty ? `No ${tab.label.toLowerCase()} configured` : 'No tables match filters'}
        emptyDescription={
          isEmpty ? (
            <span>
              Create your first {tab.label.toLowerCase()} to start rating usage against custom tariff definitions.
            </span>
          ) : (
            'Try adjusting your search or filters.'
          )
        }
        emptyAction={
          isEmpty ? (
            <button
              type="button"
              className="btn-primary text-xs"
              onClick={() => {
                setSelected(null);
                setJsonError(null);
                setAddOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Create {tab.label.slice(0, -1)}
            </button>
          ) : search ? (
            <button
              type="button"
              className="btn-secondary text-xs"
              onClick={() => setSearch('')}
            >
              Clear search
            </button>
          ) : undefined
        }
        rowKey={(r) => String(r.id)}
      />

      <TableFormModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSelected(null);
          setJsonError(null);
        }}
        existing={selected}
        unit={tab.unit}
        isSubmitting={createMut.isPending || updateMut.isPending}
        jsonError={jsonError}
        onSubmit={async (form) => {
          setJsonError(null);
          if (selected) {
            await updateMut.mutateAsync({ id: selected.id, body: form });
          } else {
            await createMut.mutateAsync(form);
          }
          setAddOpen(false);
          setSelected(null);
        }}
      />
    </>
  );
}

export default function TariffsPage() {
  const initialTab: TabKey = (() => {
    try {
      const p = window.location.pathname;
      if (p.endsWith('/catalog/tariff/period')) return 'period';
      if (p.endsWith('/catalog/tariff/roaming')) return 'roaming';
    } catch {
      /* noop */
    }
    return 'rate';
  })();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Tariffs</h2>
          <p className="text-sm text-slate-400">{activeTab.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <TabBar tabs={TABS} active={tab} onChange={setTab} />

      <TableSection tab={activeTab} />
    </div>
  );
}
