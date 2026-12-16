import fs from 'fs';
import path from 'path';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { blogPosts, serviceCategories, testimonials } from '@sanidhyam/shared';
import { Footer, Navbar } from '@/components/ui';
import { HeroSlider, type HeroSlideItem } from '@/components/home/HeroSlider';
import { ScrollRevealStatement } from '@/components/home/ScrollRevealStatement';
import { PinnedPillarsSection } from '@/components/home/PinnedPillarsSection';
import { StatCounterRow } from '@/components/home/StatCounterRow';
import { GradientOrbSection } from '@/components/home/GradientOrbSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { SanidhyamAssistant } from '@/components/home/SanidhyamAssistant';
import { HomeScrollAnimations } from '@/components/home/HomeScrollAnimations';

const rawSlides = [
  {
    id: 'walking-care',
    eyebrow: 'Mobility & Senior Support',
    headline: 'Trusted care for your parents, right at home.',
    subtext:
      'Verified Care Partners assisting seniors with safe walking, daily companionship, and respectful independence.',
    posterUrl: '/images/hero-1.webp',
    videoFile: 'hero-1.mp4',
  },
  {
    id: 'bp-check',
    eyebrow: 'Home Nursing Support',
    headline: 'Attentive health monitoring at their bedside.',
    subtext:
      'Qualified home nurses checking blood pressure, blood sugar, and post-surgery recovery without hospital stress.',
    posterUrl: '/images/hero-2.webp',
    videoFile: 'hero-2.mp4',
  },
  {
    id: 'tea-companionship',
    eyebrow: 'Elderly Companionship',
    headline: 'Warm tea, calm conversation, real presence.',
    subtext:
      'Patient companions sharing meals, reading, and evening strolls so your parents never feel alone.',
    posterUrl: '/images/hero-3.webp',
    videoFile: 'hero-3.mp4',
  },
  {
    id: 'medication-help',
    eyebrow: 'Medication & Daily Logs',
    headline: 'Every medicine on time, logged for your family.',
    subtext:
      'Geofenced shift check-ins, timely medication reminders, and live care reports backed by 24/7 SOS readiness.',
    posterUrl: '/images/hero-4.webp',
    videoFile: 'hero-4.mp4',
  },
  {
    id: 'dementia-comfort',
    eyebrow: 'Dementia & Daily Comfort',
    headline: 'Patience, warmth, and familiar routines.',
    subtext:
      'Consistent Care Partners trained in senior memory care, gentle assistance, and dignified daily living.',
    posterUrl: '/images/hero-5.webp',
    videoFile: 'hero-5.mp4',
  },
];

