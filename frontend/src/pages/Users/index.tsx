import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Users, UserPlus, Shield, Mail, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge, subscriberStatusTone } from '@/components/ui/Badge';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Modal } from '@/components/ui/Modal';
import KpiCard from '@/components/ui/KpiCard';
import { truncate } from '@/utils/cn';
import { usersApi } from '@/api/users';
import type { Characteristic, Individual } from '@/types';

function getChar(ind: Individual | Partial<Individual>, names: string[]): string | undefined {
  for (const name of names) {
    const c = ind.characteristic?.find((x) => new RegExp(name, 'i').test(x.name));
    if (c) return c.value;
  }
  return undefined;
}

function setChar(chars: Characteristic[], name: string, value: string): Characteristic[] {
  const idx = chars.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
  const next = [...chars];
  if (idx >= 0) {
    next[idx] = { ...next[idx], value };
  } else {
    next.push({ name, value });
  }
  return next;
}

function deriveStatus(ind: Individual): string {
  const s = getChar(ind, ['status', 'state']);
  if (s) {
    const v = String(s).toLowerCase();
    if (v.includes('active')) return 'Active';
    if (v.includes('suspend')) return 'Suspended';
    if (v.includes('termin') || v.includes('deactiv')) return 'Terminated';
    if (v.includes('pend')) return 'Pending';
    return String(s);
  }
  return 'Active';
}

interface UserForm {
  givenName: string;
  familyName: string;
  email: string;
  phone: string;
  country: string;
  locale: string;
  ratingClass: string;
  status: string;
}

const RATING_CLASSES = ['Gold', 'Silver', 'Bronze', 'Platinum', 'Standard'];
const LOCALES = ['en_US', 'es_ES', 'fr_FR', 'de_DE', 'pt_BR', 'en_GB'];
const STATUSES = ['Active', 'Suspended', 'Pending', 'Terminated'];

