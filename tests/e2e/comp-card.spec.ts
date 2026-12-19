import { test, expect } from '@playwright/test';

test('comp card prints a single A4 page and download opens browser print', async ({
  page,
}) => {
  await page.goto('/comp-card');
  await expect(page.locator('.comp-photos img')).toHaveCount(4);
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.printRequested = 'true';
    };
  });
  await page.getByRole('button', { name: 'Download PDF' }).click();
  await expect(page.locator('body')).toHaveAttribute(
    'data-print-requested',
    'true',
  );
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.site-header')).not.toBeVisible();
  for (const frame of await page.locator('.comp-photos .photo-frame').all()) {
    const box = await frame.boundingBox();
    expect(Math.abs(box!.width / box!.height - 0.75)).toBeLessThan(0.01);
  }
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    path: 'test-results/comp-card.pdf',
  });
  expect(pdf.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(1);
});
