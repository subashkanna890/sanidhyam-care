'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { blogPosts, brand, platformStats, serviceCategories } from '@sanidhyam/shared';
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
    title: 'Submit Care Request',
    desc: 'Share elder health summary, medicines, services needed, schedule, and pinned home location.',
  },
  {
    step: '02',
    title: 'Admin Reviews & Assigns',
    desc: 'Our Sanidhyam coordinator matches skills, language, and proximity to assign a verified Care Partner.',
  },
  {
    step: '03',
    title: 'Partner Accepts & Starts',
    desc: 'Your assigned Care Partner confirms the visit schedule and reviews elder care instructions.',
  },
  {
    step: '04',
    title: 'Track Care & Attendance',
    desc: 'Monitor geofenced check-ins, daily meal & medicine logs, vitals, and raise requests anytime.',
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
  const headingClass = compact
    ? 'font-display text-[26px] font-extralight leading-[1.15] tracking-[-0.02em] text-white'
    : 'font-display text-[44px] xl:text-[56px] font-extralight leading-[1.08] tracking-[-0.02em] text-white';

  const ctaClass =
    'group inline-flex min-h-[48px] items-center gap-3 rounded-none border border-white px-7 py-3.5 text-[15px] font-normal text-white transition-colors duration-200 hover:bg-white hover:text-black';

  if (activeKey === 'services') {
    return (
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Our Senior Care Services</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            11 dedicated old-age home care services—personally matched and assigned by our care coordinators.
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
          <span>View all 11 services</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (activeKey === 'how-it-works') {
    return (
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>How It Works</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Our care coordinators personally review every elder Care Request, assign a verified Care Partner, and monitor
            every shift.
          </p>
        </div>

        <ol className="divide-y divide-white/15 border-t border-white/15">
          {howItWorksSteps.map((item) => (
            <li key={item.step} className="flex items-start gap-5 py-4">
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
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>About Sanidhyam</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            {brand.name} was built exclusively for senior citizens—giving families peace of mind through admin-assigned
            Care Partners and live, geofenced daily care reporting.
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
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Insights</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Practical advice on senior fall prevention, dementia routines, and post-stroke home recovery.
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
      <div className={compact ? 'space-y-5' : 'space-y-8'}>
        <div className="space-y-3">
          {!compact && <h2 className={headingClass}>Build a respected career caring for seniors at home.</h2>}
          <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
            Care Partners join free of charge, receive verified shift assignments from our care coordinators, and are
            supported by clear guidelines and SOS backing.
          </p>
        </div>

        <div className="border-t border-white/15 pt-5 text-[15px] text-neutral-300 space-y-1">
          <p>Locations: Thiruvananthapuram · Kochi · Bengaluru · Chennai</p>
          <p className="text-[#A8A8A8]">
            Onboarding Desk:{' '}
            <a href={`tel:${brand.partnerDeskPhone.replace(/\s+/g, '')}`} className="text-white hover:text-secondary-400">
              {brand.partnerDeskPhone}
            </a>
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
    <div className={compact ? 'space-y-5' : 'space-y-8'}>
      <div className="space-y-3">
        {!compact && <h2 className={headingClass}>Talk to a Sanidhyam Coordinator</h2>}
        <p className="max-w-[520px] text-[16px] leading-[1.6] text-[#A8A8A8]">
          Need help arranging elderly companionship, dementia care, or home nursing for your parents? Send an enquiry and
          our coordinator will guide you.
        </p>
      </div>

      <div className={cn('grid gap-6 border-t border-white/15 pt-6 text-[16px]', compact ? 'grid-cols-1' : 'grid-cols-2')}>
        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Family Helpline</p>
          <a
            href={`tel:${brand.supportPhone.replace(/\s+/g, '')}`}
            className="block text-white hover:text-secondary-400 transition-colors"
          >
            {brand.supportPhone}
          </a>
          <p className="text-[13px] text-[#A8A8A8]">8 AM – 9 PM IST</p>
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">24/7 Senior SOS Desk</p>
          <a
            href={`tel:${brand.sosPhone.replace(/\s+/g, '')}`}
            className="block text-secondary-400 hover:text-white transition-colors"
          >
            {brand.sosPhone}
          </a>
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Email Support</p>
          <a
            href={`mailto:${brand.supportEmail}`}
            className="block text-white hover:text-secondary-400 transition-colors"
          >
            {brand.supportEmail}
          </a>
        </div>

        <div className="space-y-1.5">
          <p className="text-[12px] uppercase tracking-[0.18em] text-[#8C8C8C]">Service Hubs</p>
          <p className="text-neutral-300 text-[15px]">Thiruvananthapuram · Kochi · Bengaluru · Chennai</p>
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
  const firstDesktopLinkRef = useRef<HTMLAnchorElement>(null);
  const firstMobileBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setActiveKey('services');
      setMobileExpanded('services');
      const raf1 = requestAnimationFrame(() => {
        const raf2 = requestAnimationFrame(() => setVisible(true));
        return () => cancelAnimationFrame(raf2);
      });
      return () => cancelAnimationFrame(raf1);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(false), 300);
    return () => window.clearTimeout(timer);
  }, [open]);

  // Focus first item on open & trap focus inside the overlay while open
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
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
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
        'fixed inset-0 z-[70] h-screen w-screen overflow-y-auto bg-black text-white transition-opacity ease-out motion-reduce:transition-opacity',
        visible ? 'opacity-100 duration-[400ms]' : 'opacity-0 duration-[300ms] pointer-events-none',
      )}
    >
      {/* Subtle bottom-right blurred radial glow in Sanidhyam deep green #13463F with faint amber hint */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -bottom-32 -right-32 h-[640px] w-[640px] rounded-full opacity-90 blur-[160px]"
          style={{
            background:
              'radial-gradient(circle, rgba(246,180,68,0.16) 0%, rgba(19,70,63,0.72) 40%, rgba(19,70,63,0.0) 75%)',
          }}
        />
      </div>

      {/* Close X button at top right (~32px from edges, 40px thin X, NO logo inside overlay) */}
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className="group fixed right-6 top-6 lg:right-8 lg:top-8 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full text-white transition-[transform,opacity,background-color] duration-200 hover:bg-white/[0.12] hover:opacity-80 motion-reduce:transform-none"
      >
        <X
          className="h-10 w-10 transition-transform duration-200 group-hover:rotate-90 motion-reduce:transform-none"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </button>

      {/* Desktop two-column layout */}
      <div className="relative z-10 hidden lg:flex min-h-screen w-full items-center px-20 py-20">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-12">
          {/* LEFT column (~55% width): active panel content */}
          <div
            className={cn(
              'w-[56%] pr-8 transition-[opacity,transform] ease-out motion-reduce:transform-none motion-reduce:transition-opacity',
              visible
                ? 'opacity-100 translate-y-0 duration-300 delay-150'
                : 'opacity-0 translate-y-3 duration-200 delay-0',
            )}
          >
            <div key={activeKey} className="animate-[wacPanelIn_300ms_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none">
              <MenuPanelContent activeKey={activeKey} onNavigate={onClose} />
            </div>
          </div>

          {/* RIGHT column (starts at ~66% of width, left-aligned menu list) */}
          <nav aria-label="Full menu links" className="w-[34%] flex flex-col justify-center">
            <ul className="flex flex-col space-y-2">
              {menuItems.map((item, idx) => {
                const isActive = activeKey === item.key;
                return (
                  <li
                    key={item.key}
                    style={{
                      transitionDelay: visible ? `${idx * 70}ms` : '0ms',
                    }}
                    className={cn(
                      'transition-[opacity,transform] ease-out motion-reduce:transform-none',
                      visible ? 'opacity-100 translate-x-0 duration-[400ms]' : 'opacity-0 translate-x-6 duration-[250ms]',
                    )}
                  >
                    <Link
                      ref={idx === 0 ? firstDesktopLinkRef : undefined}
                      href={item.href}
                      onMouseEnter={() => setActiveKey(item.key)}
                      onFocus={() => setActiveKey(item.key)}
                      onClick={onClose}
                      className={cn(
                        'inline-block font-display text-[40px] font-extralight leading-[1.6] tracking-[-0.015em] transition-colors duration-200',
                        isActive ? 'text-white' : 'text-[#8C8C8C] hover:text-white',
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 flex items-center gap-6 border-t border-white/15 pt-6 text-[16px]">
              <Link
                href="/login"
                onClick={onClose}
                className="text-white transition-colors duration-200 hover:text-secondary-400"
              >
                Login
              </Link>
              <Link
                href="/signup"
                onClick={onClose}
                className="text-white transition-colors duration-200 hover:text-secondary-400"
              >
                Sign up
              </Link>
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile accordion layout (< 1024px) */}
      <div className="relative z-10 flex lg:hidden min-h-screen flex-col justify-between px-6 pt-24 pb-10">
        <div className="space-y-2">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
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
                    <div className="pt-3 pb-6 animate-[wacPanelIn_250ms_ease-out_both] motion-reduce:animate-none">
                      <MenuPanelContent activeKey={item.key} onNavigate={onClose} compact />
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
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-none border border-white px-5 py-3 text-[15px] text-white transition-colors hover:bg-white hover:text-black"
          >
            Login
          </Link>
          <Link
            href="/signup"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center rounded-none border border-white px-5 py-3 text-[15px] text-white transition-colors hover:bg-white hover:text-black"
          >
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
