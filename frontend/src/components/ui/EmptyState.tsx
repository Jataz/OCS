import {
  CircleAlert,
  CircleHelp,
  Database,
  Search,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type Tone = 'default' | 'search' | 'error' | 'data';

const icons: Record<Tone, LucideIcon> = {
  default: CircleHelp,
  search: Search,
  error: CircleAlert,
  data: Database,
};

export function EmptyState({
  title,
  description,
  action,
  tone = 'default',
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const Icon = icons[tone];
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-6 rounded-xl',
        'border border-dashed border-surface-700 bg-surface-900/40',
        className,
      )}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-800 text-slate-400">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-slate-200 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-slate-400 max-w-md mb-4">{description}</p>
      )}
      {action}
    </div>
  );
}

export function DataUnavailable({ entity = 'Data' }: { entity?: string }) {
  return (
    <EmptyState
      tone="data"
      title={`${entity} unavailable`}
      description={`The backend does not expose historical ${entity.toLowerCase()} through its current API.`}
    />
  );
}
