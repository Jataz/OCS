import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Check, X, Network } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import KpiCard from '@/components/ui/KpiCard';
import { clientsApi } from '@/api/clients';
import type { Client, ClientProtocol } from '@/types';

interface ClientForm {
  id?: string;
  address: string;
  port: number;
  protocol: ClientProtocol;
  identifier: string;
  passwordRequired: boolean;
  secret: string;
  trusted: boolean;
}

export default function ClientsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Client | null>(null);

  const offset = (page - 1) * pageSize;

  const q = useQuery({
    queryKey: ['clients', offset, pageSize],
    queryFn: () => clientsApi.list({ offset, limit: pageSize }),
    staleTime: 30_000,
  });

  const allClients = useQuery({
    queryKey: ['clients-all'],
    queryFn: () => clientsApi.list({ limit: 1000 }),
    staleTime: 30_000,
  });

  const stats = useMemo(() => {
    const data = allClients.data?.data ?? q.data?.data ?? [];
    const diameterPeers = data.filter((c) => c.protocol === 'DIAMETER').length;
    const radiusClients = data.filter((c) => c.protocol === 'RADIUS').length;
    const trusted = data.filter((c) => c.trusted).length;
    return { diameterPeers, radiusClients, trusted };
  }, [allClients.data, q.data]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => clientsApi.delete(id),
    onSuccess: () => {
      toast.success('Client deleted');
      void qc.invalidateQueries({ queryKey: ['clients'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const filteredData = useMemo(() => {
    const data = q.data?.data ?? [];
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter(
      (c) =>
        c.id?.toLowerCase().includes(s) ||
        c.identifier?.toLowerCase().includes(s) ||
        String(c.port).includes(s),
    );
  }, [q.data, search]);

  const filteredTotal = search ? filteredData.length : q.data?.total ?? 0;

  const columns: Column<Client>[] = [
    {
      key: 'id',
      header: 'ID',
      cell: (c) => <span className="font-mono text-xs text-slate-200">{c.id ?? '-'}</span>,
      width: '160px',
    },
    {
      key: 'address',
      header: 'Address',
      cell: (c) => <span className="text-sm text-slate-200">{c.id ?? '-'}</span>,
    },
    {
      key: 'port',
      header: 'Port',
      cell: (c) => <span className="font-mono text-xs text-slate-300">{c.port ?? '-'}</span>,
      width: '90px',
      align: 'right',
    },
    {
      key: 'protocol',
      header: 'Protocol',
      cell: (c) => {
        const p = c.protocol ?? 'RADIUS';
        return (
          <Badge tone={p === 'DIAMETER' ? 'info' : 'purple'}>
            {p}
          </Badge>
        );
      },
      width: '120px',
    },
    {
      key: 'identifier',
      header: 'Identifier',
      cell: (c) => <span className="text-sm text-slate-300">{c.identifier ?? '-'}</span>,
    },
    {
      key: 'trusted',
      header: 'Trusted',
      align: 'center',
      cell: (c) =>
        c.trusted ? (
          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-emerald-500/15 text-emerald-400">
            <Check className="h-3.5 w-3.5" />
          </span>
        ) : (
          <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-red-500/15 text-red-400">
            <X className="h-3.5 w-3.5" />
          </span>
        ),
      width: '90px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (c) => (
        <div className="flex items-center gap-1 justify-end">
          <button
            type="button"
            className="btn-icon h-8 w-8"
            onClick={() => {
              setSelected(c);
              setAddOpen(true);
            }}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <ConfirmButton
            label=""
            tone="danger"
            icon={<X className="h-4 w-4" />}
            confirmTitle="Delete client?"
            confirmDescription="This client will no longer be able to authenticate."
            confirmText="Delete"
            onClick={() => deleteMut.mutateAsync(c.id)}
            details={[{ label: 'ID', value: c.id }, { label: 'Protocol', value: c.protocol ?? '-' }]}
            className="h-8 w-8 justify-center px-0"
          />
        </div>
      ),
      width: '110px',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Clients</h2>
          <p className="text-sm text-slate-400">RADIUS clients and DIAMETER peers</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSelected(null);
              setAddOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Client
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="DIAMETER Peers"
          value={stats.diameterPeers.toLocaleString()}
          icon={Network}
          accent="cyan"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="RADIUS Clients"
          value={stats.radiusClients.toLocaleString()}
          icon={Network}
          accent="blue"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="Trusted"
          value={stats.trusted.toLocaleString()}
          icon={Check}
          accent="green"
          loading={q.isLoading && !q.data}
        />
      </div>

      <DataTable<Client>
        data={filteredData}
        columns={columns}
        total={filteredTotal}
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
        searchPlaceholder="Search ID, identifier, port..."
        emptyTitle="No clients found"
        emptyDescription="Add a RADIUS client or DIAMETER peer to get started."
        rowKey={(r) => r.id}
      />

      <ClientModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSelected(null);
        }}
        existing={selected}
        onSuccess={() => {
          setAddOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['clients'] });
        }}
      />
    </div>
  );
}

