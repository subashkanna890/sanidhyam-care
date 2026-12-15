'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldAlert,
  X,
  FolderOpen,
} from 'lucide-react';
import { Button, cn } from './Button';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-surface-elevated text-text-secondary border-border',
  primary: 'bg-primary-50 text-primary-800 border-primary-200',
  success: 'bg-success-light text-success-dark border-success-border',
  warning: 'bg-warning-light text-warning-dark border-warning-border',
  danger: 'bg-danger-light text-danger-dark border-danger-border',
  info: 'bg-info-light text-info-dark border-info-border',
};

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function Badge({ children, tone = 'neutral', dot, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-3 py-1 text-caption font-semibold',
        toneClasses[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            'h-2 w-2 rounded-pill',
            tone === 'success'
              ? 'bg-success-main'
              : tone === 'warning'
                ? 'bg-warning-main'
                : tone === 'danger'
                  ? 'bg-danger-main'
                  : tone === 'info'
                    ? 'bg-info-main'
                    : 'bg-primary-700',
          )}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export interface AlertBannerProps {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  description?: string;
  action?: React.ReactNode;
  onDismiss?: () => void;
}

export function AlertBanner({ tone = 'info', title, description, action, onDismiss }: AlertBannerProps) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? ShieldAlert
          : Info;

  return (
    <div
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      className={cn('flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border p-4', toneClasses[tone])}
    >
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-body font-semibold">{title}</p>
          {description && <p className="text-caption opacity-90">{description}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss alert"
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-md hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

// Toast system
export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'warning' | 'danger';
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'flex items-start justify-between gap-3 rounded-lg border bg-surface p-4 shadow-cn-lg animate-fade-slide-up',
              t.tone === 'danger'
                ? 'border-danger-main'
                : t.tone === 'success'
                  ? 'border-success-main'
                  : t.tone === 'warning'
                    ? 'border-warning-main'
                    : 'border-primary-700',
            )}
          >
            <div className="space-y-0.5">
              <p className="text-body font-semibold text-text-primary">{t.title}</p>
              {t.description && <p className="text-caption text-text-secondary">{t.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              aria-label="Close notification"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md text-text-muted hover:text-text-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-neutral-200 dark:bg-neutral-800', className)} />;
}

export function SkeletonCard() {
  return (
    <div className="rounded-lg border border-border bg-surface p-5 space-y-4">
      <Skeleton className="h-44 w-full rounded-md" />
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-12 w-36" />
    </div>
  );
}

export interface EmptyStateProps {
  title: string;
  description: string;
  ctaLabel?: string;
  onCtaClick?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, ctaLabel, onCtaClick, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-bg-subtle px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-pill bg-primary-50 text-primary-700">
        {icon ?? <FolderOpen className="h-7 w-7" aria-hidden="true" />}
      </div>
      <h3 className="text-h4 font-display text-text-primary">{title}</h3>
      <p className="mt-2 max-w-md text-body text-text-secondary">{description}</p>
      {ctaLabel && onCtaClick && (
        <Button className="mt-6" onClick={onCtaClick}>
          {ctaLabel}
        </Button>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'We could not load this right now',
  description = 'Please check your connection and try again. Your data is safe.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-danger-border bg-danger-light/40 px-6 py-10 text-center"
    >
      <ShieldAlert className="mb-3 h-10 w-10 text-danger-main" aria-hidden="true" />
      <h3 className="text-h4 font-display text-text-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-body text-text-secondary">{description}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

export interface ProgressBarProps {
  value: number;
  label?: string;
  showPercent?: boolean;
}

export function ProgressBar({ value, label, showPercent = true }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1.5">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-caption font-semibold text-text-primary">
          <span>{label}</span>
          {showPercent && <span>{clamped}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-3 w-full overflow-hidden rounded-pill bg-surface-elevated"
      >
        <div
          className="h-full rounded-pill bg-primary-700 transition-all duration-normal ease-standard"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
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
          className="absolute bottom-full left-1/2 z-[70] mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-3 py-1.5 text-caption text-white shadow-cn-md"
        >
          {content}
        </span>
      )}
    </span>
  );
}
