'use client';

import React, { useEffect, useRef, useState } from 'react';

const statementWords =
  'At Sanidhyam, we believe in a world where every family feels safe leaving their aging parents at home.'.split(' ');

export function ScrollRevealStatement() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealRatio, setRevealRatio] = useState(1);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setRevealRatio(1);
      return;
    }

    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const raw = (vh * 0.85 - rect.top) / (vh * 0.65);
      setRevealRatio(Math.max(0.12, Math.min(1, raw)));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section
      ref={sectionRef}
      data-header-theme="dark"
      data-nav-theme="dark"
      className="bg-black text-white border-t border-white/10"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-28 sm:py-36 lg:py-44">
        <p className="max-w-5xl font-display text-[32px] sm:text-[46px] lg:text-[58px] font-extralight leading-[1.2] tracking-[-0.025em]">
          {statementWords.map((word, idx) => {
            const threshold = (idx + 1) / statementWords.length;
            const isLit = revealRatio >= threshold * 0.95;
            return (
              <span
                key={`${word}-${idx}`}
                className="inline-block mr-[0.28em] transition-colors duration-300"
                style={{
                  color: isLit ? '#FFFFFF' : 'rgba(255, 255, 255, 0.24)',
                }}
              >
                {word}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
