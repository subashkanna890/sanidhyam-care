import Link from 'next/link';
import { ArrowRight, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
import { brand, platformStats } from '@sanidhyam/shared';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 sm:pb-24 space-y-6">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'About' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white max-w-4xl">
              Bringing trust, clinical discipline, and warmth to elder care across India.
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              {brand.name} was built exclusively for senior citizens—giving families peace of mind through
              admin-assigned Sanidhyam Companions and live, geofenced daily care reporting.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-caption uppercase tracking-widest font-semibold text-primary-700">Our Mission</span>
              <h2 className="font-display text-h2 font-light text-neutral-950">
                Dignified aging at home. Accountable support every day.
              </h2>
              <p className="text-body-lg font-light text-neutral-600">
                Starting our 15-family pilot in Thiruvananthapuram from mid-January 2027, Sanidhyam verifies every Sanidhyam Companion in person before any home visit.
                Partner’s identity, police clearance, and medical training before approving them for home assignments.
              </p>
              <p className="text-body font-light text-neutral-600">
                Unlike uncurated classifieds, our admin coordinators review every Care Request, assign the right Care
                Partner, monitor GPS shift check-ins, and provide immediate backup replacements if needed.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/services"
                  className="inline-flex min-h-[48px] items-center gap-2 bg-neutral-950 px-5 py-3 font-medium text-white hover:bg-primary-700 transition-colors"
                >
                  <span>Explore Senior Services</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[48px] items-center border border-neutral-950 px-5 py-3 font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
                >
                  Contact Our Desk
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {platformStats.map((stat) => (
                <div key={stat.label} className="border border-neutral-200 bg-neutral-50 p-6 space-y-1">
                  <p className="font-display text-h1 text-primary-700 font-light">
                    {stat.value}
                    {stat.suffix}
                  </p>
                  <p className="text-body font-normal text-neutral-600">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-neutral-50 border-t border-neutral-200">
            <div className="site-container section-pad grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border border-neutral-200 bg-white p-6 space-y-3">
                <ShieldCheck className="h-7 w-7 text-primary-700" />
                <h3 className="font-display text-h4 font-normal">Admin-Verified Assignment</h3>
                <p className="text-body font-light text-neutral-600">
                  Only admin-approved Sanidhyam Companions with verified Aadhaar, nursing/care training, and police clearance receive home visits.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-6 space-y-3">
                <HeartHandshake className="h-7 w-7 text-primary-700" />
                <h3 className="font-display text-h4 font-normal">100% Old-Age Focus</h3>
                <p className="text-body font-light text-neutral-600">
                  Every workflow—vitals charting, companion checklists, fall prevention, and medicine reminders—is crafted for seniors.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-6 space-y-3">
                <Users className="h-7 w-7 text-primary-700" />
                <h3 className="font-display text-h4 font-normal">Local Language Fit</h3>
                <p className="text-body font-light text-neutral-600">
                  We match Sanidhyam Companions fluent in Malayalam and English in Thiruvananthapuram for warm, respectful home comfort.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
