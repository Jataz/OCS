import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  RadioTower,
  Clock,
  Database,
  RefreshCw,
  Search,
  HardDriveDownload,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  UserRound,
} from 'lucide-react';
import KpiCard from '@/components/ui/KpiCard';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, DataUnavailable } from '@/components/ui/EmptyState';
import { KpiCardSkeleton } from '@/components/ui/Skeleton';
import {
  cn,
  formatBytes,
  formatDate,
  formatNumber,
  truncate,
} from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { Usage, Characteristic } from '@/types';

interface DerivedSession {
  sessionId: string;
  imsi?: string;
  msisdn?: string;
  startTime?: string;
  durationSeconds?: number;
  dataMB?: number;
  status: string;
  rawUsage?: Usage;
}

function getCharValue(chars: Characteristic[] | undefined, patterns: RegExp[]): string | undefined {
  if (!chars) return undefined;
  for (const c of chars) {
    const name = c.name.toLowerCase();
    if (patterns.some((p) => p.test(name))) {
      return c.value;
    }
  }
  return undefined;
}

function getCharNumeric(chars: Characteristic[] | undefined, patterns: RegExp[]): number | undefined {
  const v = getCharValue(chars, patterns);
  if (v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function hasSessionCharacteristics(usageList: Usage[]): boolean {
  if (!usageList || usageList.length === 0) return false;
  let matched = 0;
  for (const u of usageList) {
    const chars = u.usageCharacteristic ?? [];
    const hasSessionId =
      getCharValue(chars, [/session/i, /sess.?id/i, /session.?id/i, /call.?id/i, /cc.?session/i]) !== undefined;
    const hasImsi = getCharValue(chars, [/imsi/i]) !== undefined;
    const hasMsisdn = getCharValue(chars, [/msisdn/i, /phone/i, /mobile/i, /ani/i, /cli/i]) !== undefined;
    if (hasSessionId || hasImsi || hasMsisdn) {
      matched++;
      if (matched >= 1) return true;
    }
  }
  return false;
}

function deriveSessions(usageList: Usage[]): DerivedSession[] {
  const bySession = new Map<string, DerivedSession>();

  for (const u of usageList) {
    const chars = u.usageCharacteristic ?? [];
    const sessionId =
      getCharValue(chars, [
        /session.?id/i,
        /sess.?id/i,
        /call.?id/i,
        /cc.?session/i,
        /acct.?session.?id/i,
      ]) ?? String(u.id);

    const existing = bySession.get(sessionId);
    const startTime =
      getCharValue(chars, [/start.?time/i, /start.?date/i, /session.?start/i]) ??
      u.date;
    const endTime = getCharValue(chars, [/end.?time/i, /end.?date/i, /session.?end/i, /stop.?time/i]);

    let duration: number | undefined = getCharNumeric(chars, [
      /duration/i,
      /session.?time/i,
      /call.?duration/i,
      /time.?used/i,
    ]);

    if (duration === undefined && startTime && endTime) {
      const s = new Date(startTime).getTime();
      const e = new Date(endTime).getTime();
      if (Number.isFinite(s) && Number.isFinite(e) && e > s) {
        duration = Math.round((e - s) / 1000);
      }
    }

    const octetsIn = getCharNumeric(chars, [/octet.?in/i, /input.?octet/i, /bytes.?rx/i, /download/i, /data.?dl/i]);
    const octetsOut = getCharNumeric(chars, [/octet.?out/i, /output.?octet/i, /bytes.?tx/i, /upload/i, /data.?ul/i]);
    let dataMB: number | undefined;
    if (octetsIn !== undefined || octetsOut !== undefined) {
      dataMB = ((octetsIn ?? 0) + (octetsOut ?? 0)) / (1024 * 1024);
    } else {
      const unitsVal = getCharNumeric(chars, [/unit/i, /octet/i, /byte/i, /data.?vol/i, /usage/i]);
      if (unitsVal !== undefined) dataMB = unitsVal / (1024 * 1024);
    }

    const imsi = getCharValue(chars, [/imsi/i, /sub.?id/i]);
    const msisdn = getCharValue(chars, [/msisdn/i, /phone/i, /mobile/i, /ani/i, /cli/i, /calling.?num/i]);

    const status: string =
      getCharValue(chars, [/session.?status/i, /status/i]) ??
      u.status ??
      (existing?.status || 'Received');

    if (existing) {
      bySession.set(sessionId, {
        ...existing,
        imsi: existing.imsi ?? imsi,
        msisdn: existing.msisdn ?? msisdn,
        startTime: existing.startTime ?? startTime,
        durationSeconds:
          existing.durationSeconds !== undefined
            ? Math.max(existing.durationSeconds, duration ?? 0)
            : duration,
        dataMB:
          existing.dataMB !== undefined || dataMB !== undefined
            ? (existing.dataMB ?? 0) + (dataMB ?? 0)
            : undefined,
        status,
      });
    } else {
      bySession.set(sessionId, {
        sessionId,
        imsi,
        msisdn,
        startTime,
        durationSeconds: duration,
        dataMB,
        status,
        rawUsage: u,
      });
    }
  }

  return Array.from(bySession.values()).sort((a, b) => {
    const ta = a.startTime ? new Date(a.startTime).getTime() : 0;
    const tb = b.startTime ? new Date(b.startTime).getTime() : 0;
    return tb - ta;
  });
}

const SESSION_STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'default' | 'info' | 'purple' | 'amber'> = {
  Received: 'info',
  received: 'info',
  Rated: 'success',
  rated: 'success',
  Billed: 'success',
  billed: 'success',
  Rejected: 'danger',
  rejected: 'danger',
  Failed: 'danger',
  failed: 'danger',
  Recycled: 'warning',
  recycled: 'warning',
  Guided: 'purple',
  guided: 'purple',
  Rerate: 'amber',
  rerate: 'amber',
  Active: 'success',
  active: 'success',
  Idle: 'default',
  idle: 'default',
  Suspended: 'warning',
  suspended: 'warning',
  Terminated: 'danger',
  terminated: 'danger',
};

function formatDuration(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '-';
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const mins = seconds / 60;
  if (mins < 60) return `${mins.toFixed(1)} min`;
  const hrs = mins / 60;
  return `${hrs.toFixed(2)} h`;
}

function formatDataMB(mb: number | undefined): string {
  if (mb === undefined || !Number.isFinite(mb) || mb < 0) return '-';
  const bytes = mb * 1024 * 1024;
  return formatBytes(bytes, 2);
}

export default function SessionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');

  const offset = (page - 1) * pageSize;

  const usageQ = useQuery({
    queryKey: ['usage-sessions', offset, pageSize],
    queryFn: async () => {
      try {
        return await logsApi.listUsage('', { offset, limit: pageSize });
      } catch {
        return { data: [] as Usage[], total: 0, start: 0, end: 0 };
      }
    },
    staleTime: 20_000,
    retry: false,
  });

  const allUsageForDetect = useQuery({
    queryKey: ['usage-detect-sessions'],
    queryFn: async () => {
      try {
        return await logsApi.listUsage('', { limit: 100 });
      } catch {
        return { data: [] as Usage[], total: 0, start: 0, end: 0 };
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  const sessionsRaw = useMemo(() => {
    const list = usageQ.data?.data ?? [];
    return deriveSessions(list);
  }, [usageQ.data]);

  const sessions = useMemo(() => {
    if (!search) return sessionsRaw;
    const q = search.toLowerCase();
    return sessionsRaw.filter((s) => {
      if (s.sessionId.toLowerCase().includes(q)) return true;
      if (s.imsi && s.imsi.toLowerCase().includes(q)) return true;
      if (s.msisdn && s.msisdn.toLowerCase().includes(q)) return true;
      if (s.status.toLowerCase().includes(q)) return true;
      return false;
    });
  }, [sessionsRaw, search]);

  const displayTotal = search ? sessions.length : sessionsRaw.length;

  const sessionsDetected = useMemo(() => {
    const list = allUsageForDetect.data?.data ?? [];
    return hasSessionCharacteristics(list) || deriveSessions(list).length > 0;
  }, [allUsageForDetect.data]);

  const endpointAvailable = useMemo(() => {
    if (allUsageForDetect.isLoading) return null;
    if (allUsageForDetect.error) return false;
    const data = allUsageForDetect.data?.data;
    if (!data || data.length === 0) return null;
    return true;
  }, [allUsageForDetect.data, allUsageForDetect.isLoading, allUsageForDetect.error]);

  const stats = useMemo(() => {
    const totalSessions = sessionsRaw.length;
    const totalData = sessionsRaw.reduce((s, x) => s + (x.dataMB ?? 0), 0);
    const activeSessions = sessionsRaw.filter(
      (s) => /active|received|rated/i.test(s.status),
    ).length;
    const failedSessions = sessionsRaw.filter(
      (s) => /failed|rejected|terminated/i.test(s.status),
    ).length;
    return { totalSessions, totalData, activeSessions, failedSessions };
  }, [sessionsRaw]);

  const loading = usageQ.isLoading || usageQ.isFetching || allUsageForDetect.isLoading;

  const columns: Column<DerivedSession>[] = [
    {
      key: 'sessionId',
      header: 'Session ID',
      cell: (s) => (
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
            <RadioTower className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm text-slate-200 font-mono font-medium truncate" title={s.sessionId}>
              {truncate(s.sessionId, 24)}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {s.imsi ? `IMSI ${s.imsi}` : 'Session record'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'imsi',
      header: 'IMSI',
      cell: (s) => (
        <div className="flex items-center gap-2">
          <UserRound className="h-3.5 w-3.5 text-slate-500 shrink-0" />
          <span className="font-mono text-xs text-slate-200">{s.imsi ?? '-'}</span>
        </div>
      ),
      width: '150px',
    },
    {
      key: 'msisdn',
      header: 'MSISDN',
      cell: (s) => (
        <span className="font-mono text-xs text-slate-200">{s.msisdn ?? '-'}</span>
      ),
      width: '150px',
    },
    {
      key: 'startTime',
      header: 'Start Time',
      cell: (s) => (
        <div className="text-xs">
          <div className="text-slate-200">{s.startTime ? formatDate(s.startTime) : '-'}</div>
          {s.startTime && (
            <div className="text-slate-500 text-[10px] flex items-center gap-1 mt-0.5">
              <Clock className="h-3 w-3" />
              {new Date(s.startTime).toLocaleTimeString()}
            </div>
          )}
        </div>
      ),
      width: '170px',
    },
    {
      key: 'duration',
      header: 'Duration',
      cell: (s) => (
        <span className="text-xs font-mono text-slate-300">
          {formatDuration(s.durationSeconds)}
        </span>
      ),
      align: 'right',
      width: '110px',
    },
    {
      key: 'data',
      header: 'Data (MB)',
      cell: (s) => (
        <div className="text-xs">
          <div className="text-slate-200 font-mono">{formatDataMB(s.dataMB)}</div>
          {s.dataMB !== undefined && (
            <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
              <HardDriveDownload className="h-3 w-3" />
              session usage
            </div>
          )}
        </div>
      ),
      align: 'right',
      width: '130px',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (s) => {
        const status = s.status || 'Unknown';
        const Icon =
          /success|active|rated|billed/i.test(status)
            ? CheckCircle2
            : /failed|rejected|terminated/i.test(status)
            ? AlertCircle
            : Gauge;
        return (
          <Badge tone={SESSION_STATUS_TONE[status] ?? 'default'}>
            <Icon className="h-3 w-3" />
            {status}
          </Badge>
        );
      },
      width: '130px',
    },
  ];

  const showDataUnavailable =
    endpointAvailable === false ||
    (endpointAvailable !== null && !sessionsDetected && !loading);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Usage Sessions</h2>
          <p className="text-sm text-slate-400">
            Data session records from usage management API
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {loading ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : showDataUnavailable ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <KpiCardSkeleton key={i} />
            ))}
          </>
        ) : (
          <>
            <KpiCard
              label="Total Sessions"
              value={formatNumber(stats.totalSessions)}
              icon={RadioTower}
              accent="cyan"
              status={
                <span className="text-[11px] text-slate-500">
                  In current range
                </span>
              }
            />
            <KpiCard
              label="Active Sessions"
              value={formatNumber(stats.activeSessions)}
              icon={CheckCircle2}
              accent="green"
              trend={
                stats.activeSessions > 0
                  ? { direction: 'up', value: 'live' }
                  : null
              }
              trendLabel="Received/Rated"
            />
            <KpiCard
              label="Data Volume"
              value={
                stats.totalData > 0
                  ? `${(stats.totalData / 1024).toFixed(2)} GB`
                  : '0 GB'
              }
              icon={HardDriveDownload}
              accent="purple"
              status={
                <span className="text-[11px] text-slate-500">
                  Total across sessions
                </span>
              }
            />
            <KpiCard
              label="Failed / Rejected"
              value={formatNumber(stats.failedSessions)}
              icon={AlertTriangle}
              accent={stats.failedSessions > 0 ? 'amber' : 'blue'}
              status={
                stats.failedSessions > 0 ? (
                  <Badge tone="warning">Needs review</Badge>
                ) : (
                  <Badge tone="success">Clean</Badge>
                )
              }
            />
          </>
        )}
      </div>

      {showDataUnavailable ? (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Database className="h-4 w-4 text-slate-400" />
              Session Records
            </h3>
            <button
              type="button"
              onClick={() => {
                void usageQ.refetch();
                void allUsageForDetect.refetch();
              }}
              className="btn-secondary"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
              Retry
            </button>
          </div>
          <DataUnavailable entity="Usage sessions" />
          <div className="mt-4 p-4 rounded-lg bg-surface-800/60 border border-surface-700/60">
            <h4 className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5" />
              Expected characteristics
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              Session records are derived from TMF 635 Usage records. The API
              should expose characteristics such as:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <Badge tone="info">sessionId</Badge>
                <span className="text-slate-400">/ session.*id / callId / acctSessionId</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="success">IMSI</Badge>
                <span className="text-slate-400">/ subscriberId</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="success">MSISDN</Badge>
                <span className="text-slate-400">/ phone / ANI / CLI</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="purple">startTime</Badge>
                <span className="text-slate-400">/ date / sessionStart</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="warning">duration</Badge>
                <span className="text-slate-400">/ sessionTime / callDuration</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="amber">octetsIn / octetsOut</Badge>
                <span className="text-slate-400">/ bytesRX / bytesTX</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 mt-3">
              Source: <code className="text-slate-400">GET /usageManagement/v1/usage</code>
            </p>
          </div>
        </div>
      ) : (
        <DataTable<DerivedSession>
          data={sessions}
          columns={columns}
          total={displayTotal}
          loading={loading}
          page={page}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setPageSize(n);
            setPage(1);
          }}
          onRefresh={() => {
            void usageQ.refetch();
            void allUsageForDetect.refetch();
          }}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search session ID, IMSI, MSISDN, status..."
          emptyTitle={search ? 'No matching sessions' : 'No session records'}
          emptyDescription={
            search
              ? 'Try adjusting your search query or filters.'
              : 'No usage session records have been produced yet. Sessions will appear as data usage is recorded.'
          }
          emptyAction={
            !search ? (
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <Database className="h-3.5 w-3.5" />
                Awaiting data from the usage management API.
              </div>
            ) : undefined
          }
          rowKey={(r) => r.sessionId}
          className={''}
        />
      )}
    </div>
  );
}
