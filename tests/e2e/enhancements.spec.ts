import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { reportFixture } from '../fixtures/report';

async function summary(page: import('@playwright/test').Page, saved = false, avatarUrl = '') {
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        user: { id: 'test', username: reportFixture.username, name: 'Test', avatarUrl: '' },
        authConfigured: true,
        storageConfigured: true,
      },
    }),
  );
  await page.route('**/api/reports', (route) =>
    route.fulfill({
      json: {
        reports: [
          {
            id: 'prior',
            github_username: reportFixture.username,
            year: 2024,
            payload: { ...reportFixture, year: 2024, commits: 642 },
            visibility: 'private',
            updated_at: '2024-12-31',
          },
        ],
      },
    }),
  );
  if (saved) {
    await page.route(`**/api/reports/${reportFixture.id}`, (route) =>
      route.fulfill({
        json: { report: { id: reportFixture.id, payload: reportFixture, visibility: 'private' } },
      }),
    );
  } else
    await page.addInitScript(
      (report) =>
        sessionStorage.setItem(
          `wrapped:${report.id}`,
          JSON.stringify({ report, receipt: 'test-only' }),
        ),
      { ...reportFixture, avatarUrl },
    );
  await page.goto(`/report/${reportFixture.id}`);
}
test('insights, comparison, month selection and keyboard heatmap work', async ({ page }) => {
  await summary(page);
  await expect(page.getByRole('heading', { name: 'Your patterns, uncovered.' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '+642 (+100%)', exact: true })).toBeVisible();
  await page.getByLabel('View month').selectOption('2025-02');
  const cells = page.locator('.heat-interactive .heatmap button');
  await expect(cells).toHaveCount(28);
  await cells.first().click();
  await expect(page.locator('.heat-detail')).toContainText('2025-02-01');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('.heat-detail')).toContainText('2025-02-08');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: 'test-results/report-tools-' + test.info().project.name + '.png',
    fullPage: true,
  });
});
test('card studio exports with a GitHub avatar and falls back if it is unavailable', async ({
  page,
}) => {
  const avatarUrl = 'https://avatars.githubusercontent.com/u/123?v=4';
  let blockAvatar = false;
  await page.route(avatarUrl, (route) => {
    if (blockAvatar) return route.abort();
    return route.fulfill({
      contentType: 'image/svg+xml',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#ff2277"/></svg>',
    });
  });
  await summary(page, false, avatarUrl);
  await page.getByLabel('Layout', { exact: true }).selectOption('Tiles');
  await page.getByRole('button', { name: 'Paper', exact: true }).click();
  for (const format of ['Square', 'Story']) {
    await page.getByLabel('Export size').selectOption(format);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const download = await pending;
    const png = await readFile((await download.path())!);
    expect(png.readUInt32BE(16)).toBe(1080);
    expect(png.readUInt32BE(20)).toBe(format === 'Square' ? 1080 : 1920);
    if (format === 'Square') {
      await expect(page.locator('.studio-export img')).toHaveAttribute('src', /^data:image\//);
    } else {
      await expect(page.locator('.studio-export .studio-avatar-fallback')).toHaveText('TE');
    }
    blockAvatar = true;
    await download.saveAs(`test-results/studio-${format}-${test.info().project.name}.png`);
  }
});
test('refresh bypasses cache and opens a draft without overwriting archive', async ({ page }) => {
  await summary(page, true);
  await expect(page.getByRole('button', { name: 'Public link', exact: true })).toBeVisible();
  let input: Record<string, unknown> = {};
  const fresh = {
    ...reportFixture,
    id: '00000000-0000-4000-8000-000000000002',
    generatedAt: '2026-01-01T00:00:00Z',
  };
  await page.route('**/api/generate', (route) => {
    input = route.request().postDataJSON();
    return route.fulfill({ json: { report: fresh, receipt: 'fresh-test' } });
  });
  await page.getByRole('button', { name: 'Refresh report' }).click();
  await expect(page).toHaveURL(new RegExp(`/report/${fresh.id}`));
  await expect(page.getByRole('button', { name: 'Save to my archive' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Public link', exact: true })).toHaveCount(0);
  expect(input.regenerate).toBe(true);
  expect(
    await page.evaluate(
      (id) => JSON.parse(sessionStorage.getItem(`wrapped:${id}`)!).receipt,
      fresh.id,
    ),
  ).toBe('fresh-test');
});
test('refresh rate limit feedback keeps the existing report', async ({ page }) => {
  await summary(page);
  await page.route('**/api/generate', (route) =>
    route.fulfill({ status: 429, json: { error: 'Please retry later.' } }),
  );
  await page.getByRole('button', { name: 'Refresh report' }).click();
  await expect(page.getByText('Please retry later.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(reportFixture.id));
});
test('replay offers audio sync and pauses for interactive calendar', async ({ page }) => {
  await summary(page);
  await page.goto(`/wrapped/${reportFixture.id}?chapter=7`);
  await expect(page.getByRole('button', { name: 'Beat sync on' })).toBeVisible();
  await page.getByRole('button', { name: 'Beat sync on' }).click();
  await expect(page.getByRole('button', { name: 'Beat sync off' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await page.getByLabel('View month').selectOption('2025-02');
  await expect(page.getByRole('button', { name: 'Resume auto-next' })).toBeVisible();
  await page.getByRole('button', { name: 'Beat sync off' }).click();
  await page.getByRole('button', { name: 'Sound off', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sound on', exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator('.story-audio-meter i')
        .first()
        .evaluate((el) => el.style.transform),
    )
    .not.toBe('');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.story-audio-meter')).toBeHidden();
});
