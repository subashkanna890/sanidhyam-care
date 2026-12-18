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
  posterUrl: string;
  posterMobileUrl?: string;
  videoUrl: string;
  videoWebmUrl?: string;
  video720Url?: string;
  video720WebmUrl?: string;
  hasVideo: boolean;
}

interface NetworkInformationLike {
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [active, setActive] = useState(0);
  const [warmSlides, setWarmSlides] = useState<number[]>([0]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [readySlides, setReadySlides] = useState<Record<number, boolean>>({});
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});
  const retriedRef = useRef<Record<number, boolean>>({});
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const copyGroupRef = useRef<HTMLDivElement | null>(null);
  const progressBarRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const posterOnly = reducedMotion || saveData;

  useEffect(() => {
    setWarmSlides((prev) => (prev.includes(active) ? prev : [...prev, active]));
    if (posterOnly || slides.length <= 1) return;
    // Start warming the next slide ~3 seconds before the 8s auto-advance
    const warmTimer = window.setTimeout(() => {
      const nextIdx = (active + 1) % slides.length;
      setWarmSlides((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
    }, 5000);
    return () => window.clearTimeout(warmTimer);
  }, [active, posterOnly, slides.length]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener('change', syncMotion);

    const screenMq = window.matchMedia('(max-width: 899px)');
    const syncScreen = () => setIsSmallScreen(screenMq.matches);
    syncScreen();
    screenMq.addEventListener('change', syncScreen);

    const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    const syncSaveData = () => setSaveData(Boolean(conn?.saveData));
    syncSaveData();
    conn?.addEventListener?.('change', syncSaveData);

    return () => {
      mq.removeEventListener('change', syncMotion);
      screenMq.removeEventListener('change', syncScreen);
      conn?.removeEventListener?.('change', syncSaveData);
    };
  }, []);

  useEffect(() => {
    if (posterOnly || slides.length <= 1) return;
    const timer = window.setTimeout(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [active, posterOnly, slides.length]);

  useEffect(() => {
    const cleanups: Array<() => void> = [];

    const syncVideos = () => {
      videoRefs.current.forEach((video, idx) => {
        if (!video) return;
        video.muted = true;
        video.defaultMuted = true;

        if (video.readyState >= 2 && video.videoWidth > 0) {
          setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
        }

        if (idx === active && !posterOnly && !failedSlides[idx] && !document.hidden) {
          const attemptPlay = () => {
            video.muted = true;
            video.defaultMuted = true;
            const playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(() => {
                const retryPlay = () => {
                  video.muted = true;
                  video.defaultMuted = true;
                  video.play().catch(() => {});
                };
                window.addEventListener('pointerdown', retryPlay, { once: true });
                window.addEventListener('keydown', retryPlay, { once: true });
                cleanups.push(() => {
                  window.removeEventListener('pointerdown', retryPlay);
                  window.removeEventListener('keydown', retryPlay);
                });
              });
            }
          };

          attemptPlay();
          if (video.readyState < 2) {
            const onCanPlay = () => {
              if (video.readyState >= 2 && video.videoWidth > 0) {
                setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
              }
              if (video.paused && !posterOnly && !failedSlides[idx] && !document.hidden) {
                attemptPlay();
              }
            };
            video.addEventListener('canplay', onCanPlay, { once: true });
            cleanups.push(() => video.removeEventListener('canplay', onCanPlay));
          }
        } else {
          video.pause();
          try {
            if (video.currentTime !== 0) {
              video.currentTime = 0;
            }
          } catch {
            // Ignore seek errors before metadata is ready
          }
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
      cleanups.forEach((fn) => fn());
    };
  }, [active, posterOnly, failedSlides]);

  const handleVideoError = (idx: number, slide: HeroSlideItem) => {
    const video = videoRefs.current[idx];
    console.error(`[HeroSlider] Video playback error on slide ${idx + 1} (${slide.videoUrl})`, video?.error ?? null);
    if (!retriedRef.current[idx] && video) {
      retriedRef.current[idx] = true;
      try {
        video.load();
        if (idx === active && !posterOnly) {
          video.muted = true;
          video.play().catch(() => {
            setFailedSlides((prev) => ({ ...prev, [idx]: true }));
          });
        }
        return;
      } catch {
        // fall through to poster fallback
      }
    }
    setFailedSlides((prev) => ({ ...prev, [idx]: true }));
  };

  useEffect(() => {
    if (posterOnly) {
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
  }, [active, posterOnly]);

  return (
    <section
      data-header-theme="dark"
      data-nav-theme="dark"
      className="hero-stage relative w-full overflow-hidden bg-black text-white flex flex-col"
    >
      {/* Background slides with 600ms crossfade */}
      <div className="isolate absolute inset-0">
        {slides.map((slide, idx) => {
          const isVisible = idx === active;
          const posterSrc = isSmallScreen && slide.posterMobileUrl ? slide.posterMobileUrl : slide.posterUrl;
          const isVideoReady = Boolean(readySlides[idx]);
          const hasError = Boolean(failedSlides[idx]);
          const showPoster = posterOnly || hasError || !isVideoReady;
          return (
            <div
              key={slide.id}
              aria-hidden={!isVisible}
              className={`absolute inset-0 overflow-hidden transition-opacity duration-[600ms] ease-out ${
                isVisible ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              {showPoster && (
                /* Show high-res poster while video loads, on error fallback, or with Reduced Motion / Data Saver */
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={posterSrc}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 z-0 h-full w-full object-cover"
                />
              )}
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                muted
                autoPlay={!posterOnly && idx === 0}
                loop
                playsInline
                preload={posterOnly ? 'none' : idx === 0 ? 'auto' : warmSlides.includes(idx) ? 'metadata' : 'none'}
                poster={posterSrc}
                onLoadedData={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth > 0) {
                    setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
                  }
                }}
                onPlaying={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth > 0) {
                    setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
                  }
                }}
                onError={() => handleVideoError(idx, slide)}
                onEnded={() => {
                  if (!posterOnly && isVisible && slides.length > 1) {
                    setActive((prev) => (prev + 1) % slides.length);
                  }
                }}
                aria-hidden="true"
                className={`absolute inset-0 z-[1] h-full w-full object-cover ${
                  hasError || posterOnly ? 'hidden' : ''
                }`}
              >
                {slide.video720Url ? (
                  <>
                    <source media="(min-width: 900px)" src={slide.videoUrl} type="video/mp4" />
                    {slide.videoWebmUrl && (
                      <source media="(min-width: 900px)" src={slide.videoWebmUrl} type="video/webm" />
                    )}
                    <source src={slide.video720Url} type="video/mp4" />
                    {slide.video720WebmUrl && <source src={slide.video720WebmUrl} type="video/webm" />}
                  </>
                ) : (
                  <>
                    <source src={slide.videoUrl} type="video/mp4" />
                    {slide.videoWebmUrl && <source src={slide.videoWebmUrl} type="video/webm" />}
                  </>
                )}
              </video>
            </div>
          );
        })}

        {/* Soft top gradient for transparent navbar readability (no heavy tint or blur) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[120px]"
          style={{
            background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0.28) 0%, transparent 100%)',
          }}
        />

        {/* Light left-to-right gradient behind hero copy (~34% black left fading out by 65% width) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background: 'linear-gradient(to right, rgba(0, 0, 0, 0.34) 0%, transparent 65%)',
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

      {/* Persistent bottom-left AI-generated video disclosure (visible on all slides & viewports, zero overlap) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[22px] sm:bottom-[56px] z-30">
        <div className="site-container flex items-center">
          <p
            data-hero-disclosure
            className="text-[12px] leading-none font-normal tracking-wide text-white/80"
            style={{ textShadow: '0 1px 8px rgba(0, 0, 0, 0.55)' }}
          >
            Illustrative AI-generated video
          </p>
        </div>
      </div>

      {/* Progress lines anchored on the right gutter line */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[56px] z-30">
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
