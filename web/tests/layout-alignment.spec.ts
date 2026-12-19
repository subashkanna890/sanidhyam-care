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
  '/credits',
  '/media-credits',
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
      // Ensure Slide 0 is active even if initial font/video load exceeded 8s on cold run
      await page.getByRole('tablist', { name: 'Hero slides' }).getByRole('tab').nth(0).click();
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
      const floatingBtnCount = await page
        .locator('button[aria-label*="Call Back" i], button[aria-label*="Sanidhyam Assistant" i]')
        .count();
      expect(floatingBtnCount, `floating bottom-right button must be removed at ${vp.name}`).toBe(0);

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

        // 2. Zero collision with header or progress lines
        expect(
          box.y,
          `${label} (y=${box.y}) must clear header bottom (${headerBox.y + headerBox.height}) at ${vp.name}`,
        ).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 0.5);
        expect(intersects(box, progressBox), `${label} must not intersect progress lines at ${vp.name}`).toBe(false);
      }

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
    const slideCount = await tabs.count();
    expect(slideCount).toBe(4);
    const positions: number[] = [];
    for (let i = 0; i < slideCount; i += 1) {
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

        // Verify Footer baseline alignment on / (and zero logo image inside footer)
        if (route === '/') {
          const footerCheck = await page.evaluate((logoLeft) => {
            const footer = document.querySelector('footer');
            const footerImgCount = footer ? footer.querySelectorAll('img').length : -1;
            const firstCol = footer?.querySelector('.lg\\:col-span-4 > p:first-child') ?? null;
            const headings = Array.from(document.querySelectorAll('footer h3')).map(
              (h) => h.getBoundingClientRect().top,
            );
            const col1Top = firstCol ? firstCol.getBoundingClientRect().top : 999;
            return {
              footerImgCount,
              colDelta: firstCol ? Math.abs(firstCol.getBoundingClientRect().left - logoLeft) : 999,
              headingsSpread: headings.length ? Math.max(...headings) - Math.min(...headings) : 999,
              col1HeadingDelta: headings.length ? Math.abs(col1Top - headings[0]) : 999,
            };
          }, logoBox.x);
          expect(footerCheck.footerImgCount, 'Footer must not render logo images').toBe(0);
          expect(footerCheck.colDelta, 'Footer first column aligns with header logo').toBeLessThanOrEqual(1.5);
          if (vp.width >= 1024) {
            expect(footerCheck.col1HeadingDelta, 'Footer tagline aligns with column headings').toBeLessThanOrEqual(4);
          }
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

  test('Login, Signup, and Footer contain zero logo blocks and keep header logo only', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const vp of [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '390x844', width: 390, height: 844 },
    ] as const) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['/login', '/signup'] as const) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(350);

        const stats = await page.evaluate(() => {
          const headerImgs = document.querySelectorAll('header img').length;
          const mainImgs = document.querySelectorAll('main img').length;
          const mainHasTagline = (document.querySelector('main')?.textContent ?? '').includes('സാന്നിധ്യം');
          const footerImgs = document.querySelectorAll('footer img').length;
          const footerHasTagline = (document.querySelector('footer')?.textContent ?? '').includes(
            'സാന്നിധ്യം · the presence',
          );
          return { headerImgs, mainImgs, mainHasTagline, footerImgs, footerHasTagline };
        });

        expect(stats.headerImgs).toBeGreaterThan(0);
        expect(stats.mainImgs, `${route} main must have zero logo images`).toBe(0);
        expect(stats.mainHasTagline, `${route} main must not repeat tagline`).toBe(false);
        expect(stats.footerImgs, `footer on ${route} must have zero logo images`).toBe(0);
        expect(stats.footerHasTagline, 'footer must keep amber tagline').toBe(true);

        const name = route === '/login' ? 'login' : 'signup';
        await page.screenshot({
          path: path.join(SCREENSHOTS_DIR, `after-${name}-${vp.name}.png`),
          animations: 'disabled',
        });
      }

      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      const footerEl = page.locator('footer');
      await footerEl.scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
      await footerEl.screenshot({
        path: path.join(SCREENSHOTS_DIR, `after-footer-${vp.name}.png`),
        animations: 'disabled',
      });
    }

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('; ')}`).toEqual([]);
  });

  test('Hero AI disclosure, footer link, /media-credits, and sitemap.xml render cleanly at 1440px and 390px', async ({ page, request }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('/media-credits');
    expect(sitemapXml).toContain('/credits');

    for (const vp of [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '390x844', width: 390, height: 844 },
    ] as const) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);

      const tabs = page.getByRole('tablist', { name: 'Hero slides' }).getByRole('tab');
      for (let s = 0; s < 4; s += 1) {
        if (s > 0) {
          await tabs.nth(s).click();
          await page.waitForTimeout(350);
        }
        const label = page.locator('[data-hero-disclosure]');
        await expect(label).toBeVisible();
        const labelText = (await label.textContent())?.trim();
        expect(labelText).toBe('Illustrative AI-generated video');

        const labelStyle = await label.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { fontSize: cs.fontSize, color: cs.color, textShadow: cs.textShadow };
        });
        expect(labelStyle.fontSize).toBe('12px');
        expect(labelStyle.textShadow).not.toBe('none');

        const discBox = await mustBox(label, `disclosure ${vp.name} slide ${s}`);
        const ctaBox = await mustBox(
          page.locator('main section').first().locator('[data-hero-line]').nth(3),
          `cta ${vp.name} slide ${s}`,
        );
        const tablistBox = await mustBox(page.getByRole('tablist', { name: 'Hero slides' }), `tablist ${vp.name}`);
        const headerBox = await mustBox(page.locator('header').first(), `header ${vp.name}`);

        expect(intersects(discBox, ctaBox), `Disclosure overlapped CTA on ${vp.name} slide ${s}`).toBe(false);
        expect(intersects(discBox, tablistBox), `Disclosure overlapped progress lines on ${vp.name} slide ${s}`).toBe(false);
        expect(intersects(discBox, headerBox), `Disclosure overlapped header on ${vp.name} slide ${s}`).toBe(false);
        expect(discBox.y + discBox.height).toBeLessThanOrEqual(vp.height);
      }

      const footerLink = page.locator('footer a[href="/media-credits"]');
      await footerLink.scrollIntoViewIfNeeded();
      await expect(footerLink).toBeVisible();
      expect((await footerLink.textContent())?.trim()).toBe('Hero videos are illustrative AI-generated visuals.');

      await footerLink.click();
      await page.waitForURL('**/media-credits');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(350);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `/media-credits overflow at ${vp.name}`).toBeLessThanOrEqual(0);
      await expect(page.locator('main')).toContainText('Thiruvananthapuram pilot');
      await expect(page.locator('main')).toContainText('written consent');

      await page.screenshot({
        path: path.join(SCREENSHOTS_DIR, `after-media-credits-${vp.name}.png`),
        animations: 'disabled',
      });
    }

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('; ')}`).toEqual([]);
  });

  test('Hero sound button starts muted, toggles with 300ms fade, persists across slides, and pauses on interrupts', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const vp of [
      { name: '1440x900', width: 1440, height: 900, saveShot: true },
      { name: '1366x650', width: 1366, height: 650, saveShot: false },
      { name: '390x844', width: 390, height: 844, saveShot: true },
    ] as const) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => {
        window.sessionStorage.removeItem('sanidhyam_hero_sound_pref');
      });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => {
        const v0 = document.querySelectorAll('main section video')[0] as HTMLVideoElement | undefined;
        return Boolean(v0 && v0.readyState >= 2 && v0.videoWidth > 0);
      }, undefined, { timeout: 15000 });
      await page.waitForTimeout(300);

      const soundBtn = page.locator('[data-hero-sound-btn]');
      const tablist = page.getByRole('tablist', { name: 'Hero slides' });
      const disclosure = page.locator('[data-hero-disclosure]');
      const header = page.locator('header').first();

      // Starts muted on every load
      await expect(soundBtn).toBeVisible();
      await expect(soundBtn).toHaveAttribute('aria-pressed', 'false');
      await expect(soundBtn).toHaveAttribute('aria-label', 'Turn video sound on');

      const initState = await page.evaluate(() => {
        const v0 = document.querySelectorAll('main section video')[0] as HTMLVideoElement | undefined;
        return v0 ? { muted: v0.muted, paused: v0.paused } : null;
      });
      expect(initState?.muted).toBe(true);

      // Geometry and zero overlap checks on all slides
      const tabs = tablist.getByRole('tab');
      for (let s = 0; s < 4; s += 1) {
        if (s > 0) {
          await tabs.nth(s).click();
          await page.waitForTimeout(300);
        }
        await expect(soundBtn).toBeVisible();
        const sBox = await mustBox(soundBtn, `soundBtn ${vp.name} slide ${s}`);
        const tBox = await mustBox(tablist, `tablist ${vp.name} slide ${s}`);
        const dBox = await mustBox(disclosure, `disclosure ${vp.name} slide ${s}`);
        const hBox = await mustBox(header, `header ${vp.name} slide ${s}`);
        const cBox = await mustBox(
          page.locator('main section').first().locator('[data-hero-line]').nth(3),
          `cta ${vp.name} slide ${s}`,
        );

        expect(sBox.width).toBeGreaterThanOrEqual(44);
        expect(sBox.height).toBeGreaterThanOrEqual(44);
        expect(intersects(sBox, tBox), `Sound btn overlaps tablist (${vp.name} s${s})`).toBe(false);
        expect(intersects(sBox, dBox), `Sound btn overlaps disclosure (${vp.name} s${s})`).toBe(false);
        expect(intersects(sBox, hBox), `Sound btn overlaps header (${vp.name} s${s})`).toBe(false);
        expect(intersects(sBox, cBox), `Sound btn overlaps CTA (${vp.name} s${s})`).toBe(false);

        const gapAboveTablist = tBox.y - (sBox.y + sBox.height);
        expect(gapAboveTablist, `Expected ~28px gap above progress lines (${vp.name})`).toBeGreaterThanOrEqual(24);
        expect(gapAboveTablist, `Expected ~28px gap above progress lines (${vp.name})`).toBeLessThanOrEqual(32);

        const rightEdgeDelta = Math.abs(sBox.x + sBox.width - (tBox.x + tBox.width));
        expect(rightEdgeDelta, `Right gutter alignment (${vp.name})`).toBeLessThanOrEqual(2);
      }

      // Reset to slide 0 and verify toggle, fade-in, slide carry-over, overlays, and scroll pause
      await tabs.nth(0).click();
      await page.waitForTimeout(350);

      if (vp.saveShot) {
        await page.screenshot({
          path: path.join(SCREENSHOTS_DIR, `after-hero-sound-muted-${vp.name}.png`),
        });
      }

      await soundBtn.click();
      await page.waitForTimeout(450);

      await expect(soundBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(soundBtn).toHaveAttribute('aria-label', 'Turn video sound off');
      const unmutedSlide0 = await page.evaluate(() => {
        const v0 = document.querySelectorAll('main section video')[0] as HTMLVideoElement | undefined;
        return {
          muted: v0?.muted,
          paused: v0?.paused,
          volume: v0?.volume,
          pref: window.sessionStorage.getItem('sanidhyam_hero_sound_pref'),
        };
      });
      expect(unmutedSlide0.muted).toBe(false);
      expect(unmutedSlide0.paused).toBe(false);
      expect(unmutedSlide0.volume ?? 0).toBeGreaterThan(0.5);
      expect(unmutedSlide0.pref).toBe('on');

      if (vp.saveShot) {
        await page.screenshot({
          path: path.join(SCREENSHOTS_DIR, `after-hero-sound-unmuted-${vp.name}.png`),
        });
      }

      // Slide transition preserves sound on slide 2 while slide 1 pauses & mutes
      await tabs.nth(1).click();
      await page.waitForFunction(() => {
        const vids = document.querySelectorAll('main section video');
        const v1 = vids[1] as HTMLVideoElement | undefined;
        return Boolean(v1 && v1.readyState >= 2 && !v1.muted && !v1.paused);
      }, undefined, { timeout: 12000 });
      await page.waitForTimeout(450);
      const afterSlideChange = await page.evaluate(() => {
        const vids = document.querySelectorAll('main section video');
        const v0 = vids[0] as HTMLVideoElement | undefined;
        const v1 = vids[1] as HTMLVideoElement | undefined;
        return {
          v0Muted: v0?.muted,
          v0Paused: v0?.paused,
          v1Muted: v1?.muted,
          v1Paused: v1?.paused,
          v1Vol: v1?.volume,
        };
      });
      expect(afterSlideChange.v0Muted).toBe(true);
      expect(afterSlideChange.v0Paused).toBe(true);
      expect(afterSlideChange.v1Muted).toBe(false);
      expect(afterSlideChange.v1Vol ?? 0).toBeGreaterThan(0.4);

      // Opening menu overlay pauses & mutes video, closing resumes
      await page.locator('header button[aria-label*="menu" i], header button[aria-controls*="menu" i]').first().click();
      await page.waitForTimeout(450);
      const whileMenuOpen = await page.evaluate(() => {
        const v1 = document.querySelectorAll('main section video')[1] as HTMLVideoElement | undefined;
        return { muted: v1?.muted, paused: v1?.paused };
      });
      expect(whileMenuOpen.muted).toBe(true);
      expect(whileMenuOpen.paused).toBe(true);

      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
      const afterMenuClose = await page.evaluate(() => {
        const v1 = document.querySelectorAll('main section video')[1] as HTMLVideoElement | undefined;
        return { muted: v1?.muted, paused: v1?.paused };
      });
      expect(afterMenuClose.muted).toBe(false);

      // Scrolling hero out of view pauses & mutes, scrolling back resumes
      await page.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }));
      await page.waitForTimeout(500);
      const whileScrolledAway = await page.evaluate(() => {
        const v1 = document.querySelectorAll('main section video')[1] as HTMLVideoElement | undefined;
        return { muted: v1?.muted, paused: v1?.paused };
      });
      expect(whileScrolledAway.muted).toBe(true);
      expect(whileScrolledAway.paused).toBe(true);

      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.waitForTimeout(500);
      const afterScrollBack = await page.evaluate(() => {
        const v1 = document.querySelectorAll('main section video')[1] as HTMLVideoElement | undefined;
        return { muted: v1?.muted, paused: v1?.paused };
      });
      expect(afterScrollBack.muted).toBe(false);

      // Reload still starts muted even with sessionStorage set to 'on'
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(450);
      await expect(soundBtn).toHaveAttribute('aria-pressed', 'false');
      await expect(soundBtn).toHaveAttribute('data-session-pref', 'on');
      const afterReloadMuted = await page.evaluate(() => {
        const v0 = document.querySelectorAll('main section video')[0] as HTMLVideoElement | undefined;
        return v0?.muted;
      });
      expect(afterReloadMuted).toBe(true);
    }

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('; ')}`).toEqual([]);
  });

  test('MenuOverlay closes on nav/back/forward, never blanks across 50 rapid hovers, scrolls on 1366x650, and locks html scroll', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Desktop 1366x650 & 1440x900
    for (const vp of [
      { name: '1366x650', width: 1366, height: 650 },
      { name: '1440x900', width: 1440, height: 900 },
    ] as const) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => document.fonts.ready);

      // Open overlay & assert html scroll lock
      await page.locator('header button[aria-label="Open navigation menu"]').click();
      await page.waitForTimeout(350);

      const lockState = await page.evaluate(() => ({
        hasClass: document.documentElement.classList.contains('nav-scroll-locked'),
        htmlOverflow: getComputedStyle(document.documentElement).overflowY,
      }));
      expect(lockState.hasClass).toBe(true);
      expect(lockState.htmlOverflow).toBe('hidden');

      const navLinks = page.locator('[role="dialog"] nav[aria-label="Full menu links"] ul a');
      const labels = ['Services', 'How it Works', 'About', 'Blog', 'Careers', 'Contact'];

      // 50 random rapid hovers — left panel must never go blank or invisible
      for (let i = 0; i < 50; i += 1) {
        const label = labels[(i * 7 + 3) % labels.length];
        await navLinks.filter({ hasText: label }).hover();
        await page.waitForTimeout(i % 5 === 0 ? 110 : 25);
        const panelOk = await page.evaluate(() => {
          const body = document.querySelector('[data-menu-panel-body]');
          if (!body) return false;
          const op = parseFloat(getComputedStyle(body).opacity);
          return (body.textContent?.trim().length ?? 0) > 20 && op > 0;
        });
        expect(panelOk, `Left panel blank/hidden on hover #${i} (${label}) at ${vp.name}`).toBe(true);
      }

      // Verify every panel's last element can be scrolled into view cleanly without overlapping right-hand Login/Sign up
      for (const label of labels) {
        await navLinks.filter({ hasText: label }).hover();
        await page.waitForTimeout(180);
        const panelChecks = await page.evaluate(() => {
          const scrollBox = document.querySelector('[data-menu-left-panel]') as HTMLElement | null;
          const body = document.querySelector('[data-menu-panel-body]') as HTMLElement | null;
          if (!scrollBox || !body) return { ok: false };
          scrollBox.scrollTop = scrollBox.scrollHeight;
          const cta = body.querySelector('a:last-of-type');
          const boxRect = scrollBox.getBoundingClientRect();
          const ctaRect = cta?.getBoundingClientRect();
          return {
            ok: Boolean(cta && ctaRect && ctaRect.bottom <= boxRect.bottom + 2 && ctaRect.top >= boxRect.top - 2),
          };
        });
        expect(panelChecks.ok, `Last element not reachable inside left scroll area for ${label} at ${vp.name}`).toBe(true);
      }

      if (vp.name === '1366x650') {
        await navLinks.filter({ hasText: 'How it Works' }).hover();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'after-menu-howitworks-1366x650.png') });
      }

      // Click menu item -> closes overlay and navigates
      await navLinks.filter({ hasText: 'How it Works' }).click();
      await page.waitForURL('**/how-it-works', { timeout: 10000 });
      await page.waitForTimeout(350);
      await expect(page.locator('[role="dialog"][aria-label="Site navigation menu"]')).toHaveCount(0);

      const unlocked = await page.evaluate(() => !document.documentElement.classList.contains('nav-scroll-locked'));
      expect(unlocked).toBe(true);

      // Browser Back & Forward -> overlay stays closed
      await page.goBack();
      await page.waitForURL(/\/$/);
      await page.waitForTimeout(300);
      await expect(page.locator('[role="dialog"][aria-label="Site navigation menu"]')).toHaveCount(0);

      await page.goForward();
      await page.waitForURL('**/how-it-works');
      await page.waitForTimeout(300);
      await expect(page.locator('[role="dialog"][aria-label="Site navigation menu"]')).toHaveCount(0);
    }

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('header button[aria-label="Open navigation menu"]').click();
    await page.waitForTimeout(350);
    const mobileLock = await page.evaluate(() => document.documentElement.classList.contains('nav-scroll-locked'));
    expect(mobileLock).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    await expect(page.locator('[role="dialog"][aria-label="Site navigation menu"]')).toHaveCount(0);

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('; ')}`).toEqual([]);
  });
});
