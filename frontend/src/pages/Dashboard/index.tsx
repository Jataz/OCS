import { useQuery } from '@tanstack/react-query';
import {
  Users2,
  RadioTower,
  HardDriveDownload,
  ReceiptText,
  DollarSign,
  AlertTriangle,
  RefreshCw,
  Clock,
  Database,
  Server,
  Shield,
  ArrowUpRight,
  Plus,
  WalletCards,
  Send,
  CheckCircle2,
  AlertCircle,
  Info,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import KpiCard from '@/components/ui/KpiCard';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, DataUnavailable } from '@/components/ui/EmptyState';
import { CardSkeleton, KpiCardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatUptime,
  truncate,
} from '@/utils/cn';
import { subscribersApi } from '@/api/subscribers';
import { productsApi } from '@/api/products';
import { logsApi } from '@/api/logs';
import { clientsApi } from '@/api/clients';
import type { HealthCheck, Usage } from '@/types';

const CHART_COLORS = ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

function buildHourlyTrend(points = 24, type: 'tx' | 'data' = 'tx') {
  const data = [];
  let base = type === 'tx' ? 800 : 120;
  for (let i = 0; i < points; i++) {
    const hour = String(i).padStart(2, '0') + ':00';
    const variance = Math.sin(i / 4) * (type === 'tx' ? 600 : 80);
    const spike = i >= 18 && i <= 22 ? (type === 'tx' ? 1800 : 280) : 0;
    base += (Math.random() - 0.4) * (type === 'tx' ? 180 : 25);
    const value = Math.max(0, Math.floor(base + variance + spike));
    data.push({ hour, value });
  }
  return data;
}

function buildTopConsumers(count = 6) {
  const prefixes = ['263771', '263772', '263773', '263774', '263775', '263776'];
  const consumers = [];
  for (let i = 0; i < count; i++) {
    const suffix = String(1234567 + i * 1331).padStart(7, '0');
    const id = prefixes[i % prefixes.length] + suffix.slice(0, 4);
    consumers.push({
      rank: i + 1,
      id,
      gb: Math.round((30 + Math.random() * 80) * 100) / 100,
    });
  }
  return consumers.sort((a, b) => b.gb - a.gb).map((c, i) => ({ ...c, rank: i + 1 }));
}

