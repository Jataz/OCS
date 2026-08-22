import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ScrollText,
  AlertTriangle,
  Info as InfoIcon,
  CheckCircle2,
  RefreshCw,
  Filter,
  Search,
} from 'lucide-react';
import KpiCard from '@/components/ui/KpiCard';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn, formatDate, formatNumber, truncate } from '@/utils/cn';
import { logsApi } from '@/api/logs';
import type { LogEntry, PaginatedResponse } from '@/types';

type LogTab = 'access' | 'accounting' | 'balance' | 'http';
type SeverityFilter = 'all' | 'error' | 'warn' | 'info';

interface ParsedLogRow {
  timestamp: string;
  level: string;
  source: string;
  message: string;
  raw: string;
  isPlainText: boolean;
}

type LogPaginated = PaginatedResponse<LogEntry | string>;

const TABS: { key: LogTab; label: string; description: string }[] = [
  { key: 'access', label: 'Access', description: 'Authentication & authorization events' },
  { key: 'accounting', label: 'Accounting', description: 'Billing & usage accounting records' },
  { key: 'balance', label: 'Balance', description: 'Balance management operations' },
  { key: 'http', label: 'HTTP', description: 'REST API request/response logs' },
];

const SEVERITY_LEVELS = ['error', 'warn', 'info', 'debug', 'notice', 'alert', 'emerg', 'critical'] as const;

function classifyLevel(level: string): 'error' | 'warn' | 'info' | 'default' {
  const l = level.toLowerCase();
  if (l.includes('error') || l.includes('err') || l.includes('fail') || l.includes('emerg') || l.includes('crit') || l.includes('alert')) return 'error';
  if (l.includes('warn')) return 'warn';
  if (l.includes('info') || l.includes('notice') || l.includes('debug')) return 'info';
  return 'default';
}

function levelBadgeTone(level: string): 'danger' | 'warning' | 'info' | 'default' {
  const classified = classifyLevel(level);
  if (classified === 'error') return 'danger';
  if (classified === 'warn') return 'warning';
  if (classified === 'info') return 'info';
  return 'default';
}

function parsePlainTextLine(line: string): ParsedLogRow {
  const parts = line.split(/\s+/);
  let timestamp = '';
  let level = '';
  let source = '';
  let message = '';

  const dateRegex = /^\d{4}[-/]\d{2}[-/]\d{2}[T ]\d{2}:\d{2}/;
  const timeRegex = /^\d{2}:\d{2}:\d{2}/;
  let idx = 0;

  if (parts[idx] && dateRegex.test(parts[idx])) {
    timestamp = parts[idx];
    idx++;
    if (parts[idx] && timeRegex.test(parts[idx])) {
      timestamp += ' ' + parts[idx];
      idx++;
    }
  } else if (parts[idx] && timeRegex.test(parts[idx])) {
    timestamp = parts[idx];
    idx++;
  }

  if (parts[idx]) {
    const upper = parts[idx].toUpperCase();
    if (SEVERITY_LEVELS.some((s) => upper.includes(s.toUpperCase()))) {
      level = parts[idx];
      idx++;
    }
  }

  if (parts[idx] && !parts[idx].startsWith('"')) {
    const candidate = parts[idx];
    if (/^[\w.-]+(\[\d+\])?$/.test(candidate) || candidate.includes(':') || candidate.includes('/')) {
      source = candidate.replace(/:$/, '');
      idx++;
    }
  }

  message = parts.slice(idx).join(' ');

  return {
    timestamp: timestamp || '-',
    level: level || '-',
    source: source || '-',
    message: message || line,
    raw: line,
    isPlainText: true,
  };
}

function normalizeEntry(entry: LogEntry | string, idx: number): ParsedLogRow {
  void idx;
  if (typeof entry === 'string') {
    return parsePlainTextLine(entry);
  }
  return {
    timestamp: entry.timestamp || '-',
    level: entry.level || '-',
    source: entry.source || '-',
    message: entry.message || JSON.stringify(entry),
    raw: JSON.stringify(entry),
    isPlainText: false,
  };
}

