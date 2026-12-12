import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

import { reportFixture } from '../fixtures/report';

async function openReport(page: Page, chapter?: number) {
  await page.addInitScript((report) => {
    sessionStorage.setItem(
      `wrapped:${report.id}`,
      JSON.stringify({ report, receipt: 'test-only' }),
    );
  }, reportFixture);
  await page.goto(`/wrapped/${reportFixture.id}${chapter ? `?chapter=${chapter}` : ''}`);
}

test('landing follows the design and works on small screens', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Your year in code/, level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Build your report' })).toBeVisible();
  await expect(page.locator('.annual-entry .page-sticker')).toHaveCount(3);
  const chevrons = page.locator('.annual-signal-band .signal-chevron');
  await expect(page.locator('.annual-signal-band .chevron-group')).toHaveCount(5);
  await expect(chevrons).toHaveCount(13);
  await expect(page.locator('.annual-signal-band .page-sticker')).toHaveCount(0);
  await page.locator('.annual-section-intro .annual-signal-band').scrollIntoViewIfNeeded();
  await expect(chevrons.first()).toHaveCSS('animation-name', 'chevron-signal');
  await expect(page.locator('.annual-entry [data-sticker="build"]')).toHaveCSS(
    'animation-name',
    'sticker-peel-in',
  );
  await expect(page.locator('a[href*="/demo"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: `test-results/landing-${info.project.name}.png`,
    fullPage: true,
    scale: 'css',
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(chevrons.first()).toHaveCSS('animation-name', 'none');
  await page.getByRole('link', { name: 'Generate my Wrapped' }).click();
  await expect(page.getByLabel('GitHub username')).toBeVisible();
  await expect(page.locator('.page-registration .page-sticker')).toHaveCount(3);
});

test('a generated report has nine navigable chapters and exports a PNG', async ({ page }) => {
  await openReport(page);
  await expect(page.getByRole('heading', { name: /2025/ })).toBeVisible();
  await page.getByRole('button', { name: 'Next chapter' }).click();
  await expect(page.getByRole('heading', { name: '1,284' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('heading', { name: /2025/ })).toBeVisible();
  await page.getByRole('button', { name: 'Chapter 9:', exact: false }).click();
  await page.getByRole('link', { name: 'Keep & share' }).click();
  await expect(page.getByRole('heading', { name: 'A year worth keeping.' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const image = await download;
  expect(image.suggestedFilename()).toBe('git-wrapped-test-developer-2025-poster-story.png');
  const png = await readFile((await image.path())!);
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1920);
  await image.saveAs(`test-results/wrapped-export-${test.info().project.name}.png`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/summary-${test.info().project.name}.png`,
    fullPage: true,
    scale: 'css',
  });
});

test('story charts use the available space and respect reduced motion', async ({ page }, info) => {
  await openReport(page);
  await page.getByRole('button', { name: 'Chapter 6:', exact: false }).click();
  await expect(page.getByRole('heading', { name: 'October', exact: true })).toBeVisible();
  await expect(page.locator('.month-bar')).toHaveCount(12);
  await expect(page.locator('.story-title')).toHaveCSS('animation-name', 'chapter-title');
  const frame = await page.getByRole('article').boundingBox();
  if (info.project.name === 'desktop') expect(frame!.width).toBeGreaterThan(900);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({
    path: `test-results/story-month-${info.project.name}.png`,
    fullPage: true,
    scale: 'css',
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(
    await page.locator('.story-title').evaluate((node) => getComputedStyle(node).animationName),
  ).toBe('none');
});

test('landing content stays inside narrow and wide viewports', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Responsive widths checked once in Chromium.');
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('.annual-title h1:visible')).toBeVisible();
    for (const selector of ['.header .brand', '.annual-title', '.annual-build']) {
      const bounds = await page.locator(`${selector}:visible`).boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(-1);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test('old demo paths show an unavailable report', async ({ page }) => {
  for (const path of ['/wrapped/demo', '/report/demo']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'This report isn’t available.' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Story chapters' })).toHaveCount(0);
  }
});

test('invalid input cannot cause a GitHub request', async ({ request }) => {
  const response = await request.post('/api/generate', {
    headers: { Origin: 'http://localhost:3000' },
    data: { username: '../nope', year: 2025 },
  });
  expect(response.status()).toBe(400);
});

test('chapter links open the matching story and preserve keyboard navigation', async ({ page }) => {
  await openReport(page, 3);
  await expect(page.getByRole('heading', { name: 'TypeScript', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/chapter=4/);
  await expect(page.getByRole('heading', { name: 'test-api', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/chapter=3/);
});

test('site navigation opens the branded sign-in and offers a guest path', async ({
  page,
}, info) => {
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Open navigation' });
  if (await menu.isVisible()) await menu.click();
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(nav.getByRole('link', { name: 'Create', exact: true })).toHaveAttribute(
    'href',
    '/generate',
  );
  await expect(nav.getByRole('button', { name: /animations|effects/i })).toHaveCount(0);
  await nav.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveTitle('Sign in · Git Wrapped');
  await expect(page.locator('.signin-access .page-sticker')).toHaveCount(3);
  await expect(page.getByRole('link', { name: 'Continue to GitHub' })).toHaveAttribute(
    'href',
    '/auth/login',
  );
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/git-wrapped-octocat.svg?v=2',
  );
  const iconSizes = await page.evaluate(async () =>
    Promise.all(
      Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'), async (link) => {
        const icon = new Image();
        icon.src = link.href;
        await icon.decode();
        return icon.naturalWidth;
      }),
    ),
  );
  expect(iconSizes.length).toBeGreaterThanOrEqual(2);
  expect(iconSizes.every((size) => size > 0)).toBe(true);
  await page.screenshot({
    path: `test-results/signin-${info.project.name}.png`,
    fullPage: true,
    scale: 'css',
  });
  await page.getByRole('link', { name: 'Continue without signing in' }).click();
  await expect(page.getByLabel('GitHub username')).toBeVisible();
});

test('cross-site writes and private access are rejected', async ({ request }) => {
  const forged = await request.post('/api/generate', {
    headers: { Origin: 'https://attacker.example' },
    data: { username: 'octocat', year: 2025 },
  });
  expect(forged.status()).toBe(403);
  const privateReports = await request.get('/api/reports');
  expect(privateReports.status()).toBe(401);
});

test('missing configuration and empty accounts are presented honestly', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Your years. All here.' })).toBeVisible();
  await page.goto('/explore');
  await expect(page.getByRole('heading', { name: 'The public archive.' })).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Public archives' })).toContainText(
    'not configured',
  );
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Create your Wrapped' })).toHaveAttribute(
    'href',
    '/generate',
  );
});

test('Explore lists published reports and can clear filters after no matches', async ({ page }) => {
  await page.route('**/api/discover?*', (request) => {
    const filter = new URL(request.request().url()).searchParams.get('q');
    return request.fulfill({
      json: {
        reports: filter
          ? []
          : [
              {
                share_id: 'index-fixture',
                github_username: 'archive-fixture',
                year: 2025,
                source: 'public',
              },
            ],
      },
    });
  });
  await page.goto('/explore');
  const report = page.getByRole('link', { name: /archive-fixture/ });
  await expect(report).toHaveAttribute('href', '/w/index-fixture');
  await page.getByRole('searchbox', { name: 'GitHub username' }).fill('no-match');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No matching reports' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(report).toBeVisible();
});

test('generates a real GitHub report through the form', async ({ page }, info) => {
  test.skip(
    process.env.LIVE_GITHUB_TEST !== '1' || info.project.name !== 'desktop',
    'Opt-in live GitHub acceptance check.',
  );
  await page.goto('/generate');
  await page.getByLabel('GitHub username').fill('octocat');
  await page.getByLabel('Year', { exact: true }).selectOption('2025');
  const generated = page.waitForResponse(
    (r) => r.url().endsWith('/api/generate') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Generate Wrapped' }).click();
  const response = await generated;
  expect(response.ok()).toBe(true);
  const data = await response.json();
  expect(data.report.username).toBe('octocat');
  expect(data.report.source).toBe('public');
  expect(data.report.activeDays).toBeNull();
  await expect(page.getByText('@octocat · 2025')).toBeVisible();
  await page.getByRole('button', { name: 'Chapter 2:', exact: false }).click();
  await expect(
    page.getByRole('heading', { name: Number(data.report.commits).toLocaleString('en-US') }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
