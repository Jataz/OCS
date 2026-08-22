import { useState } from 'react';
import { toast } from 'sonner';
import {
  Activity,
  Server,
  FileBarChart,
  Download,
  Users2,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Info,
  FileSpreadsheet,
  FileText,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

type ReportFormat = 'csv' | 'pdf';

type ReportDefinition = {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accent: 'blue' | 'cyan' | 'green' | 'amber' | 'red' | 'purple';
  tagline: string;
  sample: string[];
};

const REPORTS: ReportDefinition[] = [
  {
    id: 'subscribers-summary',
    title: 'Subscribers Summary',
    description:
      'Aggregated inventory view of all subscribers, product statuses, balances and lifecycle counts.',
    icon: Users2,
    accent: 'blue',
    tagline: 'Subscriber base snapshot',
    sample: ['Active subscribers', 'Suspended accounts', 'Expiring bundles (7d)', 'Avg balance'],
  },
  {
    id: 'revenue-by-product',
    title: 'Revenue by Product',
    description:
      'Revenue attribution across product offerings, including rated usage, one-off charges and recurring fees.',
    icon: DollarSign,
    accent: 'green',
    tagline: 'Financial breakdown',
    sample: ['Top products by revenue', 'Recurring vs usage', 'Refund & credit notes', 'ARPU trend'],
  },
  {
    id: 'usage-trends',
    title: 'Usage Trends',
    description:
      'Time series of data, voice, SMS and event-based usage split by subscriber cohort and rating groups.',
    icon: TrendingUp,
    accent: 'cyan',
    tagline: 'Volume & velocity analysis',
    sample: ['Peak hour analysis', 'Data vs voice mix', 'Top usage buckets', 'Daily active users'],
  },
  {
    id: 'failed-requests-audit',
    title: 'Failed Requests Audit',
    description:
      'Diameter/RADIUS/NRF failure codes, error rates by peer, retry impact and root-cause distribution.',
    icon: AlertTriangle,
    accent: 'red',
    tagline: 'Error diagnosis',
    sample: ['Top failure codes', 'Affected peers', 'Failure rate (1h)', 'Correlated sessions'],
  },
];

const accentBg: Record<ReportDefinition['accent'], string> = {
  blue: 'bg-blue-500/15 text-blue-400',
  cyan: 'bg-cyan-500/15 text-cyan-400',
  green: 'bg-emerald-500/15 text-emerald-400',
  amber: 'bg-amber-500/15 text-amber-400',
  red: 'bg-red-500/15 text-red-400',
  purple: 'bg-purple-500/15 text-purple-400',
};

const accentBtn: Record<ReportDefinition['accent'], string> = {
  blue: 'hover:bg-blue-500/15 hover:text-blue-400',
  cyan: 'hover:bg-cyan-500/15 hover:text-cyan-400',
  green: 'hover:bg-emerald-500/15 hover:text-emerald-400',
  amber: 'hover:bg-amber-500/15 hover:text-amber-400',
  red: 'hover:bg-red-500/15 hover:text-red-400',
  purple: 'hover:bg-purple-500/15 hover:text-purple-400',
};

function ReportCard({
  report,
  onExport,
}: {
  report: ReportDefinition;
  onExport: (format: ReportFormat) => void;
}) {
  const Icon = report.icon;
  return (
    <div className="card p-5 card-hover h-full flex flex-col">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div
            className={cn(
              'shrink-0 h-12 w-12 rounded-xl flex items-center justify-center',
              accentBg[report.accent],
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-slate-100 mb-1">{report.title}</h3>
            <p className="text-xs text-slate-500">{report.tagline}</p>
          </div>
        </div>
        <Badge tone="info" className="shrink-0">
          <FileBarChart className="h-3 w-3" /> Report
        </Badge>
      </div>

      <p className="text-sm text-slate-400 leading-relaxed mb-4">{report.description}</p>

      <div className="mb-5 rounded-lg border border-surface-700/50 bg-surface-900/40 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Sample Metrics
        </div>
        <ul className="space-y-1.5">
          {report.sample.map((s) => (
            <li key={s} className="flex items-center gap-2 text-xs text-slate-300">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full shrink-0',
                  report.accent === 'green'
                    ? 'bg-emerald-500'
                    : report.accent === 'red'
                    ? 'bg-red-500'
                    : report.accent === 'cyan'
                    ? 'bg-cyan-500'
                    : report.accent === 'amber'
                    ? 'bg-amber-500'
                    : report.accent === 'purple'
                    ? 'bg-purple-500'
                    : 'bg-blue-500',
                )}
              />
              {s}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => onExport('csv')}
          className={cn(
            'flex-1 btn-secondary text-xs py-2',
            accentBtn[report.accent],
          )}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          Export CSV
        </button>
        <button
          type="button"
          onClick={() => onExport('pdf')}
          className={cn(
            'flex-1 btn-secondary text-xs py-2',
            accentBtn[report.accent],
          )}
        >
          <FileText className="h-3.5 w-3.5" />
          Export PDF
        </button>
      </div>
    </div>
  );
}

function ApiNotice() {
  return (
    <div className="card border-amber-500/30 bg-amber-500/5 p-5">
      <div className="flex items-start gap-4">
        <div className="shrink-0 h-11 w-11 rounded-lg bg-amber-500/15 flex items-center justify-center">
          <Info className="h-5 w-5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <h3 className="text-sm font-semibold text-slate-100">
              Reporting endpoints not yet available
            </h3>
            <Badge tone="warning">
              <Server className="h-3 w-3" /> API limitation
            </Badge>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            The OCS REST API currently does not expose real reporting generation endpoints. The
            export buttons below queue a placeholder job and confirm receipt via toast — no file
            is produced. Once the backend report renderer is deployed, these cards will
            automatically trigger the correct API calls and present download links.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [pending, setPending] = useState<Record<string, ReportFormat | null>>({});

  const handleExport = (report: ReportDefinition, format: ReportFormat) => {
    const key = `${report.id}-${format}`;
    if (pending[key]) return;
    setPending((prev) => ({ ...prev, [key]: format }));
    toast.success('Report generation queued', {
      description: `${report.title} (${format.toUpperCase()}) — will be delivered to your exports panel when ready.`,
      icon: <Download className="h-4 w-4" />,
    });
    window.setTimeout(() => {
      setPending((prev) => ({ ...prev, [key]: null }));
    }, 1200);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Reports</h2>
          <p className="text-sm text-slate-400">
            Predefined reports for subscriber, revenue, usage and audit analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="info" className="gap-1.5">
            <Activity className="h-3 w-3" />
            4 report templates
          </Badge>
        </div>
      </div>

      <ApiNotice />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORTS.map((report) => (
          <ReportCard
            key={report.id}
            report={report}
            onExport={(fmt) => handleExport(report, fmt)}
          />
        ))}
      </div>
    </div>
  );
}