export default function AuditLogsPage() {
  const initialTab: LogTab = (() => {
    try {
      const p = window.location.pathname;
      if (p.endsWith('/logs/accounting')) return 'accounting';
      if (p.endsWith('/logs/balance')) return 'balance';
      if (p.endsWith('/logs/http')) return 'http';
    } catch {
      /* noop */
    }
    return 'access';
  })();
  const [tab, setTab] = useState<LogTab>(initialTab);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState<SeverityFilter>('all');
  const [refreshKey, setRefreshKey] = useState(0);

  const offset = (page - 1) * pageSize;

  const q = useQuery<LogPaginated>({
    queryKey: ['logs', tab, offset, pageSize, refreshKey],
    queryFn: () => logsApi.accessLog(tab, { offset, limit: pageSize }),
    staleTime: 10_000,
    retry: 1,
  });

  const allRows: ParsedLogRow[] = useMemo(() => {
    const data = q.data?.data as (LogEntry | string)[] | undefined;
    return (data ?? []).map((e, i) => normalizeEntry(e, i));
  }, [q.data]);

  const filteredRows = useMemo(() => {
    let rows = allRows;
    if (severity !== 'all') {
      rows = rows.filter((r: ParsedLogRow) => classifyLevel(r.level) === severity);
    }
    if (search.trim()) {
      const s = search.toLowerCase();
      rows = rows.filter((r: ParsedLogRow) =>
        r.raw.toLowerCase().includes(s) ||
        r.message.toLowerCase().includes(s) ||
        r.source.toLowerCase().includes(s) ||
        r.timestamp.toLowerCase().includes(s),
      );
    }
    return rows;
  }, [allRows, severity, search]);

  const stats = useMemo(() => {
    let events = 0;
    let errors = 0;
    let warnings = 0;
    let info = 0;
    for (const r of allRows) {
      events++;
      const c = classifyLevel(r.level);
      if (c === 'error') errors++;
      else if (c === 'warn') warnings++;
      else if (c === 'info') info++;
    }
    return { events, errors, warnings, info };
  }, [allRows]);

  const qTotal = (q.data?.total as number | undefined) ?? 0;
  const totalPages = Math.max(1, Math.ceil(qTotal / pageSize));
  const start = filteredRows.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, qTotal);
  const isLoading = q.isLoading || q.isFetching;
  const hasData = filteredRows.length > 0;
  const qDataArr = q.data?.data as (LogEntry | string)[] | undefined;
  const rawEmpty = !isLoading && (!q.data || !qDataArr || qDataArr.length === 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-accent-blue" />
            Audit Logs
          </h2>
          <p className="text-sm text-slate-400">System events and diagnostic records</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          label="Today Events"
          value={formatNumber(stats.events)}
          icon={ScrollText}
          accent="blue"
          loading={isLoading}
        />
        <KpiCard
          label="Errors"
          value={formatNumber(stats.errors)}
          icon={AlertTriangle}
          accent="red"
          loading={isLoading}
        />
        <KpiCard
          label="Warnings"
          value={formatNumber(stats.warnings)}
          icon={InfoIcon}
          accent="amber"
          loading={isLoading}
        />
        <KpiCard
          label="Info"
          value={formatNumber(stats.info)}
          icon={CheckCircle2}
          accent="green"
          loading={isLoading}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-surface-700/60">
          <div className="flex overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={cn(
                  'px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                  tab === t.key
                    ? 'border-accent-blue text-accent-blue bg-accent-blue/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-surface-800/50',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="px-5 py-2 bg-surface-900/50 border-t border-surface-700/40">
            <p className="text-xs text-slate-500">
              {TABS.find((t) => t.key === tab)?.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-surface-700/60 bg-surface-900/30">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search logs..."
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-slate-500" />
              <label className="text-xs text-slate-400">Severity</label>
            </div>
            <select
              className="input py-1.5 text-xs w-32"
              value={severity}
              onChange={(e) => {
                setSeverity(e.target.value as SeverityFilter);
                setPage(1);
              }}
            >
              <option value="all">All Levels</option>
              <option value="error">Error</option>
              <option value="warn">Warning</option>
              <option value="info">Info</option>
            </select>
          </div>
        </div>

        {rawEmpty ? (
          <div className="p-6">
            <EmptyState
              tone="data"
              title="Data unavailable"
              description="Log endpoint returned no entries"
            />
          </div>
        ) : !hasData ? (
          <div className="p-6">
            <EmptyState
              tone="search"
              title="No matching log entries"
              description="Try adjusting your search or severity filter."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-900/50">
                  <th className="table-th w-48">Timestamp</th>
                  <th className="table-th w-28">Level</th>
                  <th className="table-th w-48">Source</th>
                  <th className="table-th">Message</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row: ParsedLogRow, i: number) => (
                  <tr
                    key={i}
                    className="hover:bg-surface-900/50 transition-colors"
                  >
                    <td className="table-td font-mono text-xs whitespace-nowrap text-slate-400">
                      {row.timestamp !== '-' && !row.isPlainText
                        ? formatDate(row.timestamp)
                        : row.timestamp}
                    </td>
                    <td className="table-td whitespace-nowrap">
                      <Badge tone={levelBadgeTone(row.level)}>
                        {row.level.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="table-td font-mono text-xs whitespace-nowrap text-slate-300">
                      {row.source}
                    </td>
                    <td
                      className={cn(
                        'table-td text-sm leading-relaxed',
                        row.isPlainText && 'font-mono text-xs whitespace-pre-wrap break-words',
                      )}
                    >
                      <span className="text-slate-300">
                        {truncate(row.message, 500)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 border-t border-surface-700/60 text-sm">
          <div className="text-slate-400">
            Showing{' '}
            <span className="text-slate-200 font-medium">{formatNumber(start)}</span>
            {' - '}
            <span className="text-slate-200 font-medium">{formatNumber(end)}</span>
            {' of '}
            <span className="text-slate-200 font-medium">
              {formatNumber(qTotal)}
            </span>{' '}
            entries
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Rows</label>
              <select
                className="input py-1 w-24 text-xs"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[20, 50, 100, 200].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1">
              <button
                className="btn-icon h-8 w-8"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
              >
                <span className="text-xs">‹</span>
              </button>
              <span className="text-xs text-slate-400 w-20 text-center">
                Page {page} / {formatNumber(totalPages)}
              </span>
              <button
                className="btn-icon h-8 w-8"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
              >
                <span className="text-xs">›</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
