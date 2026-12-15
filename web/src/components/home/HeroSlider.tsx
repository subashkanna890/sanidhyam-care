'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import gsap from 'gsap';
import { ArrowRight } from 'lucide-react';

export interface HeroSlideItem {
  id: string;
  eyebrow: string;
  headline: string;
  subtext: string;
  posterUrl: string;
  videoUrl: string;
  hasVideo: boolean;
}

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [active, setActive] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const mediaLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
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
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [reducedMotion, slides.length]);

  useEffect(() => {
    let cleanupRetry: (() => void) | null = null;

    const syncVideos = () => {
      videoRefs.current.forEach((video, idx) => {
        if (!video) return;
        if (idx === active && !reducedMotion && !document.hidden) {
          video.muted = true;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              const retryPlay = () => {
                video.muted = true;
                video.play().catch(() => {});
              };
              window.addEventListener('pointerdown', retryPlay, { once: true });
              window.addEventListener('keydown', retryPlay, { once: true });
              cleanupRetry = () => {
                window.removeEventListener('pointerdown', retryPlay);
                window.removeEventListener('keydown', retryPlay);
              };
            });
          }
        } else {
          video.pause();
        }
      });
    };

    syncVideos();

    const onVisibilityChange = () => {
      syncVideos();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cleanupRetry?.();
    };
  }, [active, reducedMotion]);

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

      const activeLayer = mediaLayerRefs.current[active];
      if (activeLayer) {
        gsap.fromTo(
          activeLayer,
          { scale: 1.0 },
          { scale: 1.08, duration: 8, ease: 'none' },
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

  const current = slides[active] ?? slides[0];

  return (
    <section
      data-header-theme="dark"
      data-nav-theme="dark"
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-black text-white flex flex-col justify-end"
    >
      {/* Background slides with crossfade & compositor slow zoom */}
      <div className="absolute inset-0">
        {slides.map((slide, idx) => {
          const isVisible = idx === active;
          return (
            <div
              key={slide.id}
              aria-hidden={!isVisible}
              className={`absolute inset-0 overflow-hidden transition-opacity duration-[600ms] ease-out ${
                isVisible ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
              }`}
            >
              <div
                ref={(el) => {
                  mediaLayerRefs.current[idx] = el;
                }}
                className="relative h-full w-full will-change-transform"
              >
                <Image
                  src={slide.posterUrl}
                  alt={slide.headline}
                  fill
                  priority={idx === 0}
                  sizes="100vw"
                  className="object-cover"
                />
                {slide.hasVideo && !reducedMotion && (
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    src={slide.videoUrl}
                    muted
                    autoPlay={idx === 0}
                    loop
                    playsInline
                    preload={idx === 0 ? 'auto' : 'none'}
                    poster={slide.posterUrl}
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>
            </div>
          );
        })}

        {/* Soft top gradient for transparent navbar readability (160px tall, no hard edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-40 bg-gradient-to-b from-black/55 to-transparent"
        />

        {/* Light left-to-right gradient only so video faces remain bright & warm */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/45 via-black/15 to-transparent"
        />
      </div>

      {/* Foreground Copy & Bottom-Right Progress Indicators aligned to page grid */}
      <div className="relative z-20 mx-auto w-full max-w-[1480px] px-6 lg:px-20 pb-14 sm:pb-20 pt-32 flex flex-col justify-end">
        <div ref={copyGroupRef} className="max-w-4xl space-y-6">
          <p
            data-hero-line=""
            className="text-caption uppercase tracking-[0.22em] font-medium text-secondary-400"
          >
            {current.eyebrow}
          </p>
          <h1
            data-hero-line=""
            className="font-display text-[clamp(40px,6vw,92px)] font-extralight leading-[1.08] tracking-[-0.02em] text-white"
          >
            {current.headline}
          </h1>
          <p
            data-hero-line=""
            className="text-[16px] sm:text-body-lg font-normal text-[#BDBDBD] max-w-2xl leading-[1.6]"
          >
            {current.subtext}
          </p>

          <div data-hero-line="" className="flex flex-wrap items-center gap-8 pt-4">
            <Link
              href="/signup?role=requester"
              className="group wac-link-underline min-h-[48px] text-body-lg font-normal text-secondary-400 hover:text-white transition-colors"
            >
              <span>Request Care</span>
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
            <Link
              href="/signup?role=partner"
              className="group wac-link-underline min-h-[48px] text-body-lg font-normal text-white/95 hover:text-secondary-400 transition-colors"
            >
              <span>Become a Care Partner</span>
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Only hero slide control: thin clickable progress lines filling over slide duration */}
        <div className="mt-10 flex justify-end pr-16 sm:pr-4">
          <div className="flex items-center gap-2.5" role="tablist" aria-label="Hero slides">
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
                  className="group py-4 px-1 focus-visible:outline-none"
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
