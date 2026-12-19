import { test, expect } from '@playwright/test';

test('entry offers two full-column destinations and stacks commercial first', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.entry-fashion img')).toHaveAttribute(
    'src',
    '/images/fashion-entry.webp',
  );
  await expect(
    page.getByRole('link', { name: /Enter Commercial/ }),
  ).toHaveAttribute('href', '/commercial');
  await expect(
    page.getByRole('link', { name: /Enter Fashion/ }),
  ).toHaveAttribute('href', '/fashion');
  await page.setViewportSize({ width: 360, height: 800 });
  const commercial = await page.locator('.entry-commercial').boundingBox();
  const fashion = await page.locator('.entry-fashion').boundingBox();
  expect(commercial).not.toBeNull();
  expect(fashion!.y).toBeGreaterThan(commercial!.y + commercial!.height - 1);
});
