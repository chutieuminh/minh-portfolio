'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Inbox } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/Primitives';

export interface AdminNoticeState {
  variant: 'info' | 'error';
  message: string;
}

export function AdminNotice({
  message,
  variant = 'info',
  className,
}: {
  message: string;
  variant?: 'info' | 'error';
  className?: string;
}) {
  const isError = variant === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-xs',
        isError
          ? 'border-border-strong bg-bg-secondary text-fg-primary'
          : 'border-border-default bg-surface-card text-fg-secondary',
        className,
      )}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fg-primary" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fg-muted" />
      )}
      <span className="leading-relaxed">{message}</span>
    </div>
  );
}

export function AdminEmptyState({
  message,
  action,
  className,
}: {
  message: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'flex flex-col items-center justify-center py-10 text-center sm:py-12',
        className,
      )}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-bg-secondary text-fg-muted">
        <Inbox className="h-4 w-4" />
      </span>
      <p className="mt-3 max-w-sm text-xs text-fg-muted">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

export function AdminCardHeader({
  eyebrow,
  title,
  badge,
  actions,
  className,
}: {
  eyebrow?: string;
  title?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-2.5 border-b border-border-subtle pb-3',
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {eyebrow && <span className="mono-label">{eyebrow}</span>}
        {title && <h2 className="font-display text-sm font-semibold text-fg-primary">{title}</h2>}
        {badge}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
