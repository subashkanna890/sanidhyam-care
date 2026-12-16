'use client';

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePublicContent } from '@/hooks/usePublicContent';

gsap.registerPlugin(ScrollTrigger);

export function StatCounterRow() {
  const { stats } = usePublicContent();
  const rowRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(1);

  const items = [
    { label: 'Verified Sanidhyam Companions (DB)', value: stats.verifiedCompanions, suffix: '' },
    { label: 'Verified Families Enrolled (DB)', value: stats.activeFamilies, suffix: '' },
    { label: 'Active Cities (Thiruvananthapuram Pilot)', value: stats.activeCities, suffix: '' },
    { label: 'Completed Verified Visits (DB)', value: stats.completedShifts, suffix: '' },
  ];

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const el = rowRef.current;
      if (!el) return;

      const state = { val: 0.1 };
      setProgress(0.1);

      gsap.to(state, {
        val: 1,
        duration: 1.0,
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
      <div className="site-container">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-black/10">
          {items.map((stat, idx) => {
            const currentVal = Math.round(stat.value * progress).toLocaleString('en-IN');

            return (
              <div
                key={stat.label}
                className={`py-14 lg:py-20 space-y-2 min-w-0 ${
                  idx === 0
                    ? 'pr-4 sm:pr-8 lg:pr-8 pl-0'
                    : idx === 2
                      ? 'pr-4 sm:pr-8 lg:px-8 pl-0'
                      : 'pl-4 sm:pl-8 lg:px-8'
                }`}
              >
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
