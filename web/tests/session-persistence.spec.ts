import { expect, test } from '@playwright/test';
import path from 'path';

const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/screenshots');
const BASE_URL = 'http://localhost:3000';

test.describe('Sanidhyam Session Persistence Across Refresh, New Tabs & Token Expiry', () => {
  test('Unauthenticated access to portals redirects to /login', async ({ page }) => {
    for (const route of ['/admin', '/partner', '/requester']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test('ADMIN session survives F5 reload, preserves tab URL, works in new tab, survives access expiry, and clears on logout', async ({
    context,
    page,
  }) => {
    // 1. Log in as Admin with Remember Me
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'load' });
    await page.fill('input[name="email"]', 'admin@gmail.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin', { timeout: 15000 });
    await expect(page.getByText('Admin Portal')).toBeVisible({ timeout: 15000 });

    const cookiesAfterLogin = await context.cookies(BASE_URL);
    const accessCookie = cookiesAfterLogin.find((c) => c.name === 'sanidhyam_access');
    const refreshCookie = cookiesAfterLogin.find((c) => c.name === 'sanidhyam_refresh');
    expect(accessCookie?.httpOnly).toBe(true);
    expect(accessCookie?.sameSite).toBe('Lax');
    expect(accessCookie?.path).toBe('/');
    expect(refreshCookie?.httpOnly).toBe(true);
    expect(refreshCookie?.sameSite).toBe('Lax');
    expect(refreshCookie?.path).toBe('/');
    expect(refreshCookie!.expires).toBeGreaterThan(Date.now() / 1000 + 25 * 24 * 60 * 60);

    // 2. Navigate to Enquiries page and verify URL persistence on F5 reload
    const enquiriesNavLink = page.locator('aside a[href="/admin/enquiries"]').first();
    await enquiriesNavLink.click();
    await expect(page).toHaveURL(/\/admin\/enquiries/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'session-admin-before-reload.png') });

    await page.reload({ waitUntil: 'load' });
    await expect(page).toHaveURL(/\/admin\/enquiries/);
    await expect(page.getByText('Admin Portal')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Enquiries/i })).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'session-admin-after-reload.png') });

    // 3. Open /admin in a second tab and confirm logged in
    const secondTab = await context.newPage();
    await secondTab.goto(`${BASE_URL}/admin`, { waitUntil: 'load' });
    await expect(secondTab).toHaveURL(/\/admin/);
    await expect(secondTab.getByText('Admin Portal')).toBeVisible({ timeout: 15000 });

    // 4. Simulate expired/missing access token while valid refresh cookie remains (as after 15m / browser restart),
    // then reload /admin/enquiries -> middleware + refresh token restores session cleanly & rotates refresh token
    await context.clearCookies({ name: 'sanidhyam_access' });
    await page.reload({ waitUntil: 'load' });
    await expect(page).toHaveURL(/\/admin\/enquiries/);
    await expect(page.getByRole('heading', { name: /Enquiries/i })).toBeVisible({ timeout: 15000 });

    const rotatedCookies = await context.cookies(BASE_URL);
    const newRefreshCookie = rotatedCookies.find((c) => c.name === 'sanidhyam_refresh');
    expect(newRefreshCookie).toBeDefined();
    expect(newRefreshCookie?.value).not.toBe(refreshCookie?.value);

    // 5. Also verify client silent refresh with parallel requests when access cookie is missing
    await context.clearCookies({ name: 'sanidhyam_access' });
    await page.locator('aside a[href="/admin/verifications"]').first().click();
    await expect(page).toHaveURL(/\/admin\/verifications/);
    await expect(page.getByRole('heading', { name: /Verification/i })).toBeVisible({ timeout: 15000 });

    // 6. Logout clears cookies, logs out second tab, and back button cannot reopen /admin
    await page.locator('button[aria-label="Account menu"]').click();
    await page.getByRole('button', { name: /Log out/i }).click();
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await secondTab.waitForURL(/\/login/, { timeout: 15000 });

    const cookiesAfterLogout = await context.cookies(BASE_URL);
    expect(cookiesAfterLogout.find((c) => c.name === 'sanidhyam_access')).toBeUndefined();
    expect(cookiesAfterLogout.find((c) => c.name === 'sanidhyam_refresh')).toBeUndefined();

    await page.goBack().catch(() => {});
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/login/);
    await secondTab.close();
  });

  test('Verified CARE_PARTNER session survives reload, enforces role routes, and logs out cleanly', async ({
    page,
  }) => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'load' });
    await page.fill('input[name="email"]', 'lakshmi.partner@sanidhyam.in');
    await page.fill('input[name="password"]', 'Sanidhyam@123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/partner', { timeout: 15000 });
    await expect(page.getByText('Care Partner Portal')).toBeVisible({ timeout: 15000 });

    // Reload stays on /partner
    await page.reload({ waitUntil: 'load' });
    await expect(page).toHaveURL(/\/partner/);
    await expect(page.getByText('Lakshmi Nair').first()).toBeVisible({ timeout: 15000 });

    // Accessing /admin as Care Partner redirects to /partner
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/partner/);

    // Logout prevents back navigation to /partner
    await page.locator('button[aria-label="Account menu"]').click();
    await page.getByRole('button', { name: /Log out/i }).click();
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await page.goBack().catch(() => {});
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/login/);
  });

  test('Verified CARE_REQUESTER session survives reload, enforces role routes, and logs out cleanly', async ({
    page,
  }) => {
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'load' });
    await page.fill('input[name="email"]', 'siddharth.family@sanidhyam.in');
    await page.fill('input[name="password"]', 'Sanidhyam@123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/requester', { timeout: 15000 });
    await expect(page.getByText('Care Requester Portal')).toBeVisible({ timeout: 15000 });

    // Reload stays on /requester
    await page.reload({ waitUntil: 'load' });
    await expect(page).toHaveURL(/\/requester/);
    await expect(page.getByText('Siddharth Kurian').first()).toBeVisible({ timeout: 15000 });

    // Accessing /admin or /partner redirects back to /requester
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/requester/);

    // Logout prevents back navigation to /requester
    await page.locator('button[aria-label="Account menu"]').click();
    await page.getByRole('button', { name: /Log out/i }).click();
    await page.waitForURL(/\/login/, { timeout: 15000 });
    await page.goBack().catch(() => {});
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/login/);
  });
});
