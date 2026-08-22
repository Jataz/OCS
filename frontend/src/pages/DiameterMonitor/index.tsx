import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  Activity,
  RadioTower,
  Clock,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Network,
  type LucideIcon,
} from 'lucide-react';
import KpiCard from '@/components/ui/KpiCard';
import { Badge } from '@/components/ui/Badge';
import { DataUnavailable } from '@/components/ui/EmptyState';
import { KpiCardSkeleton, CardSkeleton } from '@/components/ui/Skeleton';
import { formatNumber, cn } from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { HealthCheck, HealthComponent } from '@/types';

const DIAMETER_APP_MAP: Record<string, string> = {
  'diameter-ro': 'Gy',
  'diameter-gx': 'Gx',
  'diameter-s6a': 'S6a',
  'diameter-s6b': 'S6b',
  'diameter-swm': 'SWM',
  'diameter-swx': 'SWX',
  'diameter-nas': 'NAS',
  'diameter-eap': 'EAP',
  'diameter-base': 'Base',
  'diameter-sta': 'STA',
};

const APP_ACCENTS: Record<string, 'blue' | 'cyan' | 'green' | 'amber' | 'red' | 'purple'> = {
  Gy: 'blue',
  Gx: 'cyan',
  S6a: 'green',
  S6b: 'amber',
  SWM: 'purple',
  SWX: 'blue',
  NAS: 'cyan',
  EAP: 'green',
  Base: 'amber',
  STA: 'red',
};

const MESSAGE_TYPES = ['CCR-I', 'CCR-U', 'CCR-T', 'CCA'] as const;

type ResultSplit = { success: number; warning: number; error: number };

type AppCounterData = {
  appKey: string;
  appName: string;
  totalRequests: number;
  onlinePeers: number;
  avgLatencyMs: number;
  failedLastMin: number;
  messages: Record<(typeof MESSAGE_TYPES)[number], { count: number; split: ResultSplit }>;
};

function extractCounterValue(components: HealthComponent[] | undefined, key: string): number {
  const c = components?.find((x) => x.componentId?.toLowerCase() === key.toLowerCase());
  const val = c?.observedValue;
  return val == null ? 0 : typeof val === 'number' ? val : Number(val) || 0;
}

function parseCounters(components: HealthComponent[] | undefined) {
  const comps = components ?? [];
  const byId: Record<string, number> = {};
  for (const c of comps) {
    if (c.componentId) byId[c.componentId] = typeof c.observedValue === 'number' ? c.observedValue : Number(c.observedValue) || 0;
  }
  return byId;
}

function buildMessages(byId: Record<string, number>): AppCounterData['messages'] {
  const result: AppCounterData['messages'] = {} as AppCounterData['messages'];
  for (const msg of MESSAGE_TYPES) {
    const prefix = msg.replace(/-/g, '_').toLowerCase();
    const count =
      byId[`${prefix}_total`] ??
      byId[`${msg}`] ??
      byId[`${prefix}`] ??
      byId[`${msg.toLowerCase()}`] ??
      0;
    const success =
      byId[`${prefix}_success`] ??
      byId[`${msg}_success`] ??
      byId[`${prefix}_ok`] ??
      Math.max(0, count - (byId[`${prefix}_warning`] ?? 0) - (byId[`${prefix}_error`] ?? 0));
    const warning = byId[`${prefix}_warning`] ?? byId[`${msg}_warning`] ?? 0;
    const error = byId[`${prefix}_error`] ?? byId[`${msg}_error`] ?? byId[`${prefix}_fail`] ?? 0;
    result[msg] = {
      count: count || success + warning + error,
      split: { success, warning, error },
    };
  }
  return result;
}

function buildAppData(appKey: string, components: HealthComponent[] | undefined): AppCounterData {
  const appName = DIAMETER_APP_MAP[appKey] ?? appKey.replace('diameter-', '').toUpperCase();
  const byId = parseCounters(components);
  const keys = Object.keys(byId);
  const totalRequests =
    byId['requests_total'] ??
    byId['total_requests'] ??
    byId['total'] ??
    keys.filter((k) => /total/i.test(k)).reduce((s, k) => s + byId[k], 0) ??
    0;
  const onlinePeers =
    byId['peers_online'] ??
    byId['online_peers'] ??
    byId['connected_peers'] ??
    byId['peers'] ??
    byId['connections'] ??
    0;
  const avgLatencyMs =
    byId['avg_latency_ms'] ??
    byId['latency_avg_ms'] ??
    byId['average_latency'] ??
    byId['avg_latency'] ??
    0;
  const failedLastMin =
    byId['failed_last_min'] ??
    byId['errors_last_minute'] ??
    byId['failed_1m'] ??
    byId['failures'] ??
    byId['failed_total'] ??
    0;
  return {
    appKey,
    appName,
    totalRequests,
    onlinePeers,
    avgLatencyMs,
    failedLastMin,
    messages: buildMessages(byId),
  };
}

