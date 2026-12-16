import Fuse, { type FuseResultMatch, type RangeTuple } from 'fuse.js';
import { blogPosts, faqs, serviceCategories } from '@sanidhyam/shared';

export type SearchGroup = 'Services' | 'Blog' | 'Pages' | 'FAQ';

export interface SearchDocument {
  id: string;
  group: SearchGroup;
  title: string;
  excerpt: string;
  href: string;
  meta?: string;
  keywords?: string;
}

export interface SearchHit extends SearchDocument {
  titleRanges: readonly RangeTuple[];
  excerptRanges: readonly RangeTuple[];
}

export interface GroupedSearchResults {
  Services: SearchHit[];
  Blog: SearchHit[];
  Pages: SearchHit[];
  FAQ: SearchHit[];
  total: number;
}

const staticPages: SearchDocument[] = [
  {
    id: 'page-home',
    group: 'Pages',
    title: 'Home',
    excerpt: 'Trusted care for your parents, right at home. Admin-verified Sanidhyam Companions and GPS visit logs in Thiruvananthapuram.',
    href: '/',
    keywords: 'sanidhyam elderly old age home care kerala thiruvananthapuram companion',
  },
  {
    id: 'page-services',
    group: 'Pages',
    title: 'Services',
    excerpt: 'Plan 1 Companion visits, Plan 2 Customisable care, Plan 3 Home nurse shifts, escorts, Sanidhyam Circle & Memory Book.',
    href: '/services',
    keywords: 'elder care plans pricing companion nurse escort circle memory book',
  },
  {
    id: 'page-how-it-works',
    group: 'Pages',
    title: 'How it Works',
    excerpt: 'Our 9-step joining process: intro call, home safety check, first visit consent, agreement, nearby match & 90-day review.',
    href: '/how-it-works',
    keywords: 'verification geofence gps attendance steps 9 step onboarding safety check',
  },
  {
    id: 'page-about',
    group: 'Pages',
    title: 'About',
    excerpt: '15-family Thiruvananthapuram pilot starting mid-January 2027 with police-verified nursing student companions and supervising nurses.',
    href: '/about',
    keywords: 'mission values stats team pilot thiruvananthapuram kerala',
  },
  {
    id: 'page-blog',
    group: 'Pages',
    title: 'Blog & Insights',
    excerpt: 'Senior care insights on home safety checks, overcoming loneliness, and our strict OTP, cash & medicine boundary rules.',
    href: '/blog',
    keywords: 'articles guides tips seniors safety companionship scam',
  },
  {
    id: 'page-careers',
    group: 'Pages',
    title: 'Careers',
    excerpt: 'Join as a Sanidhyam Companion (nursing students & caregivers), Supervising Nurse, or Operations Manager.',
    href: '/careers',
    keywords: 'jobs openings nursing student companion nurse operations manager',
  },
  {
    id: 'page-faq',
    group: 'Pages',
    title: 'FAQ',
    excerpt: 'Clear answers on Sanidhyam Companion training, boundary rules, backup matching, and weekly nurse reports.',
    href: '/faq',
    keywords: 'questions answers help support verification radius',
  },
  {
    id: 'page-contact',
    group: 'Pages',
    title: 'Contact',
    excerpt: 'Talk to a Sanidhyam Coordinator. Family helpline, 24/7 Senior SOS desk, email, and enquiry form.',
    href: '/contact',
    keywords: 'phone helpline sos email enquiry callback advisor',
  },
  {
    id: 'page-login',
    group: 'Pages',
    title: 'Login',
    excerpt: 'Sign in to Sanidhyam for Care Requester, Sanidhyam Companion, and Admin portal access.',
    href: '/login',
    keywords: 'sign in portal account',
  },
  {
    id: 'page-signup',
    group: 'Pages',
    title: 'Sign up',
    excerpt: 'Create a Care Requester account for your family or apply to work as a verified Sanidhyam Companion.',
    href: '/signup',
    keywords: 'register join request care become sanidhyam companion care partner',
  },
  {
    id: 'page-privacy',
    group: 'Pages',
    title: 'Privacy Policy',
    excerpt: 'How Sanidhyam protects elder medical records, geofenced attendance data, and verification documents.',
    href: '/privacy',
  },
  {
    id: 'page-terms',
    group: 'Pages',
    title: 'Terms of Service',
    excerpt: 'Terms governing admin-assigned old-age care, verification, geofenced attendance, and SOS escalation.',
    href: '/terms',
  },
];

