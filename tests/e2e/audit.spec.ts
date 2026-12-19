import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const routes = [
  '/',
  '/fashion',
  '/commercial',
  '/comp-card',
  '/contact',
  '/404',
];

test('all routes have correct status, no overflow, local assets and no serious accessibility violations', async ({
  page,
  context,
  request,
}) => {
  await mkdir('reports/screenshots', { recursive: true });
  const accessibility = [];
  const external = new Set<string>();
  const runtime = new Set<string>();
  const errors: string[] = [];
  page.on('request', (req) => {
    if (
      !req.url().startsWith('http://127.0.0.1:4323') &&
      !req.url().startsWith('data:')
    )
      external.add(req.url());
    if (
      ['fetch', 'xhr', 'websocket', 'eventsource'].includes(req.resourceType())
    )
      runtime.add(req.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of routes) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('main')).toBeVisible();
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() =>
        Promise.all(
          document.getAnimations().map((animation) => animation.finished),
        ),
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      for (const image of await page.locator('img:visible').all()) {
        await expect(image).toHaveJSProperty('complete', true);
        expect(
          await image.evaluate(
            (element) => (element as HTMLImageElement).naturalWidth,
          ),
        ).toBeGreaterThan(0);
      }
      await page.screenshot({
        path: `reports/screenshots/${route === '/' ? 'entry' : route.slice(1)}-${width}.png`,
        fullPage: true,
      });
    }
    const audit = await new AxeBuilder({ page }).analyze();
    const violations = audit.violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    );
    accessibility.push({
      route,
      totalViolations: audit.violations.length,
      seriousOrCritical: violations,
    });
    expect(violations, JSON.stringify(violations)).toEqual([]);
  }
  await writeFile(
    'reports/accessibility.json',
    JSON.stringify(accessibility, null, 2) + '\n',
  );
  expect(external.size).toBe(0);
  expect(runtime.size).toBe(0);
  expect(errors).toEqual([]);
  expect(await context.cookies()).toEqual([]);
  expect((await request.get('/missing-page')).status()).toBe(404);
});

test('entry destinations navigate and lightbox has no serious accessibility issues', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Enter Commercial/ }).click();
  await expect(page).toHaveURL('/commercial');
  await page.goto('/');
  await page.getByRole('link', { name: /Enter Fashion/ }).click();
  await expect(page).toHaveURL('/fashion');
  await page.locator('[data-lightbox-open]').first().click();
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    ),
  ).toEqual([]);
});

test('reduced motion and JavaScript-free pages retain usable content', async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: 'reduce',
    javaScriptEnabled: false,
    viewport: { width: 360, height: 800 },
  });
  const page = await context.newPage();
  try {
    for (const route of routes) {
      await page.goto(`http://127.0.0.1:4323${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
    }
  } finally {
    await context.close();
  }
});
