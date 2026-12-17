import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import { formatInr, serviceCategories } from '@sanidhyam/shared';
import { Badge, Breadcrumb, Footer, Navbar } from '@/components/ui';

export function generateStaticParams() {
  return serviceCategories.map((svc) => ({ slug: svc.slug }));
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = serviceCategories.find((s) => s.slug === slug);
  if (!service) notFound();

  const related = serviceCategories.filter((s) => s.slug !== service.slug).slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <Breadcrumb
                items={[
                  { label: 'Home', href: '/' },
                  { label: 'Services', href: '/services' },
                  { label: service.title },
                ]}
              />
              <Badge tone="primary">Thiruvananthapuram Pilot · Supervised by Sanidhyam Nurse</Badge>
              <h1 className="font-display text-h1 sm:text-display font-extralight text-white">{service.title}</h1>
              <p className="text-body-lg font-light text-neutral-300 max-w-[65ch] leading-relaxed">{service.fullDesc}</p>
              <div className="flex flex-wrap gap-8 pt-2">
                <div>
                  <span className="block text-caption text-neutral-400">Plan / Service pricing</span>
                  <span className="font-display text-h3 font-light text-white">
                    {service.startingMonthlyInr === 0 ? 'Included Free' : `${formatInr(service.startingMonthlyInr)}`}
                  </span>
                </div>
                {service.startingHourlyInr > 0 && (
                  <div>
                    <span className="block text-caption text-neutral-400">Per-visit / add-on baseline</span>
                    <span className="font-display text-h3 font-light text-white">{formatInr(service.startingHourlyInr)}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-4 pt-3">
                <Link
                  href="/signup?role=requester"
                  className="inline-flex min-h-[52px] items-center gap-2 bg-primary-700 px-6 py-3 font-medium text-white hover:bg-primary-600 transition-colors"
                >
                  <span>Request This Service</span>
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[52px] items-center border border-white/30 px-6 py-3 font-medium text-white hover:bg-white/10 transition-colors"
                >
                  Speak to a Care Coordinator
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden border border-white/15">
                <Image
                  src={service.imageUrl}
                  alt={service.imageAlt ?? service.title}
                  fill
                  priority
                  quality={85}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7 space-y-5">
              <h2 className="font-display text-h2 font-light text-neutral-950">What is included in {service.title}</h2>
              <ul className="space-y-3">
                {service.includedDuties.map((duty) => (
                  <li
                    key={duty}
                    className="flex items-start gap-3 border border-neutral-200 bg-white p-4 text-body text-neutral-900"
                  >
                    <CheckCircle2 className="h-5 w-5 text-primary-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{duty}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 border border-neutral-200 bg-neutral-50 p-7 space-y-5 self-start">
              <ShieldCheck className="h-8 w-8 text-primary-700" aria-hidden="true" />
              <h3 className="font-display text-h4 font-normal text-neutral-950">Admin-Assigned Care Guarantee</h3>
              <p className="text-body font-light text-neutral-600">
                Sanidhyam does not leave families searching through unverified listings. Submit your parent’s Care
                Request and our coordinator assigns an Aadhaar & police-verified Sanidhyam Companion with GPS-checked attendance.
              </p>
              <div className="flex items-start gap-2.5 text-caption text-neutral-600">
                <MapPin className="h-4 w-4 text-primary-700 shrink-0 mt-0.5" />
                <span>Geofenced check-in/out within 100 m of your parent’s pinned home location.</span>
              </div>
              <Link
                href="/signup?role=requester"
                className="inline-flex min-h-[48px] items-center gap-2 font-medium text-primary-700 hover:underline"
              >
                <span>Submit a Care Request</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="site-container pb-20 space-y-8 border-t border-neutral-200 pt-16">
            <h2 className="font-display text-h3 font-light text-neutral-950">Other Senior Care Services</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
              {related.map((item) => (
                <Link key={item.id} href={`/services/${item.slug}`} className="group flex h-full flex-col space-y-3">
                  <div className="relative aspect-[4/3] w-full overflow-hidden border border-neutral-200 bg-neutral-100 shrink-0">
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt ?? item.title}
                      fill
                      quality={85}
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-slow group-hover:scale-105"
                    />
                  </div>
                  <h3 className="font-display text-h4 font-normal text-neutral-950 group-hover:text-primary-700">
                    {item.title}
                  </h3>
                  <p className="text-caption text-neutral-600">{item.shortDesc}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