export default function HomePage() {
  const videosDir = path.join(process.cwd(), 'public', 'videos');
  const heroSlides: HeroSlideItem[] = rawSlides.map((slide) => ({
    id: slide.id,
    eyebrow: slide.eyebrow,
    headline: slide.headline,
    subtext: slide.subtext,
    posterUrl: slide.posterUrl,
    videoUrl: `/videos/${slide.videoFile}`,
    hasVideo: fs.existsSync(path.join(videosDir, slide.videoFile)),
  }));

  const featuredServices = serviceCategories.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-black text-neutral-950">
      <Navbar variant="overlay" />

      <main className="flex-1">
        <HomeScrollAnimations />

        {/* 1. Full-screen Video Hero Slider */}
        <HeroSlider slides={heroSlides} />

        {/* 2. Scroll-Reveal Statement Section */}
        <ScrollRevealStatement />

        {/* 3. Pinned Full-Screen Scroll Sections (Care, Trust, Comfort, Safety) */}
        <PinnedPillarsSection />

        {/* 4. Our Services (Old-Age Care Only) */}
        <section data-header-theme="light" data-nav-theme="light" className="bg-[#F5F5F5] text-black border-t border-black/10">
          <div className="site-container section-pad space-y-16">
            <div data-anim="heading" className="space-y-4">
              <h2 className="font-display text-[clamp(40px,5.2vw,80px)] font-extralight leading-[1.1] tracking-[-0.02em] text-black">
                Our Senior Care Services
              </h2>
              <p className="text-[16px] sm:text-body-lg font-normal text-[#6B6B6B] max-w-[65ch] leading-[1.6]">
                11 dedicated old-age home care services—personally matched and assigned by our care coordinators.
              </p>
            </div>

            <div data-anim="first-row" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 items-stretch">
              {featuredServices.map((svc) => (
                <Link key={svc.id} href={`/services/${svc.slug}`} data-anim="clip-card" className="group flex h-full flex-col space-y-4">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 rounded-none shrink-0">
                    <Image
                      src={svc.imageUrl}
                      alt={svc.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover rounded-none transition-transform duration-[600ms] ease-out group-hover:scale-105"
                    />
                  </div>
                  <div className="space-y-2 flex-1">
                    <span className="block text-caption uppercase tracking-wider text-primary-700 font-medium">
                      {svc.title}
                    </span>
                    <h3 className="font-display text-h4 font-normal text-black line-clamp-3 group-hover:text-primary-700 transition-colors">
                      {svc.shortDesc}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>

            <div className="pt-4 flex justify-center">
              <Link
                href="/services"
                className="group inline-flex min-h-[52px] items-center gap-3 rounded-none border border-black px-8 py-4 text-body font-normal text-black hover:bg-black hover:text-white transition-colors"
              >
                <span>View all 11 services</span>
                <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. Stats Row */}
        <StatCounterRow />

        {/* 6. Gradient Orb Section */}
        <GradientOrbSection />

        {/* 7. How It Works */}
        <HowItWorksSection />

        {/* 8. Featured Stories + Insights */}
        <section data-header-theme="light" data-nav-theme="light" className="bg-[#F5F5F5] text-black border-t border-black/10">
          <div className="site-container section-pad space-y-24">
            <div className="space-y-12">
              <div data-anim="heading" className="space-y-4">
                <h2 className="font-display text-[clamp(38px,5vw,76px)] font-extralight leading-[1.1] tracking-[-0.02em] text-black">
                  Featured Stories
                </h2>
                <p className="text-[16px] sm:text-body-lg font-normal text-[#6B6B6B] max-w-[65ch] leading-[1.6]">
                  Real experiences from sons, daughters, and Care Partners caring for aging parents across India.
                </p>
              </div>

              <div data-anim="card-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
                {testimonials.map((t) => (
                  <article
                    key={t.id}
                    data-anim="card"
                    className="flex h-full flex-col justify-between border border-black/10 bg-white p-8 rounded-none space-y-6"
                  >
                    <div className="space-y-4">
                      <span className="inline-block text-caption uppercase tracking-widest text-primary-700 font-medium">
                        {t.category}
                      </span>
                      <p className="text-body-lg font-light text-neutral-800 leading-relaxed">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center gap-4 border-t border-black/10 pt-5">
                      <Image
                        src={t.avatarUrl}
                        alt={t.personName}
                        width={48}
                        height={48}
                        className="h-12 w-12 object-cover rounded-none shrink-0"
                      />
                      <div>
                        <p className="text-body font-medium text-black">{t.personName}</p>
                        <p className="text-caption text-[#6B6B6B]">
                          {t.roleLabel} · {t.city}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="space-y-12 border-t border-black/10 pt-20">
              <div data-anim="heading" className="space-y-2">
                <h2 className="font-display text-[clamp(38px,5vw,76px)] font-extralight leading-[1.1] tracking-[-0.02em] text-black">
                  Insights
                </h2>
              </div>

              <div data-anim="card-grid" className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
                {blogPosts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`} data-anim="card" className="group flex h-full flex-col space-y-4">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-200 rounded-none shrink-0">
                      <Image
                        src={post.coverImageUrl}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover rounded-none transition-transform duration-[600ms] ease-out group-hover:scale-105"
                      />
                    </div>
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3 text-caption text-[#6B6B6B]">
                        <span className="text-primary-700 font-medium">{post.category}</span>
                        <span>· {post.readTimeMin} mins read</span>
                        <span>{post.publishedAt}</span>
                      </div>
                      <h3 className="font-display text-h4 font-normal text-black line-clamp-3 group-hover:text-primary-700 transition-colors">
                        {post.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="pt-4 flex justify-center">
                <Link
                  href="/blog"
                  className="group inline-flex min-h-[52px] items-center gap-3 rounded-none border border-black px-8 py-4 text-body font-normal text-black hover:bg-black hover:text-white transition-colors"
                >
                  <span>Explore all insights</span>
                  <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 9. "Get started in less than a minute" Band */}
        <section data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white border-t border-white/10">
          <div className="site-container section-pad flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div data-anim="heading" className="space-y-3 max-w-2xl">
              <h2 className="font-display text-[clamp(38px,5.5vw,84px)] font-extralight leading-[1.08] tracking-[-0.02em] text-white">
                Get started in less than a minute
              </h2>
              <p className="text-[16px] sm:text-body-lg font-normal text-[#BDBDBD] leading-[1.6]">
                Trusted old-age care across Thiruvananthapuram, Kochi, Bengaluru, and Chennai.
              </p>
            </div>
            <Link
              href="/signup?role=requester"
              className="group inline-flex min-h-[56px] shrink-0 items-center gap-4 rounded-none border border-secondary-400/80 px-8 py-4 text-body-lg font-normal text-secondary-400 hover:bg-secondary-400 hover:text-black transition-colors"
            >
              <span>Request Care</span>
              <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      {/* 10. Black 4-Column Footer */}
      <Footer />

      {/* 11. Floating Round Assistant Button */}
      <SanidhyamAssistant />
    </div>
  );
}
