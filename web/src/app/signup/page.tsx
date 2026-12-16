'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import { Button, Footer, Input, Navbar, PasswordInput, PhoneInput, cn, useToast } from '@/components/ui';
import { ApiError, NetworkError, apiFetch } from '@/lib/api';

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(1, 'Please enter your phone number.')
    .refine(
      (val) => {
        if (/[a-zA-Z]/.test(val)) return false;
        const digits = val.replace(/\D/g, '');
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: 'Enter a valid phone number' },
    ),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

type SignupValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const [role, setRole] = useState<'CARE_REQUESTER' | 'CARE_PARTNER'>('CARE_REQUESTER');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('role') === 'partner') setRole('CARE_PARTNER');
  }, []);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values: SignupValues) => {
    setSubmitError(null);
    try {
      const res = await apiFetch<{ message: string }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.fullName.trim(),
          email: values.email.trim().toLowerCase(),
          phone: values.phone.trim(),
          password: values.password,
          role,
        }),
      });
      setSubmittedEmail(values.email.trim().toLowerCase());
      showToast({
        title: `Account submitted (${role === 'CARE_REQUESTER' ? 'Care Requester' : 'Sanidhyam Companion'})`,
        description: res.message,
        tone: 'success',
      });
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[Signup] Request failed:', err);
      }
      if (err instanceof ApiError) {
        if (err.status === 409 || err.code === 'EMAIL_EXISTS') {
          const msg = 'This email is already registered. Log in instead.';
          setError('email', { type: 'server', message: msg });
          setSubmitError(msg);
          return;
        }
        const serverMessages = err.messages ?? [err.message];
        let mappedField = false;
        for (const msg of serverMessages) {
          const lower = msg.toLowerCase();
          if (lower.includes('name')) {
            setError('fullName', { type: 'server', message: msg });
            mappedField = true;
          } else if (lower.includes('email')) {
            setError('email', { type: 'server', message: msg });
            mappedField = true;
          } else if (lower.includes('phone')) {
            setError('phone', { type: 'server', message: msg });
            mappedField = true;
          } else if (lower.includes('password')) {
            setError('password', { type: 'server', message: msg });
            mappedField = true;
          }
        }
        if (err.status >= 500) {
          setSubmitError('Something went wrong on our server. Please try again in a moment.');
        } else if (!mappedField) {
          setSubmitError(err.message);
        }
        return;
      }
      if (err instanceof NetworkError) {
        setSubmitError('Cannot reach the server. Please try again in a moment.');
        return;
      }
      setSubmitError('Unable to submit signup. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 pt-[calc(var(--header-h)+48px)] pb-16 flex items-center">
        <div className="site-container flex justify-center">
        <div className="w-full max-w-lg border border-neutral-200 bg-white p-8 space-y-6 rounded-none">
          <div className="space-y-2 text-left">
            <h1 className="font-display text-h3 font-light text-neutral-950">Join {brand.name}</h1>
            <p className="text-body font-light text-neutral-600">{brand.tagline}</p>
          </div>

          {submittedEmail ? (
            <div className="space-y-5 border border-success-border bg-success-light/40 p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-success-main mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 className="font-display text-h5 font-semibold text-neutral-950">
                    Thank you, your account is submitted
                  </h2>
                  <p className="text-body text-neutral-700">
                    Our team will verify <strong>{submittedEmail}</strong> shortly. Once an admin approves your account,
                    you can sign in directly to your {role === 'CARE_PARTNER' ? 'Sanidhyam Companion' : 'Care Requester'}{' '}
                    portal.
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-black px-6 py-3 text-body font-medium text-white hover:bg-neutral-800 transition-colors"
              >
                <span>Go to Sign In</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Choose account role">
                <button
                  type="button"
                  onClick={() => setRole('CARE_REQUESTER')}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-none border p-4 text-left min-h-[48px] transition-colors',
                    role === 'CARE_REQUESTER'
                      ? 'border-primary-700 bg-primary-50/70 text-primary-900'
                      : 'border-neutral-200 bg-white hover:border-neutral-400',
                  )}
                >
                  <Users className="h-5 w-5 text-primary-700" />
                  <span className="font-display text-h6 font-semibold">I need care for a family member</span>
                  <span className="text-caption text-neutral-600">Care Requester account</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('CARE_PARTNER')}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-none border p-4 text-left min-h-[48px] transition-colors',
                    role === 'CARE_PARTNER'
                      ? 'border-primary-700 bg-primary-50/70 text-primary-900'
                      : 'border-neutral-200 bg-white hover:border-neutral-400',
                  )}
                >
                  <ShieldCheck className="h-5 w-5 text-primary-700" />
                  <span className="font-display text-h6 font-semibold">I want to work as a Sanidhyam Companion</span>
                  <span className="text-caption text-neutral-600">Pending admin verification</span>
                </button>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-danger-border bg-danger-light px-4 py-3 text-caption font-medium text-danger-main"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <Input
                  label="Full Name"
                  autoComplete="name"
                  placeholder={role === 'CARE_REQUESTER' ? 'Siddharth Menon' : 'Lakshmi Nair'}
                  error={errors.fullName?.message}
                  required
                  {...register('fullName')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.in"
                  error={errors.email?.message}
                  required
                  {...register('email')}
                />
                <PhoneInput autoComplete="tel" error={errors.phone?.message} required {...register('phone')} />
                <PasswordInput
                  label="Password"
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  error={errors.password?.message}
                  required
                  {...register('password')}
                />
                <Button type="submit" className="w-full" size="lg" loading={isSubmitting} rightIcon={<ArrowRight className="h-5 w-5" />}>
                  {role === 'CARE_REQUESTER' ? 'Create Care Requester Account' : 'Apply as Sanidhyam Companion'}
                </Button>
              </form>
            </>
          )}

          <p className="text-left text-body text-neutral-600">
            Already registered?{' '}
            <Link href="/login" className="font-semibold text-primary-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
