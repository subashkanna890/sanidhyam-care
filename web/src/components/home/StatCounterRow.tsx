'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { platformStats } from '@sanidhyam/shared';

gsap.registerPlugin(ScrollTrigger);

export function StatCounterRow() {
  const rowRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const el = rowRef.current;
      if (!el) return;

      const state = { val: 0.1 };
      setProgress(0.1);

      gsap.to(state, {
        val: 1,
        duration: 1.2,
        ease: 'power2.out',
        onUpdate: () => setProgress(state.val),
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          once: true,
        },
      });
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={rowRef}
      id="stats"
      data-header-theme="light"
      data-nav-theme="light"
      className="bg-white text-black border-y border-black/10 overflow-hidden"
    >
      <div className="mx-auto max-w-[1480px] px-6 lg:px-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/10">
          {platformStats.map((stat) => {
            const currentVal = stat.decimals
              ? (stat.value * progress).toFixed(stat.decimals)
              : Math.round(stat.value * progress).toLocaleString('en-IN');

            return (
              <div key={stat.label} className="py-14 lg:py-20 px-4 sm:px-8 space-y-2 min-w-0">
                <p className="font-display text-[clamp(36px,4.5vw,68px)] font-extralight leading-none tracking-[-0.02em] text-black">
                  {currentVal}
                  <span className="text-primary-700">{stat.suffix}</span>
                </p>
                <p className="text-[16px] font-normal text-[#6B6B6B]">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
