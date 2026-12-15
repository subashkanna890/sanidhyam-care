'use client';

import React, { useEffect, useRef, useState } from 'react';
import { platformStats } from '@sanidhyam/shared';

export function StatCounterRow() {
  const rowRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const el = rowRef.current;
    if (!el) return;

    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          let frame = 0;
          const totalFrames = 26;
          setProgress(0.15);
          const id = setInterval(() => {
            frame += 1;
            setProgress(Math.min(1, frame / totalFrames));
            if (frame >= totalFrames) clearInterval(id);
          }, 26);
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={rowRef}
      id="stats"
      data-header-theme="light"
      data-nav-theme="light"
      className="bg-white text-neutral-950 border-y border-neutral-200 overflow-hidden"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-neutral-200">
          {platformStats.map((stat) => {
            const currentVal = stat.decimals
              ? (stat.value * progress).toFixed(stat.decimals)
              : Math.round(stat.value * progress).toLocaleString('en-IN');

            return (
              <div key={stat.label} className="py-12 px-4 sm:px-8 space-y-2 min-w-0">
                <p className="font-display text-[38px] sm:text-[54px] lg:text-[64px] font-extralight leading-none tracking-[-0.03em] text-neutral-950">
                  {currentVal}
                  <span className="text-primary-700">{stat.suffix}</span>
                </p>
                <p className="text-body font-normal text-neutral-600">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
