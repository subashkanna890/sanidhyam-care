import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.SNAPSHOT_URL || 'http://localhost:3000';
const SNAPSHOT_DIR = path.resolve(process.cwd(), 'docs', 'content-snapshot');
const SNAPSHOT_FILE = path.join(SNAPSHOT_DIR, 'before.json');

const ROUTES = [
  '/',
  '/services',
  '/services/elderly-companionship',
  '/how-it-works',
  '/about',
  '/blog',
  '/blog/preparing-your-home-for-senior-safety',
  '/careers',
  '/faq',
  '/contact',
  '/privacy',
  '/terms',
  '/login',
  '/signup',
];

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rarr;/g, '→');
}

function normalizeWs(str) {
  return decodeHtmlEntities(str).replace(/\s+/g, ' ').trim();
}

function stripNonVisible(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ');
}

function extractMainAndBody(html) {
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  return bodyMatch ? bodyMatch[1] : html;
}

function extractTags(bodyHtml, tagRegex) {
  const results = [];
  for (const m of bodyHtml.matchAll(tagRegex)) {
    const clean = normalizeWs(m[1].replace(/<[^>]+>/g, ' '));
    if (clean) results.push(clean);
  }
  return results;
}

function normalizeAssetUrl(src) {
  if (!src) return '';
  const decoded = decodeHtmlEntities(src);
  if (decoded.startsWith('/_next/image?')) {
    const qs = decoded.split('?')[1] || '';
    const params = new URLSearchParams(qs);
    return params.get('url') || decoded;
  }
  return decoded;
}

function extractRouteSnapshot(html) {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? normalizeWs(titleMatch[1]) : '';

  const visibleHtml = stripNonVisible(extractMainAndBody(html));

  const headings = extractTags(visibleHtml, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi);
  const buttons = extractTags(visibleHtml, /<button\b[^>]*>([\s\S]*?)<\/button>/gi);

  const links = [];
  for (const m of visibleHtml.matchAll(/<a\b([^>]*)>/gi)) {
    const hrefMatch = m[1].match(/\bhref="([^"]*)"/i);
    if (hrefMatch) links.push(decodeHtmlEntities(hrefMatch[1]));
  }

  const images = [];
  for (const m of visibleHtml.matchAll(/<img\b([^>]*)>/gi)) {
    const srcMatch = m[1].match(/\bsrc="([^"]*)"/i);
    const altMatch = m[1].match(/\balt="([^"]*)"/i);
    const src = srcMatch ? normalizeAssetUrl(srcMatch[1]) : '';
    const alt = altMatch ? normalizeWs(altMatch[1]) : '';
    if (src) images.push({ src, alt });
  }

  const videos = [];
  for (const m of visibleHtml.matchAll(/<(?:video|source)\b([^>]*)>/gi)) {
    const srcMatch = m[1].match(/\bsrc="([^"]*)"/i);
    if (srcMatch) videos.push(decodeHtmlEntities(srcMatch[1]));
  }

  const inputs = [];
  for (const m of visibleHtml.matchAll(/<(?:input|select|textarea)\b([^>]*)>/gi)) {
    const attrs = m[1];
    const nameMatch = attrs.match(/\bname="([^"]*)"/i);
    const typeMatch = attrs.match(/\btype="([^"]*)"/i);
    const placeholderMatch = attrs.match(/\bplaceholder="([^"]*)"/i);
    inputs.push({
      name: nameMatch ? nameMatch[1] : '',
      type: typeMatch ? typeMatch[1] : '',
      placeholder: placeholderMatch ? normalizeWs(placeholderMatch[1]) : '',
    });
  }

  const text = normalizeWs(visibleHtml.replace(/<[^>]+>/g, ' '));

  return {
    title,
    text,
    headings,
    links,
    buttons,
    images,
    videos,
    inputs,
  };
}

async function captureAll() {
  const out = {};
  for (const route of ROUTES) {
    const res = await fetch(`${BASE_URL}${route}`, { redirect: 'manual' });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${route}: HTTP ${res.status}`);
    }
    const html = await res.text();
    out[route] = extractRouteSnapshot(html);
  }
  return out;
}

async function main() {
  const mode = process.argv[2] || 'save';
  if (mode === 'save') {
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    const snapshot = await captureAll();
    fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
    console.log(`Saved content snapshot for ${ROUTES.length} routes to ${SNAPSHOT_FILE}`);
    return;
  }

  if (mode === 'verify') {
    const before = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf8'));
    const after = await captureAll();
    const diffs = [];

    for (const route of ROUTES) {
      const b = before[route];
      const a = after[route];
      for (const field of ['title', 'text', 'headings', 'links', 'buttons', 'images', 'videos', 'inputs']) {
        const bs = JSON.stringify(b[field]);
        const as = JSON.stringify(a[field]);
        if (bs !== as) {
          diffs.push({ route, field, before: b[field], after: a[field] });
        }
      }
    }

    if (diffs.length > 0) {
      console.error(`CONTENT SNAPSHOT MISMATCH (${diffs.length} diffs):`);
      for (const d of diffs.slice(0, 10)) {
        console.error(`- ${d.route} [${d.field}]`);
        console.error(`  before: ${JSON.stringify(d.before).slice(0, 220)}`);
        console.error(`  after : ${JSON.stringify(d.after).slice(0, 220)}`);
      }
      process.exit(1);
    }

    console.log(`CONTENT SNAPSHOT VERIFIED: 0 diffs across all ${ROUTES.length} routes.`);
    return;
  }

  throw new Error(`Unknown mode "${mode}". Use "save" or "verify".`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
