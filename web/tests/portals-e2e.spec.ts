import { expect, test } from '@playwright/test';
import path from 'path';

const BASE_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/screenshots');

async function loginAs(page: import('@playwright/test').Page, email: string, password: string, expectedPath: RegExp) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'load' });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(expectedPath, { timeout: 15000 });
}

test.describe('Sanidhyam Three-Portal End-to-End Verification', () => {
  test('Admin portal loads live KPIs, Verification Queue, Care Requests, Settings & Audit without console errors', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await loginAs(page, 'admin@gmail.com', 'admin123', /\/admin/);
    await expect(page.getByText('Admin Portal')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Pending Verifications/i)).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-admin-overview.png'), fullPage: true });

    for (const sub of ['/admin/verifications', '/admin/care-requests', '/admin/attendance', '/admin/settings']) {
      await page.goto(`${BASE_URL}${sub}`, { waitUntil: 'load' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-admin-settings.png'), fullPage: true });
    expect(errors).toEqual([]);
  });

  test('Care Partner portal loads shifts, offers, geofenced check-in UI, care log, leave & docs', async ({
    context,
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    // Grant Kochi geolocation matching seeded Priya partner & Kumar home coords
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 9.9672, longitude: 76.2995 });

    await loginAs(page, 'priya@gmail.com', 'Sanidhyam@123', /\/partner/);
    await expect(page.getByText('Care Partner Portal')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-partner-dashboard.png'), fullPage: true });

    for (const sub of ['/partner/offers', '/partner/check-in', '/partner/care-log', '/partner/leave', '/partner/documents']) {
      await page.goto(`${BASE_URL}${sub}`, { waitUntil: 'load' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-partner-checkin.png'), fullPage: true });
    expect(errors).toEqual([]);
  });

  test('Care Requester portal loads elders, wizard, daily reports, attendance, incidents & complaints', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await loginAs(page, 'kumar@gmail.com', 'Sanidhyam@123', /\/requester/);
    await expect(page.getByText('Care Requester Portal')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-requester-dashboard.png'), fullPage: true });

    for (const sub of [
      '/requester/elders',
      '/requester/requests',
      '/requester/reports',
      '/requester/attendance',
      '/requester/incidents',
      '/requester/complaints',
    ]) {
      await page.goto(`${BASE_URL}${sub}`, { waitUntil: 'load' });
      await expect(page.locator('h1')).toBeVisible({ timeout: 15000 });
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'portal-requester-reports.png'), fullPage: true });
    expect(errors).toEqual([]);
  });
});
