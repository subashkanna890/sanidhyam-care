import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatInr, serviceCategories } from '@sanidhyam/shared';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-24">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-16 sm:py-20 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Services' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white max-w-4xl">
              11 specialized old-age care services, right at home.
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-2xl">
              Every service is delivered by an admin-verified Care Partner matched to your parent’s health needs,
              schedule, and spoken language.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {serviceCategories.map((svc) => (
              <article
                key={svc.id}
                className="group flex flex-col overflow-hidden rounded-none border border-neutral-200 bg-white transition-all hover:border-neutral-950"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-neutral-100">
                  <Image
                    src={svc.imageUrl}
                    alt={svc.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-slow group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6 space-y-4">
                  <div className="flex items-center justify-between text-caption">
                    <span className="font-semibold uppercase tracking-wider text-primary-700">
                      {svc.partnerCount} Care Partners
                    </span>
                    <span className="font-semibold text-neutral-950">From {formatInr(svc.startingMonthlyInr)}/mo</span>
                  </div>
                  <h2 className="font-display text-h4 font-normal text-neutral-950">{svc.title}</h2>
                  <p className="text-body font-light text-neutral-600">{svc.shortDesc}</p>
                  <ul className="space-y-2 pt-1 text-caption text-neutral-600">
                    {svc.includedDuties.slice(0, 3).map((duty) => (
                      <li key={duty} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-primary-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{duty}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-4 border-t border-neutral-200 flex items-center justify-between">
                    <span className="text-caption text-neutral-500">Hourly from {formatInr(svc.startingHourlyInr)}</span>
                    <Link
                      href={`/services/${svc.slug}`}
                      className="inline-flex min-h-[48px] items-center gap-2 font-medium text-primary-700 hover:underline"
                    >
                      <span>View Details</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
