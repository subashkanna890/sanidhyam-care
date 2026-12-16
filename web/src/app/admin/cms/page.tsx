'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AdminShell, ErrorState, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface CmsData {
  blogs: { id: string; slug: string; title: string; category: string; excerpt: string }[];
  faqs: { id: string; question: string; answer: string; category: string }[];
  services: { id: string; slug: string; title: string; startingMonthlyInr: number }[];
}

export default function AdminCmsPage() {
  const { showToast } = useToast();
  const [cms, setCms] = useState<CmsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [blogTitle, setBlogTitle] = useState('');
  const [blogSlug, setBlogSlug] = useState('');
  const [blogCategory, setBlogCategory] = useState('Elder Care');
  const [blogExcerpt, setBlogExcerpt] = useState('');

  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCms(await apiFetch<CmsData>('/admin/cms'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load CMS content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/cms/blog', {
      method: 'POST',
      body: JSON.stringify({
        title: blogTitle,
        slug: blogSlug || blogTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category: blogCategory,
        excerpt: blogExcerpt,
        content: blogExcerpt,
      }),
    });
    setBlogTitle('');
    setBlogSlug('');
    setBlogExcerpt('');
    showToast({ title: 'Blog Post Saved', description: 'Published to Sanidhyam Insights.', tone: 'success' });
    load();
  };

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/cms/faq', {
      method: 'POST',
      body: JSON.stringify({ question: faqQ, answer: faqA, category: 'General' }),
    });
    setFaqQ('');
    setFaqA('');
    showToast({ title: 'FAQ Added', description: 'Live on public FAQ.', tone: 'success' });
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Public Website CMS</h1>
        <p className="text-body text-neutral-600">
          Manage Care Insights blog articles, frequently asked questions, and old-age service category pricing.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !cms ? (
        <ErrorState message={error || 'Unable to load CMS.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={addBlog} className="border border-neutral-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-h5 font-semibold">Publish Blog Insight</h2>
              <Input label="Title" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} required />
              <Input label="Category" value={blogCategory} onChange={(e) => setBlogCategory(e.target.value)} required />
              <Textarea label="Excerpt / Content" value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} required />
              <Button type="submit">Publish Article</Button>
              <div className="pt-4 divide-y divide-neutral-200">
                {cms.blogs.map((b) => (
                  <div key={b.id} className="py-2 flex items-center justify-between gap-2 text-caption">
                    <span>{b.title}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/cms/blog/${b.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="text-danger-main p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </form>

            <form onSubmit={addFaq} className="border border-neutral-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-h5 font-semibold">Add FAQ Entry</h2>
              <Input label="Question" value={faqQ} onChange={(e) => setFaqQ(e.target.value)} required />
              <Textarea label="Answer" value={faqA} onChange={(e) => setFaqA(e.target.value)} required />
              <Button type="submit">Save FAQ</Button>
              <div className="pt-4 divide-y divide-neutral-200">
                {cms.faqs.map((f) => (
                  <div key={f.id} className="py-2 flex items-center justify-between gap-2 text-caption">
                    <span>{f.question}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/admin/cms/faq/${f.id}`, { method: 'DELETE' });
                        load();
                      }}
                      className="text-danger-main p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
