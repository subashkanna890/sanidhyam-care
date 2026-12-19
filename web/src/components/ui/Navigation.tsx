'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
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
  Youtube,
} from 'lucide-react';
import { brand, serviceCategories } from '@sanidhyam/shared';
import { usePublicContent } from '@/hooks/usePublicContent';
import { Button, cn } from './Button';
import { Logo } from './Logo';
import { MenuOverlay } from './header/MenuOverlay';
import { PhonePopover } from './header/PhonePopover';
import { SearchOverlay } from './header/SearchOverlay';
import { AccountDropdown } from './header/AccountDropdown';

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

type ActivePanel = 'none' | 'menu' | 'phone' | 'search' | 'account';

function NavRouteCloseWatcher({ onRouteChange }: { onRouteChange: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname ?? ''}?${searchParams?.toString() ?? ''}`;
  const prevRouteRef = useRef(routeKey);

  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      onRouteChange();
    }
  }, [routeKey, onRouteChange]);

  useEffect(() => {
    const onPopState = () => onRouteChange();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [onRouteChange]);

  return null;
}

export function Navbar({ variant = 'light' }: { variant?: 'light' | 'overlay' }) {
  const [navTheme, setNavTheme] = useState<'dark' | 'light'>(variant === 'overlay' ? 'dark' : 'light');
  const [activePanel, setActivePanel] = useState<ActivePanel>('none');

  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const phoneBtnRef = useRef<HTMLButtonElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const accountBtnRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const prevPanelRef = useRef<ActivePanel>('none');

  const menuOpen = activePanel === 'menu';
  const phoneOpen = activePanel === 'phone';
  const searchOpen = activePanel === 'search';
  const accountOpen = activePanel === 'account';

  const closePanel = useCallback(() => {
    setActivePanel('none');
  }, []);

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

  // Root HTML + body scroll lock with scrollbar-width compensation when any panel/popover is open
  useEffect(() => {
    const locked = activePanel !== 'none';
    const rootEl = document.documentElement;
    const headerEl = headerRef.current;

    const unlock = () => {
      rootEl.classList.remove('nav-scroll-locked');
      rootEl.style.paddingRight = '';
      if (headerEl) headerEl.style.paddingRight = '';
      window.dispatchEvent(new CustomEvent('sanidhyam:scroll-lock', { detail: { locked: false } }));
    };

    if (locked) {
      const scrollbarWidth = Math.max(0, window.innerWidth - rootEl.clientWidth);
      rootEl.classList.add('nav-scroll-locked');
      if (scrollbarWidth > 0) {
        rootEl.style.paddingRight = `${scrollbarWidth}px`;
        if (headerEl) {
          headerEl.style.paddingRight = `${scrollbarWidth}px`;
        }
      }
      window.dispatchEvent(new CustomEvent('sanidhyam:scroll-lock', { detail: { locked: true } }));
    } else {
      unlock();
    }

    return unlock;
  }, [activePanel]);

  // Return focus to the trigger button when closing an overlay/popover
  useEffect(() => {
    const prev = prevPanelRef.current;
    prevPanelRef.current = activePanel;
    if (prev !== 'none' && activePanel === 'none') {
      const target =
        prev === 'menu'
          ? menuBtnRef.current
          : prev === 'phone'
            ? phoneBtnRef.current
            : prev === 'search'
              ? searchBtnRef.current
              : prev === 'account'
                ? accountBtnRef.current
                : null;
      window.setTimeout(() => target?.focus(), 0);
    }
  }, [activePanel]);

  // Close menu overlay on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, closePanel]);

  const isDark = navTheme === 'dark';

  const linkUnderlineClass = cn(
    'relative inline-flex items-center py-1 text-[16px] font-normal tracking-[0.02em] whitespace-nowrap transition-colors',
    "after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-full after:origin-left after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-250",
    isDark
      ? 'text-white hover:text-white after:bg-white'
      : 'text-black hover:text-black after:bg-black',
  );

  const iconBtnClass = (isActive: boolean) =>
    cn(
      'inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-200',
      isDark
        ? cn('text-white hover:bg-white/[0.12]', isActive && 'bg-white/[0.12]')
        : cn('text-black hover:bg-[#F0F0F0]', isActive && 'bg-[#F0F0F0]'),
    );

  return (
    <>
      <header
        ref={headerRef}
        data-theme-mode={isDark ? 'dark' : 'light'}
        className={cn(
          'fixed inset-x-0 top-0 z-50 h-[var(--header-h)] transition-[background-color,color,border-color] duration-250 ease-out',
          isDark
            ? 'bg-transparent text-white border-b border-transparent shadow-none'
            : 'bg-white text-black border-b border-black/[0.08]',
        )}
      >
        <div className="site-container flex h-full items-center justify-between gap-4">
          {/* Left Logo (single traced SVG lockup, flush with left content edge) */}
          <Link
            href="/"
            aria-label={`${brand.name} Home`}
            onClick={closePanel}
            className="flex shrink-0 items-center m-0 p-0 focus-visible:outline-secondary-400"
          >
            <Logo
              variant="full"
              theme={isDark ? 'dark' : 'light'}
              height={0}
              priority
              className="h-[40px] sm:h-[42px] xl:h-[52px]"
            />
          </Link>

          {/* Desktop Navigation + Right Utility Icons */}
          <div className="flex items-center min-w-0">
            <nav aria-label="Primary navigation" className="hidden lg:flex items-center lg:gap-4 xl:gap-9">
              {navLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(linkUnderlineClass, 'lg:text-[14px] xl:text-[16px]')}
                >
                  {item.label}
                </Link>
              ))}

              <Link
                href="/contact"
                className={cn(
                  'whitespace-nowrap transition-all duration-250',
                  isDark
                    ? cn(linkUnderlineClass, 'lg:text-[14px] xl:text-[16px]')
                    : 'inline-flex items-center justify-center rounded-none bg-black lg:px-4 xl:px-7 py-2.5 xl:py-3 text-[14px] xl:text-[15px] font-normal tracking-[0.02em] text-white hover:bg-neutral-800',
                )}
              >
                Contact
              </Link>
            </nav>

            {/* Right icons: Phone, Search (desktop), Account (desktop), 2-line Hamburger */}
            <div className="flex shrink-0 items-center gap-3 lg:ml-4 xl:ml-8">
              <div className="relative">
                <button
                  ref={phoneBtnRef}
                  type="button"
                  aria-label="Talk to a care advisor"
                  aria-expanded={phoneOpen}
                  aria-haspopup="dialog"
                  onClick={() => setActivePanel((p) => (p === 'phone' ? 'none' : 'phone'))}
                  className={cn('relative z-[58]', iconBtnClass(phoneOpen))}
                >
                  <Phone className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <PhonePopover open={phoneOpen} onClose={closePanel} />
              </div>

              <button
                ref={searchBtnRef}
                type="button"
                aria-label="Search site"
                aria-expanded={searchOpen}
                aria-haspopup="dialog"
                onClick={() => setActivePanel((p) => (p === 'search' ? 'none' : 'search'))}
                className={cn('hidden lg:inline-flex', iconBtnClass(searchOpen))}
              >
                <Search className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
              </button>

              <div className="relative hidden lg:block">
                <button
                  ref={accountBtnRef}
                  type="button"
                  aria-label="Account options"
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  onClick={() => setActivePanel((p) => (p === 'account' ? 'none' : 'account'))}
                  className={cn('relative z-[58]', iconBtnClass(accountOpen))}
                >
                  <User className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <AccountDropdown open={accountOpen} onClose={closePanel} />
              </div>

              {/* Two thin horizontal lines hamburger (WAC style) */}
              <button
                ref={menuBtnRef}
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
                onClick={() => setActivePanel((p) => (p === 'menu' ? 'none' : 'menu'))}
                className={iconBtnClass(menuOpen)}
              >
                <svg
                  width="24"
                  height="12"
                  viewBox="0 0 24 12"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <line x1="0" y1="1.5" x2="24" y2="1.5" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="0" y1="10.5" x2="24" y2="10.5" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onClose={closePanel} />

      <Suspense fallback={null}>
        <NavRouteCloseWatcher onRouteChange={closePanel} />
      </Suspense>

      <MenuOverlay
        open={menuOpen}
        onClose={closePanel}
        onOpenSearch={() => setActivePanel('search')}
      />
    </>
  );
}

export function Footer() {
  const { companyProfile, cities } = usePublicContent();
  const validPhone = companyProfile.phone && !companyProfile.phone.startsWith('[');
  const validSos = companyProfile.emergencyPhone && !companyProfile.emergencyPhone.startsWith('[');
  const validEmail = companyProfile.email && !companyProfile.email.startsWith('[');

  return (
    <footer data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white border-t border-white/10">
      <div className="site-container py-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 space-y-4">
            <p className="text-[16px] font-medium leading-none text-secondary-400">
              {brand.logoTagline}
            </p>
            <p className="max-w-sm text-[15px] leading-relaxed text-neutral-400">
              {brand.tagline} Twice-weekly {brand.companionLabel} visits, supervised home nurse plans, GPS check-ins, and
              weekly nurse reports in {cities.join(', ')}.
            </p>
            <p className="text-[13px] text-neutral-500">
              {companyProfile.domainCom} · {companyProfile.domainIn}
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 gap-8 sm:grid-cols-4 items-start">
            <div className="space-y-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] leading-none text-neutral-500">Services</h3>
              <ul className="space-y-3 text-[15px] leading-snug text-neutral-300">
                {serviceCategories.slice(0, 6).map((s) => (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="hover:text-secondary-400 transition-colors">
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] leading-none text-neutral-500">Company</h3>
              <ul className="space-y-3 text-[15px] leading-snug text-neutral-300">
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

            <div className="space-y-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] leading-none text-neutral-500">Portals</h3>
              <ul className="space-y-3 text-[15px] leading-snug text-neutral-300">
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

            <div className="space-y-4">
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] leading-none text-neutral-500">Connect</h3>
              <ul className="space-y-3 text-[15px] leading-snug text-neutral-300">
                <li>
                  {validPhone ? (
                    <a
                      href={`tel:${companyProfile.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                    >
                      <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>{companyProfile.phone}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-neutral-400">
                      <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>{companyProfile.phone}</span>
                    </span>
                  )}
                </li>
                <li>
                  {validSos ? (
                    <a
                      href={`tel:${companyProfile.emergencyPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                    >
                      <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>{companyProfile.emergencyPhone}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-neutral-400">
                      <Phone className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>SOS: {companyProfile.emergencyPhone}</span>
                    </span>
                  )}
                </li>
                <li>
                  {validEmail ? (
                    <a
                      href={`mailto:${companyProfile.email}`}
                      className="inline-flex items-center gap-2 hover:text-secondary-400 transition-colors"
                    >
                      <Mail className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>{companyProfile.email}</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-neutral-400">
                      <Mail className="h-4 w-4 text-secondary-400" aria-hidden="true" />
                      <span>{companyProfile.email}</span>
                    </span>
                  )}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-white/10 pt-8 text-[14px] text-neutral-400">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span>© 2026 {brand.name}. All rights reserved.</span>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/credits" className="hover:text-white transition-colors">
              Photo credits
            </Link>
            <Link href="/media-credits" className="hover:text-white transition-colors">
              Hero videos are illustrative AI-generated visuals.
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
