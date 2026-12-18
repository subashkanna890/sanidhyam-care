'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  hasAudio?: boolean;
}

interface NetworkInformationLike {
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

const TARGET_VOLUME = 0.6;
const FADE_DURATION_MS = 300;
const SOUND_SESSION_KEY = 'sanidhyam_hero_sound_pref';

export function HeroSlider({ slides }: { slides: HeroSlideItem[] }) {
  const [active, setActive] = useState(0);
  const [warmSlides, setWarmSlides] = useState<number[]>([0]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saveData, setSaveData] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [readySlides, setReadySlides] = useState<Record<number, boolean>>({});
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});

  // Audio state: ALWAYS starts muted until explicit visitor click/tap
  const [userWantsSound, setUserWantsSound] = useState(false);
  const [sessionSoundPref, setSessionSoundPref] = useState<'on' | 'off'>('off');
  const [heroInView, setHeroInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [navOverlayOpen, setNavOverlayOpen] = useState(false);
  const [policyBlockedTooltip, setPolicyBlockedTooltip] = useState(false);
  const [soundAnnouncement, setSoundAnnouncement] = useState('');

  const sectionRef = useRef<HTMLElement | null>(null);
  const retriedRef = useRef<Record<number, boolean>>({});
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const copyGroupRef = useRef<HTMLDivElement | null>(null);
  const progressBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const fadeCleanupsRef = useRef<Map<HTMLVideoElement, () => void>>(new Map());
  const fadeTargetsRef = useRef<Map<HTMLVideoElement, number>>(new Map());
  const tooltipTimerRef = useRef<number | null>(null);
  const userWantsSoundRef = useRef(false);

  useEffect(() => {
    userWantsSoundRef.current = userWantsSound;
  }, [userWantsSound]);

  const posterOnly = reducedMotion || saveData;
  const activeSlideHasAudio = slides[active]?.hasAudio !== false && !posterOnly && !failedSlides[active];
  const canBeAudible = activeSlideHasAudio && heroInView && !tabHidden && !navOverlayOpen;
  const isAudioEffectivelyPlaying = userWantsSound && canBeAudible;

  const cancelFadeFor = useCallback((video: HTMLVideoElement) => {
    const cancel = fadeCleanupsRef.current.get(video);
    if (cancel) {
      cancel();
      fadeCleanupsRef.current.delete(video);
    }
    fadeTargetsRef.current.delete(video);
  }, []);

  const fadeVolumeTo = useCallback(
    (video: HTMLVideoElement, targetVolume: number, durationMs: number, onComplete?: () => void) => {
      const clampTarget = Math.min(Math.max(targetVolume, 0), 1);
      if (fadeCleanupsRef.current.has(video) && fadeTargetsRef.current.get(video) === clampTarget && !onComplete) {
        return;
      }
      cancelFadeFor(video);
      const startVolume = Number.isFinite(video.volume) ? video.volume : 0;

      if (durationMs <= 0 || Math.abs(startVolume - clampTarget) < 0.01) {
        try {
          video.volume = clampTarget;
        } catch {
          // Ignore readonly volume platforms
        }
        onComplete?.();
        return;
      }

      const startAt = performance.now();
      let rafId = 0;
      let stopped = false;

      const finish = () => {
        if (stopped) return;
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        fadeCleanupsRef.current.delete(video);
        fadeTargetsRef.current.delete(video);
        try {
          video.volume = clampTarget;
        } catch {
          // Ignore readonly volume platforms (iOS Safari ignores programmatic volume changes cleanly)
        }
        onComplete?.();
      };

      // Safety fallback timeout ensures mute/pause completes even under throttled frames
      const fallbackId = window.setTimeout(finish, durationMs + 40);

      const step = (now: number) => {
        if (stopped) return;
        const progress = Math.min(1, (now - startAt) / durationMs);
        const nextVol = startVolume + (clampTarget - startVolume) * progress;
        try {
          video.volume = Math.min(Math.max(nextVol, 0), 1);
        } catch {
          // Ignore readonly volume platforms
        }
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          window.clearTimeout(fallbackId);
          finish();
        }
      };

      fadeTargetsRef.current.set(video, clampTarget);
      fadeCleanupsRef.current.set(video, () => {
        stopped = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.clearTimeout(fallbackId);
      });

      rafId = requestAnimationFrame(step);
    },
    [cancelFadeFor],
  );

  const showPolicyBlockedHint = useCallback(() => {
    setPolicyBlockedTooltip(true);
    setSoundAnnouncement('Browser blocked audio playback. Tap again to turn sound on.');
    if (tooltipTimerRef.current) window.clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = window.setTimeout(() => {
      setPolicyBlockedTooltip(false);
    }, 4500);
  }, []);

  // Read prior session choice (still always starts muted and requires explicit click on page load)
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(SOUND_SESSION_KEY);
      if (saved === 'on' || saved === 'off') {
        setSessionSoundPref(saved);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Track nav overlays / popovers via sanidhyam:scroll-lock + initial body overflow check
  useEffect(() => {
    setNavOverlayOpen(document.body.style.overflow === 'hidden');
    const onScrollLock = (event: Event) => {
      const locked = Boolean((event as CustomEvent<{ locked?: boolean }>).detail?.locked);
      setNavOverlayOpen(locked);
    };
    window.addEventListener('sanidhyam:scroll-lock', onScrollLock);
    return () => {
      window.removeEventListener('sanidhyam:scroll-lock', onScrollLock);
    };
  }, []);

  // Pause & mute automatically when hero scrolls out of viewport (IntersectionObserver + scroll fallback)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const checkRectInView = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      const visiblePx = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
      setHeroInView(visiblePx >= Math.min(rect.height * 0.08, 72));
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setHeroInView(entry.isIntersecting && entry.intersectionRatio >= 0.08);
        },
        { threshold: [0, 0.08, 0.25] },
      );
      observer.observe(el);
    }

    checkRectInView();
    window.addEventListener('scroll', checkRectInView, { passive: true });
    window.addEventListener('resize', checkRectInView, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', checkRectInView);
      window.removeEventListener('resize', checkRectInView);
    };
  }, []);

  // Immediate hard mute/pause on page leave or tab switch to prevent dangling sound
  useEffect(() => {
    const silenceAllImmediately = () => {
      videoRefs.current.forEach((vid) => {
        if (!vid) return;
        cancelFadeFor(vid);
        try {
          vid.volume = 0;
        } catch {
          // Ignore readonly volume
        }
        vid.defaultMuted = true;
        vid.muted = true;
        vid.pause();
      });
    };

    const onVisibilityChange = () => {
      const hidden = document.hidden;
      setTabHidden(hidden);
      if (hidden) {
        silenceAllImmediately();
      }
    };

    setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', silenceAllImmediately);
    window.addEventListener('beforeunload', silenceAllImmediately);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', silenceAllImmediately);
      window.removeEventListener('beforeunload', silenceAllImmediately);
      silenceAllImmediately();
      if (tooltipTimerRef.current) window.clearTimeout(tooltipTimerRef.current);
    };
  }, [cancelFadeFor]);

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

  // Synchronize playback, mute, and 300ms volume fade across slide transitions and interrupts
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const shouldPlayHero = !posterOnly && !tabHidden && heroInView && !navOverlayOpen;

    videoRefs.current.forEach((video, idx) => {
      if (!video) return;

      if (video.readyState >= 2 && video.videoWidth > 0) {
        setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
      }

      const isActiveSlide = idx === active;
      const slideHasAudio = slides[idx]?.hasAudio !== false;

      if (isActiveSlide && shouldPlayHero && !failedSlides[idx]) {
        const shouldUnmuteThis = userWantsSound && slideHasAudio;

        if (shouldUnmuteThis) {
          video.defaultMuted = false;
          video.muted = false;
          if (video.paused || video.volume === 0) {
            try {
              video.volume = 0;
            } catch {
              // Ignore readonly volume
            }
          }
          const playPromise = video.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise
              .then(() => {
                if (userWantsSoundRef.current && !document.hidden && !video.muted) {
                  fadeVolumeTo(video, TARGET_VOLUME, FADE_DURATION_MS);
                }
              })
              .catch((err: unknown) => {
                const errName = err instanceof DOMException ? err.name : '';
                if (errName === 'AbortError') return;
                // Autoplay policy blocked unmuted playback on slide change or resume
                cancelFadeFor(video);
                video.muted = true;
                video.defaultMuted = true;
                try {
                  video.volume = 0;
                } catch {
                  // Ignore readonly volume
                }
                video.play().catch(() => {});
                userWantsSoundRef.current = false;
                setUserWantsSound(false);
                showPolicyBlockedHint();
              });
          } else {
            fadeVolumeTo(video, TARGET_VOLUME, FADE_DURATION_MS);
          }
        } else {
          // Muted state: if currently unmuted, fade out smoothly over 300ms before muting
          if (!video.muted && video.volume > 0.01) {
            fadeVolumeTo(video, 0, FADE_DURATION_MS, () => {
              video.defaultMuted = true;
              video.muted = true;
            });
          } else {
            cancelFadeFor(video);
            try {
              video.volume = 0;
            } catch {
              // Ignore readonly volume
            }
            video.defaultMuted = true;
            video.muted = true;
          }

          const attemptMutedPlay = () => {
            const p = video.play();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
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

          attemptMutedPlay();
          if (video.readyState < 2) {
            const onCanPlay = () => {
              if (video.readyState >= 2 && video.videoWidth > 0) {
                setReadySlides((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
              }
              if (video.paused && shouldPlayHero && !failedSlides[idx]) {
                attemptMutedPlay();
              }
            };
            video.addEventListener('canplay', onCanPlay, { once: true });
            cleanups.push(() => video.removeEventListener('canplay', onCanPlay));
          }
        }
      } else {
        // Paused state: non-active slide, or hero scrolled away / overlay opened / tab hidden
        const finishPauseAndReset = () => {
          cancelFadeFor(video);
          try {
            video.volume = 0;
          } catch {
            // Ignore readonly volume
          }
          video.defaultMuted = true;
          video.muted = true;
          video.pause();
          if (!isActiveSlide) {
            try {
              if (video.currentTime !== 0) {
                video.currentTime = 0;
              }
            } catch {
              // Ignore seek errors before metadata is ready
            }
          }
        };

        if (isActiveSlide && !tabHidden && !video.muted && !video.paused && video.volume > 0.01) {
          fadeVolumeTo(video, 0, FADE_DURATION_MS, finishPauseAndReset);
        } else {
          finishPauseAndReset();
        }
      }
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [
    active,
    posterOnly,
    failedSlides,
    userWantsSound,
    heroInView,
    tabHidden,
    navOverlayOpen,
    slides,
    cancelFadeFor,
    fadeVolumeTo,
    showPolicyBlockedHint,
  ]);

  const handleToggleSound = () => {
    if (!activeSlideHasAudio) return;

    const next = !userWantsSound;
    try {
      window.sessionStorage.setItem(SOUND_SESSION_KEY, next ? 'on' : 'off');
      setSessionSoundPref(next ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }

    const activeVideo = videoRefs.current[active];

    if (next) {
      setPolicyBlockedTooltip(false);
      userWantsSoundRef.current = true;
      setUserWantsSound(true);
      setSoundAnnouncement('Hero video sound turned on.');

      // Mute all non-active slides immediately
      videoRefs.current.forEach((vid, idx) => {
        if (!vid || idx === active) return;
        cancelFadeFor(vid);
        vid.defaultMuted = true;
        vid.muted = true;
        vid.pause();
      });

      if (activeVideo) {
        // Trigger unmute synchronously inside the user gesture for iOS Safari / WebKit compatibility
        cancelFadeFor(activeVideo);
        activeVideo.defaultMuted = false;
        activeVideo.muted = false;
        try {
          activeVideo.volume = 0;
        } catch {
          // Ignore readonly volume
        }

        const p = activeVideo.play();
        if (activeVideo.readyState >= 2 && !activeVideo.paused) {
          fadeVolumeTo(activeVideo, TARGET_VOLUME, FADE_DURATION_MS);
        }
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!userWantsSoundRef.current || document.hidden) return;
            if (activeVideo.muted) {
              // Browser silently re-muted despite click gesture
              userWantsSoundRef.current = false;
              setUserWantsSound(false);
              showPolicyBlockedHint();
              return;
            }
            fadeVolumeTo(activeVideo, TARGET_VOLUME, FADE_DURATION_MS);
          }).catch((err: unknown) => {
            const errName = err instanceof DOMException ? err.name : '';
            if (errName === 'AbortError') return;
            activeVideo.muted = true;
            activeVideo.defaultMuted = true;
            try {
              activeVideo.volume = 0;
            } catch {
              // Ignore readonly volume
            }
            activeVideo.play().catch(() => {});
            userWantsSoundRef.current = false;
            setUserWantsSound(false);
            showPolicyBlockedHint();
          });
        } else {
          fadeVolumeTo(activeVideo, TARGET_VOLUME, FADE_DURATION_MS);
        }
      }
    } else {
      setPolicyBlockedTooltip(false);
      userWantsSoundRef.current = false;
      setUserWantsSound(false);
      setSoundAnnouncement('Hero video sound turned off.');
      if (activeVideo && !activeVideo.muted) {
        fadeVolumeTo(activeVideo, 0, FADE_DURATION_MS, () => {
          activeVideo.defaultMuted = true;
          activeVideo.muted = true;
        });
      }
    }
  };

  const handleVideoError = (idx: number, slide: HeroSlideItem) => {
    const video = videoRefs.current[idx];
    console.error(`[HeroSlider] Video playback error on slide ${idx + 1} (${slide.videoUrl})`, video?.error ?? null);
    if (!retriedRef.current[idx] && video) {
      retriedRef.current[idx] = true;
      try {
        video.load();
        if (idx === active && !posterOnly) {
          video.muted = true;
          video.defaultMuted = true;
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

  const soundTooltipText = policyBlockedTooltip
    ? 'Tap again to turn sound on'
    : isAudioEffectivelyPlaying
      ? 'Sound on'
      : 'Sound off';

  return (
    <section
      ref={sectionRef}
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
                  if (el && !el.dataset.soundInit) {
                    el.dataset.soundInit = '1';
                    el.defaultMuted = true;
                    el.muted = true;
                    try {
                      el.volume = 0;
                    } catch {
                      // Ignore readonly volume
                    }
                  }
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

      {/* Polite screen-reader audio toggle updates */}
      <span className="sr-only" aria-live="polite">
        {soundAnnouncement}
      </span>

      {/* Right-gutter controls: mute/unmute toggle (28px above progress lines) + progress bars */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[56px] z-30">
        <div className="site-container flex flex-col items-end">
          <div
            className={`relative mb-[28px] transition-opacity duration-200 ${
              activeSlideHasAudio ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!activeSlideHasAudio}
          >
            <button
              type="button"
              data-hero-sound-btn
              data-sound-state={isAudioEffectivelyPlaying ? 'on' : 'off'}
              data-session-pref={sessionSoundPref}
              aria-pressed={isAudioEffectivelyPlaying}
              aria-label={isAudioEffectivelyPlaying ? 'Turn video sound off' : 'Turn video sound on'}
              tabIndex={activeSlideHasAudio ? 0 : -1}
              onClick={handleToggleSound}
              className="group/sound relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.35] bg-transparent text-white transition-[border-color,background-color,transform] duration-200 hover:border-white/75 hover:bg-white/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              {/* Thin-outline speaker icons with 200ms smooth crossfade */}
              <span className="relative h-6 w-6" aria-hidden="true">
                {/* Muted speaker with diagonal slash */}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`absolute inset-0 h-6 w-6 transition-all duration-200 ${
                    isAudioEffectivelyPlaying ? 'opacity-0 scale-90' : 'opacity-100 scale-100'
                  }`}
                >
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" opacity="0.4" />
                  <line x1="3" y1="3" x2="21" y2="21" />
                </svg>
                {/* Unmuted speaker with animated sound waves */}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`absolute inset-0 h-6 w-6 transition-all duration-200 ${
                    isAudioEffectivelyPlaying ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                  }`}
                >
                  <path d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path className="hero-sound-wave-1" d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path className="hero-sound-wave-2" d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              </span>

              {/* Small hover/focus label or policy-blocked tooltip */}
              <span
                role={policyBlockedTooltip ? 'status' : undefined}
                data-hero-sound-tooltip
                className={`pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap border border-white/25 bg-black/80 px-2.5 py-1 text-[12px] leading-none font-normal tracking-wide text-white transition-all duration-200 ${
                  policyBlockedTooltip
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 translate-x-1 group-hover/sound:opacity-100 group-hover/sound:translate-x-0 group-focus-visible/sound:opacity-100 group-focus-visible/sound:translate-x-0'
                }`}
              >
                {soundTooltipText}
              </span>
            </button>
          </div>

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
