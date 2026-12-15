'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  Search,
  Twitter,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { blogPosts, brand, faqs, serviceCategories } from '@sanidhyam/shared';
import { Button, cn } from './Button';
import { Logo } from './Logo';

export interface TabItem {
  id: string;
  label: string;
  content: React.ReactNode;
  badge?: string | number;
}

export function Tabs({ items, defaultTabId }: { items: TabItem[]; defaultTabId?: string }) {
  const [activeId, setActiveId] = useState(defaultTabId ?? items[0]?.id);
  const current = items.find((i) => i.id === activeId) ?? items[0];

  return (
    <div className="space-y-4">
      <div role="tablist" className="flex flex-wrap gap-2 border-b border-border pb-2">
        {items.map((item) => {
          const isActive = item.id === current?.id;
          return (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveId(item.id)}
              className={cn(
                'inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-none text-body font-semibold transition-colors',
                isActive
                  ? 'bg-primary-700 text-white'
                  : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary',
              )}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    'px-2 py-0.5 text-caption',
                    isActive ? 'bg-white/20 text-white' : 'bg-surface-elevated text-text-primary',
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{current?.content}</div>
    </div>
  );
}

export interface AccordionItem {
  id: string;
  title: string;
  content: React.ReactNode;
}

export function Accordion({ items }: { items: AccordionItem[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-border border border-border bg-surface rounded-none">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full min-h-[56px] items-center justify-between gap-4 px-5 py-4 text-left text-h6 font-semibold text-text-primary hover:bg-bg-subtle transition-colors"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={cn('h-5 w-5 shrink-0 text-text-muted transition-transform duration-fast', isOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </button>
            {isOpen && <div className="px-5 pb-5 text-body text-text-secondary">{item.content}</div>}
          </div>
        );
      })}
    </div>
  );
}

export interface StepItem {
  id: string;
  title: string;
  subtitle?: string;
}

export function Stepper({ steps, currentStep }: { steps: StepItem[]; currentStep: number }) {
  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStep;
          const isCurrent = idx === currentStep;
          return (
            <li
              key={step.id}
              className={cn(
                'flex items-center gap-3 border px-4 py-3 transition-colors rounded-none',
                isCurrent
                  ? 'border-primary-700 bg-primary-50/70'
                  : isCompleted
                    ? 'border-success-border bg-success-light/40'
                    : 'border-border bg-surface',
              )}
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center text-caption font-bold rounded-none',
                  isCompleted
                    ? 'bg-success-main text-white'
                    : isCurrent
                      ? 'bg-primary-700 text-white'
                      : 'bg-surface-elevated text-text-secondary',
                )}
              >
                {isCompleted ? <Check className="h-4 w-4" aria-hidden="true" /> : idx + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-body font-semibold text-text-primary">{step.title}</p>
                {step.subtitle && <p className="truncate text-caption text-text-muted">{step.subtitle}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-caption text-text-muted">
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          {idx > 0 && <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
          {item.href ? (
            <Link href={item.href} className="min-h-[40px] inline-flex items-center hover:text-secondary-400 font-medium">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-current">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      <Button
        variant="secondary"
        disabled={page <= 1}
        leftIcon={<ChevronLeft className="h-4 w-4" />}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span className="text-body font-medium text-text-secondary">
        Page <strong className="text-text-primary">{page}</strong> of {totalPages}
      </span>
      <Button
        variant="secondary"
        disabled={page >= totalPages}
        rightIcon={<ChevronRight className="h-4 w-4" />}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}

const navLinks = [
  { label: 'Services', href: '/services' },
  { label: 'How it Works', href: '/how-it-works' },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Careers', href: '/careers' },
];

export function Navbar({ variant = 'light' }: { variant?: 'light' | 'overlay' }) {
  const [navTheme, setNavTheme] = useState<'dark' | 'light'>(variant === 'overlay' ? 'dark' : 'light');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const accountRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const resolveThemeAtTop = () => {
      const sections = Array.from(
        document.querySelectorAll<HTMLElement>('[data-header-theme], [data-nav-theme]'),
      );
      if (sections.length === 0) {
        setNavTheme(variant === 'overlay' ? 'dark' : 'light');
        return;
      }

      const probeY = 40;
      let activeSection: HTMLElement | null = null;
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          activeSection = section;
          break;
        }
      }

      if (!activeSection) {
        activeSection = sections.find((s) => s.getBoundingClientRect().top > probeY) ?? sections[0];
      }

      const nextTheme =
        activeSection?.getAttribute('data-header-theme') ??
        activeSection?.getAttribute('data-nav-theme');
      if (nextTheme === 'dark' || nextTheme === 'light') {
        setNavTheme(nextTheme);
      }
    };

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('[data-header-theme], [data-nav-theme]'),
    );

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined' && sections.length > 0) {
      observer = new IntersectionObserver(
        () => {
          resolveThemeAtTop();
        },
        {
          root: null,
          rootMargin: '-40px 0px -85% 0px',
          threshold: [0, 0.05, 0.25],
        },
      );
      sections.forEach((section) => observer?.observe(section));
    }

    let raf = 0;
    const onScroll = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(resolveThemeAtTop);
    };

    resolveThemeAtTop();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [variant]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
        setPhoneOpen(false);
        setAccountOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
      if (phoneRef.current && !phoneRef.current.contains(target)) {
        setPhoneOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  useEffect(() => {
    if (menuOpen || searchOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen, searchOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedServices = serviceCategories
      .filter((s) => !q || s.title.toLowerCase().includes(q) || s.shortDesc.toLowerCase().includes(q))
      .slice(0, 6);
    const matchedPosts = blogPosts
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .slice(0, 3);
    const matchedFaqs = faqs
      .filter((f) => !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q))
      .slice(0, 3);
    return { matchedServices, matchedPosts, matchedFaqs };
  }, [searchQuery]);

  const isDark = navTheme === 'dark';

  const linkUnderlineClass = cn(
    'relative inline-flex items-center py-1 text-[16px] font-normal tracking-[0.02em] whitespace-nowrap transition-colors',
    "after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-250",
    isDark
      ? 'text-white hover:text-white after:bg-white'
      : 'text-black hover:text-black after:bg-black',
  );

  return (
    <>
      <header
        data-theme-mode={isDark ? 'dark' : 'light'}
        className={cn(
          'fixed inset-x-0 top-0 z-50 h-20 transition-[background-color,color,border-color] duration-250 ease-out',
          isDark
            ? 'bg-transparent text-white border-b border-transparent shadow-none'
            : 'bg-white text-black border-b border-black/[0.08]',
        )}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 lg:px-20">
          {/* Left Logo (zero background/circle/ring) */}
          <Link
            href="/"
            aria-label={`${brand.name} Home`}
            className="inline-flex shrink-0 items-center py-1 focus-visible:outline-secondary-400"
          >
            <span className="hidden sm:inline-flex items-center">
              <Logo variant="full" theme={isDark ? 'dark' : 'light'} height={56} priority />
            </span>
            <span className="inline-flex sm:hidden items-center gap-2.5">
              <Logo variant="icon" theme={isDark ? 'dark' : 'light'} height={44} priority />
              <span
                className={cn(
                  'font-display text-[20px] font-medium tracking-tight',
                  isDark ? 'text-white' : 'text-primary-700',
                )}
              >
                {brand.name}
              </span>
            </span>
          </Link>

          {/* Desktop Navigation + Right Utility Icons */}
          <div className="flex items-center">
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-10">
              {navLinks.map((item) => (
                <Link key={item.href} href={item.href} className={linkUnderlineClass}>
                  {item.label}
                </Link>
              ))}

              <Link
                href="/contact"
                className={cn(
                  'whitespace-nowrap transition-all duration-250',
                  isDark
                    ? linkUnderlineClass
                    : 'inline-flex items-center justify-center rounded-none bg-black px-7 py-3 text-[15px] font-normal tracking-[0.02em] text-white hover:bg-neutral-800',
                )}
              >
                Contact
              </Link>
            </nav>

            {/* Right icons: Phone, Search (desktop), Account dropdown (desktop), 2-line Hamburger */}
            <div className="flex items-center gap-7 lg:ml-10">
              <div ref={phoneRef} className="relative">
                <button
                  type="button"
                  aria-label="Helpline numbers"
                  aria-expanded={phoneOpen}
                  onClick={() => {
                    setPhoneOpen((v) => !v);
                    setAccountOpen(false);
                  }}
                  className={cn(
                    'inline-flex h-12 w-8 items-center justify-center transition-opacity hover:opacity-75',
                    isDark ? 'text-white' : 'text-black',
                  )}
                >
                  <Phone className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                </button>

                {phoneOpen && (
                  <div
                    role="dialog"
                    aria-label="Helpline numbers"
                    className="absolute right-0 top-14 z-50 w-72 rounded-none border border-black/15 bg-white p-5 text-black shadow-2xl"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-700">
                      Sanidhyam Helplines
                    </p>
                    <div className="mt-4 space-y-3 text-[14px]">
                      <div>
                        <p className="text-neutral-500">Family Support (7 AM – 10 PM)</p>
                        <a
                          href={`tel:${brand.supportPhone.replace(/\s+/g, '')}`}
                          className="font-medium text-black hover:underline"
                        >
                          {brand.supportPhone}
                        </a>
                      </div>
                      <div>
                        <p className="text-neutral-500">24×7 Elder SOS Desk</p>
                        <a
                          href={`tel:${brand.sosPhone.replace(/\s+/g, '')}`}
                          className="font-medium text-black hover:underline"
                        >
                          {brand.sosPhone}
                        </a>
                      </div>
                      <div>
                        <p className="text-neutral-500">Care Partner Desk</p>
                        <a
                          href={`tel:${brand.partnerDeskPhone.replace(/\s+/g, '')}`}
                          className="font-medium text-black hover:underline"
                        >
                          {brand.partnerDeskPhone}
                        </a>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-black/10 pt-3">
                      <Link
                        href="/contact"
                        onClick={() => setPhoneOpen(false)}
                        className="inline-flex items-center gap-2 text-[14px] font-medium text-primary-700 hover:underline"
                      >
                        Send a care enquiry <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Search site"
                onClick={() => {
                  setSearchOpen(true);
                  setPhoneOpen(false);
                  setAccountOpen(false);
                }}
                className={cn(
                  'hidden lg:inline-flex h-12 w-8 items-center justify-center transition-opacity hover:opacity-75',
                  isDark ? 'text-white' : 'text-black',
                )}
              >
                <Search className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
              </button>

              <div ref={accountRef} className="relative hidden lg:block">
                <button
                  type="button"
                  aria-label="Account options"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setPhoneOpen(false);
                  }}
                  className={cn(
                    'inline-flex h-12 w-8 items-center justify-center transition-opacity hover:opacity-75',
                    isDark ? 'text-white' : 'text-black',
                  )}
                >
                  <User className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 top-14 z-50 w-56 rounded-none border border-black/15 bg-white py-2 text-black shadow-2xl"
                  >
                    <p className="px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
                      Portal Access
                    </p>
                    <Link
                      role="menuitem"
                      href="/login"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-[44px] items-center justify-between px-4 text-[15px] font-medium text-black hover:bg-neutral-100"
                    >
                      <span>Login</span>
                      <ArrowRight className="h-4 w-4 text-primary-700" aria-hidden="true" />
                    </Link>
                    <Link
                      role="menuitem"
                      href="/signup"
                      onClick={() => setAccountOpen(false)}
                      className="flex min-h-[44px] items-center justify-between px-4 text-[15px] font-medium text-black hover:bg-neutral-100"
                    >
                      <span>Sign up</span>
                      <ArrowRight className="h-4 w-4 text-primary-700" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>

              {/* Two thin horizontal lines hamburger (WAC style) */}
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => {
                  setMenuOpen(true);
                  setPhoneOpen(false);
                  setAccountOpen(false);
                }}
                className={cn(
                  'inline-flex h-12 w-9 items-center justify-center transition-opacity hover:opacity-75',
                  isDark ? 'text-white' : 'text-black',
                )}
              >
                <svg
                  width="26"
                  height="14"
                  viewBox="0 0 26 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <line x1="0" y1="2" x2="26" y2="2" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="0" y1="12" x2="26" y2="12" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Search Overlay */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Sanidhyam"
          className="fixed inset-0 z-[70] bg-black/95 text-white overflow-y-auto"
        >
          <div className="mx-auto max-w-[1140px] px-6 py-8 lg:px-12">
            <div className="flex items-center justify-between border-b border-white/15 pb-6">
              <Logo variant="full" theme="dark" height={48} />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setSearchOpen(false)}
                className="inline-flex h-12 w-12 items-center justify-center border border-white/25 text-white hover:border-secondary-400 hover:text-secondary-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="mt-10">
              <label htmlFor="wac-site-search" className="sr-only">
                Search old-age care services, articles, and answers
              </label>
              <div className="relative flex items-center border-b border-white/40 pb-4">
                <Search className="h-6 w-6 text-secondary-400 shrink-0" aria-hidden="true" />
                <input
                  id="wac-site-search"
                  autoFocus
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search elder care services, dementia care, pricing, FAQs..."
                  className="ml-4 w-full bg-transparent font-display text-2xl font-light text-white placeholder:text-neutral-500 focus:outline-none sm:text-3xl"
                />
              </div>
            </div>

            <div className="mt-12 grid gap-10 lg:grid-cols-3">
              <div>
                <p className="text-caption uppercase tracking-[0.2em] text-secondary-400">
                  Elder Care Services ({searchResults.matchedServices.length})
                </p>
                <div className="mt-4 space-y-3">
                  {searchResults.matchedServices.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/services/${s.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between border-b border-white/10 pb-3 text-[16px] text-neutral-200 hover:text-secondary-400"
                    >
                      <span>{s.title}</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-caption uppercase tracking-[0.2em] text-secondary-400">
                  Care Insights ({searchResults.matchedPosts.length})
                </p>
                <div className="mt-4 space-y-3">
                  {searchResults.matchedPosts.map((p) => (
                    <Link
                      key={p.slug}
                      href={`/blog/${p.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="block border-b border-white/10 pb-3 text-[16px] text-neutral-200 hover:text-secondary-400"
                    >
                      <span className="block text-[12px] text-neutral-400">{p.category}</span>
                      <span>{p.title}</span>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-caption uppercase tracking-[0.2em] text-secondary-400">
                  Quick Answers ({searchResults.matchedFaqs.length})
                </p>
                <div className="mt-4 space-y-4">
                  {searchResults.matchedFaqs.map((f) => (
                    <Link
                      key={f.id}
                      href="/faq"
                      onClick={() => setSearchOpen(false)}
                      className="block border-b border-white/10 pb-3 text-[15px] text-neutral-300 hover:text-secondary-400"
                    >
                      {f.question}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Hamburger Menu Overlay */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full navigation menu"
          className="fixed inset-0 z-[70] bg-black text-white overflow-y-auto"
        >
          <div className="mx-auto flex min-h-full max-w-[1440px] flex-col justify-between px-6 py-6 lg:px-20 lg:py-8">
            <div className="flex items-center justify-between">
              <Link href="/" onClick={() => setMenuOpen(false)}>
                <Logo variant="full" theme="dark" height={52} />
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 w-12 items-center justify-center border border-white/25 text-white hover:border-secondary-400 hover:text-secondary-400"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="my-10 grid gap-12 lg:grid-cols-12">
              <nav aria-label="Full menu links" className="lg:col-span-7 flex flex-col gap-3">
                {[
                  { label: 'Services', href: '/services' },
                  { label: 'How it Works', href: '/how-it-works' },
                  { label: 'About', href: '/about' },
                  { label: 'Blog & Insights', href: '/blog' },
                  { label: 'Careers', href: '/careers' },
                  { label: 'FAQ', href: '/faq' },
                  { label: 'Contact', href: '/contact' },
                ].map((item, idx) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="group inline-flex items-baseline gap-5 border-b border-white/10 py-3 font-display text-3xl font-extralight text-white transition-colors hover:text-secondary-400 sm:text-5xl"
                  >
                    <span className="text-[13px] font-sans text-neutral-500">0{idx + 1}</span>
                    <span>{item.label}</span>
                  </Link>
                ))}
              </nav>

              <div className="lg:col-span-5 flex flex-col justify-between gap-8 border-t border-white/15 pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
                <div className="space-y-4">
                  <p className="text-[12px] uppercase tracking-[0.2em] text-secondary-400">
                    Portals &amp; Account
                  </p>
                  <p className="text-[15px] text-neutral-300">
                    Admin-verified access for Families (Care Requesters), Care Partners, and Care Coordinators.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-[48px] items-center gap-2 border border-white px-7 py-3 text-[15px] font-medium text-white hover:bg-white hover:text-black transition-colors"
                    >
                      Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-[48px] items-center gap-2 bg-secondary-400 px-7 py-3 text-[15px] font-semibold text-black hover:bg-secondary-300 transition-colors"
                    >
                      Sign up <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="space-y-3 text-[15px] text-neutral-300">
                  <p className="text-[12px] uppercase tracking-[0.2em] text-neutral-500">Connect</p>
                  <p>
                    Family Desk:{' '}
                    <a href={`tel:${brand.supportPhone.replace(/\s+/g, '')}`} className="text-white hover:underline">
                      {brand.supportPhone}
                    </a>
                  </p>
                  <p>
                    24×7 Elder SOS:{' '}
                    <a href={`tel:${brand.sosPhone.replace(/\s+/g, '')}`} className="text-secondary-400 hover:underline">
                      {brand.sosPhone}
                    </a>
                  </p>
                  <p>
                    Email:{' '}
                    <a href={`mailto:${brand.supportEmail}`} className="text-white hover:underline">
                      {brand.supportEmail}
                    </a>
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 text-neutral-400">
                  {[
                    { label: 'LinkedIn', href: 'https://linkedin.com', Icon: Linkedin },
                    { label: 'YouTube', href: 'https://youtube.com', Icon: Youtube },
                    { label: 'Instagram', href: 'https://instagram.com', Icon: Instagram },
                    { label: 'Facebook', href: 'https://facebook.com', Icon: Facebook },
                    { label: 'X', href: 'https://x.com', Icon: Twitter },
                  ].map(({ label, href, Icon }) => (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={label}
                      className="inline-flex h-11 w-11 items-center justify-center border border-white/15 hover:border-secondary-400 hover:text-secondary-400"
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-[13px] text-neutral-500">
              <span>{brand.logoTagline}</span>
              <span>© 2026 {brand.name}. All rights reserved.</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function Footer() {
  return (
    <footer data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white border-t border-white/10">
      <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" aria-label={brand.name} className="inline-flex items-center">
              <Logo variant="full" theme="dark" height={56} />
            </Link>
            <p className="text-[15px] text-secondary-400">{brand.logoTagline}</p>
            <p className="max-w-sm text-[15px] leading-relaxed text-neutral-400">
              {brand.tagline} Dedicated old-age companionship, home nursing, dementia care, and geofenced caregiver
              accountability across Kerala, Bengaluru, and Chennai.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 gap-10 sm:grid-cols-4">
            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Services</h3>
              <ul className="mt-5 space-y-3 text-[15px] text-neutral-300">
                {serviceCategories.slice(0, 6).map((s) => (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="hover:text-secondary-400 transition-colors">
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Company</h3>
              <ul className="mt-5 space-y-3 text-[15px] text-neutral-300">
                <li>
                  <Link href="/about" className="hover:text-secondary-400 transition-colors">
                    About Sanidhyam
                  </Link>
                </li>
                <li>
                  <Link href="/how-it-works" className="hover:text-secondary-400 transition-colors">
                    How it Works
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="hover:text-secondary-400 transition-colors">
                    Care Insights
                  </Link>
                </li>
                <li>
                  <Link href="/careers" className="hover:text-secondary-400 transition-colors">
                    Careers
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-secondary-400 transition-colors">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Portals</h3>
              <ul className="mt-5 space-y-3 text-[15px] text-neutral-300">
                <li>
                  <Link href="/login" className="hover:text-secondary-400 transition-colors">
                    Login
                  </Link>
                </li>
                <li>
                  <Link href="/signup" className="hover:text-secondary-400 transition-colors">
                    Sign up
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-secondary-400 transition-colors">
                    Request Care
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-secondary-400 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-secondary-400 transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Connect</h3>
              <ul className="mt-5 space-y-3 text-[15px] text-neutral-300">
                <li>
                  <a
                    href={`tel:${brand.supportPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                    <span>{brand.supportPhone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${brand.sosPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                    <span>{brand.sosPhone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${brand.supportEmail}`}
                    className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                  >
                    <Mail className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                    <span>{brand.supportEmail}</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8 text-[14px] text-neutral-400">
          <div className="flex flex-wrap items-center gap-6">
            <span>© 2026 {brand.name}. All rights reserved.</span>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {[
              { label: 'LinkedIn', href: 'https://linkedin.com', Icon: Linkedin },
              { label: 'YouTube', href: 'https://youtube.com', Icon: Youtube },
              { label: 'Instagram', href: 'https://instagram.com', Icon: Instagram },
              { label: 'Facebook', href: 'https://facebook.com', Icon: Facebook },
              { label: 'X', href: 'https://x.com', Icon: Twitter },
            ].map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-neutral-400 hover:text-secondary-400 transition-colors"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
