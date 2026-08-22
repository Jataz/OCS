import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, ShieldAlert, RotateCcw, XCircle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import { Skeleton, CardSkeleton } from '@/components/ui/Skeleton';
import { formatDate, formatNumber, truncate } from '@/utils/cn';
import { productsApi } from '@/api/products';
import { cn } from '@/utils/cn';

interface PolicyTableRecord {
  id: string;
  name?: string;
  description?: string;
  enabled?: boolean;
  precedence?: number;
  lastUpdate?: string;
  updatedAt?: string;
  rules?: unknown[];
  ruleBody?: string;
  body?: unknown;
  [k: string]: unknown;
}

interface PolicyForm {
  name: string;
  description: string;
  enabled: boolean;
  ruleBody: string;
}

function extractEnabled(p: PolicyTableRecord): boolean {
  if (typeof p.enabled === 'boolean') return p.enabled;
  const chars = p.characteristic as { name: string; value: unknown }[] | undefined;
  if (chars) {
    const c = chars.find((x) => /enabled|active|status/i.test(x.name));
    if (c) {
      const v = String(c.value).toLowerCase();
      return v === 'true' || v === '1' || v === 'active' || v === 'enabled';
    }
  }
  return true;
}

function extractPrecedence(p: PolicyTableRecord): number {
  if (typeof p.precedence === 'number') return p.precedence;
  const chars = p.characteristic as { name: string; value: unknown }[] | undefined;
  if (chars) {
    const c = chars.find((x) => /precedence|priority|order/i.test(x.name));
    if (c) return Number(c.value) || 0;
  }
  return 0;
}

function extractRuleCount(p: PolicyTableRecord): number {
  if (Array.isArray(p.rules)) return p.rules.length;
  if (p.body && typeof p.body === 'object' && p.body !== null) {
    const b = p.body as { rules?: unknown[] };
    if (Array.isArray(b.rules)) return b.rules.length;
  }
  try {
    if (typeof p.ruleBody === 'string') {
      const parsed = JSON.parse(p.ruleBody);
      if (Array.isArray(parsed)) return parsed.length;
      if (parsed && typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { rules?: unknown[] }).rules)) {
        return (parsed as { rules: unknown[] }).rules.length;
      }
    }
  } catch {}
  return 0;
}

function extractUpdated(p: PolicyTableRecord): string {
  return p.lastUpdate ?? p.updatedAt ?? (p as { lastModified?: string }).lastModified ?? '';
}

