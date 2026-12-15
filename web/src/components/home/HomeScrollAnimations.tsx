'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function HomeScrollAnimations() {
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const headings = gsap.utils.toArray<HTMLElement>('[data-anim="heading"]');
      headings.forEach((heading) => {
        gsap.fromTo(
          heading,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: heading,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });

      const firstRows = gsap.utils.toArray<HTMLElement>('[data-anim="first-row"]');
      firstRows.forEach((row) => {
        const items = row.querySelectorAll<HTMLElement>('[data-anim="clip-card"]');
        if (items.length === 0) return;
        gsap.fromTo(
          items,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.9,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 84%',
              once: true,
            },
          },
        );
      });

      const grids = gsap.utils.toArray<HTMLElement>('[data-anim="card-grid"]');
      grids.forEach((grid) => {
        const cards = grid.querySelectorAll<HTMLElement>('[data-anim="card"]');
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: grid,
              start: 'top 85%',
              once: true,
            },
          },
        );
      });
    });

    return () => {
      mm.revert();
    };
  }, []);

  return null;
}
