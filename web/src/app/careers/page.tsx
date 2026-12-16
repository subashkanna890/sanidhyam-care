import Link from 'next/link';
import { ArrowRight, HeartHandshake, ShieldCheck } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

const openings = [
  {
    title: 'Sanidhyam Companion (Part-Time / College Schedule Friendly)',
    locations: 'Thiruvananthapuram (Pilot District)',
    detail: 'Companionship, mobility support, personal hygiene & medication reminders',
  },
  {
    title: 'Home Nurse Assistance (Day & 24-Hour Live-In Shifts)',
    locations: 'Thiruvananthapuram (Pilot District)',
    detail: 'Structured cognitive routines, calm redirection & family reporting',
  },
  {
    title: 'Registered Home Nurse (GNM / BSc Nursing)',
    locations: 'All Sanidhyam Hubs',
    detail: 'Physician-ordered vital charting, nurse-supervised Plan 3 shifts & weekly family wellness reviews',
  },
  {
    title: 'City Care Coordinator (Admin & Family Operations)',
    locations: 'Thiruvananthapuram',
    detail: 'Review Care Requests, verify Sanidhyam Companions & monitor daily visit quality',
  },
];

export default function CareersPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)] pb-20">
          <div className="site-container space-y-5">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Careers' }]} />
            <h1 className="font-display text-[40px] sm:text-[60px] font-extralight tracking-[-0.03em] text-white max-w-3xl">
              Build a respected career caring for seniors at home.
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Sanidhyam Companions join free of charge, receive verified visit assignments from our Thiruvananthapuram coordinators, and are
              supported by clear guidelines and SOS backing.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {openings.map((job) => (
                <article key={job.title} className="border border-neutral-200 p-6 space-y-4 rounded-none">
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="font-display text-h4 font-normal text-neutral-950">{job.title}</h2>
                    <ShieldCheck className="h-5 w-5 text-primary-700 shrink-0" />
                  </div>
                  <p className="text-body font-light text-neutral-600">{job.locations}</p>
                  <p className="text-caption text-primary-700 font-medium">{job.detail}</p>
                  <Link
                    href="/signup?role=partner"
                    className="group inline-flex min-h-[48px] items-center gap-2 font-medium text-neutral-950 hover:text-primary-700"
                  >
                    <span>Apply as Sanidhyam Companion</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </article>
              ))}
            </div>

            <div className="border border-neutral-200 bg-neutral-50 p-8 flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <HeartHandshake className="h-8 w-8 text-primary-700 shrink-0" />
                <div>
                  <h3 className="font-display text-h4 font-normal">Need help with Sanidhyam Companion onboarding?</h3>
                  <p className="text-body font-light text-neutral-600">
                    Call our Onboarding Desk at {brand.partnerDeskPhone} (Malayalam, Tamil, Kannada, Hindi, English).
                  </p>
                </div>
              </div>
              <Link
                href="/signup?role=partner"
                className="inline-flex min-h-[48px] items-center bg-neutral-950 px-6 py-3 text-body font-medium text-white hover:bg-primary-700 transition-colors"
              >
                Become a Sanidhyam Companion
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
