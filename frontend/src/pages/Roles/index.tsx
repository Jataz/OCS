import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, Users, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import KpiCard from '@/components/ui/KpiCard';
import { truncate } from '@/utils/cn';
import { usersApi } from '@/api/users';
import type { PartyRole } from '@/types';

interface RoleForm {
  name: string;
  roleType: string;
  description: string;
}

const ROLE_TYPES = ['Administrator', 'Operator', 'Auditor', 'Support', 'ReadOnly', 'API', 'Custom'];

export default function RolesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const offset = (page - 1) * pageSize;

  const q = useQuery({
    queryKey: ['roles', offset, pageSize],
    queryFn: () => usersApi.listRoles({ offset, limit: pageSize }),
    staleTime: 30_000,
  });

  const allRoles = useQuery({
    queryKey: ['roles-all'],
    queryFn: () => usersApi.listRoles({ limit: 1000 }),
    staleTime: 30_000,
  });

  const stats = useMemo(() => {
    const data = allRoles.data?.data ?? q.data?.data ?? [];
    const total = allRoles.data?.total ?? q.data?.total ?? data.length;
    const admins = data.filter((r) => /admin/i.test(r.name) || /admin/i.test(r['@type'] ?? '')).length;
    const operators = data.filter((r) => /operator/i.test(r.name) || /operator/i.test(r['@type'] ?? '')).length;
    return { total, admins, operators };
  }, [allRoles.data, q.data]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => usersApi.deleteRole(id),
    onSuccess: () => {
      toast.success('Role deleted');
      void qc.invalidateQueries({ queryKey: ['roles'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const filteredData = useMemo(() => {
    const data = q.data?.data ?? [];
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter(
      (r) =>
        r.name.toLowerCase().includes(s) ||
        (r['@type'] ?? '').toLowerCase().includes(s) ||
        r.id.toLowerCase().includes(s),
    );
  }, [q.data, search]);

  const filteredTotal = search ? filteredData.length : q.data?.total ?? 0;

  const columns: Column<PartyRole>[] = [
    {
      key: 'name',
      header: 'Role Name',
      cell: (r) => (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-blue-500/20 text-cyan-400 flex items-center justify-center shrink-0">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-medium text-slate-200 truncate">{truncate(r.name, 32)}</div>
            <div className="text-[10px] text-slate-500 font-mono truncate max-w-[220px]">{truncate(r.id, 24)}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      cell: (r) => {
        const t = r['@type'] ?? 'Custom';
        return <Badge tone="info">{t}</Badge>;
      },
      width: '140px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: () => <Badge tone="success">Active</Badge>,
      width: '110px',
    },
    {
      key: 'assignedUsers',
      header: 'Assigned Users',
      cell: () => (
        <div className="flex items-center gap-1.5">
          <Badge tone="default" className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" />
            Derived
          </Badge>
        </div>
      ),
      width: '140px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (r) => (
        <div className="flex items-center gap-1 justify-end">
          <ConfirmButton
            label="Delete"
            tone="danger"
            confirmTitle="Delete role?"
            confirmDescription="Any users assigned to this role may lose associated permissions."
            confirmText="Delete"
            onClick={() => deleteMut.mutateAsync(r.id)}
            details={[{ label: 'Role', value: r.name }, { label: 'ID', value: r.id }]}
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
          <h2 className="text-lg font-semibold text-slate-100">Roles</h2>
          <p className="text-sm text-slate-400">Party roles and permission groups</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add Role
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Total Roles"
          value={stats.total.toLocaleString()}
          icon={Shield}
          accent="cyan"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="Administrator Roles"
          value={stats.admins.toLocaleString()}
          icon={UserCog}
          accent="purple"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="Operator Roles"
          value={stats.operators.toLocaleString()}
          icon={Users}
          accent="green"
          loading={q.isLoading && !q.data}
        />
      </div>

      <DataTable<PartyRole>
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
        searchPlaceholder="Search role name, type..."
        emptyTitle="No roles found"
        emptyDescription="Create a party role to assign permissions to users."
        rowKey={(r) => r.id}
      />

      <RoleModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={() => {
          setAddOpen(false);
          void qc.invalidateQueries({ queryKey: ['roles'] });
        }}
      />
    </div>
  );
}

function RoleModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RoleForm>({
    defaultValues: {
      name: '',
      roleType: 'Custom',
      description: '',
    },
  });

  const onSubmit = async (data: RoleForm) => {
    try {
      const body: Partial<PartyRole> = {
        name: data.name,
        '@type': data.roleType,
      };
      await usersApi.createRole(body);
      toast.success('Role created');
      onSuccess();
      reset();
    } catch {
      toast.error('Failed to create role');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Role"
      description="Create a new party role for access control"
      size="md"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="role-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            Add role
          </button>
        </>
      }
    >
      <form id="role-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Role Name</label>
          <input
            className="input"
            {...register('name', { required: 'Role name is required' })}
            placeholder="e.g. Billing Manager"
            aria-invalid={!!errors.name}
          />
          {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label className="label">Role Type</label>
          <select
            className="input"
            {...register('roleType', { required: 'Role type is required' })}
            aria-invalid={!!errors.roleType}
          >
            {ROLE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          {errors.roleType && <p className="text-xs text-red-400 mt-1">{errors.roleType.message}</p>}
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input min-h-[96px] resize-y"
            {...register('description')}
            placeholder="Describe the purpose and scope of this role..."
          />
        </div>
      </form>
    </Modal>
  );
}
