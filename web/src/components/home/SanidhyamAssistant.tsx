'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Headphones, PhoneCall, Send, Siren, X } from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { usePublicContent } from '@/hooks/usePublicContent';

export function SanidhyamAssistant() {
  const { companyProfile } = usePublicContent();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasValidPhone = companyProfile.emergencyPhone && !companyProfile.emergencyPhone.startsWith('[');

  const submitCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10 to 15 digit phone number.');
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
          message: notes.trim() || 'Requested callback from floating callback widget.',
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
    <div className="fixed bottom-2 right-[var(--gutter)] min-[1440px]:bottom-6 min-[1440px]:right-2 min-[1560px]:right-6 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="Request a Call Back"
          className="mb-3 w-[340px] sm:w-[370px] border border-neutral-200 bg-white text-neutral-950 shadow-cn-lg"
        >
          <div className="flex items-center justify-between bg-primary-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Headphones className="h-5 w-5 text-secondary-400" aria-hidden="true" />
              <span className="font-display text-body font-medium">Request a Call Back</span>
            </div>
            <button
              type="button"
              aria-label="Close callback dialog"
              onClick={() => setOpen(false)}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center text-white/80 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="border-b border-neutral-200 bg-danger-light/60 px-4 py-2.5 flex items-center justify-between gap-2">
            <span className="text-caption font-semibold text-danger-dark flex items-center gap-1.5">
              <Siren className="h-4 w-4 shrink-0" />
              Senior SOS Helpline
            </span>
            {hasValidPhone ? (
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

          <div className="p-4 space-y-3 bg-neutral-50">
            <p className="text-caption text-neutral-700">
              Speak directly with our Operations Manager or Supervising Nurse in Thiruvananthapuram. Automated assistant
              replies are disabled in Pilot Phase 1 so families always hear from a real team member.
            </p>

            {submitted ? (
              <div className="border border-emerald-200 bg-emerald-50 p-3 text-caption text-emerald-900 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" /> Callback request saved!
                </p>
                <p>Our coordinator will reach out shortly to schedule your parent&apos;s first consultation call.</p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-primary-700 font-semibold underline"
                >
                  Send another request
                </button>
              </div>
            ) : (
              <form onSubmit={submitCallback} className="space-y-2.5">
                {error && <p className="text-caption text-danger-main">{error}</p>}
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  required
                  className="h-10 w-full border border-neutral-300 bg-white px-3 text-caption focus:border-primary-700 focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp Number"
                  required
                  className="h-10 w-full border border-neutral-300 bg-white px-3 text-caption focus:border-primary-700 focus:outline-none"
                />
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Parent's area in Thiruvananthapuram & preferred time..."
                  className="w-full border border-neutral-300 bg-white p-2.5 text-caption focus:border-primary-700 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 bg-primary-700 text-caption font-semibold text-white hover:bg-primary-800 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Sending...' : 'Request Call Back'}</span>
                </button>
              </form>
            )}
          </div>

          <div className="border-t border-neutral-200 px-3 py-2 flex gap-2 text-caption bg-white">
            <Link href="/signup?role=requester" className="underline text-primary-700 hover:text-primary-800">
              Family Sign Up
            </Link>
            <span>·</span>
            <Link href="/contact" className="underline text-neutral-700 hover:text-neutral-950">
              Full Enquiry Form
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close Request Call Back widget' : 'Request a Call Back from Sanidhyam'}
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-secondary-400 bg-black p-1 shadow-[0_0_24px_rgba(246,180,68,0.35)] hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400"
      >
        <PhoneCall className="h-6 w-6 text-secondary-400" aria-hidden="true" />
      </button>
    </div>
  );
}
