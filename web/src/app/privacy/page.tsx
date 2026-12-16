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
              and visible strictly to the Care Requester, Sanidhyam coordinators, and the assigned Sanidhyam Companion.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">2. Geofenced Attendance Data</h2>
            <p>
              Sanidhyam Companion GPS check-in coordinates, accuracy, and distance from the pinned service home are logged
              strictly during shift check-in and check-out to verify punctual elder care arrival.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">3. Identity & Police Verification Documents</h2>
            <p>
              Sanidhyam Companion Aadhaar IDs, training certificates, and police clearance records are used solely for
              background verification and compliance audits. Contact{' '}
              <a href={`mailto:${brand.supportEmail}`} className="text-primary-700 underline">
                {brand.supportEmail}
              </a>{' '}
              for data export or deletion.
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-h4 font-normal text-neutral-950">4. India DPDP Act Rights & Consent Controls</h2>
            <p>
              Sanidhyam records separate, revocable permissions per senior citizen for photos, weekly summary voice notes,
              Yearly Memory Book entries, and overseas family sharing. Phase 1 operates with zero stored visit audio
              recordings and zero automated AI chat/analysis tools. Verified accounts can download a complete JSON copy
              of their personal data or submit a deletion request from Portal Settings.
            </p>
            <p className="border border-amber-300 bg-amber-50 p-4 text-body-sm text-amber-950">
              <strong>Legal Notice:</strong> This draft Privacy &amp; Consent Notice aligns with the Digital Personal Data
              Protection Act and is <em>to be reviewed by our lawyer</em> prior to full commercial launch.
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