function ClientModal({
  open,
  onClose,
  existing,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  existing: Client | null;
  onSuccess: () => void;
}) {
  const isEdit = !!existing;
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ClientForm>({
    defaultValues: {
      id: existing?.id ?? '',
      address: existing?.id ?? '',
      port: existing?.port ?? 1812,
      protocol: existing?.protocol ?? 'RADIUS',
      identifier: existing?.identifier ?? '',
      passwordRequired: existing?.passwordRequired ?? false,
      secret: existing?.secret ?? '',
      trusted: existing?.trusted ?? false,
    },
  });

  const passwordRequired = watch('passwordRequired');

  const onSubmit = async (data: ClientForm) => {
    try {
      const body: Partial<Client> = {
        id: data.address || undefined,
        port: data.port,
        protocol: data.protocol,
        identifier: data.identifier || undefined,
        secret: data.secret || undefined,
        passwordRequired: data.passwordRequired,
        trusted: data.trusted,
      };
      if (isEdit) {
        await clientsApi.update(existing!.id, body);
        toast.success('Client updated');
      } else {
        await clientsApi.create(body);
        toast.success('Client created');
      }
      onSuccess();
      reset();
    } catch {
      toast.error(isEdit ? 'Failed to update client' : 'Failed to create client');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Client' : 'Add Client'}
      description={isEdit ? 'Update client configuration' : 'Register a new RADIUS client or DIAMETER peer'}
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="client-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isEdit ? 'Save changes' : 'Add client'}
          </button>
        </>
      }
    >
      <form id="client-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Address (IP / Hostname)</label>
          <input
            className="input font-mono"
            {...register('address', { required: 'Address is required' })}
            placeholder="e.g. 10.0.0.1 or nas.example.com"
            aria-invalid={!!errors.address}
          />
          {errors.address && <p className="text-xs text-red-400 mt-1">{errors.address.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Port</label>
            <input
              type="number"
              min={1}
              max={65535}
              className="input font-mono"
              {...register('port', { valueAsNumber: true, required: 'Port is required', min: 1, max: 65535 })}
              aria-invalid={!!errors.port}
            />
            {errors.port && <p className="text-xs text-red-400 mt-1">{errors.port.message}</p>}
          </div>
          <div>
            <label className="label">Protocol</label>
            <select
              className="input"
              {...register('protocol', { required: 'Protocol is required' })}
              aria-invalid={!!errors.protocol}
            >
              <option value="RADIUS">RADIUS</option>
              <option value="DIAMETER">DIAMETER</option>
            </select>
            {errors.protocol && <p className="text-xs text-red-400 mt-1">{errors.protocol.message}</p>}
          </div>
        </div>

        <div>
          <label className="label">Identifier</label>
          <input
            className="input"
            {...register('identifier')}
            placeholder="Optional NAS-Identifier or Diameter identity"
          />
        </div>

        <div>
          <label className="label">Shared Secret</label>
          <input
            type="password"
            className="input font-mono"
            {...register('secret')}
            placeholder="RADIUS secret / Diameter TLS passphrase"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 rounded-lg border border-surface-700/60 bg-surface-900/40">
            <div>
              <div className="text-sm font-medium text-slate-200">Password Required</div>
              <div className="text-xs text-slate-500">Require User-Password attribute</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" {...register('passwordRequired')} />
              <div className="w-11 h-6 bg-surface-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent-blue" />
            </label>
          </div>

          <div className="flex items-center justify-between p-3 rounded-lg border border-surface-700/60 bg-surface-900/40">
            <div>
              <div className="text-sm font-medium text-slate-200">Trusted</div>
              <div className="text-xs text-slate-500">Bypass rate limits &amp; checks</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" {...register('trusted')} />
              <div className="w-11 h-6 bg-surface-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
            </label>
          </div>
        </div>

        {passwordRequired && (
          <div className="text-xs p-3 rounded border border-amber-500/30 bg-amber-500/5 text-amber-400">
            When password is required, Access-Requests without a User-Password attribute will be rejected.
          </div>
        )}
      </form>
    </Modal>
  );
}
