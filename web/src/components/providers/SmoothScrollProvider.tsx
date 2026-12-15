'use client';

import React, { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    const onLenisScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onLenisScroll);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const onScrollLock = (ev: Event) => {
      const detail = (ev as CustomEvent<{ locked: boolean }>).detail;
      if (detail?.locked) lenis.stop();
      else lenis.start();
    };
    window.addEventListener('sanidhyam:scroll-lock', onScrollLock);

    return () => {
      window.removeEventListener('sanidhyam:scroll-lock', onScrollLock);
      gsap.ticker.remove(tickerFn);
      lenis.off('scroll', onLenisScroll);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
