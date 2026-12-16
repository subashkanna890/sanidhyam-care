'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { faqs, type FaqItem } from '@sanidhyam/shared';
import { Accordion, Breadcrumb, Button, Footer, Navbar, cn } from '@/components/ui';

const categories: ('All' | FaqItem['category'])[] = [
  'All',
  'Care Requesters',
  'Sanidhyam Companions',
  'Safety & Verification',
  'Attendance & Care Logs',
];

export default function FaqPage() {
  const [selected, setSelected] = useState<'All' | FaqItem['category']>('All');
  const visible = selected === 'All' ? faqs : faqs.filter((f) => f.category === selected);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'FAQ' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white">
              Frequently Asked Questions
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Clear answers on Sanidhyam Companion verification, admin assignment, geofenced attendance, and daily elder care logs.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad">
            <div className="max-w-4xl space-y-8">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelected(cat)}
                  className={cn(
                    'min-h-[48px] rounded-none border px-4 py-2 text-body font-medium transition-colors',
                    selected === cat
                      ? 'bg-neutral-950 text-white border-neutral-950'
                      : 'bg-white text-neutral-950 border-neutral-200 hover:border-primary-700',
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <Accordion
              items={visible.map((f) => ({
                id: f.id,
                title: f.question,
                content: f.answer,
              }))}
            />

            <div className="border border-neutral-200 bg-neutral-50 p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-h4 font-normal text-neutral-950">Still have a question?</h2>
                <p className="text-body font-light text-neutral-600">
                  Our senior care coordinators are happy to help over phone or email.
                </p>
              </div>
              <Link href="/contact">
                <Button>Contact Sanidhyam</Button>
              </Link>
            </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
