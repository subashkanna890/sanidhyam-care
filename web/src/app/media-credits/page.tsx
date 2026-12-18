import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Film, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Media Credits & AI-Generated Visuals Disclosure | Sanidhyam',
  description:
    'Plain-language disclosure on Sanidhyam hero videos, in-house editorial illustrations, and Creative Commons photography.',
};

const GENERATED_VISUALS = [
  {
    placement: 'Hero Slides 1–4',
    files: '/videos/hero-1..4-{1080,720}.v3.{mp4,webm} & /images/hero-1..4{.v2,-1280.v2}.webp',
    tool: 'Google Gemini / Veo generative video',
    note: 'Fictional scenes with normalized ambient audio illustrating senior care companionship, nursing check-ups, mobility support, and family video calls. Not real families, companions, or nurses.',
  },
  {
    placement: 'Card Graphics (5 editorial illustrations)',
    files:
      '/images/home-nurse-assistance.webp, doctor-appointment-escort.webp, yearly-memory-book.webp, hospital-to-home-pack.webp, blog-home-safety-kerala.webp',
    tool: 'In-house SVG vector illustrations rendered to WebP',
    note: 'Clean schematic and architectural scenes created in-house to illustrate routines without portraying fictional people as staff or clients.',
  },
];

export default function MediaCreditsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-header-theme="dark" data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 space-y-4">
            <Breadcrumb
              items={[
                { label: 'Home', href: '/' },
                { label: 'Media Credits & Disclosure' },
              ]}
            />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white max-w-4xl">
              Hero videos are illustrative AI-generated visuals.
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Transparency matters when families trust us with their parents. Here is how visuals are sourced across
              Sanidhyam before our first cohort begins.
            </p>
          </div>
        </section>

        <section data-header-theme="light" data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad space-y-12 max-w-4xl">
            <div className="border border-neutral-200 bg-neutral-50 p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-3 text-primary-700">
                <Film className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-h3 font-normal text-neutral-950">
                  About the Hero Background Videos
                </h2>
              </div>
              <p className="text-body font-light text-neutral-700 leading-relaxed">
                The four background video clips shown on the Sanidhyam home page are{' '}
                <strong className="font-medium text-neutral-950">AI-generated illustrations</strong> and show fictional
                characters in everyday Kerala home-care scenarios.
              </p>
              <p className="text-body font-light text-neutral-700 leading-relaxed">
                They <strong className="font-medium text-neutral-950">do not show real Sanidhyam families, elders, care companions, or nurses</strong>.
                Real photographs and video stories will replace them after the Thiruvananthapuram pilot launches, and
                only when recorded with explicit written consent from every person shown.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-primary-700">
                <ImageIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-h3 font-normal text-neutral-950">
                  Generated Videos &amp; Illustrations Inventory
                </h2>
              </div>
              <div className="overflow-x-auto border border-neutral-200">
                <table className="w-full text-left text-caption sm:text-body">
                  <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-700 font-semibold">
                    <tr>
                      <th className="px-4 py-3">Placement</th>
                      <th className="px-4 py-3">Source / Tool</th>
                      <th className="px-4 py-3">Files &amp; Usage Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {GENERATED_VISUALS.map((item) => (
                      <tr key={item.placement}>
                        <td className="px-4 py-4 font-medium text-neutral-950 align-top whitespace-nowrap">
                          {item.placement}
                        </td>
                        <td className="px-4 py-4 text-neutral-800 align-top">{item.tool}</td>
                        <td className="px-4 py-4 text-neutral-700 align-top space-y-1">
                          <p className="text-caption font-mono text-neutral-500 break-all">{item.files}</p>
                          <p>{item.note}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-neutral-200 pt-8 space-y-4">
              <div className="flex items-center gap-3 text-primary-700">
                <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="font-display text-h3 font-normal text-neutral-950">
                  Third-Party Creative Commons Photography &amp; Testimonials
                </h2>
              </div>
              <p className="text-body font-light text-neutral-700 leading-relaxed">
                All other editorial photos on service and blog cards are Creative Commons photographs from Wikimedia
                Commons and Flickr (Openverse) illustrating Kerala settings and community warmth. None of those stock
                photographs represent real Sanidhyam clients, companions, nurses, or customer testimonials, and all
                cards under &ldquo;The Sanidhyam Promise&rdquo; use initials-only monograms for pilot commitments.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <Link
                  href="/credits"
                  className="inline-flex min-h-[48px] items-center gap-2 font-medium text-primary-700 hover:underline"
                >
                  <span>View full Creative Commons photo attributions</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex min-h-[48px] items-center gap-2 font-medium text-neutral-700 hover:text-neutral-950 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Return to Sanidhyam Home</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
