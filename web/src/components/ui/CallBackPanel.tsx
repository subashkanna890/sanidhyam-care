'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Headphones, Phone, Send, Siren, X } from 'lucide-react';
import Link from 'next/link';
import { ApiError, apiFetch } from '@/lib/api';
import { usePublicContent } from '@/hooks/usePublicContent';

export interface CallBackPanelContentProps {
  onClose: () => void;
  firstInputRef?: React.RefObject<HTMLInputElement | null>;
  closeBtnRef?: React.RefObject<HTMLButtonElement | null>;
  variant?: 'floating' | 'header';
  isOpen?: boolean;
}

function validatePhone(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10 to 15 digit phone number.';
  }
  return null;
}

export function CallBackPanelContent({
  onClose,
  firstInputRef,
  closeBtnRef,
  variant = 'floating',
  isOpen = true,
}: CallBackPanelContentProps) {
  const { companyProfile } = usePublicContent();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasValidPhone = companyProfile.phone && !companyProfile.phone.startsWith('[');
  const hasValidSos = companyProfile.emergencyPhone && !companyProfile.emergencyPhone.startsWith('[');

  // Clear stale validation messages whenever the dialog re-opens
  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  const submitCallback = async (e: React.FormEvent) => {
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
          city: 'Thiruvananthapuram',
          message: notes.trim() || 'Requested callback from Sanidhyam callback panel.',
        }),
      });
      setSubmitted(true);
      setFullName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save callback request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col bg-white text-neutral-950 rounded-none">
      {/* Sticky Header with full 44x44 accessible Close (X) button */}
      <div className="sticky top-0 z-20 flex items-center justify-between bg-primary-700 px-4 py-2.5 text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Headphones className="h-5 w-5 shrink-0 text-secondary-400" aria-hidden="true" />
          <span className="font-display text-body font-medium truncate">Request a Call Back</span>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          aria-label="Close call back panel"
          onClick={onClose}
          className="relative z-30 pointer-events-auto inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-none text-white/90 hover:bg-white/15 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
        >
          <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      {/* Senior SOS Helpline / Coordinator Phone Bar */}
      <div className="border-b border-neutral-200 bg-danger-light/60 px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-caption font-semibold text-danger-dark flex items-center gap-1.5">
          <Siren className="h-4 w-4 shrink-0" aria-hidden="true" />
          Senior SOS Helpline
        </span>
        {hasValidSos ? (
          <a
            href={`tel:${companyProfile.emergencyPhone.replace(/\s+/g, '')}`}
            className="bg-danger-main px-3 py-1 text-caption font-semibold text-white hover:bg-danger-dark"
          >
            {companyProfile.emergencyPhone}
          </a>
        ) : (
          <span className="text-caption font-semibold text-danger-dark">{companyProfile.emergencyPhone}</span>
        )}
      </div>

      {variant === 'header' && (
        <div className="border-b border-neutral-200 bg-white px-4 py-2 flex items-center justify-between gap-2">
          <span className="text-caption font-medium text-neutral-600">Coordinator Desk</span>
          {hasValidPhone ? (
            <a
              href={`tel:${companyProfile.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 hover:underline"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{companyProfile.phone}</span>
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700">
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{companyProfile.phone}</span>
            </span>
          )}
        </div>
      )}

      {/* Main Content Body */}
      <div className="p-4 space-y-3 bg-neutral-50">
        <p className="text-caption text-neutral-700 leading-relaxed">
          Speak directly with our Operations Manager or Supervising Nurse in Thiruvananthapuram. Automated assistant
          replies are disabled in Pilot Phase 1 so families always hear from a real team member.
        </p>

        {submitted ? (
          <div
            role="status"
            className="border border-emerald-200 bg-emerald-50 p-3 text-caption text-emerald-900 space-y-2 rounded-none"
          >
            <p className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" /> Callback request saved!
            </p>
            <p>Our coordinator will reach out shortly to schedule your parent&apos;s first consultation call.</p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="text-primary-700 font-semibold underline min-h-[32px]"
            >
              Send another request
            </button>
          </div>
        ) : (
          <form onSubmit={submitCallback} className="space-y-2.5" noValidate>
            {error && (
              <p role="alert" className="text-caption font-medium text-danger-main">
                {error}
              </p>
            )}
            <input
              ref={firstInputRef}
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your Name"
              aria-label="Your Name"
              required
              className="h-10 w-full rounded-none border border-neutral-300 bg-white px-3 text-caption text-neutral-950 focus:border-primary-700 focus:outline-none"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone / WhatsApp Number"
              aria-label="Phone or WhatsApp Number"
              required
              className="h-10 w-full rounded-none border border-neutral-300 bg-white px-3 text-caption text-neutral-950 focus:border-primary-700 focus:outline-none"
            />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Parent's area in Thiruvananthapuram & preferred time..."
              aria-label="Parent's area in Thiruvananthapuram and preferred time"
              className="w-full rounded-none border border-neutral-300 bg-white p-2.5 text-caption text-neutral-950 focus:border-primary-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-none bg-primary-700 text-caption font-semibold text-white hover:bg-primary-800 disabled:opacity-60 transition-colors"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? 'Sending...' : 'Request Call Back'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Footer Quick Links */}
      <div className="border-t border-neutral-200 px-4 py-2.5 flex items-center gap-2 text-caption bg-white shrink-0">
        <Link
          href="/signup?role=requester"
          onClick={onClose}
          className="underline text-primary-700 hover:text-primary-800 py-1"
        >
          Family Sign Up
        </Link>
        <span aria-hidden="true">·</span>
        <Link
          href="/contact"
          onClick={onClose}
          className="underline text-neutral-700 hover:text-neutral-950 py-1"
        >
          Full Enquiry Form
        </Link>
      </div>
    </div>
  );
}
