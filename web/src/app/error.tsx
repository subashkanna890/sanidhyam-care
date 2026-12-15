'use client';

import React from 'react';
import Link from 'next/link';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Button, Footer, Navbar } from '@/components/ui';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 flex flex-col items-center justify-center px-4 pt-28 pb-20 text-center space-y-5">
        <ShieldAlert className="h-12 w-12 text-danger-main" aria-hidden="true" />
        <h1 className="font-display text-h1 font-light text-neutral-950">Something went wrong on our end</h1>
        <p className="text-body-lg font-light text-neutral-600 max-w-md">
          Your data is safe. Please try refreshing this screen or return to the Sanidhyam home page.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button leftIcon={<RefreshCw className="h-4 w-4" />} onClick={reset}>
            Try Again
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center border border-neutral-950 px-5 py-3 font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
          >
            Go to Home
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
