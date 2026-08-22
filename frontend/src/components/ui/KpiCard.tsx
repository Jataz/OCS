import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Skeleton } from './Skeleton';

type Accent = 'blue' | 'cyan' | 'green' | 'amber' | 'red' | 'purple';

const iconBg: Record<Accent, string> = {
  blue: 'bg-blue-500/15 text-blue-400',
  cyan: 'bg-cyan-500/15 text-cyan-400',
  green: 'bg-emerald-500/15 text-emerald-400',
  amber: 'bg-amber-500/15 text-amber-400',
  red: 'bg-red-500/15 text-red-400',
  purple: 'bg-purple-500/15 text-purple-400',
};

export default function KpiCard({
  label,
  value,
  icon: Icon,
  accent = 'blue',
  trend,
  trendLabel = 'vs yesterday',
  loading,
  footer,
  status,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  accent?: Accent;
  trend?: { value: number | string; direction: 'up' | 'down' | 'flat' } | null;
  trendLabel?: string;
  loading?: boolean;
  footer?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <div className="card p-4 card-hover">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="kpi-label">{label}</div>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <div className="text-2xl font-bold text-slate-100 tracking-tight">
              {value}
            </div>
          )}
          <div className="flex items-center gap-3 flex-wrap">
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-xs font-medium',
                  trend.direction === 'up' && 'text-emerald-400',
                  trend.direction === 'down' && 'text-red-400',
                  trend.direction === 'flat' && 'text-slate-400',
                )}
              >
                {trend.direction === 'up' && <ArrowUpRight className="h-3.5 w-3.5" />}
                {trend.direction === 'down' && <ArrowDownRight className="h-3.5 w-3.5" />}
                {trend.value}
              </span>
            )}
            {trend && <span className="text-xs text-slate-500">{trendLabel}</span>}
            {!trend && status}
          </div>
          {footer && <div className="pt-2 text-xs text-slate-400">{footer}</div>}
        </div>
        <div className={cn('shrink-0 h-11 w-11 rounded-lg flex items-center justify-center', iconBg[accent])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