export default function UsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Individual | null>(null);

  const offset = (page - 1) * pageSize;

  const q = useQuery({
    queryKey: ['users', offset, pageSize],
    queryFn: () => usersApi.list({ offset, limit: pageSize }),
    staleTime: 30_000,
  });

  const allUsers = useQuery({
    queryKey: ['users-all'],
    queryFn: () => usersApi.list({ limit: 1000 }),
    staleTime: 30_000,
  });

  const stats = useMemo(() => {
    const data = allUsers.data?.data ?? q.data?.data ?? [];
    const total = allUsers.data?.total ?? q.data?.total ?? data.length;
    const admins = data.filter(
      (u) => {
          const rc = getChar(u, ['ratingClass', 'rating', 'role']);
          return /admin/i.test(rc ?? '');
      },
    ).length;
    const operators = data.filter(
      (u) => {
          const rc = getChar(u, ['ratingClass', 'rating', 'role']);
          return /operator/i.test(rc ?? '');
      },
    ).length;
    return { total, admins, operators };
  }, [allUsers.data, q.data]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: () => {
      toast.success('User deleted');
      void qc.invalidateQueries({ queryKey: ['users'] });
    },
    onError: () => toast.error('Delete failed'),
  });

  const filteredData = useMemo(() => {
    const data = q.data?.data ?? [];
    if (!search) return data;
    const s = search.toLowerCase();
    return data.filter((u) => {
      const gn = getChar(u, ['givenName', 'firstName']) ?? '';
      const fn = getChar(u, ['familyName', 'lastName', 'surname']) ?? '';
      const email = getChar(u, ['email', 'mail']) ?? '';
      return (
        gn.toLowerCase().includes(s) ||
        fn.toLowerCase().includes(s) ||
        email.toLowerCase().includes(s) ||
        u.id.toLowerCase().includes(s) ||
        (u.name ?? '').toLowerCase().includes(s)
      );
    });
  }, [q.data, search]);

  const filteredTotal = search ? filteredData.length : q.data?.total ?? 0;

  const columns: Column<Individual>[] = [
    {
      key: 'fullName',
      header: 'Full Name',
      cell: (u) => {
        const gn = getChar(u, ['givenName', 'firstName']) ?? '';
        const fn = getChar(u, ['familyName', 'lastName', 'surname']) ?? '';
        const full = [gn, fn].filter(Boolean).join(' ') || u.name || u.id;
        const email = getChar(u, ['email', 'mail']) ?? '';
        return (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {(full ?? '?').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-sm text-slate-200 truncate">{truncate(full, 28)}</div>
              <div className="text-[10px] text-slate-500 font-mono truncate max-w-[220px]">{truncate(u.id, 24)}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'email',
      header: 'Email',
      cell: (u) => {
        const email = getChar(u, ['email', 'mail']);
        return (
          <span className="text-xs text-slate-300 flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <span className="truncate">{email ?? '-'}</span>
          </span>
        );
      },
    },
    {
      key: 'locale',
      header: 'Locale',
      cell: (u) => (
        <span className="text-xs text-slate-300 flex items-center gap-1.5">
          <Globe className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          {u.locale ?? '-'}
        </span>
      ),
      width: '110px',
    },
    {
      key: 'ratingClass',
      header: 'Rating Class',
      cell: (u) => {
        const rc = getChar(u, ['ratingClass', 'rating']);
        if (!rc) return <span className="text-slate-500 text-xs">-</span>;
        const tone =
          /platinum/i.test(rc) ? 'purple' :
          /gold/i.test(rc) ? 'amber' :
          /silver/i.test(rc) ? 'info' :
          /bronze/i.test(rc) ? 'warning' : 'default';
        return <Badge tone={tone as 'purple' | 'amber' | 'info' | 'warning' | 'default'}>{rc}</Badge>;
      },
      width: '120px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (u) => {
        const s = deriveStatus(u);
        return <Badge tone={subscriberStatusTone[s] ?? 'default'}>{s}</Badge>;
      },
      width: '110px',
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (u) => {
        const gn = getChar(u, ['givenName', 'firstName']) ?? '';
        const fn = getChar(u, ['familyName', 'lastName', 'surname']) ?? '';
        const name = [gn, fn].filter(Boolean).join(' ') || u.id;
        return (
          <div className="flex items-center gap-1 justify-end">
            <button
              type="button"
              className="btn-icon h-8 w-8"
              onClick={() => {
                setSelected(u);
                setAddOpen(true);
              }}
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <ConfirmButton
              label=""
              tone="danger"
              confirmTitle="Delete user?"
              confirmDescription="This will permanently remove the individual account."
              confirmText="Delete"
              onClick={() => deleteMut.mutateAsync(u.id)}
              details={[{ label: 'Name', value: name }, { label: 'ID', value: u.id }]}
              className="h-8 w-8 justify-center px-0"
            />
          </div>
        );
      },
      width: '110px',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Users</h2>
          <p className="text-sm text-slate-400">Individual accounts and administrators</p>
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
            <UserPlus className="h-4 w-4" />
            Add User
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Total Users"
          value={stats.total.toLocaleString()}
          icon={Users}
          accent="blue"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="Administrators"
          value={stats.admins.toLocaleString()}
          icon={Shield}
          accent="purple"
          loading={q.isLoading && !q.data}
        />
        <KpiCard
          label="Operators"
          value={stats.operators.toLocaleString()}
          icon={UserPlus}
          accent="green"
          loading={q.isLoading && !q.data}
        />
      </div>

      <DataTable<Individual>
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
        searchPlaceholder="Search name, email, ID..."
        emptyTitle="No users found"
        emptyDescription="Add an individual user account to get started."
        rowKey={(r) => r.id}
      />

      <UserModal
        open={addOpen}
        onClose={() => {
          setAddOpen(false);
          setSelected(null);
        }}
        existing={selected}
        onSuccess={() => {
          setAddOpen(false);
          setSelected(null);
          void qc.invalidateQueries({ queryKey: ['users'] });
        }}
      />
    </div>
  );
}

function UserModal({
  open,
  onClose,
  existing,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  existing: Individual | null;
  onSuccess: () => void;
}) {
  const isEdit = !!existing;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UserForm>({
    defaultValues: {
      givenName: getChar(existing ?? ({} as Individual), ['givenName', 'firstName']) ?? '',
      familyName: getChar(existing ?? ({} as Individual), ['familyName', 'lastName', 'surname']) ?? '',
      email: getChar(existing ?? ({} as Individual), ['email', 'mail']) ?? '',
      phone: getChar(existing ?? ({} as Individual), ['phone', 'telephone', 'mobile']) ?? '',
      country: getChar(existing ?? ({} as Individual), ['country', 'countryCode']) ?? '',
      locale: existing?.locale ?? 'en_US',
      ratingClass: getChar(existing ?? ({} as Individual), ['ratingClass', 'rating']) ?? 'Standard',
      status: deriveStatus(existing ?? ({} as Individual)),
    },
  });

  const onSubmit = async (data: UserForm) => {
    try {
      let chars: Characteristic[] = existing?.characteristic ?? [];
      chars = setChar(chars, 'givenName', data.givenName);
      chars = setChar(chars, 'familyName', data.familyName);
      if (data.email) chars = setChar(chars, 'email', data.email);
      if (data.phone) chars = setChar(chars, 'phone', data.phone);
      if (data.country) chars = setChar(chars, 'country', data.country);
      chars = setChar(chars, 'ratingClass', data.ratingClass);
      chars = setChar(chars, 'status', data.status);

      const name = [data.givenName, data.familyName].filter(Boolean).join(' ');

      const body: Partial<Individual> = {
        name: name || undefined,
        locale: data.locale,
        characteristic: chars,
      };

      if (isEdit) {
        await usersApi.update(existing!.id, body);
        toast.success('User updated');
      } else {
        await usersApi.create(body);
        toast.success('User created');
      }
      onSuccess();
      reset();
    } catch {
      toast.error(isEdit ? 'Failed to update user' : 'Failed to create user');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit User' : 'Add User'}
      description={isEdit ? 'Update individual details' : 'Create a new individual account'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="user-form"
            className="btn-primary"
            disabled={isSubmitting}
          >
            {isEdit ? 'Save changes' : 'Add user'}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Given Name</label>
            <input
              className="input"
              {...register('givenName', { required: 'Given name is required' })}
              placeholder="e.g. John"
              aria-invalid={!!errors.givenName}
            />
            {errors.givenName && <p className="text-xs text-red-400 mt-1">{errors.givenName.message}</p>}
          </div>
          <div>
            <label className="label">Family Name</label>
            <input
              className="input"
              {...register('familyName', { required: 'Family name is required' })}
              placeholder="e.g. Smith"
              aria-invalid={!!errors.familyName}
            />
            {errors.familyName && <p className="text-xs text-red-400 mt-1">{errors.familyName.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              {...register('email')}
              placeholder="user@example.com"
            />
          </div>
          <div>
            <label className="label">Phone</label>
            <input
              className="input font-mono"
              {...register('phone')}
              placeholder="+1 555 0100"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Country</label>
            <input
              className="input"
              {...register('country')}
              placeholder="e.g. USA, ZW, ZA"
            />
          </div>
          <div>
            <label className="label">Locale</label>
            <select className="input" {...register('locale')}>
              {LOCALES.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Rating Class</label>
            <select className="input" {...register('ratingClass')}>
              {RATING_CLASSES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" {...register('status')}>
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
