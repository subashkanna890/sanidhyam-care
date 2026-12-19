'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { blogPosts, brand, platformStats, serviceCategories } from '@sanidhyam/shared';
import { usePublicContent } from '@/hooks/usePublicContent';
import { cn } from '../Button';

type MenuKey = 'services' | 'how-it-works' | 'about' | 'blog' | 'careers' | 'contact';

interface MenuItemDef {
  key: MenuKey;
  label: string;
  href: string;
}

const menuItems: MenuItemDef[] = [
  { key: 'services', label: 'Services', href: '/services' },
  { key: 'how-it-works', label: 'How it Works', href: '/how-it-works' },
  { key: 'about', label: 'About', href: '/about' },
  { key: 'blog', label: 'Blog', href: '/blog' },
  { key: 'careers', label: 'Careers', href: '/careers' },
  { key: 'contact', label: 'Contact', href: '/contact' },
];

const howItWorksSteps = [
  {
    step: '01',
    title: 'Intro Call & Home Safety Check',
    desc: 'Our Operations Manager speaks with family abroad and checks the parent’s home safety before visits.',
  },
  {
    step: '02',
    title: 'First Visit & Permission',
    desc: 'Nurse or manager introduces the proposed Sanidhyam Companion, agrees the plan, and records photo/voice consent.',
  },
  {
    step: '03',
    title: 'Agreement & Backup Match',
    desc: 'Family signs the Service Agreement & Money Rule, pays first month, and receives primary + backup matches.',
  },
  {
    step: '04',
    title: 'GPS Visits & Weekly Report',
    desc: 'Fixed-day visits with GPS check-in, ticked family checklists, weekly nurse update & 90-day review.',
  },
];

