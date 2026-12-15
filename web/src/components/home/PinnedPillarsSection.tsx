'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface Pillar {
  word: string;
  description: string;
  href: string;
  visualType: 'rings' | 'prism' | 'wave' | 'shield';
}

const pillars: Pillar[] = [
  {
    word: 'Care',
    description: 'Compassionate elderly assistance tailored around dignity, patience, and warm human presence.',
    href: '/services/elderly-companionship',
    visualType: 'rings',
  },
  {
    word: 'Trust',
    description: 'Every Care Partner passes Aadhaar checks, police clearance, and admin approval before assignment.',
    href: '/how-it-works',
    visualType: 'prism',
  },
  {
    word: 'Comfort',
    description: 'Familiar home routines, local-language companionship, and personalized dementia & mobility care.',
    href: '/services/dementia-alzheimers-care',
    visualType: 'wave',
  },
  {
    word: 'Safety',
    description: 'Geofenced GPS shift check-ins, daily care & medicine logs, and instant 24/7 SOS escalation.',
    href: '/services/home-nursing-support',
    visualType: 'shield',
  },
];

function PillarGraphic({ type }: { type: Pillar['visualType'] }) {
  if (type === 'rings') {
    return (
      <svg viewBox="0 0 240 240" className="h-52 w-52 sm:h-72 sm:w-72" aria-hidden="true">
        <defs>
          <linearGradient id="snGreenAmber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F6B444" />
            <stop offset="55%" stopColor="#13463F" />
            <stop offset="100%" stopColor="#0A2B26" />
          </linearGradient>
        </defs>
        <circle cx="120" cy="120" r="88" fill="none" stroke="url(#snGreenAmber)" strokeWidth="2.5" opacity="0.9" />
        <ellipse cx="120" cy="120" rx="88" ry="38" transform="rotate(-28 120 120)" fill="none" stroke="#F6B444" strokeWidth="1.5" opacity="0.7" />
        <ellipse cx="120" cy="120" rx="88" ry="38" transform="rotate(34 120 120)" fill="none" stroke="#8ABDB5" strokeWidth="1.2" opacity="0.55" />
      </svg>
    );
  }
  if (type === 'prism') {
    return (
      <svg viewBox="0 0 240 240" className="h-52 w-52 sm:h-72 sm:w-72" aria-hidden="true">
        <polygon points="120,24 212,188 28,188" fill="none" stroke="#F6B444" strokeWidth="2" opacity="0.85" />
        <polygon points="120,56 184,172 56,172" fill="rgba(19,70,63,0.35)" stroke="#8ABDB5" strokeWidth="1.2" />
        <line x1="120" y1="24" x2="120" y2="188" stroke="#F6B444" strokeWidth="1" opacity="0.45" />
      </svg>
    );
  }
  if (type === 'wave') {
    return (
      <svg viewBox="0 0 240 240" className="h-52 w-52 sm:h-72 sm:w-72" aria-hidden="true">
        <circle cx="120" cy="120" r="76" fill="rgba(19,70,63,0.3)" stroke="#13463F" strokeWidth="2" />
        <path d="M36 120 Q78 72 120 120 T204 120" fill="none" stroke="#F6B444" strokeWidth="2.2" />
        <path d="M36 142 Q78 94 120 142 T204 142" fill="none" stroke="#8ABDB5" strokeWidth="1.4" opacity="0.65" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 240" className="h-52 w-52 sm:h-72 sm:w-72" aria-hidden="true">
      <path
        d="M120 26 L196 58 V118 C196 168 162 198 120 214 C78 198 44 168 44 118 V58 Z"
        fill="rgba(19,70,63,0.3)"
        stroke="#F6B444"
        strokeWidth="2"
      />
      <circle cx="120" cy="118" r="28" fill="none" stroke="#8ABDB5" strokeWidth="1.5" />
    </svg>
  );
}

export function PinnedPillarsSection() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const stage = stageRef.current;
      if (!stage) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 1.2 * pillars.length)}`,
          pin: true,
          scrub: 0.6,
          onUpdate: (self) => {
            const idx = Math.min(pillars.length - 1, Math.floor(self.progress * pillars.length));
            setActiveIndex(idx);
          },
        },
      });

      slideRefs.current.forEach((slideEl, idx) => {
        if (!slideEl) return;
        const wordEl = slideEl.querySelector<HTMLElement>('[data-pillar-word]');
        const copyEl = slideEl.querySelector<HTMLElement>('[data-pillar-copy]');
        const graphicEl = slideEl.querySelector<HTMLElement>('[data-pillar-graphic]');

        if (idx === 0) {
          gsap.set(slideEl, { autoAlpha: 1 });
          if (wordEl) gsap.set(wordEl, { opacity: 1, filter: 'blur(0px)' });
          if (copyEl) gsap.set(copyEl, { opacity: 1, y: 0 });
        } else {
          gsap.set(slideEl, { autoAlpha: 0 });
          if (wordEl) gsap.set(wordEl, { opacity: 0, filter: 'blur(20px)' });
          if (copyEl) gsap.set(copyEl, { opacity: 0, y: 28 });
        }

        const startAt = idx * 1.2;
        if (idx > 0) {
          tl.set(slideEl, { autoAlpha: 1 }, startAt);
          if (wordEl) {
            tl.fromTo(
              wordEl,
              { opacity: 0, filter: 'blur(20px)' },
              { opacity: 1, filter: 'blur(0px)', duration: 0.35, ease: 'power2.out' },
              startAt,
            );
          }
          if (copyEl) {
            tl.fromTo(
              copyEl,
              { opacity: 0, y: 28 },
              { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' },
              startAt + 0.08,
            );
          }
        }

        if (graphicEl) {
          tl.fromTo(
            graphicEl,
            { y: 28 },
            { y: -28, duration: 1.0, ease: 'none' },
            startAt,
          );
        }

        if (idx < pillars.length - 1) {
          const outAt = startAt + 0.85;
          if (wordEl) {
            tl.to(
              wordEl,
              { opacity: 0, filter: 'blur(20px)', duration: 0.32, ease: 'power2.in' },
              outAt,
            );
          }
          if (copyEl) {
            tl.to(
              copyEl,
              { opacity: 0, y: -20, duration: 0.28, ease: 'power2.in' },
              outAt,
            );
          }
          tl.set(slideEl, { autoAlpha: 0 }, outAt + 0.33);
        }
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white">
      {/* Desktop pinned GSAP sequence (~120vh per pillar) */}
      <div ref={stageRef} className="hidden lg:flex relative h-screen w-full overflow-hidden items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_68%_48%,rgba(19,70,63,0.34),transparent_50%)]"
        />

        <div className="relative mx-auto w-full max-w-[1480px] px-6 lg:px-20">
          {pillars.map((pillar, idx) => (
            <div
              key={pillar.word}
              ref={(el) => {
                slideRefs.current[idx] = el;
              }}
              aria-hidden={idx !== activeIndex}
              className="absolute inset-x-6 lg:inset-x-20 top-1/2 -translate-y-1/2 grid grid-cols-12 items-center gap-8"
            >
              <div className="col-span-7 space-y-6">
                <h2
                  data-pillar-word=""
                  className="font-display text-[clamp(56px,9vw,136px)] font-extralight leading-none tracking-[-0.03em] text-white will-change-transform"
                >
                  {pillar.word}
                </h2>
                <div data-pillar-copy="" className="space-y-6">
                  <p className="max-w-lg text-[16px] sm:text-body-lg font-normal text-[#BDBDBD] leading-[1.6]">
                    {pillar.description}
                  </p>
                  <Link
                    href={pillar.href}
                    className="group wac-link-underline min-h-[48px] text-body font-normal text-secondary-400 hover:text-white transition-colors"
                  >
                    <span>Learn more</span>
                    <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </Link>
                </div>
              </div>
              <div data-pillar-graphic="" className="col-span-5 flex justify-center will-change-transform">
                <PillarGraphic type={pillar.visualType} />
              </div>
            </div>
          ))}

          <div className="absolute right-6 lg:right-20 top-1/2 -translate-y-1/2 flex flex-col gap-2.5">
            {pillars.map((p, idx) => (
              <span
                key={p.word}
                className={`block w-[2px] transition-all duration-300 ${
                  idx === activeIndex ? 'h-8 bg-secondary-400' : 'h-4 bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Mobile stacked pillars (unpinned, no heavy blur) */}
      <div className="lg:hidden divide-y divide-white/10 overflow-x-hidden">
        {pillars.map((pillar) => (
          <div key={pillar.word} className="px-6 py-[72px] space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-[48px] sm:text-[72px] font-extralight leading-none tracking-[-0.02em] text-white min-w-0">
                {pillar.word}
              </h2>
              <div className="h-24 w-24 sm:h-36 sm:w-36 shrink-0 [&>svg]:h-full [&>svg]:w-full">
                <PillarGraphic type={pillar.visualType} />
              </div>
            </div>
            <p className="text-[16px] font-normal text-[#BDBDBD] leading-[1.6]">{pillar.description}</p>
            <Link
              href={pillar.href}
              className="group wac-link-underline min-h-[48px] text-body font-normal text-secondary-400 hover:text-white transition-colors"
            >
              <span>Learn more</span>
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
