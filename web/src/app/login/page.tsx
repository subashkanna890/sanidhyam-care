'use client';

import React from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import { Button, Footer, Input, Logo, Navbar, useToast } from '@/components/ui';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginValues) => {
    await new Promise((r) => setTimeout(r, 300));
    showToast({
      title: 'Signed in to Sanidhyam',
      description: `Session ready for ${values.email}. Role portals & API connect in Phase 3–4.`,
      tone: 'success',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 flex items-center justify-center px-4 pt-28 pb-14">
        <div className="w-full max-w-md border border-neutral-200 bg-white p-8 space-y-6 rounded-none">
          <div className="space-y-3 text-center flex flex-col items-center">
            <Logo variant="full" theme="light" height={48} priority />
            <p className="text-caption font-medium text-secondary-800">{brand.logoTagline}</p>
            <h1 className="font-display text-h3 font-light text-neutral-950 pt-1">Sign in to {brand.name}</h1>
            <p className="text-body font-light text-neutral-600">
              Care Requester, Care Partner, and Admin access.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
            <Button type="submit" className="w-full" size="lg" loading={isSubmitting} rightIcon={<ArrowRight className="h-5 w-5" />}>
              Sign In
            </Button>
          </form>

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
