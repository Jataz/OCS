import type { CSSProperties } from 'react';
import { cn } from '@/utils/cn';

export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return <div className={cn('skeleton', className)} style={style} />;
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full">
      <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-surface-700/60">
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={`h-${i}`} className="h-3" style={{ gridColumn: `span ${Math.floor(12 / cols)}` }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="grid grid-cols-12 gap-2 px-3 py-3 border-b border-surface-800"
        >
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton
              key={`${r}-${i}`}
              className="h-4"
              style={{ gridColumn: `span ${Math.floor(12 / cols)}` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-10 w-10 rounded-lg" />
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 4, count }: { lines?: number; count?: number }) {
  const actualLines = count !== undefined ? count : lines;
  return (
    <div className="card p-4 space-y-3">
      {Array.from({ length: actualLines }).map((_, i) => (
        <Skeleton key={i} className="h-4" style={{ width: `${85 - i * 15}%` }} />
      ))}
    </div>
  );
}
