import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const requesterSteps = [
  {
    step: '01',
    title: 'Submit Care Request',
    desc: 'Share elder health summary, medicines, services needed, schedule, and pinned home location.',
  },
  {
    step: '02',
    title: 'Admin Reviews & Assigns',
    desc: 'Our Sanidhyam coordinator matches skills, language, and proximity to assign a verified Care Partner.',
  },
  {
    step: '03',
    title: 'Partner Accepts & Starts',
    desc: 'Your assigned Care Partner confirms the visit schedule and reviews elder care instructions.',
  },
  {
    step: '04',
    title: 'Track Care & Attendance',
    desc: 'Monitor geofenced check-ins, daily meal & medicine logs, vitals, and raise requests anytime.',
  },
];

const partnerSteps = [
  {
    step: '01',
    title: 'Register & Upload Docs',
    desc: 'Apply as a Care Partner with ID proof, police verification, certifications, and city.',
  },
  {
    step: '02',
    title: 'Admin Approval',
    desc: 'Our Sanidhyam verification team reviews your documents and activates your Care Partner profile.',
  },
  {
    step: '03',
    title: 'Accept Assignment',
    desc: 'Receive matched elder care assignments with complete care instructions and schedule.',
  },
  {
    step: '04',
    title: 'Check In & Log Care',
    desc: 'Mark GPS-verified attendance at the elder’s home and record daily meals, medicines, and vitals.',
  },
];

export function HowItWorksSection() {
  return (
    <section data-header-theme="light" data-nav-theme="light" className="bg-white text-black border-t border-black/10">
      <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-[72px] lg:py-[136px] space-y-16">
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
            For Care Partners (Caregivers &amp; Home Nurses)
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
