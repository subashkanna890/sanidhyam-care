'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ArrowRight } from 'lucide-react';

export interface HeroSlideItem {
  id: string;
  eyebrow: string;
  headline: string;
  subtext: string;
}

const SLIDE_BACKDROPS = [
  'radial-gradient(ellipse 75% 75% at 78% 42%, rgba(19, 70, 63, 0.72) 0%, rgba(10, 34, 30, 0.42) 48%, rgba(0, 0, 0, 1) 82%), radial-gradient(circle at 86% 76%, rgba(246, 180, 68, 0.14) 0%, rgba(0, 0, 0, 0) 52%)',
  'radial-gradient(ellipse 72% 72% at 72% 28%, rgba(19, 70, 63, 0.68) 0%, rgba(11, 38, 34, 0.40) 46%, rgba(0, 0, 0, 1) 80%), radial-gradient(circle at 22% 82%, rgba(246, 180, 68, 0.11) 0%, rgba(0, 0, 0, 0) 48%)',
  'radial-gradient(ellipse 76% 70% at 80% 58%, rgba(19, 70, 63, 0.74) 0%, rgba(9, 31, 28, 0.44) 48%, rgba(0, 0, 0, 1) 84%), radial-gradient(circle at 64% 20%, rgba(246, 180, 68, 0.10) 0%, rgba(0, 0, 0, 0) 46%)',
  'radial-gradient(ellipse 70% 78% at 74% 48%, rgba(19, 70, 63, 0.70) 0%, rgba(10, 35, 31, 0.42) 48%, rgba(0, 0, 0, 1) 82%), radial-gradient(circle at 88% 24%, rgba(246, 180, 68, 0.13) 0%, rgba(0, 0, 0, 0) 50%)',
];

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const copyGroupRef = useRef<HTMLDivElement | null>(null);
  const progressBarRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener('change', syncMotion);
    return () => mq.removeEventListener('change', syncMotion);
  }, []);

  useEffect(() => {
    if (reducedMotion || slides.length <= 1) return;
    const timer = window.setTimeout(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [active, reducedMotion, slides.length]);

  useEffect(() => {
    if (reducedMotion) {
      progressBarRefs.current.forEach((bar, idx) => {
        if (bar) gsap.set(bar, { scaleX: idx === active ? 1 : 0 });
      });
      return;
    }

    const ctx = gsap.context(() => {
      const copyNodes = copyGroupRef.current?.querySelectorAll('[data-hero-line]');
      if (copyNodes && copyNodes.length > 0) {
        gsap.fromTo(
          copyNodes,
          { opacity: 0, y: 24 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
          },
        );
      }

      progressBarRefs.current.forEach((bar, idx) => {
        if (!bar) return;
        gsap.killTweensOf(bar);
        if (idx === active) {
          gsap.fromTo(
            bar,
            { scaleX: 0 },
            { scaleX: 1, duration: 8, ease: 'none' },
          );
        } else {
          gsap.set(bar, { scaleX: 0 });
        }
      });
    });

    return () => ctx.revert();
  }, [active, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      data-header-theme="dark"
      data-nav-theme="dark"
      className="hero-stage relative w-full overflow-hidden bg-black text-white flex flex-col"
    >
      {/* Clean Sanidhyam dark gradient backdrop (no background videos) */}
      <div className="isolate absolute inset-0" aria-hidden="true">
        {slides.map((slide, idx) => {
          const isVisible = idx === active;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-[600ms] ease-out ${
                isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              style={{
                background: SLIDE_BACKDROPS[idx % SLIDE_BACKDROPS.length],
              }}
            />
          );
        })}
      </div>

      {/* Single vertically centered foreground wrapper clearing header (top) and progress lines (bottom) */}
      <div className="site-container hero-content-wrap relative z-20 flex-1 grid content-center">
        <div ref={copyGroupRef} className="grid w-full">
          {slides.map((slide, idx) => {
            const isVisible = idx === active;
            return (
              <div
                key={slide.id}
                aria-hidden={!isVisible}
                className={`col-start-1 row-start-1 flex h-full flex-col items-start transition-opacity duration-500 ease-out ${
                  isVisible ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none select-none z-0'
                }`}
              >
                <p
                  {...(isVisible ? { 'data-hero-line': '' } : {})}
                  className="hero-eyebrow uppercase font-medium text-secondary-400"
                >
                  {slide.eyebrow}
                </p>
                {idx === 0 ? (
                  <h1
                    {...(isVisible ? { 'data-hero-line': '' } : {})}
                    className="hero-heading font-display text-white"
                  >
                    {slide.headline}
                  </h1>
                ) : (
                  <p
                    role="heading"
                    aria-level={2}
                    {...(isVisible ? { 'data-hero-line': '' } : {})}
                    className="hero-heading font-display text-white"
                  >
                    {slide.headline}
                  </p>
                )}
                <p
                  {...(isVisible ? { 'data-hero-line': '' } : {})}
                  className="hero-subtext font-normal"
                >
                  {slide.subtext}
                </p>

                <div
                  {...(isVisible ? { 'data-hero-line': '' } : {})}
                  className="hero-cta-row"
                >
                  <Link
                    href="/signup?role=requester"
                    tabIndex={isVisible ? undefined : -1}
                    className="group wac-link-underline min-h-[48px] items-center text-body-lg font-normal text-secondary-400 hover:text-white transition-colors"
                  >
                    <span>Request Care</span>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    href="/signup?role=partner"
                    tabIndex={isVisible ? undefined : -1}
                    className="group wac-link-underline min-h-[48px] items-center text-body-lg font-normal text-white/95 hover:text-secondary-400 transition-colors"
                  >
                    <span>Become a Sanidhyam Companion</span>
                    <ArrowRight
                      className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right-gutter slide progress indicators */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[56px] z-30">
        <div className="site-container flex flex-col items-end">
          <div
            className="pointer-events-auto flex items-center gap-3"
            role="tablist"
            aria-label="Hero slides"
          >
            {slides.map((slide, idx) => {
              const isActive = idx === active;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show slide ${idx + 1}: ${slide.eyebrow}`}
                  onClick={() => setActive(idx)}
                  className="group inline-flex h-6 items-center focus-visible:outline-none"
                >
                  <span className="relative block h-[2px] w-8 sm:w-12 overflow-hidden bg-white/30 group-hover:bg-white/60">
                    <span
                      ref={(el) => {
                        progressBarRefs.current[idx] = el;
                      }}
                      className="absolute inset-0 origin-left bg-secondary-400"
                      style={{ transform: `scaleX(${isActive ? 1 : 0})` }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
