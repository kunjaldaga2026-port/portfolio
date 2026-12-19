import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('all four Commercial cards remain visible without image categories', async ({
  page,
}) => {
  await page.goto('/commercial#beauty');
  await expect(page.locator('[data-gallery-item]:visible')).toHaveCount(4);
  await expect(page.locator('[data-filter], [data-category]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText(
    /Lifestyle|Beauty|Corporate/,
  );
  await page.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page).toHaveURL(/#work-heading$/);
});

test('Commercial reel opens accessibly at each viewport and loads only on Play', async ({
  page,
}) => {
  let reelRequests = 0;
  await page.route('https://www.instagram.com/**', async (route) => {
    reelRequests++;
    await route.fulfill({
      contentType: 'text/html',
      body: '<html lang="en"><head><title>Reel test</title></head><body><main><h1>Commercial reel</h1></main></body></html>',
    });
  });
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/commercial');
    await page.evaluate(() =>
      Promise.all(
        document.getAnimations().map((animation) => animation.finished),
      ),
    );
    const before = reelRequests;
    const card = page
      .locator('[data-gallery-item]')
      .first()
      .getByRole('button');
    await expect(card).toHaveAccessibleName(/3 items/);
    await card.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 3');
    await expect(
      dialog.getByRole('button', { name: 'Play Instagram reel' }),
    ).toBeVisible();
    await expect(dialog.locator('iframe')).toHaveCount(0);
    expect(reelRequests).toBe(before);
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(900);
    await page.screenshot({
      path: `reports/screenshots/commercial-reel-${width}.png`,
    });
    await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://www.instagram.com/reel/Dgu35qKuoEl/embed/',
    );
    await expect.poll(() => reelRequests).toBe(before + 1);
    await expect(
      dialog.getByRole('link', { name: 'Watch reel on Instagram' }),
    ).toHaveAttribute('href', 'https://www.instagram.com/reel/Dgu35qKuoEl/');
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.filter(
        ({ impact }) => impact === 'serious' || impact === 'critical',
      ),
    ).toEqual([]);
    for (const [position, id] of [
      [2, 'Dg9avHBoBS7'],
      [3, 'DffJdxroixo'],
    ] as const) {
      await dialog.getByRole('button', { name: 'Next item' }).click();
      await expect(dialog.locator('.lightbox-count')).toHaveText(
        `${position} / 3`,
      );
      await expect(dialog.locator('iframe')).toHaveCount(0);
      expect(reelRequests).toBe(before + position - 1);
      await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
      await expect(dialog.locator('iframe')).toHaveAttribute(
        'src',
        `https://www.instagram.com/reel/${id}/embed/`,
      );
      await expect.poll(() => reelRequests).toBe(before + position);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(dialog.locator('iframe')).toHaveCount(0);
    await expect(card).toBeFocused();
    await expect(page.locator('body')).not.toHaveClass(/lightbox-open/);
    const second = page
      .locator('[data-gallery-item]')
      .nth(1)
      .getByRole('button');
    await expect(second.locator('.tile-media-indicator')).toBeVisible();
    await expect(second).toHaveAccessibleName(/2 items/);
    await second.click();
    await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 2');
    expect(reelRequests).toBe(before + 3);
    await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://www.instagram.com/reel/DVyG8GDjOk7/embed/',
    );
    await expect.poll(() => reelRequests).toBe(before + 4);
    await dialog.getByRole('button', { name: 'Next item' }).click();
    await expect(dialog.locator('iframe')).toHaveCount(0);
    await expect(dialog.locator('.lightbox-count')).toHaveText('2 / 2');
    await expect(
      dialog.getByRole('link', { name: 'Watch reel on Instagram' }),
    ).toHaveAttribute('href', 'https://www.instagram.com/reel/DWf8h80DFYM/');
    await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://www.instagram.com/reel/DWf8h80DFYM/embed/',
    );
    await expect.poll(() => reelRequests).toBe(before + 5);
    await dialog.getByRole('button', { name: 'Next item' }).click();
    await expect(dialog.locator('iframe')).toHaveCount(0);
    await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 2');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/lightbox-open/);
    await expect(second).toBeFocused();

    const fourth = page
      .locator('[data-gallery-item]')
      .nth(3)
      .getByRole('button');
    await fourth.click();
    await expect(dialog.locator('.lightbox-count')).toHaveText('1 / 1');
    await expect(dialog.locator('iframe')).toHaveCount(0);
    await expect(
      dialog.getByRole('button', { name: 'Next item' }),
    ).toBeDisabled();
    expect(reelRequests).toBe(before + 5);
    await dialog.getByRole('button', { name: 'Play Instagram reel' }).click();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://www.instagram.com/reel/Dcr9tdhI7hR/embed/',
    );
    await expect.poll(() => reelRequests).toBe(before + 6);
    await page.keyboard.press('Escape');
    await expect(fourth).toBeFocused();
  }
});
