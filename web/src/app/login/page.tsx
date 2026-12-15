'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, ShieldAlert } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import { Button, Footer, Input, Logo, Navbar, useToast } from '@/components/ui';
import { ApiError, AuthUser, apiFetch, dashboardPathForRole } from '@/lib/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

interface VerificationState {
  kind: 'PENDING_VERIFICATION' | 'REJECTED' | 'SUSPENDED';
  email: string;
  rejectionReason?: string | null;
  infoRequestNote?: string | null;
}

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const [accountBlock, setAccountBlock] = useState<VerificationState | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);
    setAccountBlock(null);
    try {
      const data = await apiFetch<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      showToast({
        title: `Welcome back, ${data.user.fullName}`,
        description: `Signed in as ${data.user.role.replace('_', ' ')}.`,
        tone: 'success',
      });
      const target = dashboardPathForRole(data.user.role);
      router.replace(target);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ACCOUNT_NOT_VERIFIED') {
          setAccountBlock({
            kind: 'PENDING_VERIFICATION',
            email: values.email,
            infoRequestNote: err.infoRequestNote,
          });
          return;
        }
        if (err.code === 'ACCOUNT_REJECTED') {
          setAccountBlock({
            kind: 'REJECTED',
            email: values.email,
            rejectionReason: err.rejectionReason,
          });
          return;
        }
        if (err.code === 'ACCOUNT_SUSPENDED') {
          setAccountBlock({
            kind: 'SUSPENDED',
            email: values.email,
          });
          return;
        }
        setFormError(err.message);
        return;
      }
      setFormError('Unable to reach Sanidhyam authentication server. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 flex items-center justify-center px-4 pt-28 pb-14">
        <div className="w-full max-w-md border border-neutral-200 bg-white p-8 space-y-6 rounded-none">
          <div className="space-y-3 text-center flex flex-col items-center">
            <Logo variant="full" theme="light" height={72} priority />
            <h1 className="font-display text-h3 font-light text-neutral-950 pt-1">Sign in to {brand.name}</h1>
            <p className="text-body font-light text-neutral-600">
              Care Requester, Care Partner, and Admin access.
            </p>
          </div>

          {accountBlock ? (
            <div className="space-y-5 border border-neutral-200 bg-neutral-50 p-6">
              {accountBlock.kind === 'PENDING_VERIFICATION' && (
                <>
                  <div className="flex items-start gap-3">
                    <Clock3 className="h-6 w-6 shrink-0 text-secondary-700 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <h2 className="font-display text-h5 font-semibold text-neutral-950">
                        Account under verification
                      </h2>
                      <p className="text-body text-neutral-600">
                        Our Sanidhyam team is verifying your details for <strong>{accountBlock.email}</strong>. Portal
                        access opens automatically once an admin approves your account.
                      </p>
                    </div>
                  </div>
                  <ol className="space-y-2 border-t border-neutral-200 pt-4 text-caption">
                    <li className="flex items-center gap-2 text-primary-700 font-medium">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Submitted
                    </li>
                    <li className="flex items-center gap-2 text-secondary-800 font-semibold">
                      <Clock3 className="h-4 w-4" aria-hidden="true" /> Under Review by Admin Team
                    </li>
                    <li className="flex items-center gap-2 text-neutral-500">
                      <span className="h-4 w-4 inline-flex items-center justify-center border border-neutral-400 text-[10px]">3</span> Verified &amp; Portal Unlocked
                    </li>
                  </ol>
                  {accountBlock.infoRequestNote && (
                    <div className="border border-secondary-300 bg-secondary-50 p-3 text-caption text-neutral-900">
                      <strong>Admin note:</strong> {accountBlock.infoRequestNote}
                    </div>
                  )}
                </>
              )}

              {accountBlock.kind === 'REJECTED' && (
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-6 w-6 shrink-0 text-danger-main mt-0.5" aria-hidden="true" />
                  <div className="space-y-2">
                    <h2 className="font-display text-h5 font-semibold text-neutral-950">
                      Verification Not Approved
                    </h2>
                    <p className="text-body text-neutral-700">
                      {accountBlock.rejectionReason || 'Your submitted verification details require correction.'}
                    </p>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 hover:underline"
                    >
                      Contact support coordinator <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}

              {accountBlock.kind === 'SUSPENDED' && (
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-6 w-6 shrink-0 text-danger-main mt-0.5" aria-hidden="true" />
                  <div className="space-y-2">
                    <h2 className="font-display text-h5 font-semibold text-neutral-950">Account Suspended</h2>
                    <p className="text-body text-neutral-700">
                      This account is currently suspended. Please contact Sanidhyam support at {brand.supportPhone}.
                    </p>
                  </div>
                </div>
              )}

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => setAccountBlock(null)}
              >
                Use another account
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-danger-border bg-danger-light px-4 py-3 text-caption font-medium text-danger-main"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}
              <Input
                label="Email Address"
                type="email"
                placeholder="siddharth@example.in"
                error={errors.email?.message}
                required
                {...register('email')}
              />
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                required
                {...register('password')}
              />
              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={isSubmitting}
                rightIcon={<ArrowRight className="h-5 w-5" />}
              >
                Sign In
              </Button>
            </form>
          )}

          <p className="text-center text-body text-neutral-600">
            New to {brand.name}?{' '}
            <Link href="/signup" className="font-semibold text-primary-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