function MenuPanelContent({
  activeKey,
  onNavigate,
  compact = false,
}: {
  activeKey: MenuKey;
  onNavigate: () => void;
  compact?: boolean;
}) {
  const { companyProfile, cities } = usePublicContent();
  const validPhone = companyProfile.phone && !companyProfile.phone.startsWith('[');
  const validSos = companyProfile.emergencyPhone && !companyProfile.emergencyPhone.startsWith('[');
  const validEmail = companyProfile.email && !companyProfile.email.startsWith('[');

  const headingClass = compact
    ? 'font-display text-[26px] font-extralight leading-[1.15] tracking-[-0.02em] text-white'
    : 'menu-panel-heading font-display font-extralight tracking-[-0.02em] text-white';

  const ctaClass =
    'group inline-flex min-h-[48px] items-center gap-3 rounded-none border border-white px-7 py-3.5 text-[15px] font-normal text-white transition-colors duration-200 hover:bg-white hover:text-black';

  if (activeKey === 'services') {
    return (
      <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Our Services &amp; Plans</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Twice-weekly {brand.companionLabel} plans, specialist home add-ons, nurse shifts, escorts &amp; circles.
          </p>
        </div>

        <div className={cn('grid gap-x-8 gap-y-3', compact ? 'grid-cols-1' : 'grid-cols-2')}>
          {serviceCategories.map((svc) => (
            <Link
              key={svc.slug}
              href={`/services/${svc.slug}`}
              onClick={onNavigate}
              className="group flex items-center justify-between border-b border-white/10 py-2 text-[15px] text-neutral-300 transition-colors duration-200 hover:border-secondary-400/50 hover:text-white"
            >
              <span className="pr-3">{svc.title}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 opacity-0 -translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 text-secondary-400"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>

        <Link href="/services" onClick={onNavigate} className={ctaClass}>
          <span>View all plans &amp; services</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (activeKey === 'how-it-works') {
    return (
      <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>How It Works</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Our care coordinators personally review every elder Care Request, assign a verified Sanidhyam Companion, and monitor
            every shift.
          </p>
        </div>

        <ol className="divide-y divide-white/15 border-t border-white/15">
          {howItWorksSteps.map((item) => (
            <li key={item.step} className="menu-step-item flex items-start gap-5 py-4">
              <span className="font-display text-[15px] font-light tracking-[0.08em] text-secondary-400 pt-0.5 shrink-0">
                {item.step}
              </span>
              <div className="space-y-1">
                <p className="text-[17px] font-normal text-white">{item.title}</p>
                <p className="text-[14px] leading-[1.55] text-[#A8A8A8]">{item.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <Link href="/how-it-works" onClick={onNavigate} className={ctaClass}>
          <span>How it Works</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (activeKey === 'about') {
    return (
      <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>About Sanidhyam</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            15-family pilot in Thiruvananthapuram launching mid-January 2027—police-verified {brand.companionLabel}s
            backed by a Supervising Nurse.
          </p>
        </div>

        <div className={cn('grid gap-8 border-t border-white/15 pt-7', compact ? 'grid-cols-1 gap-5' : 'grid-cols-3')}>
          {platformStats.slice(0, 3).map((stat) => (
            <div key={stat.label} className="space-y-1.5">
              <p className="font-display text-[44px] xl:text-[52px] font-extralight leading-none tracking-[-0.02em] text-white">
                {stat.value.toLocaleString('en-IN')}
                <span className="text-secondary-400">{stat.suffix}</span>
              </p>
              <p className="text-[14px] text-[#A8A8A8]">{stat.label}</p>
            </div>
          ))}
        </div>

        <Link href="/about" onClick={onNavigate} className={ctaClass}>
          <span>About us</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (activeKey === 'blog') {
    return (
      <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Insights</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Practical guidance on senior home safety checks, companionship, and scam prevention.
          </p>
        </div>

        <div className="divide-y divide-white/15 border-t border-white/15">
          {blogPosts.slice(0, 3).map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              onClick={onNavigate}
              className="group block py-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#A8A8A8]">
                <span className="text-secondary-400">{post.category}</span>
                <span>{post.readTimeMin} mins read</span>
              </div>
              <p className="font-display text-[19px] font-light leading-[1.35] text-neutral-100 transition-colors duration-200 group-hover:text-secondary-400">
                {post.title}
              </p>
            </Link>
          ))}
        </div>

        <Link href="/blog" onClick={onNavigate} className={ctaClass}>
          <span>Explore all insights</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (activeKey === 'careers') {
    return (
      <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Become a Sanidhyam Companion.</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Nursing students and caregivers join free, complete 3-day SOP training &amp; 2 supervised visits, and
            earn respectfully with strict boundaries.
          </p>
        </div>

        <div className="border-t border-white/15 pt-5 text-[15px] text-neutral-300 space-y-1">
          <p>Pilot City: {cities.join(', ')}</p>
          <p className="text-[#A8A8A8]">
            Onboarding Desk:{' '}
            {validPhone ? (
              <a href={`tel:${companyProfile.phone.replace(/\s+/g, '')}`} className="text-white hover:text-secondary-400">
                {companyProfile.phone}
              </a>
            ) : (
              <span>{companyProfile.phone}</span>
            )}
          </p>
        </div>

        <Link href="/careers" onClick={onNavigate} className={ctaClass}>
          <span>Explore careers</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-5' : 'menu-panel-body space-y-8'}>
      <div className="space-y-3">
        {!compact && <h2 className={headingClass}>Talk to Our Thiruvananthapuram Desk</h2>}
        <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
          Need a companion, customisable add-on visits, or home nurse support for your parent? Reach our coordinator.
        </p>
      </div>

      <div className={cn('grid gap-6 border-t border-white/15 pt-6 text-[16px]', compact ? 'grid-cols-1' : 'grid-cols-2')}>
        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Family Helpline</p>
          {validPhone ? (
            <a
              href={`tel:${companyProfile.phone.replace(/\s+/g, '')}`}
              className="block text-white hover:text-secondary-400 transition-colors"
            >
              {companyProfile.phone}
            </a>
          ) : (
            <span className="block text-neutral-300">{companyProfile.phone}</span>
          )}
          <p className="text-[13px] text-[#A8A8A8]">8 AM – 9 PM IST</p>
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Senior SOS Desk</p>
          {validSos ? (
            <a
              href={`tel:${companyProfile.emergencyPhone.replace(/\s+/g, '')}`}
              className="block text-secondary-400 hover:text-white transition-colors"
            >
              {companyProfile.emergencyPhone}
            </a>
          ) : (
            <span className="block text-secondary-400">{companyProfile.emergencyPhone}</span>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Email Support</p>
          {validEmail ? (
            <a
              href={`mailto:${companyProfile.email}`}
              className="block text-white hover:text-secondary-400 transition-colors"
            >
              {companyProfile.email}
            </a>
          ) : (
            <span className="block text-neutral-300">{companyProfile.email}</span>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Pilot Location</p>
          <p className="text-neutral-300 text-[15px]">{cities.join(', ')}</p>
        </div>
      </div>

      <Link href="/contact" onClick={onNavigate} className={ctaClass}>
        <span>Contact us</span>
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </div>
  );
}

export interface MenuOverlayProps {
  open: boolean;
  onClose: () => void;
  onOpenSearch?: () => void;
}

export function MenuOverlay({ open, onClose, onOpenSearch }: MenuOverlayProps) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const [activeKey, setActiveKey] = useState<MenuKey>('services');
  const [mobileExpanded, setMobileExpanded] = useState<MenuKey | null>('services');
  const dialogRef = useRef<HTMLDivElement>(null);
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const hoverIntentRef = useRef<number | null>(null);
  const firstDesktopLinkRef = useRef<HTMLAnchorElement>(null);
  const firstMobileBtnRef = useRef<HTMLButtonElement>(null);

  const clearHoverIntent = () => {
    if (hoverIntentRef.current !== null) {
      window.clearTimeout(hoverIntentRef.current);
      hoverIntentRef.current = null;
    }
  };

  const handleMenuHoverStart = (key: MenuKey) => {
    clearHoverIntent();
    hoverIntentRef.current = window.setTimeout(() => {
      hoverIntentRef.current = null;
      setActiveKey(key);
    }, 80);
  };

  const handleNavigate = () => {
    clearHoverIntent();
    onClose();
  };

  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let closeTimer = 0;

    if (open) {
      setRendered(true);
      setActiveKey('services');
      setMobileExpanded('services');
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      clearHoverIntent();
      setVisible(false);
      closeTimer = window.setTimeout(() => setRendered(false), 260);
    }

    return () => {
      if (raf1) cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      if (closeTimer) window.clearTimeout(closeTimer);
    };
  }, [open]);

  // Cleanup pending hover timer on unmount
  useEffect(() => {
    return () => clearHoverIntent();
  }, []);

  // Reset scroll to top when switching desktop left preview panel
  useEffect(() => {
    if (leftScrollRef.current) {
      leftScrollRef.current.scrollTop = 0;
    }
  }, [activeKey]);

  // Focus first item on open & trap focus strictly inside overlay while open
  useEffect(() => {
    if (!open || !rendered) return;
    const focusTimer = window.setTimeout(() => {
      if (window.innerWidth >= 1024) {
        firstDesktopLinkRef.current?.focus();
      } else {
        firstMobileBtnRef.current?.focus();
      }
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.getClientRects().length > 0 && el.closest('[aria-hidden="true"]') === null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!dialogRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
        return;
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, rendered]);

  if (!rendered) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation menu"
      className={cn(
        'fixed inset-0 z-[70] h-[100dvh] w-screen overflow-y-auto lg:overflow-hidden overscroll-contain bg-black text-white transition-opacity ease-out motion-reduce:transition-opacity',
        visible ? 'opacity-100 duration-[300ms]' : 'opacity-0 duration-[260ms] pointer-events-none',
      )}
    >
      {/* Soft bottom-right radial glow in Sanidhyam deep green #13463F with faint amber hint (zero heavy blur filter thrash) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -bottom-36 -right-36 h-[720px] w-[720px] rounded-full opacity-95"
          style={{
            background:
              'radial-gradient(circle, rgba(246,180,68,0.12) 0%, rgba(19,70,63,0.48) 32%, rgba(19,70,63,0.16) 55%, rgba(0,0,0,0) 74%)',
          }}
        />
      </div>

      {/* Close X button at top right (~32px from edges, 40px thin X, NO logo inside overlay) */}
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={handleNavigate}
        className="group fixed right-6 top-6 lg:right-8 lg:top-8 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full text-white transition-[transform,opacity,background-color] duration-200 hover:bg-white/[0.12] hover:opacity-80 motion-reduce:transform-none"
      >
        <X
          className="h-10 w-10 transition-transform duration-200 group-hover:rotate-90 motion-reduce:transform-none"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {/* Desktop two-column fixed-height layout (separate columns so left scroll never shifts right menu list) */}
      <div className="site-container menu-overlay-desktop relative z-10 hidden lg:flex h-full items-center">
        <div className="flex h-full w-full items-center justify-between gap-12 min-h-0">
          {/* LEFT column (~56% width): fixed max-height internal scroll + fade bottom edge */}
          <div className="w-[56%] h-full min-h-0 flex flex-col justify-center">
            <div ref={leftScrollRef} data-menu-left-panel className="menu-left-scroll relative pr-6">
              <div
                key={activeKey}
                data-menu-panel-body
                className="menu-panel-enter motion-reduce:animate-none pb-6"
              >
                <MenuPanelContent activeKey={activeKey} onNavigate={handleNavigate} />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none sticky bottom-0 h-6 bg-gradient-to-t from-black to-transparent"
              />
            </div>
          </div>

          {/* RIGHT column (~34% width): vertically centered independent menu list + fixed Login/Sign up row */}
          <nav aria-label="Full menu links" className="w-[34%] h-full shrink-0 flex flex-col justify-center">
            <ul className="flex flex-col space-y-1.5">
              {menuItems.map((item, idx) => {
                const isActive = activeKey === item.key;
                return (
                  <li
                    key={item.key}
                    style={{
                      transitionDelay: visible ? `${idx * 45}ms` : '0ms',
                    }}
                    className={cn(
                      'transition-[opacity,transform] ease-out motion-reduce:transform-none',
                      visible ? 'opacity-100 translate-x-0 duration-[300ms]' : 'opacity-0 translate-x-6 duration-[200ms]',
                    )}
                  >
                    <Link
                      ref={idx === 0 ? firstDesktopLinkRef : undefined}
                      href={item.href}
                      onMouseEnter={() => handleMenuHoverStart(item.key)}
                      onMouseLeave={clearHoverIntent}
                      onFocus={() => {
                        clearHoverIntent();
                        setActiveKey(item.key);
                      }}
                      onClick={handleNavigate}
                      className={cn(
                        'menu-item-link inline-block font-display font-extralight tracking-[-0.015em] transition-colors duration-200',
                        isActive ? 'text-white' : 'text-[#8C8C8C] hover:text-white',
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex items-center gap-6 border-t border-white/15 pt-5 text-[16px]">
              <Link
                href="/login"
                onClick={handleNavigate}
                className="text-white transition-colors duration-200 hover:text-secondary-400"
              >
                Login
              </Link>
              <Link
                href="/signup"
                onClick={handleNavigate}
                className="text-white transition-colors duration-200 hover:text-secondary-400"
              >
                Sign up
              </Link>
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile accordion layout (< 1024px) */}
      <div className="site-container relative z-10 flex lg:hidden min-h-full flex-col justify-between pt-24 pb-10">
        <div className="space-y-2">
          {onOpenSearch && (
            <button
              type="button"
              onClick={() => {
                clearHoverIntent();
                onOpenSearch();
              }}
              className="mb-6 flex w-full min-h-[48px] items-center gap-3 border-b border-white/20 pb-3 text-left text-[16px] text-neutral-300 hover:text-white"
            >
              <Search className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              <span>Type to search...</span>
            </button>
          )}

          <nav aria-label="Mobile menu links" className="divide-y divide-white/15">
            {menuItems.map((item, idx) => {
              const expanded = mobileExpanded === item.key;
              return (
                <div key={item.key} className="py-2">
                  <button
                    ref={idx === 0 ? firstMobileBtnRef : undefined}
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setMobileExpanded(expanded ? null : item.key)}
                    className={cn(
                      'flex w-full min-h-[56px] items-center justify-between text-left font-display text-[30px] font-extralight leading-[1.3] transition-colors duration-200',
                      expanded ? 'text-white' : 'text-[#8C8C8C]',
                    )}
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={cn(
                        'h-5 w-5 shrink-0 transition-transform duration-200',
                        expanded && 'rotate-180 text-white',
                      )}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                  {expanded && (
                    <div className="pt-3 pb-6 menu-panel-enter motion-reduce:animate-none">
                      <MenuPanelContent activeKey={item.key} onNavigate={handleNavigate} compact />
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 border-t border-white/15 pt-6">
          <Link
            href="/login"
            onClick={handleNavigate}
            className="inline-flex min-h-[48px] items-center justify-center rounded-none border border-white px-5 py-3 text-[15px] text-white transition-colors hover:bg-white hover:text-black"
          >
            Login
          </Link>
          <Link
            href="/signup"
            onClick={handleNavigate}
            className="inline-flex min-h-[48px] items-center justify-center rounded-none border border-white px-5 py-3 text-[15px] text-white transition-colors hover:bg-white hover:text-black"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