function ResultChip({ split, count, label }: { split: ResultSplit; count: number; label: string }) {
  const total = split.success + split.warning + split.error;
  const displayCount = count || total;
  return (
    <div className="rounded-lg border border-surface-700/60 bg-surface-800/40 p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-slate-200 tracking-wide">{label}</span>
        <span className="text-xs font-mono font-bold text-slate-100">{formatNumber(displayCount)}</span>
      </div>
      {displayCount > 0 ? (
        <>
          <div className="flex gap-1 mb-2 h-1.5 rounded-full overflow-hidden bg-surface-900">
            {total > 0 && split.success > 0 && (
              <div
                className="h-full bg-emerald-500"
                style={{ width: `${(split.success / total) * 100}%` }}
              />
            )}
            {total > 0 && split.warning > 0 && (
              <div
                className="h-full bg-amber-500"
                style={{ width: `${(split.warning / total) * 100}%` }}
              />
            )}
            {total > 0 && split.error > 0 && (
              <div
                className="h-full bg-red-500"
                style={{ width: `${(split.error / total) * 100}%` }}
              />
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="success" className="text-[10px]">
              <CheckCircle2 className="h-3 w-3" /> {formatNumber(split.success)}
            </Badge>
            <Badge tone="warning" className="text-[10px]">
              <AlertCircle className="h-3 w-3" /> {formatNumber(split.warning)}
            </Badge>
            <Badge tone="danger" className="text-[10px]">
              <XCircle className="h-3 w-3" /> {formatNumber(split.error)}
            </Badge>
          </div>
        </>
      ) : (
        <div className="text-[10px] text-slate-500">No data</div>
      )}
    </div>
  );
}

function AppCard({ data }: { data: AppCounterData }) {
  const accent = APP_ACCENTS[data.appName] ?? 'blue';
  const iconBg: Record<string, string> = {
    blue: 'bg-blue-500/15 text-blue-400',
    cyan: 'bg-cyan-500/15 text-cyan-400',
    green: 'bg-emerald-500/15 text-emerald-400',
    amber: 'bg-amber-500/15 text-amber-400',
    red: 'bg-red-500/15 text-red-400',
    purple: 'bg-purple-500/15 text-purple-400',
  };
  return (
    <div className="card p-4 card-hover">
      <div className="flex items-start justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconBg[accent])}>
          <Network className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-100">{data.appName}</h3>
          <Badge tone={data.onlinePeers > 0 ? 'success' : 'default'}>
            {data.onlinePeers > 0 ? (
              <>
                <RadioTower className="h-3 w-3" /> {data.onlinePeers} peers
              </>
            ) : (
              'No peers'
            )}
          </Badge>
        </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{data.appKey}</div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-xs text-slate-500">Requests</div>
        <div className="text-lg font-bold font-mono text-slate-100">{formatNumber(data.totalRequests)}</div>
      </div>
    </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {MESSAGE_TYPES.map((m) => (
          <ResultChip
            key={m}
            label={m}
            count={data.messages[m].count}
            split={data.messages[m].split}
          />
        ))}
      </div>
    </div>
  );
}

export default function DiameterMonitorPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const { data: health, isLoading } = useQuery<HealthCheck>({
    queryKey: ['health-diameter', refreshKey],
    queryFn: () => logsApi.health(),
    staleTime: 15_000,
    retry: 1,
  });

  const diameterApps = useMemo<AppCounterData[]>(() => {
    const checks = health?.checks ?? {};
    const apps: AppCounterData[] = [];
    for (const key of Object.keys(checks)) {
      const match = /^(diameter-[a-z0-9]+):counters$/i.exec(key);
      if (match) {
        apps.push(buildAppData(match[1], checks[key]));
      }
    }
    apps.sort((a, b) => a.appName.localeCompare(b.appName));
    return apps;
  }, [health]);

  const hasData = diameterApps.length > 0;

  const totals = useMemo(() => {
    return diameterApps.reduce(
      (acc, a) => ({
        onlinePeers: acc.onlinePeers + a.onlinePeers,
        totalRequests: acc.totalRequests + a.totalRequests,
        latencySum: acc.latencySum + a.avgLatencyMs * Math.max(1, a.totalRequests),
        weight: acc.weight + Math.max(1, a.totalRequests),
        failedLastMin: acc.failedLastMin + a.failedLastMin,
      }),
      { onlinePeers: 0, totalRequests: 0, latencySum: 0, weight: 0, failedLastMin: 0 },
    );
  }, [diameterApps]);

  const avgLatency = totals.weight > 0 ? totals.latencySum / totals.weight : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Diameter Monitor</h2>
          <p className="text-sm text-slate-400">3GPP Diameter application counters & peer status</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          className="btn-secondary"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {isLoading && !health ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : (
          <>
            <KpiCard
              label="Online Peers"
              value={formatNumber(totals.onlinePeers)}
              icon={RadioTower as LucideIcon}
              accent="green"
              status={
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                {totals.onlinePeers > 0 ? 'connected' : 'no peers'}
              </span>
              }
            />
            <KpiCard
              label="Total Requests"
              value={formatNumber(totals.totalRequests)}
              icon={Activity as LucideIcon}
              accent="blue"
              status={<span className="text-xs text-slate-400">across all apps</span>}
            />
            <KpiCard
              label="Avg Latency (ms)"
              value={avgLatency > 0 ? formatNumber(avgLatency, 2) : '-'}
              icon={Clock as LucideIcon}
              accent="purple"
              status={<span className="text-xs text-slate-400">weighted mean</span>}
            />
            <KpiCard
              label="Failed (last min)"
              value={formatNumber(totals.failedLastMin)}
              icon={AlertTriangle as LucideIcon}
              accent="red"
              status={
                <span
                  className={cn(
                    'text-xs',
                    totals.failedLastMin === 0 ? 'text-emerald-400' : 'text-red-400',
                  )}
                >
                  {totals.failedLastMin === 0 ? 'healthy' : `${totals.failedLastMin} errors`}
                </span>
              }
            />
          </>
        )}
      </div>

      {isLoading && !health ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <CardSkeleton key={i} lines={8} />
          ))}
        </div>
      ) : hasData ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {diameterApps.map((app) => (
            <AppCard key={app.appKey} data={app} />
          ))}
        </div>
      ) : (
        <div className="card p-2">
          <DataUnavailable entity="Diameter counters" />
        </div>
      )}
    </div>
  );
}
