import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function GradientOrbSection() {
  return (
    <section
      data-header-theme="dark"
      data-nav-theme="dark"
      className="relative overflow-hidden bg-gradient-to-b from-[#040807] via-[#0B2924] to-[#040807] text-white"
    >
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-8 py-28 sm:py-36 flex items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[340px] w-[340px] sm:h-[520px] sm:w-[520px] rounded-full border border-secondary-400/25 bg-[radial-gradient(circle_at_35%_30%,rgba(246,180,68,0.22),rgba(19,70,63,0.45)_48%,rgba(5,12,11,0.94)_78%)] shadow-[0_0_120px_rgba(246,180,68,0.18)]"
        />

        <div className="relative z-10 max-w-3xl text-center space-y-6">
          <p className="text-caption uppercase tracking-[0.22em] text-secondary-400 font-medium">
            Admin-Verified Matching
          </p>
          <h2 className="font-display text-[36px] sm:text-[54px] lg:text-[64px] font-extralight leading-[1.1] tracking-[-0.03em] text-white">
            Find the right Care Partner for your parents
          </h2>
          <p className="mx-auto max-w-xl text-body-lg font-light text-neutral-200">
            Share your parent’s health summary, daily routine, and home location. Our Sanidhyam coordinator verifies and
            assigns a matched Care Partner for you.
          </p>
          <div className="pt-3">
            <Link
              href="/signup?role=requester"
              className="group inline-flex min-h-[52px] items-center gap-3 rounded-none border border-secondary-400/80 px-7 py-3 text-body font-normal text-secondary-400 hover:bg-secondary-400 hover:text-neutral-950 transition-colors"
            >
              <span>Request Care</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
