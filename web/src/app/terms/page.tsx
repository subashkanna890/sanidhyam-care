import { brand } from '@sanidhyam/shared';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 bg-white text-neutral-950 pt-[calc(var(--header-h)+48px)] pb-16">
        <div className="site-container space-y-8">
        <div className="max-w-[68ch] space-y-8">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Terms of Service' }]} />
        <h1 className="font-display text-h1 font-light text-neutral-950">Terms of Service</h1>
        <p className="text-caption text-neutral-500">Last Updated: 15 December 2026 · {brand.legalName}</p>
        <div className="space-y-6 text-body font-light text-neutral-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">1. Admin-Assigned Old-Age Care</h2>
            <p>
              {brand.name} exclusively serves senior citizens requiring in-home care. Care Requesters submit a Care
              Request, and Sanidhyam coordinators review and assign an approved Care Partner.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">2. Verification & Geofenced Attendance</h2>
            <p>
              Care Partner accounts remain pending until admin approval of ID, police clearance, and training documents.
              Assigned Care Partners record shift attendance via high-accuracy GPS at the service home location.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">3. Safety & SOS Escalation</h2>
            <p>
              Care Requesters and Care Partners agree to log accurate daily care notes and reserve the SOS emergency
              feature for urgent medical or safety incidents.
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
