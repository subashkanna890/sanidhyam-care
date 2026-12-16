'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Headphones, Phone, X } from 'lucide-react';
import { ApiError, apiFetch } from '@/lib/api';
import { usePublicContent } from '@/hooks/usePublicContent';

export interface PhonePopoverProps {
  open: boolean;
  onClose: () => void;
}

function validatePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Enter a valid phone number (10 to 15 digits).';
  }
  return null;
}

function PhoneCardBody({ onClose }: { onClose: () => void }) {
  const { companyProfile } = usePublicContent();
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          type: 'CALLBACK',
          fullName: fullName.trim(),
          phone: phone.trim(),
        }),
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not save your callback request. Please call us directly.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-[16px] font-semibold text-black leading-snug">Talk to a care advisor</h3>
          <p className="text-[13px] leading-[1.5] text-[#6B6B6B]">
            Our advisors are available to help families choose the right care for their parents.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close phone dialog"
          onClick={onClose}
          className="sm:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:bg-[#F0F0F0]"
        >
          <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {companyProfile.phone && !companyProfile.phone.startsWith('[') ? (
        <a
          href={`tel:${companyProfile.phone.replace(/\s+/g, '')}`}
          className="inline-flex min-h-[40px] items-center gap-2.5 text-[18px] font-semibold text-primary-700 hover:text-primary-800 transition-colors"
        >
          <Phone className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{companyProfile.phone}</span>
        </a>
      ) : (
        <p className="inline-flex min-h-[40px] items-center gap-2.5 text-[16px] font-semibold text-primary-700">
          <Phone className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{companyProfile.phone}</span>
        </p>
      )}

      {submitted ? (
        <div className="rounded-[4px] bg-[#EAF3F1] p-4 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-primary-700 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-primary-900">Callback request received</p>
            <p className="text-[13px] text-[#4A5E5A]">
              A Sanidhyam care advisor will call you shortly.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setShowForm(false);
              }}
              className="mt-1 text-[13px] font-medium text-primary-700 underline"
            >
              Request another callback
            </button>
          </div>
        </div>
      ) : !showForm ? (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="group flex w-full items-center justify-between gap-3 rounded-[4px] bg-[#EAF3F1] p-4 text-left transition-colors duration-200 hover:bg-[#DCECE9]"
        >
          <div className="flex items-start gap-3">
            <Headphones className="h-5 w-5 shrink-0 text-primary-700 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-[14px] font-semibold text-black">Request a call back</p>
              <p className="text-[12px] text-[#5F6F6C]">Call backs typically happen in a few minutes or less</p>
            </div>
          </div>
          <ArrowRight
            className="h-4 w-4 shrink-0 text-primary-700 transition-transform duration-200 group-hover:translate-x-1"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-[4px] bg-[#EAF3F1] p-4 space-y-3" noValidate>
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold text-black">Request a call back</p>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setError(null);
              }}
              className="text-[12px] font-medium text-[#5F6F6C] hover:text-black"
            >
              Cancel
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="cb-full-name" className="block text-[12px] font-medium text-neutral-700">
              Your name
            </label>
            <input
              id="cb-full-name"
              type="text"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Siddharth Menon"
              className="w-full min-h-[42px] rounded-[2px] border border-primary-200 bg-white px-3 text-[14px] text-black placeholder:text-neutral-400 focus:border-primary-700 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="cb-phone" className="block text-[12px] font-medium text-neutral-700">
              Phone number
            </label>
            <input
              id="cb-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98470 00000"
              className="w-full min-h-[42px] rounded-[2px] border border-primary-200 bg-white px-3 text-[14px] text-black placeholder:text-neutral-400 focus:border-primary-700 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-[12px] font-medium text-danger-main">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-none bg-primary-700 px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary-800 disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Call me back'}
          </button>
        </form>
      )}
    </div>
  );
}

export function PhonePopover({ open, onClose }: PhonePopoverProps) {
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
    <>
      {/* Dimmed backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[55] bg-black/50 animate-[wacFadeIn_200ms_ease-out_both] motion-reduce:animate-none"
      />

      {/* Desktop anchored card (under phone icon, right-aligned, 12px gap, 400px wide) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Talk to a care advisor"
        className="hidden sm:block absolute right-0 top-[calc(100%+12px)] z-[60] w-[400px] rounded-[4px] bg-white p-6 text-black shadow-[0_12px_40px_rgba(0,0,0,0.2)] animate-[wacPopIn_200ms_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none"
      >
        <span
          aria-hidden="true"
          className="absolute -top-1.5 right-3.5 h-3 w-3 rotate-45 bg-white"
        />
        <PhoneCardBody onClose={onClose} />
      </div>

      {/* Mobile bottom sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Talk to a care advisor"
        className="sm:hidden fixed inset-x-0 bottom-0 z-[60] rounded-t-[8px] bg-white p-6 pb-8 text-black shadow-[0_-12px_40px_rgba(0,0,0,0.25)] animate-[wacSheetUp_240ms_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-neutral-300" />
        <PhoneCardBody onClose={onClose} />
      </div>
    </>
  );
}
