'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import { Button, Footer, Input, Logo, Navbar, PhoneInput, cn, useToast } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';

const signupSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name.'),
  email: z.string().email('Please enter a valid email address.'),
  phone: z.string().min(10, 'Enter a valid 10-digit mobile number.'),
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
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) });

  const onSubmit = async (values: SignupValues) => {
    setSubmitError(null);
    try {
      const res = await apiFetch<{ message: string }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          password: values.password,
          role,
        }),
      });
      setSubmittedEmail(values.email);
      showToast({
        title: `Account submitted (${role === 'CARE_REQUESTER' ? 'Care Requester' : 'Care Partner'})`,
        description: res.message,
        tone: 'success',
      });
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : 'Unable to submit signup. Please try again.',
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 flex items-center justify-center px-4 pt-28 pb-14">
        <div className="w-full max-w-lg border border-neutral-200 bg-white p-8 space-y-6 rounded-none">
          <div className="space-y-2 text-center flex flex-col items-center">
            <Logo variant="full" theme="light" height={72} priority />
            <h1 className="font-display text-h3 font-light text-neutral-950 pt-1">Join {brand.name}</h1>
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
                    you can sign in directly to your {role === 'CARE_PARTNER' ? 'Care Partner' : 'Care Requester'}{' '}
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
                  <span className="font-display text-h6 font-semibold">I want to work as a Care Partner</span>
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
                  placeholder={role === 'CARE_REQUESTER' ? 'Siddharth Menon' : 'Lakshmi Nair'}
                  error={errors.fullName?.message}
                  required
                  {...register('fullName')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="name@example.in"
                  error={errors.email?.message}
                  required
                  {...register('email')}
                />
                <PhoneInput error={errors.phone?.message} required {...register('phone')} />
                <Input
                  label="Password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  error={errors.password?.message}
                  required
                  {...register('password')}
                />
                <Button type="submit" className="w-full" size="lg" loading={isSubmitting} rightIcon={<ArrowRight className="h-5 w-5" />}>
                  {role === 'CARE_REQUESTER' ? 'Create Care Requester Account' : 'Apply as Care Partner'}
                </Button>
              </form>
            </>
          )}

          <p className="text-center text-body text-neutral-600">
            Already registered?{' '}
            <Link href="/login" className="font-semibold text-primary-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