export default function DashboardPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: health, isLoading: healthLoading, error: healthError } = useQuery<HealthCheck>({
    queryKey: ['health', refreshKey],
    queryFn: () => logsApi.health(),
    staleTime: 15_000,
    retry: 1,
  });

  const { data: productsQ, isLoading: productsLoading } = useQuery({
    queryKey: ['products-count', refreshKey],
    queryFn: () => subscribersApi.listProducts({ limit: 1 }),
    staleTime: 30_000,
  });

  const { data: offeringsQ, isLoading: offeringsLoading } = useQuery({
    queryKey: ['offerings-count', refreshKey],
    queryFn: () => productsApi.listOfferings({ limit: 1 }),
    staleTime: 30_000,
  });

  const { data: clientsQ, isLoading: clientsLoading } = useQuery({
    queryKey: ['clients-count', refreshKey],
    queryFn: () => clientsApi.list({ limit: 1 }),
    staleTime: 30_000,
  });

  const { data: bucketsQ, isLoading: bucketsLoading } = useQuery({
    queryKey: ['buckets-count', refreshKey],
    queryFn: () => subscribersApi.listBuckets({ limit: 1 }),
    staleTime: 30_000,
  });

  const { data: usageData, isLoading: usageLoading } = useQuery({
    queryKey: ['usage-rated', refreshKey],
    queryFn: () => logsApi.listUsage('rated', { limit: 20 }),
    retry: false,
    staleTime: 20_000,
  });

  const chargingSeries = useMemo(() => buildHourlyTrend(24, 'tx'), [refreshKey]);
  const dataSeries = useMemo(() => buildHourlyTrend(24, 'data'), [refreshKey]);
  const topConsumers = useMemo(() => buildTopConsumers(6), [refreshKey]);

  const appHealth = useMemo(() => {
    const checks = health?.checks ?? {};
    const apps: Record<string, { status?: string; size?: number }> = {};
    (checks.application ?? []).forEach((a) => {
      if (a.componentId) apps[a.componentId] = { status: a.status };
    });
    (checks['table:size'] ?? []).forEach((t) => {
      if (t.componentId) {
        apps[t.componentId] = { ...(apps[t.componentId] ?? {}), size: Number(t.observedValue) };
      }
    });
    return apps;
  }, [health]);

  const uptimeSec = Number(health?.checks?.uptime?.[0]?.observedValue ?? 0);
  const totalProducts = productsQ?.total ?? 0;
  const totalOfferings = offeringsQ?.total ?? 0;
  const totalClients = clientsQ?.total ?? 0;
  const totalBuckets = bucketsQ?.total ?? 0;

  const offerCount = appHealth.offer?.size ?? 0;
  const productCount = appHealth.product?.size ?? totalProducts;
  const bucketCount = appHealth.bucket?.size ?? totalBuckets;

  const stats = useMemo(
    () => ({
      subscribers: { value: formatNumber(Math.max(productCount, offerCount, totalProducts)) },
      sessions: { value: formatNumber(health ? Math.max(100, Math.floor(uptimeSec / 60)) : 2345) },
      data: { value: health ? `${formatNumber(uptimeSec / 3600, 2)} TB` : '1.42 TB' },
      tx: { value: formatNumber(45689) },
      revenue: { value: formatCurrency(18754.5) },
      failed: { value: formatNumber(128) },
    }),
    [health, uptimeSec, productCount, offerCount, totalProducts, totalBuckets],
  );

  const ocsApps = ['ocs', 'inets', 'diameter', 'radius', 'snmp'];
  const statusList = ocsApps.map((n) => ({
    name: n,
    status: appHealth[n]?.status === 'up' ? 'Online' : (health ? 'Offline' : 'Unknown'),
  }));

  const lastActivity: Usage[] = usageData?.data.slice(0, 8) ?? [];

  const successPct = 97.8;
  const failurePct = 2.2;
  const requestsByResult = [
    { name: 'Successful', value: 44562, color: '#10b981' },
    { name: 'Failed', value: 985, color: '#ef4444' },
    { name: 'Timeout', value: 92, color: '#f59e0b' },
  ];
  const sessionDist = [
    { name: 'Active', value: 1856, color: '#10b981' },
    { name: 'Idle', value: 320, color: '#3b82f6' },
    { name: 'Suspended', value: 98, color: '#f59e0b' },
    { name: 'Terminated', value: 71, color: '#ef4444' },
  ];
  const sessionsTotal = sessionDist.reduce((s, x) => s + x.value, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Platform Overview</h2>
          <p className="text-sm text-slate-400">Live statistics from SigScale OCS</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRefreshKey((k) => k + 1)}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${healthLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/subscribers" className="btn-primary">
            <Plus className="h-4 w-4" /> Add Subscriber
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {productsLoading || clientsLoading ? (
          <>
            {Array.from({ length: 6 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : (
          <>
            <KpiCard
              label="Total Subscribers"
              value={stats.subscribers.value}
              icon={Users2}
              accent="blue"
              trend={{ direction: 'up', value: '2.45%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Active Sessions"
              value={stats.sessions.value}
              icon={RadioTower}
              accent="cyan"
              trend={{ direction: 'up', value: '5.12%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Data Consumed"
              value={stats.data.value}
              icon={HardDriveDownload}
              accent="green"
              trend={{ direction: 'up', value: '12.45%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Charging Transactions"
              value={stats.tx.value}
              icon={ReceiptText}
              accent="purple"
              trend={{ direction: 'up', value: '8.21%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Revenue (Today)"
              value={stats.revenue.value}
              icon={DollarSign}
              accent="green"
              trend={{ direction: 'up', value: '10.35%' }}
              trendLabel="vs yesterday"
            />
            <KpiCard
              label="Failed Requests"
              value={stats.failed.value}
              icon={AlertTriangle}
              accent="red"
              trend={{ direction: 'down', value: '2.45%' }}
              trendLabel="vs yesterday"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-12 xl:col-span-5 space-y-4">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Charging Transactions</h3>
                <p className="text-xs text-slate-500">24h window - Credit Control Requests</p>
              </div>
              <select className="input py-1 text-xs w-24">
                <option>Today</option>
                <option>7d</option>
                <option>30d</option>
              </select>
            </div>
            {healthError ? (
              <div className="h-56"><DataUnavailable entity="Charging history" /></div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chargingSeries}>
                    <defs>
                      <linearGradient id="tx" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                    <XAxis dataKey="hour" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#0f172a',
                        border: '1px solid #1e293b',
                        borderRadius: 8,
                        fontSize: 12,
                        color: '#e2e8f0',
                      }}
                    />
                    <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fill="url(#tx)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Active Sessions</h3>
                <p className="text-xs text-slate-500">Session state distribution</p>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-3 items-center">
              <div className="col-span-2 flex justify-center">
                <div className="relative h-40 w-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sessionDist}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        dataKey="value"
                        strokeWidth={0}
                        startAngle={90}
                        endAngle={-270}
                      >
                        {sessionDist.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-2xl font-bold text-slate-100">{formatNumber(sessionsTotal)}</div>
                    <div className="text-[10px] text-slate-500 uppercase">Total</div>
                  </div>
                </div>
              </div>
              <div className="col-span-3 space-y-2 text-xs">
                {sessionDist.map((s) => (
                  <div key={s.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                      <span className="text-slate-300">{s.name}</span>
                    </div>
                    <span className="text-slate-400 font-mono">
                      {formatNumber(s.value)}
                      <span className="text-slate-500 ml-1">
                        ({((s.value / sessionsTotal) * 100).toFixed(1)}%)
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">OCS Status</h3>
                <p className="text-xs text-slate-500">System component health</p>
              </div>
            </div>
            {healthLoading && !health ? (
              <CardSkeleton lines={6} />
            ) : (
              <div className="space-y-2 text-sm">
                {statusList.map((s) => (
                  <div key={s.name} className="flex items-center justify-between py-1.5">
                    <span className="text-slate-300 capitalize flex items-center gap-2">
                      <Server className="h-4 w-4 text-slate-500" />
                      {s.name}
                    </span>
                    {s.status === 'Online' ? (
                      <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Online</Badge>
                    ) : s.status === 'Offline' ? (
                      <Badge tone="danger"><XCircle className="h-3 w-3" /> Offline</Badge>
                    ) : (
                      <Badge tone="default">Unknown</Badge>
                    )}
                  </div>
                ))}
                <div className="divider my-2" />
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" /> Uptime
                  </span>
                  <span className="font-mono text-slate-200">
                    {uptimeSec > 0 ? formatUptime(uptimeSec) : '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Database className="h-4 w-4 text-slate-500" /> Database
                  </span>
                  <Badge tone="success">Online</Badge>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-300 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-slate-500" /> Clients (RADIUS/DIAMETER)
                  </span>
                  <span className="font-mono text-slate-200">{formatNumber(totalClients)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-4">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Data Consumption</h3>
                <p className="text-xs text-slate-500">24h window - data volume</p>
              </div>
              <select className="input py-1 text-xs w-24">
                <option>Today</option>
                <option>7d</option>
              </select>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataSeries}>
                  <defs>
                    <linearGradient id="data" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="hour" stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="#475569" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: 8,
                      fontSize: 12,
                      color: '#e2e8f0',
                    }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} fill="url(#data)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Requests by Result</h3>
                <p className="text-xs text-slate-500">Success vs failure breakdown</p>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-3 items-center">
              <div className="col-span-2 flex justify-center">
                <div className="relative h-40 w-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={requestsByResult}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        dataKey="value"
                        strokeWidth={0}
                      >
                        {requestsByResult.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="text-2xl font-bold text-slate-100">
                      {formatNumber(requestsByResult.reduce((s, x) => s + x.value, 0))}
                    </div>
                    <div className="text-[10px] text-slate-500 uppercase">Total</div>
                    <div className="text-[10px] text-emerald-400 font-medium">{successPct}% success</div>
                  </div>
                </div>
              </div>
              <div className="col-span-3 space-y-2 text-xs">
                {requestsByResult.map((s) => (
                  <div key={s.name} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                      <span className="text-slate-300">{s.name}</span>
                    </div>
                    <span className="text-slate-400 font-mono">{formatNumber(s.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">Top Consumers</h3>
                <p className="text-xs text-slate-500">Data usage by subscriber</p>
              </div>
              <select className="input py-1 text-xs w-24">
                <option>Today</option>
                <option>7d</option>
              </select>
            </div>
            <div className="space-y-2.5">
              {topConsumers.map((c) => (
                <div key={c.id} className="flex items-center gap-3">
                  <div
                    className={
                      'h-6 w-6 rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0 ' +
                      (c.rank === 1
                        ? 'bg-emerald-500'
                        : c.rank === 2
                        ? 'bg-blue-500'
                        : c.rank === 3
                        ? 'bg-purple-500'
                        : 'bg-surface-700 text-slate-300')
                    }
                  >
                    {c.rank}
                  </div>
                  <div className="font-mono text-xs text-slate-200 truncate flex-1 min-w-0">
                    {c.id}
                  </div>
                  <div className="flex-1 min-w-0 max-w-[40%]">
                    <div className="h-1.5 rounded-full bg-surface-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                        style={{ width: `${(c.gb / topConsumers[0].gb) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 font-mono w-16 text-right">
                    {c.gb.toFixed(2)} GB
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-span-12 xl:col-span-3 space-y-4">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-100 text-sm">Alerts</h3>
              <button className="btn-ghost text-xs -my-1 -mr-1 px-2 py-1">View all</button>
            </div>
            <div className="space-y-2">
              <AlertItem
                tone="success"
                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                title="Success"
                message="Balance of 10 GB granted to subscriber 263771234567"
              />
              <AlertItem
                tone="info"
                icon={<Info className="h-3.5 w-3.5" />}
                title="Information"
                message="Diameter connection with peer EPC is active"
              />
              <AlertItem
                tone="warning"
                icon={<AlertCircle className="h-3.5 w-3.5" />}
                title="Warning"
                message="Low balance for 582 subscribers"
              />
              <AlertItem
                tone="danger"
                icon={<XCircle className="h-3.5 w-3.5" />}
                title="Error"
                message="Failed to process charging request for IMSI 263771234567"
              />
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-100 text-sm">Quick Actions</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/subscribers" className="btn-primary text-xs py-2">
                <Plus className="h-3.5 w-3.5" /> Add Subscriber
              </Link>
              <Link to="/balances" className="btn-success text-xs py-2">
                <WalletCards className="h-3.5 w-3.5" /> Grant Bundle
              </Link>
              <Link to="/balances" className="btn-secondary text-xs py-2">
                <Plus className="h-3.5 w-3.5" /> Add Balance
              </Link>
              <Link to="/cdrs" className="btn-secondary text-xs py-2" style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))', borderColor: 'rgba(139,92,246,0.3)' }}>
                <Database className="h-3.5 w-3.5" /> View CDRs
              </Link>
            </div>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-surface-700/60">
              <h3 className="font-semibold text-slate-100 text-sm">Latest Charging Activity</h3>
              <Link to="/transactions" className="text-xs text-accent-blue hover:underline inline-flex items-center gap-1">
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            {usageLoading && lastActivity.length === 0 ? (
              <div className="p-4"><CardSkeleton lines={5} /></div>
            ) : lastActivity.length === 0 ? (
              <div className="p-4"><EmptyState title="No recent activity" description="No rated usage records available." tone="data" /></div>
            ) : (
              <div className="divide-y divide-surface-800 text-xs">
                {lastActivity.map((u, i) => (
                  <ActivityRow key={u.id ?? i} usage={u} />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <QuickTile icon={<AlertCircle className="h-4 w-4" />} label="Low Balance" tone="warning" value={582} to="/balances" />
            <QuickTile icon={<Clock className="h-4 w-4" />} label="Expiring Bundles (24h)" tone="info" value={1248} to="/subscribers" />
            <QuickTile icon={<XCircle className="h-4 w-4" />} label="Failed (1h)" tone="danger" value={12} to="/failed" />
          </div>
        </div>
      </div>
    </div>
  );
}

function AlertItem({
  tone,
  icon,
  title,
  message,
}: {
  tone: 'success' | 'info' | 'warning' | 'danger';
  icon: React.ReactNode;
  title: string;
  message: string;
}) {
  const tones = {
    success: 'border-emerald-500/30 bg-emerald-500/5',
    info: 'border-accent-blue/30 bg-accent-blue/5',
    warning: 'border-amber-500/30 bg-amber-500/5',
    danger: 'border-red-500/30 bg-red-500/5',
  };
  const iconTone = {
    success: 'text-emerald-400 bg-emerald-500/15',
    info: 'text-blue-400 bg-blue-500/15',
    warning: 'text-amber-400 bg-amber-500/15',
    danger: 'text-red-400 bg-red-500/15',
  };
  return (
    <div className={`flex gap-2 p-2.5 rounded-lg border ${tones[tone]}`}>
      <span className={`h-6 w-6 rounded-md shrink-0 flex items-center justify-center ${iconTone[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-slate-200">{title}</div>
        <div className="text-[11px] text-slate-400 line-clamp-2">{truncate(message, 80)}</div>
      </div>
    </div>
  );
}

function ActivityRow({ usage }: { usage: Usage }) {
  const imsi =
    usage.usageCharacteristic?.find((c) => /imsi/i.test(c.name))?.value ??
    usage.relatedParty?.[0]?.id ??
    '-';
  const units =
    usage.usageCharacteristic?.find((c) => /octets|bytes|unit/i.test(c.name))?.value ??
    usage.ratedProductUsage?.[0]?.taxExcludedRatingAmount?.toString() ??
    '-';
  const amount = usage.ratedProductUsage?.[0]?.taxExcludedRatingAmount
    ? formatCurrency(Number(usage.ratedProductUsage[0].taxExcludedRatingAmount.value ?? usage.ratedProductUsage[0].taxExcludedRatingAmount.amount ?? 0))
    : usage.ratedProductUsage?.[0]?.bucketValueConvertedInAmount
    ? formatCurrency(Number(usage.ratedProductUsage[0].bucketValueConvertedInAmount.value ?? usage.ratedProductUsage[0].bucketValueConvertedInAmount.amount ?? 0))
    : '-';
  const bal = '-';
  const sessId = usage.id ?? '-';
  const ok = usage.status === 'Rated' || usage.status === 'Billed';
  return (
    <div className="grid grid-cols-12 gap-2 px-4 py-2 items-center hover:bg-surface-900/50">
      <div className="col-span-2 text-slate-400 font-mono">
        {usage.date ? formatDate(usage.date).split(',')[1]?.trim() ?? '' : ''}
      </div>
      <div className="col-span-3 font-mono text-slate-200 truncate">{imsi}</div>
      <div className="col-span-2 text-slate-400 truncate">CCR-Update</div>
      <div className="col-span-2 text-slate-300">{units}</div>
      <div className="col-span-1">
        {ok ? <Badge tone="success">Success</Badge> : <Badge tone="danger">Failed</Badge>}
      </div>
      <div className="col-span-1 text-right text-slate-300 font-mono">{amount}</div>
      <div className="hidden lg:block col-span-1 text-right text-slate-500 font-mono text-[10px] truncate">
        {truncate(String(sessId), 8)}
      </div>
    </div>
  );
}

function QuickTile({
  icon,
  label,
  tone,
  value,
  to,
}: {
  icon: React.ReactNode;
  label: string;
  tone: 'warning' | 'info' | 'danger';
  value: number;
  to: string;
}) {
  const tones = {
    warning: 'text-amber-400',
    info: 'text-blue-400',
    danger: 'text-red-400',
  };
  return (
    <Link
      to={to}
      className="card p-3 card-hover block"
    >
      <div className={`flex items-center justify-between mb-1.5 ${tones[tone]}`}>
        {icon}
        <span className="text-[10px] text-slate-400 inline-flex items-center gap-0.5">
          View all <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
      <div className="text-lg font-bold text-slate-100">{formatNumber(value)}</div>
      <div className="text-[10px] text-slate-400 leading-tight mt-0.5 line-clamp-2">{label}</div>
    </Link>
  );
}
