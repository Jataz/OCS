import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

type BadgeTone =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'amber'
  | 'green'
  | 'cyan'
  | 'slate'
  | 'blue'
  | 'red';

export function Badge({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    default:
      'bg-surface-700/60 text-slate-300 border border-surface-600/60',
    success:
      'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    warning:
      'bg-amber-500/10 text-amber-400 border border-amber-500/25',
    danger: 'bg-red-500/10 text-red-400 border border-red-500/25',
    info: 'bg-accent-blue/10 text-blue-400 border border-accent-blue/25',
    purple: 'bg-purple-500/10 text-purple-300 border border-purple-500/25',
    amber: 'bg-amber-500/10 text-amber-300 border border-amber-500/25',
    green:
      'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    cyan: 'bg-accent-blue/10 text-blue-400 border border-accent-blue/25',
    slate:
      'bg-surface-700/60 text-slate-300 border border-surface-600/60',
    blue: 'bg-accent-blue/10 text-blue-400 border border-accent-blue/25',
    red: 'bg-red-500/10 text-red-400 border border-red-500/25',
  };
  return (
    <span className={cn('chip', tones[tone], className)}>{children}</span>
  );
}

export const subscriberStatusTone: Record<string, BadgeTone> = {
  Active: 'success',
  active: 'success',
  Suspended: 'warning',
  suspended: 'warning',
  Pending: 'info',
  Terminated: 'danger',
  terminated: 'danger',
  Expired: 'purple',
  Failed: 'danger',
  failed: 'danger',
  Idle: 'default',
  idle: 'default',
};
