import fs from 'fs';
import path from 'path';
import { expect, test, type Locator } from '@playwright/test';

const HERO_VIEWPORTS = [
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1366x650', width: 1366, height: 650 },
  { name: '1280x600', width: 1280, height: 600 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
] as const;

const PUBLIC_ROUTES = [
  '/',
  '/services',
  '/services/elderly-companionship',
  '/how-it-works',
  '/about',
  '/blog',
  '/blog/preparing-your-home-for-senior-safety',
  '/careers',
  '/contact',
  '/faq',
  '/privacy',
  '/terms',
  '/login',
  '/signup',
  '/nonexistent-page-404',
] as const;

const SCREENSHOTS_DIR = path.resolve(__dirname, '../../docs/screenshots');

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function intersects(a: Box, b: Box, pad = 0): boolean {
  return !(
    a.x + a.width <= b.x - pad ||
    b.x + b.width <= a.x - pad ||
    a.y + a.height <= b.y - pad ||
    b.y + b.height <= a.y - pad
  );
}

async function mustBox(locator: Locator, label: string): Promise<Box> {
  await locator.waitFor({ state: 'visible', timeout: 10000 });
  const rect = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  expect(rect.width, `${label} must have positive width`).toBeGreaterThan(0);
  expect(rect.height, `${label} must have positive height`).toBeGreaterThan(0);
  return rect;
}

test.describe('Sanidhyam Hero & Site-Wide Layout Alignment', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  });

  for (const vp of HERO_VIEWPORTS) {
    test(`Hero & header geometry at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(950);

      // Zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

      const headerBox = await mustBox(page.locator('header').first(), 'header');
      const logoBox = await mustBox(page.locator('header a[aria-label="Sanidhyam Home"]').first(), 'logo');

      const hero = page.locator('main section').first();
      const eyebrow = hero.locator('[data-hero-line]').nth(0);
      const heading = hero.locator('[data-hero-line]').nth(1);
      const subtext = hero.locator('[data-hero-line]').nth(2);
      const ctaRow = hero.locator('[data-hero-line]').nth(3);

      const eyebrowBox = await mustBox(eyebrow, 'hero eyebrow');
      const headingBox = await mustBox(heading, 'hero heading');
      const subtextBox = await mustBox(subtext, 'hero subtext');
      const ctaRowBox = await mustBox(ctaRow, 'hero ctaRow');
      const progressBox = await mustBox(page.getByRole('tablist', { name: 'Hero slides' }), 'progress lines');
      const assistantBox = await mustBox(
        page.getByRole('button', { name: 'Open Sanidhyam Assistant' }),
        'assistant button',
      );

      // 1. All hero foreground elements fully inside viewport
      for (const [label, box] of [
        ['eyebrow', eyebrowBox],
        ['heading', headingBox],
        ['subtext', subtextBox],
        ['ctaRow', ctaRowBox],
      ] as const) {
        expect(box.y, `${label} top inside viewport at ${vp.name}`).toBeGreaterThanOrEqual(0);
        expect(box.y + box.height, `${label} bottom inside viewport at ${vp.name}`).toBeLessThanOrEqual(vp.height);
        expect(box.x, `${label} left inside viewport at ${vp.name}`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${label} right inside viewport at ${vp.name}`).toBeLessThanOrEqual(vp.width);

        // 2. Zero collision with header, progress lines, or floating assistant button
        expect(
          box.y,
          `${label} (y=${box.y}) must clear header bottom (${headerBox.y + headerBox.height}) at ${vp.name}`,
        ).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 0.5);
        expect(intersects(box, progressBox), `${label} must not intersect progress lines at ${vp.name}`).toBe(false);
        expect(intersects(box, assistantBox), `${label} must not intersect assistant button at ${vp.name}`).toBe(false);
      }

      // 3. Progress lines and floating assistant button must never intersect each other
      expect(
        intersects(progressBox, assistantBox),
        `progress lines must not intersect assistant button at ${vp.name}`,
      ).toBe(false);

      // 4. Shared left X within 1px across logo, eyebrow, heading, subtext, CTAs
      expect(Math.abs(logoBox.x - eyebrowBox.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(logoBox.x - headingBox.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(logoBox.x - subtextBox.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(logoBox.x - ctaRowBox.x)).toBeLessThanOrEqual(1);

      // 5. Heading line count at most 3
      const lineCount = await heading.evaluate((el) => {
        const style = window.getComputedStyle(el);
        const lh = parseFloat(style.lineHeight);
        const h = el.getBoundingClientRect().height;
        return Math.round(h / lh);
      });
      expect(lineCount, `hero heading wrapped to ${lineCount} lines at ${vp.name}`).toBeLessThanOrEqual(3);

      // Save after screenshot of hero at every required viewport
      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, `after-hero-${vp.name}.png`),
        animations: 'disabled',
      });
    });
  }

  test('Slide switch reserves height so CTA row does not jump vertically', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);

    const tabs = page.getByRole('tablist', { name: 'Hero slides' }).getByRole('tab');
    const positions: number[] = [];
    for (let i = 0; i < 5; i += 1) {
      await tabs.nth(i).click();
      await page.waitForTimeout(850);
      const ctaBox = await mustBox(page.locator('main section').first().locator('[data-hero-line]').nth(3), `cta slide ${i}`);
      positions.push(ctaBox.y);
    }

    const spread = Math.max(...positions) - Math.min(...positions);
    expect(spread, `CTA Y jumped by ${spread}px across slides`).toBeLessThanOrEqual(1.5);
  });

  for (const vp of [
    { name: '1440x900', width: 1440, height: 900 },
    { name: '390x844', width: 390, height: 844 },
  ] as const) {
    test(`Site-wide public routes alignment & overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of PUBLIC_ROUTES) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);

        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(overflow.scrollWidth, `Horizontal overflow on ${route} at ${vp.name}`).toBeLessThanOrEqual(
          overflow.innerWidth,
        );

        const headerBox = await mustBox(page.locator('header').first(), `header on ${route}`);
        const logoBox = await mustBox(
          page.locator('header a[aria-label="Sanidhyam Home"]').first(),
          `logo on ${route}`,
        );

        // Verify main first h1 clears the header
        const h1Box = await mustBox(page.locator('main h1').first(), `h1 on ${route}`);
        expect(
          h1Box.y,
          `h1 overlapped header on ${route} at ${vp.name}`,
        ).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 0.5);

        // Verify left edge alignment on container-based non-auth/non-404 sections
        if (route !== '/login' && route !== '/signup' && route !== '/nonexistent-page-404') {
          const containerFirst = page.locator('main .site-container').first();
          const containerBox = await mustBox(containerFirst, `site-container on ${route}`);
          const computedPadLeft = await containerFirst.evaluate((el) =>
            parseFloat(window.getComputedStyle(el).paddingLeft),
          );
          expect(Math.abs(logoBox.x - (containerBox.x + computedPadLeft))).toBeLessThanOrEqual(1.5);
        }

        // Verify Footer baseline alignment on /
        if (route === '/') {
          const footerCheck = await page.evaluate((logoLeft) => {
            const footerLogo = document.querySelector('footer a');
            const headings = Array.from(document.querySelectorAll('footer h3')).map(
              (h) => h.getBoundingClientRect().top,
            );
            return {
              logoDelta: footerLogo ? Math.abs(footerLogo.getBoundingClientRect().left - logoLeft) : 999,
              headingsSpread: headings.length ? Math.max(...headings) - Math.min(...headings) : 999,
            };
          }, logoBox.x);
          expect(footerCheck.logoDelta, 'Footer logo aligns with header logo').toBeLessThanOrEqual(1.5);
          if (vp.width >= 640) {
            expect(footerCheck.headingsSpread, 'Footer column headings share baseline').toBeLessThanOrEqual(1.5);
          }
        }
      }
    });
  }

  test('Large text (125%) leaves no horizontal overflow or header overlap', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('sanidhyam-large-text', 'true');
    });
    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1152, height: 720 }, // ~125% laptop zoom equivalent
      { width: 960, height: 600 },  // ~150% laptop zoom equivalent
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/about', '/contact']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(450);

        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          headerBottom: document.querySelector('header')!.getBoundingClientRect().bottom,
          firstHeadingTop: document.querySelector('main h1')!.getBoundingClientRect().top,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth);
        expect(metrics.firstHeadingTop).toBeGreaterThanOrEqual(metrics.headerBottom - 0.5);
      }
    }
  });
});
