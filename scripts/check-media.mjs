import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const WEB_PUBLIC = path.join(ROOT, 'web', 'public');
const MOB_ASSETS = path.join(ROOT, 'mobile', 'assets');

const SCAN_DIRS = [
  path.join(ROOT, 'web', 'src'),
  path.join(ROOT, 'shared', 'src'),
];

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
}
SCAN_DIRS.forEach(walk);

const mediaPaths = new Set();

// Static literal asset paths referenced across web & shared source
const LITERAL_RE = /['"`](\/(?:videos|images|brand)\/[A-Za-z0-9._\-\/]+?\.(?:mp4|webm|webp|png|svg|jpg|jpeg|ico))['"`]/g;
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = LITERAL_RE.exec(src)) !== null) {
    mediaPaths.add(m[1]);
  }
}

// Explicit hero versioned files checked via Next.js HeroSlides (template literals in page.tsx)
const HERO_SLIDES = [1, 2, 3, 4];
for (const n of HERO_SLIDES) {
  mediaPaths.add(`/videos/hero-${n}-1080.v2.mp4`);
  mediaPaths.add(`/videos/hero-${n}-1080.v2.webm`);
  mediaPaths.add(`/videos/hero-${n}-720.v2.mp4`);
  mediaPaths.add(`/videos/hero-${n}-720.v2.webm`);
  mediaPaths.add(`/images/hero-${n}.v2.webp`);
  mediaPaths.add(`/images/hero-${n}-1280.v2.webp`);
}

let missing = 0;
let checked = 0;

for (const rel of Array.from(mediaPaths).sort()) {
  const disk = path.join(WEB_PUBLIC, rel.replace(/^\//, ''));
  checked += 1;
  if (!fs.existsSync(disk)) {
    console.error(`[check:media] MISSING web/public asset: ${rel} (${disk})`);
    missing += 1;
    continue;
  }
  const sz = fs.statSync(disk).size;
  if (sz <= 0) {
    console.error(`[check:media] EMPTY (0 B) web/public asset: ${rel}`);
    missing += 1;
  }
}

// Also verify mobile poster mirrors exist cleanly
for (const n of HERO_SLIDES) {
  const mobPoster = path.join(MOB_ASSETS, 'images', `hero-${n}.webp`);
  checked += 1;
  if (!fs.existsSync(mobPoster) || fs.statSync(mobPoster).size <= 0) {
    console.error(`[check:media] MISSING/EMPTY mobile asset mirror: mobile/assets/images/hero-${n}.webp`);
    missing += 1;
  }
}

if (missing > 0) {
  console.error(`[check:media] FAILED: ${missing} missing or empty media file(s) out of ${checked} checked.`);
  process.exit(1);
}

console.log(`[check:media] OK: verified ${checked} public/hero/brand media files exist and are non-empty.`);
