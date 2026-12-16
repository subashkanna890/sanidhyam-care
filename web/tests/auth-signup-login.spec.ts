import { expect, test } from '@playwright/test';
import path from 'path';

const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/screenshots');
const STAMP = Date.now();
const TEST_REQUESTER_EMAIL = `pw.requester.${STAMP}@example.in`;
const TEST_PARTNER_EMAIL = `pw.partner.${STAMP}@example.in`;

test.describe('Sanidhyam Auth: Password Eye Toggle, Signup & Admin Login', () => {
  test('Password eye icon toggles visibility on /login and /signup, and admin@gmail.com logs in', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('http://localhost:3000/signup', { waitUntil: 'load' });
    const signupPwd = page.locator('input[name="password"]');
    await signupPwd.fill('StrongPass@123');
    await expect(signupPwd).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(signupPwd).toHaveAttribute('type', 'text');
    await expect(signupPwd).toHaveValue('StrongPass@123');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'signup-password-visible.png') });
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(signupPwd).toHaveAttribute('type', 'password');

    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    await page.fill('input[name="email"]', 'admin@gmail.com');
    const loginPwd = page.locator('input[name="password"]');
    await loginPwd.fill('admin123');
    await expect(loginPwd).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(loginPwd).toHaveAttribute('type', 'text');
    await expect(loginPwd).toHaveValue('admin123');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-password-visible.png') });
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(loginPwd).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin', { timeout: 15000 });
    await expect(page.getByText('Admin Portal')).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Positive signups (Care Requester & Care Partner) appear in /admin Verification Queue', async ({
    page,
  }) => {
    // 1. Care Requester signup
    await page.goto('http://localhost:3000/signup', { waitUntil: 'load' });
    await page.getByRole('button', { name: /I need care for a family member/i }).click();
    await page.fill('input[name="fullName"]', 'Vishnupriya Requester');
    await page.fill('input[name="email"]', TEST_REQUESTER_EMAIL);
    await page.fill('input[name="phone"]', '+91 98470 11223');
    await page.fill('input[name="password"]', 'StrongPass@123');
    await page.getByRole('button', { name: 'Create Care Requester Account' }).click();
    await expect(
      page.getByRole('heading', { name: 'Thank you, your account is submitted' }),
    ).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'signup-requester-success.png') });

    // 2. Care Partner signup
    await page.goto('http://localhost:3000/signup', { waitUntil: 'load' });
    await page.getByRole('button', { name: /I want to work as a Care Partner/i }).click();
    await page.fill('input[name="fullName"]', 'Lakshmi Partner Test');
    await page.fill('input[name="email"]', TEST_PARTNER_EMAIL);
    await page.fill('input[name="phone"]', '9847011224');
    await page.fill('input[name="password"]', 'StrongPass@123');
    await page.getByRole('button', { name: 'Apply as Care Partner' }).click();
    await expect(
      page.getByRole('heading', { name: 'Thank you, your account is submitted' }),
    ).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'signup-partner-success.png') });

    // 3. Log in as Admin and confirm both appear in Verification Queue
    await page.goto('http://localhost:3000/login', { waitUntil: 'load' });
    await page.fill('input[name="email"]', 'admin@gmail.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.getByRole('button', { name: 'Sign In' }).click();
    await page.waitForURL('**/admin', { timeout: 15000 });

    await page.locator('aside a[href="/admin/verifications"]').first().click();
    await expect(page).toHaveURL(/\/admin\/verifications/);
    await expect(page.getByText(TEST_PARTNER_EMAIL)).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Care Requesters/i }).click();
    await expect(page.getByText(TEST_REQUESTER_EMAIL)).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-verification-queue-after-signup.png') });
  });

  test('Negative signup cases show specific field & server error messages', async ({ page }) => {
    await page.goto('http://localhost:3000/signup', { waitUntil: 'load' });

    // 1. Missing required fields
    await page.getByRole('button', { name: 'Create Care Requester Account' }).click();
    await expect(page.getByText('Please enter your full name.')).toBeVisible();
    await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
    await expect(page.getByText('Please enter your phone number.')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters.')).toBeVisible();

    // 2. Invalid phone & weak password
    await page.fill('input[name="fullName"]', 'Negative Tester');
    await page.fill('input[name="email"]', 'neg.tester@example.in');
    await page.fill('input[name="phone"]', '12345');
    await page.fill('input[name="password"]', 'short');
    await page.getByRole('button', { name: 'Create Care Requester Account' }).click();
    await expect(page.getByText('Enter a valid phone number')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters.')).toBeVisible();

    // 3. Duplicate email (real 409 from backend using seeded admin@gmail.com)
    await page.fill('input[name="phone"]', '9847011223');
    await page.fill('input[name="password"]', 'StrongPass@123');
    await page.fill('input[name="email"]', 'admin@gmail.com');
    await page.getByRole('button', { name: 'Create Care Requester Account' }).click();
    await expect(page.locator('[role="alert"]').first()).toContainText(
      'This email is already registered. Log in instead.',
    );

    // 4. Backend unreachable / stopped
    await page.route('**/api/v1/auth/signup', (route) => route.abort('connectionrefused'));
    await page.fill('input[name="email"]', `unreachable.${STAMP}@example.in`);
    await page.getByRole('button', { name: 'Create Care Requester Account' }).click();
    await expect(page.getByText('Cannot reach the server. Please try again in a moment.')).toBeVisible();
  });
});
