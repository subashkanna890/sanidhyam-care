import Link from 'next/link';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';

const verificationSteps = [
  {
    title: '1. Government ID & Address Match',
    desc: 'Aadhaar and permanent residence verification ensure full identity accountability.',
  },
  {
    title: '2. Police Clearance Review',
    desc: 'Mandatory local police verification certificate reviewed by our admin team before activation.',
  },
  {
    title: '3. 3-Day SOP Training & Supervised Visits',
    desc: 'Nursing students complete 3-day SOP training, 2 supervised trial visits, and Supervising Nurse sign-off.',
  },
  {
    title: '4. Geofenced Shift Attendance',
    desc: 'Check-ins require high-accuracy GPS within 100 m of the senior’s pinned home location.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 sm:pb-20 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'How it Works' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white max-w-4xl">
              From Care Request to daily GPS-verified peace of mind.
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Our Operations Manager and Supervising Nurse guide every family through a 9-step personal onboarding and
              monitor every GPS-checked visit.
            </p>
          </div>
        </section>

        <HowItWorksSection />

        <section data-nav-theme="light" className="bg-neutral-50 text-neutral-950 border-t border-neutral-200">
          <div className="site-container section-pad space-y-12">
            <div className="space-y-2 max-w-2xl">
              <span className="text-caption uppercase tracking-widest font-semibold text-primary-700">
                Verification & Geofence Standard
              </span>
              <h2 className="font-display text-h2 font-light text-neutral-950">
                How Sanidhyam protects every parent at home
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {verificationSteps.map((step, i) => (
                <div key={step.title} className="border border-neutral-200 bg-white p-6 space-y-3">
                  {i === 3 ? (
                    <MapPin className="h-7 w-7 text-primary-700" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-7 w-7 text-primary-700" aria-hidden="true" />
                  )}
                  <h3 className="font-display text-h5 font-medium text-neutral-950">{step.title}</h3>
                  <p className="text-body font-light text-neutral-600">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="pt-4 flex flex-wrap gap-4">
              <Link
                href="/signup?role=requester"
                className="inline-flex min-h-[52px] items-center gap-2 bg-neutral-950 px-6 py-3 font-medium text-white hover:bg-primary-700 transition-colors"
              >
                <span>Request Care for Your Parent</span>
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/signup?role=partner"
                className="inline-flex min-h-[52px] items-center gap-2 border border-neutral-950 px-6 py-3 font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
              >
                <span>Become a Sanidhyam Companion</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
