'use client';

import React, { useEffect, useState } from 'react';
import { Button, Modal, Textarea } from '@/components/ui';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  requireReason?: boolean;
  showReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  requireReason = false,
  showReason = false,
  reasonLabel = 'Reason / Notes',
  reasonPlaceholder = 'Enter details...',
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 3) {
      setError('Please enter at least 3 characters.');
      return;
    }
    setError(null);
    await onConfirm(reason.trim());
  };

  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <form onSubmit={handleConfirm} className="space-y-4">
        <p className="text-body text-neutral-700">{description}</p>
        {(requireReason || showReason) && (
          <Textarea
            label={reasonLabel}
            placeholder={reasonPlaceholder}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            error={error ?? undefined}
            required={requireReason}
          />
        )}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
