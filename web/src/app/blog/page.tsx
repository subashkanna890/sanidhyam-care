import { blogPosts } from '@sanidhyam/shared';
import { BlogCard, Breadcrumb, Footer, Navbar } from '@/components/ui';

export default function BlogPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-[calc(var(--header-h)+48px)]">
          <div className="site-container pb-16 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Blog & Insights' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white">
              Senior Care Insights & Family Guides
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-[65ch]">
              Practical advice on senior fall prevention, daily companionship routines, and family care oversight.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="site-container section-pad grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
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
