import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Breadcrumb, Footer, Navbar } from '@/components/ui';

interface CreditEntry {
  slot: string;
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
}

const PHOTO_CREDITS: CreditEntry[] = [
  {
    slot: 'Companion Visits (Plan 1)',
    file: '/images/companion-visits.webp',
    title: 'Thatha and Me (1)',
    author: 'mynameisharsha',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    sourceUrl: 'https://www.flickr.com/photos/27526538@N07/3074177116',
  },
  {
    slot: 'Customisable Care (Plan 2)',
    file: '/images/customisable-care.webp',
    title: 'Pretty Nurse',
    author: 'mynameisharsha',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    sourceUrl: 'https://www.flickr.com/photos/27526538@N07/2897141031',
  },
  {
    slot: 'Emergency Hospital Escort',
    file: '/images/emergency-hospital-escort.webp',
    title: 'Ananthapuri Hospitals and Research Institute, Thiruvananthapuram',
    author: 'Athulvis',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ananthapuri_Hospitals_and_Research_Institute.jpg',
  },
  {
    slot: 'Festival or Birthday Visit',
    file: '/images/festival-birthday-visit.webp',
    title: 'Onam pookalam',
    author: 'Rajeev Nair',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Onam_pookalam.jpg',
  },
  {
    slot: 'Sanidhyam Circle',
    file: '/images/sanidhyam-circle.webp',
    title: 'Traditional Kerala house in Mattanur',
    author: 'Prof tpms',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Traditional_Kerala_house_in_Mattanur.jpg',
  },
  {
    slot: 'Blog: Twice-Weekly Presence',
    file: '/images/blog-companionship-tea.webp',
    title: 'Asian grandfather',
    author: 'Nithi clicks',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    sourceUrl: 'https://www.flickr.com/photos/47850033@N08/36119610724',
  },
  {
    slot: 'Blog: Strict Boundary Rule',
    file: '/images/blog-boundaries-trust.webp',
    title: 'A village woman in Kerala',
    author: 'Shagil Kannur',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:A_village_woman_in_Kerala.jpg',
  },
];

export default function CreditsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Photo credits' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white max-w-4xl">
              Photo & Media Credits
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Attribution and Creative Commons licenses for Kerala and South Indian photography used on Sanidhyam. Hero
              background videos are illustrative AI-generated visuals (see{' '}
              <Link href="/media-credits" className="text-secondary-400 underline hover:text-white">
                Media Credits &amp; AI Disclosure
              </Link>
              ), and none depict real clients, companions, or testimonials.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad space-y-8">
            <div className="overflow-x-auto border border-neutral-200">
              <table className="w-full text-left text-caption sm:text-body">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-700 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Placement</th>
                    <th className="px-4 py-3">Work &amp; File</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-4 py-3">License</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {PHOTO_CREDITS.map((c) => (
                    <tr key={c.file} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-medium text-neutral-950">{c.slot}</td>
                      <td className="px-4 py-3">
                        <a
                          href={c.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-primary-700 underline hover:text-primary-800"
                        >
                          {c.title}
                        </a>
                        <span className="block text-caption text-neutral-500 font-mono">{c.file}</span>
                      </td>
                      <td className="px-4 py-3 text-neutral-700">{c.author}</td>
                      <td className="px-4 py-3">
                        <a
                          href={c.licenseUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-neutral-800 underline hover:text-primary-700"
                        >
                          {c.license}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Link
              href="/"
              className="inline-flex min-h-[48px] items-center gap-2 font-medium text-primary-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return to Sanidhyam Home</span>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
