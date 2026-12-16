import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Footer, Navbar } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 pt-[calc(var(--header-h)+48px)] pb-20 flex items-center">
        <div className="site-container flex flex-col items-start text-left space-y-6">
          <span className="bg-primary-50 px-4 py-1.5 text-caption font-bold text-primary-800">
            404 · Page Not Found
          </span>
          <h1 className="font-display text-h1 sm:text-display font-extralight text-neutral-950 max-w-xl">
            We could not find the page you were looking for.
          </h1>
          <p className="text-body-lg font-light text-neutral-600 max-w-[60ch]">
            Let us guide you back to Sanidhyam’s senior care services and support desk.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              href="/"
              className="inline-flex min-h-[48px] items-center gap-2 bg-neutral-950 px-5 py-3 font-medium text-white hover:bg-primary-700"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/services"
              className="inline-flex min-h-[48px] items-center border border-neutral-950 px-5 py-3 font-medium text-neutral-950 hover:bg-neutral-950 hover:text-white transition-colors"
            >
              Explore Senior Services
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
