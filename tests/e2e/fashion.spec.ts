import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Fashion opens each shoot as its own gallery with keyboard navigation and focus restoration', async ({
  page,
}) => {
  await page.goto('/fashion');
  const cards = page.locator('[data-lightbox-open]');
  await expect(page.locator('.tile-media-indicator')).toHaveCount(2);
  await expect(cards.nth(2).locator('.tile-media-indicator')).toBeVisible();
  await cards.first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('img')).toHaveAttribute(
    'src',
    '/images/fashion-shoot-01.webp',
  );
  await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 1');
  await expect(
    dialog.getByRole('button', { name: 'Next item' }),
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/lightbox-open/);
  await expect(cards.first()).toBeFocused();
  const third = cards.nth(2);
  await expect(third.locator('img')).toHaveAttribute(
    'src',
    '/images/fashion-shoot-03-a.webp',
  );
  await third.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 4');
  await expect(dialog.locator('img')).toHaveAttribute(
    'src',
    '/images/fashion-reel-poster.webp',
  );
  await expect(
    dialog.getByRole('button', { name: 'Play Instagram reel' }),
  ).toBeVisible();
  await expect(dialog.locator('iframe')).toHaveCount(0);
  for (const [index, file] of [
    'fashion-shoot-03-a.webp',
    'fashion-shoot-03-b.webp',
    'fashion-shoot-03-c.webp',
  ].entries()) {
    await page.keyboard.press('ArrowRight');
    await expect(dialog.locator('img')).toHaveAttribute(
      'src',
      `/images/${file}`,
    );
    await expect(dialog.locator('.lightbox-count')).toHaveText(
      `${index + 2} / 4`,
    );
  }
  await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 4');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.locator('img')).toHaveAttribute(
    'src',
    '/images/fashion-shoot-03-c.webp',
  );
  await dialog.getByRole('button', { name: 'Close lightbox' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Next item' })).toBeFocused();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(
      await dialog.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(third).toBeFocused();
});

test('the reel loads only on play and is removed on navigation and close', async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route('https://www.instagram.com/**', async (route) => {
    requests.push(route.request().url());
    await route.fulfill({
      contentType: 'text/html',
      body: '<html lang="en"><head><title>Reel test</title></head><body><main><h1>Reel</h1><button>Play</button></main></body></html>',
    });
  });
  await page.goto('/fashion');
  const card = page.locator('[data-lightbox-open]').nth(2);
  await card.click();
  const dialog = page.getByRole('dialog');
  expect(requests).toEqual([]);
  await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
  const iframe = dialog.locator('iframe');
  await expect(iframe).toHaveAttribute(
    'src',
    'https://www.instagram.com/reel/DHxaBq4R6z9/embed/',
  );
  await expect.poll(() => requests.length).toBe(1);
  await expect(
    dialog.getByRole('link', { name: 'Watch reel on Instagram' }),
  ).toHaveAttribute('href', 'https://www.instagram.com/reel/DHxaBq4R6z9/');
  await expect(page.locator('main[data-enter]')).toHaveCSS('opacity', '1');
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.filter(
      ({ impact }) => impact === 'serious' || impact === 'critical',
    ),
  ).toEqual([]);
  await dialog.getByRole('button', { name: 'Next item' }).click();
  await expect(iframe).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Previous item' }).click();
  await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
  await expect.poll(() => requests.length).toBe(2);
  await dialog.locator('iframe').focus();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(iframe).toHaveCount(0);
  await expect(card).toBeFocused();
});

test('the four-item shoot fits mobile, tablet and desktop without external preview requests', async ({
  page,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (
      !request.url().startsWith('http://127.0.0.1:4323') &&
      !request.url().startsWith('data:')
    )
      external.push(request.url());
  });
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/fashion');
    await page.locator('[data-lightbox-open]').nth(2).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 4');
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(900);
    await expect(
      dialog.getByRole('button', { name: 'Next item' }),
    ).toBeInViewport();
    await page.screenshot({
      path: `reports/screenshots/fashion-gallery-${width}.png`,
    });
    await page.keyboard.press('Escape');
  }
  expect(external).toEqual([]);
});
