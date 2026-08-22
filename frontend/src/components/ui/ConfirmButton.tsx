import { useState } from 'react';
import { ConfirmDialog } from './Modal';
import { cn } from '@/utils/cn';

export function ConfirmButton({
  label = 'Delete',
  onClick,
  tone = 'danger',
  confirmTitle,
  confirmDescription,
  confirmText,
  cancelText,
  details,
  className,
  disabled,
  icon,
}: {
  label?: string;
  onClick: () => void | Promise<void>;
  tone?: 'danger' | 'warning' | 'primary';
  confirmTitle: string;
  confirmDescription?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  details?: { label: string; value: string }[];
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const tones = {
    danger: 'text-red-400 hover:bg-red-500/10',
    warning: 'text-amber-400 hover:bg-amber-500/10',
    primary: 'text-blue-400 hover:bg-blue-500/10',
  } as const;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={disabled}
        className={cn(
          'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors disabled:opacity-50',
          tones[tone],
          className,
        )}
      >
        {icon}
        {label}
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={onClick}
        title={confirmTitle}
        description={confirmDescription}
        confirmText={confirmText}
        cancelText={cancelText}
        confirmTone={tone}
        details={details}
      />
    </>
  );
}
