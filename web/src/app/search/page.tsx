'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';
import { getHighlightParts, searchSite, type SearchGroup, type SearchHit } from '@/lib/searchIndex';

const groupOrder: SearchGroup[] = ['Services', 'Blog', 'Pages', 'FAQ'];

function HighlightedText({
  text,
  ranges,
  fallbackQuery,
}: {
  text: string;
  ranges: SearchHit['titleRanges'];
  fallbackQuery: string;
}) {
  const parts = getHighlightParts(text, ranges, fallbackQuery);
  return (
    <>
      {parts.map((part, i) =>
        part.highlighted ? (
          <mark key={i} className="bg-secondary-200/80 text-black px-0.5">
            {part.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{part.text}</React.Fragment>
        ),
      )}
    </>
  );
}

function SearchResultsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQuery = params.get('q') ?? '';
  const [inputValue, setInputValue] = useState(initialQuery);

  const grouped = useMemo(() => searchSite(initialQuery), [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <>
      <section data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
        <div className="site-container pb-16 space-y-6">
          <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Search' }]} />
          <h1 className="font-display text-h1 sm:text-display font-extralight text-white">
            {initialQuery.trim() ? `Search results for “${initialQuery.trim()}”` : 'Search Sanidhyam'}
          </h1>
          <form onSubmit={handleSubmit} className="max-w-2xl flex items-center border-b border-white/40 pb-3 gap-3">
            <Search className="h-5 w-5 text-secondary-400 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <input
              type="search"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type to search..."
              aria-label="Search Sanidhyam"
              className="w-full bg-transparent text-[20px] font-light text-white placeholder:text-neutral-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 border border-white/60 px-5 py-2 text-[14px] text-white hover:bg-white hover:text-black transition-colors"
            >
              <span>Search</span>
            </button>
          </form>
        </div>
      </section>

      <section data-header-theme="light" data-nav-theme="light" className="bg-white text-black flex-1">
        <div className="site-container section-pad space-y-12">
          {initialQuery.trim().length < 2 ? (
            <p className="text-[16px] text-[#6B6B6B]">
              Enter at least 2 characters to search services, blog insights, pages, and FAQs.
            </p>
          ) : grouped.total === 0 ? (
            <div className="border border-black/10 p-12 text-center space-y-3">
              <p className="font-display text-h3 font-light text-black">No results found</p>
              <p className="text-[16px] text-[#6B6B6B]">
                We could not find matches for &ldquo;{initialQuery.trim()}&rdquo;. Try searching for elderly
                elderly companionship, nurse support, or verification in Thiruvananthapuram.
              </p>
            </div>
          ) : (
            groupOrder.map((groupName) => {
              const hits = grouped[groupName];
              if (hits.length === 0) return null;
              return (
                <div key={groupName} className="space-y-4">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-primary-700">
                    {groupName} ({hits.length})
                  </h2>
                  <div className="divide-y divide-black/10 border-y border-black/10">
                    {hits.map((hit) => (
                      <Link
                        key={hit.id}
                        href={hit.href}
                        className="group flex items-center justify-between gap-6 py-5 transition-colors hover:bg-neutral-50 px-2"
                      >
                        <div className="space-y-1 min-w-0">
                          <h3 className="font-display text-h4 font-normal text-black group-hover:text-primary-700">
                            <HighlightedText
                              text={hit.title}
                              ranges={hit.titleRanges}
                              fallbackQuery={initialQuery}
                            />
                          </h3>
                          <p className="text-[16px] text-[#6B6B6B] leading-relaxed">
                            <HighlightedText
                              text={hit.excerpt}
                              ranges={hit.excerptRanges}
                              fallbackQuery={initialQuery}
                            />
                          </p>
                        </div>
                        <ArrowRight
                          className="h-5 w-5 shrink-0 text-primary-700 transition-transform duration-200 group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-black">
      <Navbar variant="overlay" />
      <main className="flex-1 flex flex-col">
        <Suspense
          fallback={
            <div className="bg-black text-white pt-32 pb-16 px-6 lg:px-20">
              <p className="text-neutral-300">Loading search...</p>
            </div>
          }
        >
          <SearchResultsContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
