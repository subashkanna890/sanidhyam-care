'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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

  const current = slides[active] ?? slides[0];

  return (
    <section
      data-header-theme="dark"
      data-nav-theme="dark"
      className="relative h-screen min-h-[640px] w-full overflow-hidden bg-black text-white flex flex-col justify-end"
    >
      {/* Background slides with crossfade */}
      <div className="absolute inset-0">
        {slides.map((slide, idx) => {
          const isVisible = idx === active;
          return (
            <div
              key={slide.id}
              aria-hidden={!isVisible}
              className={`absolute inset-0 transition-opacity duration-[600ms] ease-out ${
                isVisible ? 'opacity-100 z-0' : 'opacity-0 -z-10 pointer-events-none'
              }`}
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

      {/* Foreground Copy & Bottom-Right Thin Progress Indicators */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-6 lg:pl-[150px] lg:pr-20 pb-14 sm:pb-20 pt-32 flex flex-col justify-end">
        <div className="max-w-4xl space-y-6">
          <p className="text-caption uppercase tracking-[0.22em] font-medium text-secondary-400">
            {current.eyebrow}
          </p>
          <h1 className="font-display text-[40px] sm:text-[60px] lg:text-[74px] font-extralight leading-[1.06] tracking-[-0.03em] text-white">
            {current.headline}
          </h1>
          <p className="text-body-lg font-light text-white/90 max-w-2xl leading-relaxed">
            {current.subtext}
          </p>

          <div className="flex flex-wrap items-center gap-8 pt-4">
            <Link
              href="/signup?role=requester"
              className="group inline-flex min-h-[48px] items-center gap-3 text-body-lg font-normal text-secondary-400 hover:text-white transition-colors"
            >
              <span>Request Care</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
            <Link
              href="/signup?role=partner"
              className="group inline-flex min-h-[48px] items-center gap-3 text-body-lg font-normal text-white/95 hover:text-secondary-400 transition-colors"
            >
              <span>Become a Care Partner</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Only hero slide control: thin clickable progress lines at bottom right */}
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
                  <span
                    className={`block h-[2px] w-8 sm:w-12 transition-all duration-300 ${
                      isActive ? 'bg-secondary-400' : 'bg-white/35 group-hover:bg-white/70'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
