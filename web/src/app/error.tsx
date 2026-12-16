'use client';

import React from 'react';
import Link from 'next/link';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Button, Footer, Navbar } from '@/components/ui';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 pt-[calc(var(--header-h)+48px)] pb-20 flex items-center">
        <div className="site-container flex flex-col items-start text-left space-y-6">
          <ShieldAlert className="h-12 w-12 text-danger-main" aria-hidden="true" />
          <h1 className="font-display text-h1 font-light text-neutral-950">Something went wrong on our end</h1>
          <p className="text-body-lg font-light text-neutral-600 max-w-[60ch]">
            Your data is safe. Please try refreshing this screen or return to the Sanidhyam home page.
          </p>
          <div className="flex flex-wrap gap-4">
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
        </div>
      </main>
      <Footer />
    </div>
  );
}
