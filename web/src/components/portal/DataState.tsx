'use client';

import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import { Badge, Button } from '@/components/ui';

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-20 border border-neutral-200 bg-white animate-pulse" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
}) {
  return (
    <div className="border border-neutral-200 bg-white p-10 text-center space-y-3">
      <Inbox className="h-8 w-8 mx-auto text-neutral-400" aria-hidden="true" />
      <h3 className="font-display text-h5 font-semibold text-neutral-950">{title}</h3>
      <p className="text-body text-neutral-600 max-w-md mx-auto">{description}</p>
      {actionLabel && (
        <div className="pt-2">
          {actionHref ? (
            <a
              href={actionHref}
              className="inline-flex min-h-[44px] items-center justify-center bg-primary-700 px-5 py-2 text-body font-medium text-white hover:bg-primary-800 transition-colors"
            >
              {actionLabel}
            </a>
          ) : (
            <Button onClick={onAction}>{actionLabel}</Button>
          )}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  message = 'Could not load records from the server.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="border border-danger-border bg-danger-light/30 p-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3 text-danger-main">
        <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-body font-medium">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="md" leftIcon={<RefreshCw className="h-4 w-4" />} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 bg-white px-5 py-3">
      <span className="text-caption text-neutral-600">
        Page {page} of {totalPages} · {totalItems} total record(s)
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="md"
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="h-4 w-4" />}
        >
          Prev
        </Button>
        <Button
          size="md"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight className="h-4 w-4" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toUpperCase();
  const tone =
    ['VERIFIED', 'ACTIVE', 'COMPLETED', 'APPROVED', 'RESOLVED', 'ON_TIME', 'ACCEPTED', 'PAID'].includes(s)
      ? 'success'
      : ['REJECTED', 'SUSPENDED', 'CANCELLED', 'MISSED', 'OPEN', 'CRITICAL', 'HIGH', 'ABSENT'].includes(s)
        ? 'danger'
        : ['PENDING_VERIFICATION', 'PENDING', 'ASSIGNED', 'LATE', 'PAUSED', 'IN_REVIEW', 'NEEDS_REPLACEMENT', 'OFFERED'].includes(s)
          ? 'warning'
          : 'info';
  return <Badge tone={tone}>{status.replace(/_/g, ' ')}</Badge>;
}