export const searchDocuments: SearchDocument[] = [
  ...serviceCategories.map((svc) => ({
    id: `service-${svc.slug}`,
    group: 'Services' as const,
    title: svc.title,
    excerpt: svc.shortDesc,
    href: `/services/${svc.slug}`,
    meta: `${svc.partnerCount} Sanidhyam Companions`,
    keywords: svc.includedDuties.join(' '),
  })),
  ...blogPosts.map((post) => ({
    id: `blog-${post.slug}`,
    group: 'Blog' as const,
    title: post.title,
    excerpt: post.excerpt,
    href: `/blog/${post.slug}`,
    meta: `${post.category} · ${post.readTimeMin} mins read`,
    keywords: `${post.category} ${post.authorName} ${post.content.join(' ')}`,
  })),
  ...staticPages,
  ...faqs.map((faq) => ({
    id: `faq-${faq.id}`,
    group: 'FAQ' as const,
    title: faq.question,
    excerpt: faq.answer,
    href: '/faq',
    meta: faq.category,
  })),
];

const fuse = new Fuse(searchDocuments, {
  keys: [
    { name: 'title', weight: 0.55 },
    { name: 'excerpt', weight: 0.25 },
    { name: 'keywords', weight: 0.15 },
    { name: 'meta', weight: 0.05 },
  ],
  includeMatches: true,
  includeScore: true,
  threshold: 0.22,
  ignoreLocation: true,
  minMatchCharLength: 2,
});

function getIndices(
  matches: readonly FuseResultMatch[] | undefined,
  key: 'title' | 'excerpt',
): readonly RangeTuple[] {
  if (!matches) return [];
  const match = matches.find((m) => m.key === key);
  return match?.indices ?? [];
}

function mergeRanges(ranges: readonly RangeTuple[]): RangeTuple[] {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged: RangeTuple[] = [[sorted[0][0], sorted[0][1]]];
  for (let i = 1; i < sorted.length; i += 1) {
    const [start, end] = sorted[i];
    const last = merged[merged.length - 1];
    if (start <= last[1] + 1) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}

export function getHighlightParts(
  text: string,
  ranges: readonly RangeTuple[],
  fallbackQuery?: string,
): { text: string; highlighted: boolean }[] {
  const effectiveRanges = mergeRanges(ranges);
  if (effectiveRanges.length === 0 && fallbackQuery && fallbackQuery.trim().length >= 2) {
    const needle = fallbackQuery.trim().toLowerCase();
    const lower = text.toLowerCase();
    const idx = lower.indexOf(needle);
    if (idx !== -1) {
      effectiveRanges.push([idx, idx + needle.length - 1]);
    }
  }

  if (effectiveRanges.length === 0) {
    return [{ text, highlighted: false }];
  }

  const parts: { text: string; highlighted: boolean }[] = [];
  let cursor = 0;
  for (const [start, end] of effectiveRanges) {
    const safeStart = Math.max(0, start);
    const safeEnd = Math.min(text.length - 1, end);
    if (safeStart > cursor) {
      parts.push({ text: text.slice(cursor, safeStart), highlighted: false });
    }
    if (safeEnd >= safeStart) {
      parts.push({ text: text.slice(safeStart, safeEnd + 1), highlighted: true });
      cursor = safeEnd + 1;
    }
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), highlighted: false });
  }
  return parts;
}

export function searchSite(rawQuery: string): GroupedSearchResults {
  const q = rawQuery.trim();
  const grouped: GroupedSearchResults = {
    Services: [],
    Blog: [],
    Pages: [],
    FAQ: [],
    total: 0,
  };

  if (q.length < 2) return grouped;

  const hits = fuse.search(q, { limit: 24 }).filter((res) => (res.score ?? 1) <= 0.32);
  for (const res of hits) {
    const hit: SearchHit = {
      ...res.item,
      titleRanges: getIndices(res.matches, 'title'),
      excerptRanges: getIndices(res.matches, 'excerpt'),
    };
    grouped[res.item.group].push(hit);
    grouped.total += 1;
  }

  return grouped;
}
