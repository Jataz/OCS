import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Database,
  Wifi,
  PhoneCall,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
} from 'lucide-react';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, DataUnavailable } from '@/components/ui/EmptyState';
import {
  cn,
  formatCurrency,
  formatDate,
  formatNumber,
} from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { Usage, LogEntry, Characteristic, PaginatedResponse } from '@/types';

type TabKey = 'rated' | 'wlan' | 'voip';

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Database;
  description: string;
}

const TABS: TabDef[] = [
  {
    key: 'rated',
    label: 'Rated CDRs',
    icon: Database,
    description: 'Charging Data Records from rated usage events',
  },
  {
    key: 'wlan',
    label: 'WLAN IPDR',
    icon: Wifi,
    description: 'Internet Protocol Detail Records for WLAN sessions',
  },
  {
    key: 'voip',
    label: 'VoIP IPDR',
    icon: PhoneCall,
    description: 'Internet Protocol Detail Records for VoIP calls',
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

function getChar(chars: Characteristic[] | undefined, names: string[]): string {
  if (!chars) return '-';
  for (const name of names) {
    const c = chars.find((x) => new RegExp(name, 'i').test(x.name));
    if (c) return c.value;
  }
  return '-';
}

function getAny(entry: Record<string, unknown> | undefined, names: string[]): string {
  if (!entry) return '-';
  for (const name of names) {
    const val = entry[name];
    if (val !== undefined && val !== null && val !== '') return String(val);
    const lower = entry[name.toLowerCase()];
    if (lower !== undefined && lower !== null && lower !== '') return String(lower);
  }
  return '-';
}

function formatDuration(secs: number | string): string {
  const n = typeof secs === 'string' ? Number(secs) : secs;
  if (!Number.isFinite(n) || n < 0) return '-';
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = Math.floor(n % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function RatedTab() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const offset = (page - 1) * pageSize;

  const q = useQuery<PaginatedResponse<Usage>>({
    queryKey: ['cdrs-rated', offset, pageSize, refreshKey],
    queryFn: () => logsApi.listUsage('rated', { offset, limit: pageSize }),
    staleTime: 30_000,
    retry: 1,
  });

  const loading = q.isLoading || q.isFetching;
  const data: Usage[] = q.data?.data ?? [];
  const total = q.data?.total ?? 0;

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const s = search.toLowerCase();
    return data.filter((u: Usage) => {
      const msisdn = getChar(u.usageCharacteristic, ['msisdn', 'phone', 'mobile', 'imsi']).toLowerCase();
      const id = String(u.id ?? '').toLowerCase();
      return msisdn.includes(s) || id.includes(s);
    });
  }, [data, search]);

  const columns: Column<Usage>[] = [
    {
      key: 'date',
      header: 'Date',
      cell: (u) => (
        <span className="text-xs text-slate-300 whitespace-nowrap font-mono">
          {u.date ? formatDate(u.date) : '-'}
        </span>
      ),
      width: '170px',
    },
    {
      key: 'session',
      header: 'Session',
      cell: (u) => {
        const session = getChar(u.usageCharacteristic, ['sessionId', 'session_id', 'session', 'acctSessionId']);
        return (
          <span className="text-xs text-slate-400 font-mono truncate" title={session}>
            {session}
          </span>
        );
      },
      width: '180px',
    },
    {
      key: 'msisdn',
      header: 'MSISDN',
      cell: (u) => {
        const msisdn = getChar(u.usageCharacteristic, ['msisdn', 'phone', 'mobile']);
        return (
          <span className="text-xs text-slate-200 font-mono whitespace-nowrap">
            {msisdn}
          </span>
        );
      },
      width: '140px',
    },
    {
      key: 'direction',
      header: 'Direction',
      cell: (u) => {
        const dir = getChar(u.usageCharacteristic, ['direction', 'flow']).toLowerCase();
        if (dir.includes('down') || dir.includes('dl') || dir.includes('out')) {
          return (
            <Badge tone="info">
              <ArrowDownLeft className="h-3 w-3" /> Downlink
            </Badge>
          );
        }
        if (dir.includes('up') || dir.includes('ul') || dir.includes('in')) {
          return (
            <Badge tone="info" className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/25">
              <ArrowUpRight className="h-3 w-3" /> Uplink
            </Badge>
          );
        }
        return <Badge tone="default">{dir === '-' ? '-' : dir}</Badge>;
      },
      width: '110px',
    },
    {
      key: 'duration',
      header: 'Duration',
      cell: (u) => {
        const dur = getChar(u.usageCharacteristic, ['duration', 'seconds', 'time']);
        return (
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs text-slate-300 font-mono">
              {dur !== '-' ? formatDuration(dur) : '-'}
            </span>
          </div>
        );
      },
      align: 'right',
      width: '120px',
    },
    {
      key: 'units',
      header: 'Units',
      cell: (u) => {
        const units = getChar(u.usageCharacteristic, ['octets', 'bytes', 'units', 'volume']);
        return (
          <span className="text-xs text-slate-300 font-mono">
            {units !== '-' && !Number.isNaN(Number(units))
              ? formatNumber(Number(units))
              : units}
          </span>
        );
      },
      align: 'right',
      width: '110px',
    },
    {
      key: 'amount',
      header: 'Amount',
      cell: (u) => {
        const rated = u.ratedProductUsage?.[0];
        const amt =
          rated?.taxExcludedRatingAmount ??
          rated?.taxIncludedRatingAmount ??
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
      width: '110px',
    },
  ];

  const isDataEmpty = !loading && data.length === 0;
  const isDataUndefined = (q as any).error !== undefined || ((q as any).data === undefined && !loading);

  if (isDataUndefined) {
    return (
      <div className="mt-6">
        <DataUnavailable entity="Rated CDRs" />
      </div>
    );
  }

  if (isDataEmpty) {
    return (
      <div className="mt-6">
        <EmptyState
          tone="data"
          title="No Rated CDRs available"
          description="The backend returned an empty set for rated usage records. CDR generation may not yet have started."
        />
      </div>
    );
  }

  return (
    <DataTable<Usage>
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
      onRefresh={() => (q as any).refetch()}
      searchValue={search}
      onSearchChange={(v) => {
        setSearch(v);
        setPage(1);
      }}
      searchPlaceholder="Search MSISDN, session ID..."
      emptyTitle="No CDRs found"
      emptyDescription="Try adjusting your filters."
      rowKey={(r) => String(r.id)}
    />
  );
}

function IpdrTab({ kind }: { kind: 'wlan' | 'voip' }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const offset = (page - 1) * pageSize;

  const fetchFn = kind === 'wlan'
    ? () => logsApi.listIpdrWlan({ offset, limit: pageSize })
    : () => logsApi.listIpdrVoip({ offset, limit: pageSize });

  const queryKey = kind === 'wlan'
    ? ['cdrs-ipdr-wlan', offset, pageSize, refreshKey]
    : ['cdrs-ipdr-voip', offset, pageSize, refreshKey];

  const q = useQuery<PaginatedResponse<LogEntry>>({
    queryKey,
    queryFn: fetchFn,
    staleTime: 30_000,
    retry: 1,
  });

  const loading = q.isLoading || q.isFetching;
  const data: LogEntry[] = q.data?.data ?? [];
  const total = q.data?.total ?? 0;

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const s = search.toLowerCase();
    return data.filter((e: LogEntry) => {
      const msisdn = getAny(e as Record<string, unknown>, ['msisdn', 'phone', 'mobile', 'imsi', 'callingPartyNumber', 'calledPartyNumber']);
      const id = String(e.id ?? '').toLowerCase();
      const msg = String(e.message ?? '').toLowerCase();
      return msisdn.toLowerCase().includes(s) || id.includes(s) || msg.includes(s);
    });
  }, [data, search]);

  const columns: Column<LogEntry>[] = [
    {
      key: 'date',
      header: 'Date',
      cell: (e) => (
        <span className="text-xs text-slate-300 whitespace-nowrap font-mono">
          {e.timestamp ? formatDate(e.timestamp) : '-'}
        </span>
      ),
      width: '170px',
    },
    {
      key: 'session',
      header: 'Session',
      cell: (e) => {
        const session = getAny(e as Record<string, unknown>, ['sessionId', 'session_id', 'session', 'acctSessionId', 'callId', 'correlationId']);
        return (
          <span className="text-xs text-slate-400 font-mono truncate" title={session}>
            {session}
          </span>
        );
      },
      width: '180px',
    },
    {
      key: 'msisdn',
      header: 'MSISDN',
      cell: (e) => {
        const msisdn = getAny(e as Record<string, unknown>, ['msisdn', 'phone', 'mobile', 'imsi', 'callingPartyNumber', 'aNumber']);
        return (
          <span className="text-xs text-slate-200 font-mono whitespace-nowrap">
            {msisdn}
          </span>
        );
      },
      width: '140px',
    },
    {
      key: 'direction',
      header: 'Direction',
      cell: (e) => {
        const dir = getAny(e as Record<string, unknown>, ['direction', 'flow', 'callDirection']).toLowerCase();
        if (dir.includes('down') || dir.includes('dl') || dir.includes('out') || dir.includes('orig')) {
          return (
            <Badge tone="info">
              <ArrowDownLeft className="h-3 w-3" /> Downlink
            </Badge>
          );
        }
        if (dir.includes('up') || dir.includes('ul') || dir.includes('in') || dir.includes('term')) {
          return (
            <Badge tone="info" className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/25">
              <ArrowUpRight className="h-3 w-3" /> Uplink
            </Badge>
          );
        }
        return <Badge tone="default">{dir === '-' ? '-' : dir}</Badge>;
      },
      width: '110px',
    },
    {
      key: 'duration',
      header: 'Duration',
      cell: (e) => {
        const dur = getAny(e as Record<string, unknown>, ['duration', 'seconds', 'time', 'callDuration']);
        return (
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-xs text-slate-300 font-mono">
              {dur !== '-' ? formatDuration(dur) : '-'}
            </span>
          </div>
        );
      },
      align: 'right',
      width: '120px',
    },
    {
      key: 'units',
      header: 'Units',
      cell: (e) => {
        const units = getAny(e as Record<string, unknown>, ['octets', 'bytes', 'units', 'volume', 'dataVolume']);
        return (
          <span className="text-xs text-slate-300 font-mono">
            {units !== '-' && !Number.isNaN(Number(units))
              ? formatNumber(Number(units))
              : units}
          </span>
        );
      },
      align: 'right',
      width: '110px',
    },
    {
      key: 'amount',
      header: 'Amount',
      cell: (e) => {
        const amt = getAny(e as Record<string, unknown>, ['amount', 'charge', 'cost', 'price', 'ratedAmount']);
        if (amt !== '-' && !Number.isNaN(Number(amt))) {
          return (
            <span className="text-xs text-slate-200 font-mono font-medium">
              {formatCurrency(Number(amt))}
            </span>
          );
        }
        return <span className="text-xs text-slate-500">-</span>;
      },
      align: 'right',
      width: '110px',
    },
  ];

  const isDataUndefined = (q as any).error !== undefined || ((q as any).data === undefined && !loading);

  if (isDataUndefined) {
    return (
      <div className="mt-6">
        <DataUnavailable entity={kind === 'wlan' ? 'WLAN IPDR records' : 'VoIP IPDR records'} />
      </div>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          tone="data"
          title={`No ${kind === 'wlan' ? 'WLAN' : 'VoIP'} IPDR records`}
          description={`The ${kind === 'wlan' ? 'WLAN' : 'VoIP'} IPDR endpoint returned an empty response. Historical ${kind === 'wlan' ? 'WLAN session' : 'VoIP call'} records may not be exposed by the backend yet.`}
        />
      </div>
    );
  }

  return (
    <DataTable<LogEntry>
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
      onRefresh={() => (q as any).refetch()}
      searchValue={search}
      onSearchChange={(v) => {
        setSearch(v);
        setPage(1);
      }}
      searchPlaceholder={`Search ${kind === 'wlan' ? 'WLAN' : 'VoIP'} IPDR...`}
      emptyTitle={`No ${kind === 'wlan' ? 'WLAN' : 'VoIP'} IPDR records found`}
      emptyDescription="Try adjusting your filters."
      rowKey={(r) => String(r.id ?? r.timestamp ?? Math.random())}
    />
  );
}

export default function CDRsPage() {
  const initialTab: TabKey = (() => {
    try {
      const p = window.location.pathname;
      if (p.endsWith('/logs/ipdr/wlan')) return 'wlan';
      if (p.endsWith('/logs/ipdr/voip')) return 'voip';
    } catch {
      /* noop */
    }
    return 'rated';
  })();
  const [tab, setTab] = useState<TabKey>(initialTab);
  const activeTab = TABS.find((t) => t.key === tab) ?? TABS[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">CDRs &amp; IPDRs</h2>
          <p className="text-sm text-slate-400">{activeTab.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const kind = tab;
              if (kind === 'rated') {
                void (async () => {
                  // just trigger a keyed re-fetch via state change pattern:
                  window.location.reload();
                })();
              }
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <TabBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === 'rated' && <RatedTab />}
      {tab === 'wlan' && <IpdrTab kind="wlan" />}
      {tab === 'voip' && <IpdrTab kind="voip" />}
    </div>
  );
}
