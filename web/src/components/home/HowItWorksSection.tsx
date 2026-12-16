import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const requesterSteps = [
  {
    step: '01',
    title: 'First Contact & Video Call',
    desc: 'Children abroad reach us; our Operations Manager learns about the parent’s health, habits, faith & budget.',
  },
  {
    step: '02',
    title: 'Home Safety Check & First Visit',
    desc: 'We inspect home hazards, introduce the proposed companion, agree the plan, and capture DPDP photo/voice consent.',
  },
  {
    step: '03',
    title: 'Agreement & Nearby Matching',
    desc: 'Family signs the Service Agreement & Money Rule, pays the first month in advance, and receives primary + backup matches.',
  },
  {
    step: '04',
    title: 'Visits, Weekly Report & 90-Day Review',
    desc: 'Fixed-day visits with GPS check-in, weekly nurse summary with permission-approved photo/voice, and 90-day review.',
  },
];

const partnerSteps = [
  {
    step: '01',
    title: 'Apply as Sanidhyam Companion',
    desc: 'Nursing students or caregivers upload ID, police clearance certificate, and college exam dates.',
  },
  {
    step: '02',
    title: 'Training & 2 Supervised Visits',
    desc: 'Complete 3-day SOP training, boundaries & Code of Conduct, plus two trial visits with our Supervising Nurse.',
  },
  {
    step: '03',
    title: 'Nurse Sign-Off & Family Match',
    desc: 'Receive nurse sign-off before visiting alone and get matched within your neighborhood in Thiruvananthapuram.',
  },
  {
    step: '04',
    title: 'GPS Check-In & Visit Notes',
    desc: 'Tick off the family checklist, note reminders and "one thing she said"—never handling cash, OTPs, or medicines.',
  },
];

export function HowItWorksSection() {
  return (
    <section data-header-theme="light" data-nav-theme="light" className="bg-white text-black border-t border-black/10">
      <div className="site-container section-pad space-y-16">
        <div data-anim="heading" className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-caption uppercase tracking-[0.2em] text-primary-700 font-medium">How It Works</p>
            <h2 className="font-display text-[clamp(36px,4.5vw,68px)] font-extralight leading-[1.1] tracking-[-0.02em] text-black">
              Admin-curated elder care, transparent at every visit.
            </h2>
          </div>
          <Link
            href="/how-it-works"
            className="group wac-link-underline min-h-[48px] text-body font-normal text-black hover:text-primary-700 transition-colors"
          >
            <span>Explore verification &amp; geofencing</span>
            <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="space-y-5">
          <h3 className="text-caption uppercase tracking-[0.18em] font-semibold text-[#6B6B6B]">
            For Care Requesters (Families)
          </h3>
          <div data-anim="card-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/15 divide-y sm:divide-y-0 sm:divide-x divide-black/15">
            {requesterSteps.map((item) => (
              <div key={item.step} data-anim="card" className="p-8 space-y-3 bg-white">
                <span className="block font-display text-h4 font-light text-primary-700">{item.step}</span>
                <h4 className="font-display text-h4 font-normal text-black">{item.title}</h4>
                <p className="text-[16px] font-normal text-[#6B6B6B] leading-[1.6]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <h3 className="text-caption uppercase tracking-[0.18em] font-semibold text-[#6B6B6B]">
            For Sanidhyam Companions (Nursing Students &amp; Caregivers)
          </h3>
          <div data-anim="card-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/15 divide-y sm:divide-y-0 sm:divide-x divide-black/15">
            {partnerSteps.map((item) => (
              <div key={item.step} data-anim="card" className="p-8 space-y-3 bg-white">
                <span className="block font-display text-h4 font-light text-primary-700">{item.step}</span>
                <h4 className="font-display text-h4 font-normal text-black">{item.title}</h4>
                <p className="text-[16px] font-normal text-[#6B6B6B] leading-[1.6]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