export default function ChargingRulesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<PolicyTableRecord | null>(null);

  const offset = (page - 1) * pageSize;

  const q = useQuery({
    queryKey: ['policyTables', offset, pageSize, search],
    queryFn: () => productsApi.listPolicyTables(),
    staleTime: 30_000,
  });

  const rows = useMemo<PolicyTableRecord[]>(() => {
    const all = (q.data?.data ?? []) as PolicyTableRecord[];
    if (!search) return all;
    const s = search.toLowerCase();
    return all.filter((r) => {
      const name = String(r.name ?? r.id ?? '').toLowerCase();
      const desc = String(r.description ?? '').toLowerCase();
      return name.includes(s) || desc.includes(s);
    });
  }, [q.data, search]);

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, page, pageSize]);

  const total = useMemo(() => {
    const active = rows.filter((r) => extractEnabled(r)).length;
    const disabled = rows.length - active;
    const totalRules = rows.reduce((sum, r) => sum + extractRuleCount(r), 0);
    return { active, disabled, totalRules, total: rows.length };
  }, [rows]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => productsApi.deletePolicyTable(id),
    onSuccess: () => {
      toast.success('Policy table deleted');
      void qc.invalidateQueries({ queryKey: ['policyTables'] });
    },
    onError: () => toast.error('Failed to delete policy table'),
  });

  const columns: Column<PolicyTableRecord>[] = [
    {
      key: 'name',
      header: 'Policy Name',
      cell: (p) => (
        <div className="min-w-0">
          <div className="text-sm text-slate-200 font-medium truncate">
          {truncate(p.name ?? p.id ?? '(unnamed)', 40)}
        </div>
          <div className="text-[11px] text-slate-500 font-mono truncate">
            {truncate(p.id ?? '-', 28)}
          </div>
        </div>
      ),
    },
    {
      key: 'precedence',
      header: 'Precedence',
      align: 'right',
      cell: (p) => {
        const v = extractPrecedence(p);
        return (
          <span className={cn('font-mono text-xs', v === 0 ? 'text-slate-500' : 'text-slate-200')}>
            {v}
          </span>
        );
      },
      width: '110px',
    },
    {
      key: 'enabled',
      header: 'Enabled',
      align: 'center',
      cell: (p) => {
        const ok = extractEnabled(p);
        return ok ? (
          <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Enabled</Badge>
        ) : (
            <Badge tone="default"><XCircle className="h-3 w-3" /> Disabled</Badge>
          );
      },
      width: '110px',
    },
    {
      key: 'updated',
      header: 'Updated',
      cell: (p) => {
        const d = extractUpdated(p);
        return <span className="text-xs text-slate-400">{d ? formatDate(d) : '-'}</span>;
      },
      width: '170px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (p) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            className="btn-icon h-8 w-8"
            title="Edit policy"
            onClick={() => {
              setSelected(p);
              setModalOpen(true);
            }}
          >
            <Pencil className="h-4 w-4" />
          </button>
          <ConfirmButton
            label="Delete"
            tone="danger"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            confirmTitle="Delete policy table?"
            confirmDescription="This policy table and all its rules will be removed permanently."
            confirmText="Delete"
            onClick={() => deleteMut.mutateAsync(p.id)}
            details={[
              { label: 'Policy', value: p.name ?? p.id },
              { label: 'Rules', value: String(extractRuleCount(p)) },
            ]}
          />
        </div>
      ),
      width: '140px',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Charging Rules</h2>
          <p className="text-sm text-slate-400">Policy tables for rating and charging decisions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setSelected(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Policy
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {q.isLoading && !q.data ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <CardSkeleton key={i} lines={2} />
            ))}
          </>
        ) : (
          <>
            <StatCard
              label="Active Policies"
              value={total.active}
              icon={<ShieldAlert className="h-4 w-4" />}
              tone="green"
            />
            <StatCard
              label="Total Rules"
              value={total.totalRules}
              icon={<RotateCcw className="h-4 w-4" />}
              tone="purple"
            />
            <StatCard
              label="Disabled"
              value={total.disabled}
              icon={<XCircle className="h-4 w-4" />}
              tone="amber"
            />
          </>
        )}
      </div>

      <DataTable<PolicyTableRecord>
        data={paginatedRows}
        columns={columns}
        total={rows.length}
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
        searchPlaceholder="Search policies by name or description..."
        emptyTitle="No policy tables found"
        emptyDescription="Create a policy table to define charging and rating rules."
        rowKey={(r) => r.id}
      />

      <PolicyModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        existing={selected}
        onSuccess={() => {
          setModalOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['policyTables'] });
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
  tone?: 'blue' | 'green' | 'purple' | 'amber' | 'red';
}) {
  const tones = {
    blue: 'bg-blue-500/15 text-blue-400',
    green: 'bg-emerald-500/15 text-emerald-400',
    purple: 'bg-purple-500/15 text-purple-400',
    amber: 'bg-amber-500/15 text-amber-400',
    red: 'bg-red-500/15 text-red-400',
  };
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="kpi-label">{label}</div>
          <div className="text-2xl font-bold text-slate-100 mt-1">{formatNumber(value)}</div>
        </div>
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', tones[tone])}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PolicyModal({
  open,
  onClose,
  existing,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  existing: PolicyTableRecord | null;
  onSuccess: () => void;
}) {
  const isEdit = !!existing;

  const existingRuleBody = useMemo(() => {
    if (!existing) return '';
    if (typeof existing.ruleBody === 'string') return existing.ruleBody;
    if (existing.body !== undefined && existing.body !== null) {
      try {
        return JSON.stringify(existing.body, null, 2);
      } catch {}
    }
    if (Array.isArray(existing.rules)) {
      try {
        return JSON.stringify({ rules: existing.rules }, null, 2);
      } catch {}
    }
    return '';
  }, [existing]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PolicyForm>({
      defaultValues: {
        name: existing?.name ?? '',
        description: existing?.description ?? '',
        enabled: existing ? extractEnabled(existing) : true,
        ruleBody: existingRuleBody,
      },
    });

  const enabled = watch('enabled');

  const onSubmit = async (data: PolicyForm) => {
    try {
      let body: unknown = data.ruleBody.trim();
      if (body) {
        try {
          body = JSON.parse(body as string);
        } catch {
          toast.error('Invalid JSON in rule body');
          return;
        }
      } else {
        body = { rules: [] };
      }

      const payload: Record<string, unknown> = {
        name: data.name,
        description: data.description,
        enabled: data.enabled,
        body,
      };

      if (isEdit) {
        await productsApi.updatePolicyTable(existing!.id, payload);
        toast.success('Policy table updated');
      } else {
        await productsApi.createPolicyTable(payload);
        toast.success('Policy table created');
      }
      reset();
      onSuccess();
    } catch {
      toast.error(isEdit ? 'Failed to update policy table' : 'Failed to create policy table');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Policy Table' : 'Add Policy Table'}
      description={isEdit ? 'Update policy configuration and rules' : 'Create a new policy table for charging rules'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="policy-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isEdit ? 'Save changes' : 'Create policy'}
          </button>
        </>
      }
    >
      <form id="policy-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Policy Name</label>
            <input
              className="input"
              {...register('name', { required: 'Name is required' })}
              placeholder="e.g. Postpaid_International"
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Status</label>
            <button
              type="button"
              onClick={() => setValue('enabled', !enabled)}
              className={cn(
                'w-full input flex items-center justify-between cursor-pointer select-none',
                enabled
                  ? 'border-emerald-500/40 bg-emerald-500/5'
                  : 'border-surface-700/70',
              )}
            >
              <span className={cn('text-sm', enabled ? 'text-emerald-400' : 'text-slate-400')}>
                {enabled ? 'Enabled' : 'Disabled'}
              </span>
              <span
                className={cn(
                  'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors',
                  enabled ? 'bg-emerald-500' : 'bg-surface-600',
                )}
              >
                <span
                  className={cn(
                    'pointer-events-none block h-4 w-4 rounded-full bg-white shadow ring-0 transition-transform',
                    enabled ? 'translate-x-4' : 'translate-x-0',
                  )}
                />
              </span>
            </button>
          </div>
        </div>
        <div>
          <label className="label">Description</label>
          <input
            className="input"
            {...register('description')}
            placeholder="Optional description of this policy..."
          />
        </div>
        <div>
          <label className="label">
            Rule Body <span className="text-slate-500 normal-case tracking-normal">(paste JSON)</span>
          </label>
          <textarea
            className="input font-mono text-xs h-64 resize-y"
            {...register('ruleBody')}
            placeholder={`{\n  "rules": [\n    {\n      "condition": "usageType == \"voice\" && destination == \"international\"",\n      "action": "apply rateTable = \"international_rates"\n    }\n  ]\n}`}
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Paste a JSON object defining policy rules. Arrays of rule objects or a body with <code className="text-slate-400">rules</code> key.
          </p>
        </div>
      </form>
    </Modal>
  );
}
