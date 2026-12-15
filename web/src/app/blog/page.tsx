import { blogPosts } from '@sanidhyam/shared';
import { BlogCard, Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function BlogPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-24">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-16 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Blog & Insights' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white">
              Senior Care Insights & Family Guides
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-2xl">
              Practical advice on senior fall prevention, dementia routines, and post-stroke home recovery.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-16 grid grid-cols-1 md:grid-cols-3 gap-7">
            {blogPosts.map((post) => (
              <BlogCard key={post.id} post={post} href={`/blog/${post.slug}`} />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
