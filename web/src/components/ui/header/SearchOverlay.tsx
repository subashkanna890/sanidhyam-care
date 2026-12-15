'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import {
  getHighlightParts,
  searchSite,
  type SearchGroup,
  type SearchHit,
} from '@/lib/searchIndex';
import { Logo } from '../Logo';
import { cn } from '../Button';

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

export interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setActiveIndex(-1);
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => {
          setVisible(true);
          inputRef.current?.focus();
        });
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf1);
    }
    setVisible(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setQuery('');
      setDebouncedQuery('');
      setActiveIndex(-1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedQuery(query);
      setActiveIndex(-1);
    }, 200);
    return () => window.clearTimeout(t);
  }, [query]);

  const grouped = useMemo(() => searchSite(debouncedQuery), [debouncedQuery]);
  const flatItems = useMemo(() => {
    const items: SearchHit[] = [];
    for (const g of groupOrder) {
      for (const hit of grouped[g]) items.push(hit);
    }
    return items;
  }, [grouped]);

  const showResultsPanel = debouncedQuery.trim().length >= 2;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown' && flatItems.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }
    if (e.key === 'ArrowUp' && flatItems.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && flatItems[activeIndex]) {
        const href = flatItems[activeIndex].href;
        onClose();
        router.push(href);
      } else if (query.trim().length > 0) {
        const encoded = encodeURIComponent(query.trim());
        onClose();
        router.push(`/search?q=${encoded}`);
      }
    }
  };

  if (!rendered) return null;

  let runningIndex = -1;

  return (
    <>
      {/* Dimmed backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-[65] bg-black/50 transition-opacity duration-[250ms] ease-out',
          visible ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
      />

      {/* Full-width 80px white search bar */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Sanidhyam"
        className={cn(
          'fixed inset-x-0 top-0 z-[70] bg-white text-black shadow-[0_12px_40px_rgba(0,0,0,0.18)] transition-[transform,opacity] duration-[250ms] ease-out motion-reduce:transition-opacity motion-reduce:transform-none',
          visible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0',
        )}
      >
        <div className="mx-auto flex h-20 max-w-[1480px] items-center gap-4 sm:gap-8 px-6 lg:px-20">
          <Link
            href="/"
            onClick={onClose}
            aria-label="Sanidhyam Home"
            className="hidden sm:flex shrink-0 items-center border-r border-neutral-300/60 pr-6 lg:pr-8"
          >
            <Logo variant="full" theme="light" height={0} priority className="h-[44px] lg:h-[52px]" />
          </Link>

          <div className="flex flex-1 items-center gap-3 min-w-0">
            <Search className="h-5 w-5 shrink-0 text-neutral-500" strokeWidth={1.5} aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              aria-controls="site-search-results"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type to search..."
              aria-label="Type to search"
              aria-autocomplete="list"
              aria-expanded={showResultsPanel}
              className="w-full bg-transparent text-[18px] sm:text-[20px] font-normal text-black placeholder:text-neutral-400 border-0 focus:outline-none focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
            />
          </div>

          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-black transition-colors duration-200 hover:bg-[#F0F0F0]"
          >
            <X className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Live grouped results panel */}
        {showResultsPanel && (
          <div id="site-search-results" className="border-t border-black/10 bg-white">
            <div className="mx-auto max-w-[1480px] max-h-[70vh] overflow-y-auto px-6 lg:px-20 py-6">
              {grouped.total === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-[18px] font-normal text-black">No results found</p>
                  <p className="text-[14px] text-[#6B6B6B]">
                    Try searching for companionship, dementia care, nursing, or verification.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {groupOrder.map((groupName) => {
                    const hits = grouped[groupName];
                    if (hits.length === 0) return null;
                    return (
                      <div key={groupName} className="space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6B6B6B]">
                          {groupName} ({hits.length})
                        </p>
                        <ul role="listbox" aria-label={groupName} className="divide-y divide-black/[0.06]">
                          {hits.map((hit) => {
                            runningIndex += 1;
                            const idx = runningIndex;
                            const selected = idx === activeIndex;
                            return (
                              <li key={hit.id} role="option" aria-selected={selected}>
                                <Link
                                  href={hit.href}
                                  onClick={onClose}
                                  onMouseEnter={() => setActiveIndex(idx)}
                                  className={cn(
                                    'flex items-center justify-between gap-4 px-3 py-3 transition-colors duration-150',
                                    selected ? 'bg-[#EAF3F1]' : 'hover:bg-neutral-50',
                                  )}
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <p className="text-[16px] font-medium text-black">
                                      <HighlightedText
                                        text={hit.title}
                                        ranges={hit.titleRanges}
                                        fallbackQuery={debouncedQuery}
                                      />
                                    </p>
                                    <p className="truncate text-[14px] text-[#6B6B6B]">
                                      <HighlightedText
                                        text={hit.excerpt}
                                        ranges={hit.excerptRanges}
                                        fallbackQuery={debouncedQuery}
                                      />
                                    </p>
                                  </div>
                                  <ArrowRight
                                    className="h-4 w-4 shrink-0 text-primary-700"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}

                  <div className="border-t border-black/10 pt-4 flex items-center justify-between text-[14px]">
                    <span className="text-[#6B6B6B]">
                      Press Enter to view all results for &ldquo;{query.trim()}&rdquo;
                    </span>
                    <Link
                      href={`/search?q=${encodeURIComponent(query.trim())}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 font-medium text-primary-700 hover:underline"
                    >
                      <span>View full results</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
