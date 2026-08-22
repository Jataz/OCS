import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import {
  Activity,
  Server,
  Database,
  Cpu,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Network,
  RadioTower,
  Info,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import KpiCard from '@/components/ui/KpiCard';
import { Badge } from '@/components/ui/Badge';
import { KpiCardSkeleton, CardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { formatNumber, formatUptime, cn } from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { HealthCheck, HealthComponent } from '@/types';

type AppEntry = {
  name: string;
  status: 'up' | 'down' | string;
  uptimeSec: number;
};

type TableRow = {
  name: string;
  size: number;
};

function extractValue(comp: HealthComponent | undefined): number {
  if (!comp) return 0;
  const v = comp.observedValue;
  return v == null ? 0 : typeof v === 'number' ? v : Number(v) || 0;
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="h-9 w-9 rounded-lg bg-accent-blue/15 text-accent-blue flex items-center justify-center">
        <Icon className="h-4.5 w-4.5" />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function OCSMonitoringPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  const { data: health, isLoading } = useQuery<HealthCheck>({
    queryKey: ['health-monitor', refreshKey],
    queryFn: () => logsApi.health(),
    staleTime: 15_000,
    retry: 1,
  });

  const checks = health?.checks ?? {};

  const apps = useMemo<AppEntry[]>(() => {
    const applicationChecks = checks.application ?? [];
    const uptimeChecks = checks.uptime ?? [];
    const uptimeById: Record<string, number> = {};
    for (const u of uptimeChecks) {
      if (u.componentId) uptimeById[u.componentId] = extractValue(u);
    }
    const results: AppEntry[] = [];
    for (const a of applicationChecks) {
      const name = a.componentId ?? a.componentType ?? 'unknown';
      if (!name) continue;
      results.push({
        name,
        status: a.status ?? 'unknown',
        uptimeSec: uptimeById[name] ?? (uptimeChecks.length === 1 ? extractValue(uptimeChecks[0]) : 0),
      });
    }
    if (results.length === 0) {
      for (const key of Object.keys(checks)) {
        const m = /^application:([^:]+)$/.exec(key);
        if (m) {
          const comps = checks[key] ?? [];
          for (const c of comps) {
            results.push({
              name: m[1],
              status: c.status ?? 'unknown',
              uptimeSec: extractValue(c),
            });
          }
        }
      }
    }
    return results.sort((a, b) => a.name.localeCompare(b.name));
  }, [checks]);

  const tables = useMemo<TableRow[]>(() => {
    const tableChecks = checks['table:size'] ?? [];
    const rows: TableRow[] = [];
    for (const t of tableChecks) {
      if (t.componentId) {
        rows.push({ name: t.componentId, size: extractValue(t) });
      }
    }
    for (const key of Object.keys(checks)) {
      const m = /^table:([^:]+):size$/.exec(key);
      if (m) {
        const comps = checks[key] ?? [];
        for (const c of comps) {
          rows.push({ name: c.componentId ?? m[1], size: extractValue(c) });
        }
      }
    }
    const seen = new Set<string>();
    const uniqueRows: TableRow[] = [];
    for (const r of rows) {
      if (!seen.has(r.name)) {
        seen.add(r.name);
        uniqueRows.push(r);
      }
    }
    return uniqueRows.sort((a, b) => b.size - a.size);
  }, [checks]);

  const scheduler = useMemo(() => {
    const sched = checks['scheduler:utilization'] ?? [];
    if (sched.length === 0) return null;
    const total = sched.reduce((s, c) => s + extractValue(c), 0);
    const avg = sched.length > 0 ? total / sched.length : 0;
    return {
      schedulers: sched.length,
      avgUtilization: avg,
      utilization: sched.map((c, i) => ({
        id: c.componentId ?? `scheduler-${i}`,
        value: extractValue(c),
      })),
    };
  }, [checks]);

  const diameterBlocks = useMemo(() => {
    const result: { key: string; name: string; counters: Record<string, number> }[] = [];
    for (const key of Object.keys(checks)) {
      const m = /^(diameter-[a-z0-9]+):counters$/i.exec(key);
      if (m) {
        const comps = checks[key] ?? [];
        const counters: Record<string, number> = {};
        for (const c of comps) {
          if (c.componentId) counters[c.componentId] = extractValue(c);
        }
        result.push({
          key: m[1],
          name: m[1].replace('diameter-', '').toUpperCase(),
          counters,
        });
      }
    }
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [checks]);

  const nrfCounters = useMemo(() => {
    const comps = checks['nrf:counters'] ?? [];
    const counters: Record<string, number> = {};
    for (const c of comps) {
      if (c.componentId) counters[c.componentId] = extractValue(c);
    }
    return Object.keys(counters).length > 0 ? counters : null;
  }, [checks]);

  const overallUptime =
    checks.uptime?.length === 1
      ? extractValue(checks.uptime[0])
      : apps.reduce((s, a) => Math.max(s, a.uptimeSec), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">OCS Monitoring</h2>
          <p className="text-sm text-slate-400">Full health inspector for SigScale OCS platform</p>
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
              label="Apps Online"
              value={`${apps.filter((a) => a.status === 'up').length}/${apps.length || '-'}`}
              icon={Server as LucideIcon}
              accent="green"
              status={
                apps.length > 0 ? (
                  apps.filter((a) => a.status === 'up').length === apps.length ? (
                    <span className="text-xs text-emerald-400">all healthy</span>
                  ) : (
                    <span className="text-xs text-amber-400">degraded</span>
                  )
                ) : null
              }
            />
            <KpiCard
              label="Uptime"
              value={overallUptime > 0 ? formatUptime(overallUptime) : '-'}
              icon={Clock as LucideIcon}
              accent="blue"
              status={<span className="text-xs text-slate-400">since last restart</span>}
            />
            <KpiCard
              label="Mnesia Tables"
              value={formatNumber(tables.length)}
              icon={Database as LucideIcon}
              accent="purple"
              status={
                <span className="text-xs text-slate-400">
                  {formatNumber(tables.reduce((s, t) => s + t.size, 0))} total rows
                </span>
              }
            />
            <KpiCard
              label="Scheduler Avg"
              value={scheduler ? `${scheduler.avgUtilization.toFixed(1)}%` : '-'}
              icon={Cpu as LucideIcon}
              accent="cyan"
              status={
                scheduler ? (
                  <span className="text-xs text-slate-400">{scheduler.schedulers} schedulers</span>
                ) : null
              }
            />
          </>
        )}
      </div>

      {isLoading && !health ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <CardSkeleton key={i} lines={8} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-4">
            <SectionHeader
              icon={Server as LucideIcon}
              title="Applications"
              subtitle="Erlang application status & uptime"
            />
            {apps.length === 0 ? (
              <div className="text-sm text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Info className="h-4 w-4" /> No application health data available
              </div>
            ) : (
              <div className="space-y-2">
                {apps.map((a) => {
                  const online = a.status === 'up';
                  return (
                    <div
                      key={a.name}
                      className="flex items-center justify-between py-2 px-3 rounded-lg border border-surface-700/50 bg-surface-800/30"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'h-2 w-2 rounded-full shrink-0',
                            online ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]' : 'bg-red-500',
                          )}
                        />
                        <span className="text-sm font-medium text-slate-200 capitalize truncate">
                          {a.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono text-slate-400">
                          {a.uptimeSec > 0 ? formatUptime(a.uptimeSec) : '-'}
                        </span>
                        {online ? (
                          <Badge tone="success">
                            <CheckCircle2 className="h-3 w-3" /> Online
                          </Badge>
                        ) : (
                          <Badge tone="danger">
                            <XCircle className="h-3 w-3" /> Offline
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card p-4">
            <SectionHeader
              icon={Database as LucideIcon}
              title="Mnesia Tables"
              subtitle="Table sizes by row count"
            />
            {tables.length === 0 ? (
              <div className="text-sm text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Info className="h-4 w-4" /> No table size data available
              </div>
            ) : (
              <div className="overflow-auto max-h-96">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="table-th">Table Name</th>
                      <th className="table-th text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tables.map((t) => (
                      <tr key={t.name} className="hover:bg-surface-800/30">
                        <td className="table-td font-mono text-xs">{t.name}</td>
                        <td className="table-td text-right font-mono text-slate-100">
                          {formatNumber(t.size)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card p-4">
            <SectionHeader
              icon={Cpu as LucideIcon}
              title="Scheduler Utilization"
              subtitle="Per-scheduler load distribution"
            />
            {!scheduler ? (
              <div className="text-sm text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Info className="h-4 w-4" /> No scheduler data available
              </div>
            ) : (
              <div className="space-y-2.5">
                {scheduler.utilization.map((s, i) => (
                  <div key={s.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400 font-mono">{s.id}</span>
                      <span className="font-mono text-slate-200">{s.value.toFixed(1)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-surface-800 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          s.value >= 90
                            ? 'bg-red-500'
                            : s.value >= 75
                            ? 'bg-amber-500'
                            : 'bg-emerald-500',
                        )}
                        style={{ width: `${Math.min(100, s.value)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-4">
            <SectionHeader
              icon={Network as LucideIcon}
              title="Diameter Counters"
              subtitle="Per-application Diameter statistics"
            />
            {diameterBlocks.length === 0 ? (
              <div className="text-sm text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Info className="h-4 w-4" /> No Diameter counters available
              </div>
            ) : (
              <div className="space-y-3">
                {diameterBlocks.map((d) => {
                  const total = Object.values(d.counters).reduce((s, v) => s + v, 0);
                  const entries = Object.entries(d.counters)
                    .filter(([, v]) => v > 0)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6);
                  return (
                    <div
                      key={d.key}
                      className="rounded-lg border border-surface-700/50 bg-surface-800/30 p-3"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <RadioTower className="h-3.5 w-3.5 text-accent-blue" />
                          <span className="text-sm font-semibold text-slate-100">{d.name}</span>
                        </div>
                        <span className="text-xs font-mono text-slate-300">
                          {formatNumber(total)}
                        </span>
                      </div>
                      {entries.length === 0 ? (
                        <div className="text-[11px] text-slate-500">No recorded counters</div>
                      ) : (
                        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                          {entries.map(([k, v]) => (
                            <div
                              key={k}
                              className="flex items-center justify-between text-[11px]"
                            >
                              <span className="text-slate-400 truncate mr-2">{k}</span>
                              <span className="font-mono text-slate-200 shrink-0">
                                {formatNumber(v)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card p-4 lg:col-span-2">
            <SectionHeader
              icon={Activity as LucideIcon}
              title="NRF Counters"
              subtitle="Network Repository Function interaction statistics"
            />
            {!nrfCounters ? (
              <div className="text-sm text-slate-500 py-4 text-center flex items-center justify-center gap-2">
                <Info className="h-4 w-4" /> No NRF counters available
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(nrfCounters)
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-lg border border-surface-700/50 bg-surface-800/30 p-3"
                    >
                      <div className="text-[11px] text-slate-400 truncate mb-1">{k}</div>
                      <div className="text-lg font-mono font-bold text-slate-100">
                        {formatNumber(v)}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
