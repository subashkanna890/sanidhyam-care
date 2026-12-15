'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from './Button';

interface OverlayBaseProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

function useEscapeKey(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, description, children, footer }: OverlayBaseProps) {
  useEscapeKey(open, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-neutral-950/60 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-border bg-surface p-6 shadow-cn-lg animate-fade-slide-up">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-h4 font-display text-text-primary">{title}</h2>
            {description && <p className="mt-1 text-body text-text-secondary">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[48px] min-w-[48px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-pill text-text-muted hover:bg-surface-elevated hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}

export function BottomSheet({ open, onClose, title, description, children, footer }: OverlayBaseProps) {
  useEscapeKey(open, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-neutral-950/60" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl rounded-t-xl sm:rounded-xl border border-border bg-surface p-6 shadow-cn-lg animate-fade-slide-up">
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-pill bg-border-strong sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-h4 font-display text-text-primary">{title}</h2>
            {description && <p className="mt-1 text-body text-text-secondary">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-pill text-text-muted hover:bg-surface-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 max-h-[65vh] overflow-y-auto">{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-3">{footer}</div>}
      </div>
    </div>
  );
}

export interface DrawerProps extends OverlayBaseProps {
  side?: 'left' | 'right';
}

export function Drawer({ open, onClose, title, description, children, footer, side = 'right' }: DrawerProps) {
  useEscapeKey(open, onClose);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-neutral-950/60" onClick={onClose} aria-hidden="true" />
      <aside
        className={cn(
          'relative z-10 flex h-full w-full max-w-md flex-col bg-surface p-6 shadow-cn-lg',
          side === 'right' ? 'ml-auto border-l border-border' : 'mr-auto border-r border-border',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <h2 className="text-h4 font-display text-text-primary">{title}</h2>
            {description && <p className="mt-1 text-caption text-text-secondary">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-pill text-text-muted hover:bg-surface-elevated"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto py-5">{children}</div>
        {footer && <div className="border-t border-border pt-4 flex justify-end gap-3">{footer}</div>}
      </aside>
    </div>
  );
}
