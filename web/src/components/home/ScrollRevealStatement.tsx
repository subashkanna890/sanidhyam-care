'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const statementWords =
  'At Sanidhyam, we believe in a world where every family feels safe leaving their aging parents at home.'.split(' ');

export function ScrollRevealStatement() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const container = sectionRef.current;
      if (!container) return;
      const words = container.querySelectorAll<HTMLElement>('[data-reveal-word]');
      if (words.length === 0) return;

      gsap.fromTo(
        words,
        { color: '#444444' },
        {
          color: '#FFFFFF',
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: container,
            start: 'top 78%',
            end: 'bottom 45%',
            scrub: 0.4,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-header-theme="dark"
      data-nav-theme="dark"
      className="bg-black text-white border-t border-white/10"
    >
      <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-[72px] lg:py-[140px]">
        <p className="max-w-5xl font-display text-[clamp(32px,4.2vw,60px)] font-extralight leading-[1.18] tracking-[-0.02em] text-white">
          {statementWords.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              data-reveal-word=""
              className="inline-block mr-[0.28em]"
            >
              {word}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
