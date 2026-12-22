'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { cn } from '@/lib/cn';

/* --- Button --- */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-[color,background-color,border-color,opacity,transform] duration-200 ease-editorial active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
        variant === 'primary' &&
          'border border-bg-inverse bg-bg-inverse text-fg-inverse hover:opacity-85',
        variant === 'secondary' &&
          'border border-border-default bg-bg-primary text-fg-primary hover:border-border-strong hover:bg-surface-hover',
        variant === 'ghost' &&
          'border border-transparent bg-transparent text-fg-secondary hover:bg-surface-hover hover:text-fg-primary',
        variant === 'danger' &&
          'border border-border-strong bg-bg-primary text-fg-primary hover:bg-bg-inverse hover:text-fg-inverse',
        size === 'sm' && 'h-8 px-3 text-xs',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-sm',
        className,
      )}
    >
      {children}
    </button>
  );
}

/* --- Badge --- */
export function Badge({
  children,
  variant = 'subtle',
  className,
}: {
  children: React.ReactNode;
  variant?: 'solid' | 'outline' | 'subtle';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.06em]',
        variant === 'solid' && 'bg-bg-inverse text-fg-inverse',
        variant === 'outline' && 'border border-border-default text-fg-secondary',
        variant === 'subtle' && 'bg-bg-tertiary text-fg-secondary',
        className,
      )}
    >
      {children}
    </span>
  );
}

/* --- Card --- */
export function Card({
  children,
  className,
  interactive = false,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-md border border-border-subtle bg-surface-card p-4 transition-colors duration-200 ease-editorial sm:p-6',
        interactive && 'hover:border-border-strong hover:bg-surface-elevated',
        className,
      )}
    >
      {children}
    </div>
  );
}

/* --- Form Controls --- */
export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(function Input({ className, hasError, ...props }, ref) {
  return (
    <input
      ref={ref}
      {...props}
      className={cn(
        'h-11 w-full rounded-sm border bg-bg-primary px-3.5 text-sm text-fg-primary placeholder:text-fg-muted transition-colors duration-200 focus:border-border-strong focus:outline-none',
        hasError ? 'border-border-strong ring-1 ring-border-strong' : 'border-border-default',
        className,
      )}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function Textarea({ className, hasError, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      {...props}
      className={cn(
        'w-full rounded-sm border bg-bg-primary px-3.5 py-2.5 text-sm text-fg-primary placeholder:text-fg-muted transition-colors duration-200 focus:border-border-strong focus:outline-none',
        hasError ? 'border-border-strong ring-1 ring-border-strong' : 'border-border-default',
        className,
      )}
    />
  );
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function Select({ className, hasError, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      {...props}
      className={cn(
        'h-11 w-full rounded-sm border bg-bg-primary px-3.5 text-sm text-fg-primary transition-colors duration-200 focus:border-border-strong focus:outline-none',
        hasError ? 'border-border-strong ring-1 ring-border-strong' : 'border-border-default',
        className,
      )}
    >
      {children}
    </select>
  );
});

/* --- Modal --- */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-2xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-bg-inverse/50 p-4"
      onClick={onClose}
    >
      <div
        className={cn(
          'modal-panel-enter max-h-[90vh] w-full overflow-y-auto rounded-md border border-border-default bg-bg-primary p-6 text-fg-primary',
          maxWidthClass,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-border-subtle pb-4">
          <h2 className="font-display text-lg font-medium">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-sm p-1.5 text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* --- Tooltip --- */
export function Tooltip({
  label,
  side = 'top',
  children,
}: {
  label: string;
  side?: 'top' | 'bottom';
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-sm bg-bg-inverse px-2.5 py-1 font-mono text-[11px] text-fg-inverse',
            side === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2',
          )}
        >
          {label}
        </span>
      )}
    </span>
  );
}

/* --- State Feedback (Loading / Error / Empty) --- */
export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-md border border-border-subtle bg-bg-secondary"
        />
      ))}
    </div>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-md border border-border-default bg-bg-secondary p-6 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-fg-primary" />
        <div>
          <h3 className="text-sm font-medium text-fg-primary">{title}</h3>
          <p className="mt-1 text-sm text-fg-secondary">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
