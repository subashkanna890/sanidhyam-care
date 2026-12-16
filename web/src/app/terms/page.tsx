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
              Request, and Sanidhyam coordinators review and assign an approved Sanidhyam Companion.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">2. Verification & Geofenced Attendance</h2>
            <p>
              Sanidhyam Companion accounts remain pending until admin approval of ID, police clearance, training, supervised visits, and Supervising Nurse sign-off.
              Assigned Sanidhyam Companions record shift attendance via high-accuracy GPS at the service home location, and never handle medicines (reminded/observed only except Plan 3 nurse shifts), cash, ATM cards, OTPs, or PINs.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-display text-h4 font-normal text-neutral-950">3. Safety & SOS Escalation</h2>
            <p>
              Care Requesters and Sanidhyam Companions agree to log accurate daily care notes and reserve the SOS emergency
              feature for urgent medical or safety incidents.
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-h4 font-normal text-neutral-950">4. Medicine, Money & Legal Review Notice</h2>
            <p>
              Under Sanidhyam safety rules, Sanidhyam Companions provide companionship and remind/observe daily routines
              only—never administering medication (reserved solely for registered Plan 3 Home Nurses) and never
              handling family cash, ATM cards, OTPs, or PINs.
            </p>
            <p className="border border-amber-300 bg-amber-50 p-4 text-body-sm text-amber-950">
              <strong>Legal Notice:</strong> These draft Terms &amp; Family Agreement terms are <em>to be reviewed by
              our lawyer</em> prior to commercial scale-up beyond the Thiruvananthapuram pilot.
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
