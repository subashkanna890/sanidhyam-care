import { brand } from '@sanidhyam/shared';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 bg-white text-neutral-950 pt-[calc(var(--header-h)+48px)] pb-16">
        <div className="site-container space-y-8">
        <div className="max-w-[68ch] space-y-8">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Privacy Policy' }]} />
        <h1 className="font-display text-h1 font-light text-neutral-950">Privacy Policy</h1>
        <p className="text-caption text-neutral-500">Effective Date: 15 December 2026 · {brand.legalName}</p>
        <div className="space-y-6 text-body font-light text-neutral-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">1. Elder Medical & Home Address Privacy</h2>
            <p>
              Elder health conditions, medication schedules, allergies, and exact pinned home coordinates are encrypted
              and visible strictly to the Care Requester, Sanidhyam coordinators, and the assigned Care Partner.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">2. Geofenced Attendance Data</h2>
            <p>
              Care Partner GPS check-in coordinates, accuracy, and distance from the pinned service home are logged
              strictly during shift check-in and check-out to verify punctual elder care arrival.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">3. Identity & Police Verification Documents</h2>
            <p>
              Care Partner Aadhaar IDs, nursing certificates, and police clearance records are used solely for
              background verification and compliance audits. Contact{' '}
              <a href={`mailto:${brand.supportEmail}`} className="text-primary-700 underline">
                {brand.supportEmail}
              </a>{' '}
              for data export or deletion.
            </p>
          </section>
        </div>
        </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
