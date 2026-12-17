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
  posterAlt?: string;
  videoUrl: string;
  videoWebmUrl?: string;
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

  return (
    <section
      data-header-theme="dark"
      data-nav-theme="dark"
      className="hero-stage relative w-full overflow-hidden bg-black text-white flex flex-col"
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
                  alt={slide.posterAlt ?? slide.headline}
                  fill
                  priority={idx === 0}
                  quality={85}
                  sizes="100vw"
                  className="object-cover"
                />
                {slide.hasVideo && !reducedMotion && (
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    muted
                    autoPlay={idx === 0}
                    loop
                    playsInline
                    preload={idx === 0 ? 'auto' : 'none'}
                    poster={slide.posterUrl}
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                  >
                    {slide.videoWebmUrl && <source src={slide.videoWebmUrl} type="video/webm" />}
                    <source src={slide.videoUrl} type="video/mp4" />
                  </video>
                )}
              </div>
            </div>
          );
        })}

        {/* Soft top gradient for transparent navbar readability (160px tall, no hard edge) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[160px]"
          style={{
            background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.45) 0%, transparent 100%)',
          }}
        />

        {/* Soft left-to-right gradient behind hero copy for WCAG AA contrast on bright video frames */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: 'linear-gradient(to right, rgba(0, 0, 0, 0.55) 0%, transparent 65%)',
          }}
        />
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

      {/* Progress lines anchored on the right gutter line, always clear of CTAs and floating assistant */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[72px] min-[1440px]:bottom-[56px] z-30">
        <div className="site-container flex justify-end">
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
