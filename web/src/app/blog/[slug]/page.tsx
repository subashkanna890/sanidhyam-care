import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { blogPosts } from '@sanidhyam/shared';
import { Badge, Breadcrumb, Footer, Navbar } from '@/components/ui';

export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 pt-[calc(var(--header-h)+48px)] bg-white text-neutral-950">
        <article className="site-container pb-20 space-y-8">
          <div className="max-w-4xl space-y-8">
          <Breadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Blog', href: '/blog' },
              { label: post.title },
            ]}
          />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="primary">{post.category}</Badge>
              <span className="text-caption text-neutral-500">
                {post.publishedAt} · {post.readTimeMin} min read
              </span>
            </div>
            <h1 className="font-display text-h1 font-light text-neutral-950">{post.title}</h1>
            <p className="text-body-lg text-neutral-600">
              By <strong className="text-neutral-950">{post.authorName}</strong> · {post.authorRole}
            </p>
          </div>

          <div className="relative aspect-[4/3] w-full overflow-hidden border border-neutral-200 bg-neutral-100">
            <Image
              src={post.coverImageUrl}
              alt={post.imageAlt ?? post.title}
              fill
              priority
              quality={85}
              sizes="(max-width: 1024px) 100vw, 896px"
              className="object-cover"
            />
          </div>

          <div className="max-w-[68ch] space-y-5 text-body-lg font-light text-neutral-800 leading-relaxed">
            <p className="font-normal text-neutral-700">{post.excerpt}</p>
            {post.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="border-t border-neutral-200 pt-6">
            <Link
              href="/blog"
              className="inline-flex min-h-[48px] items-center gap-2 font-medium text-primary-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to all Senior Care Insights</span>
            </Link>
          </div>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
