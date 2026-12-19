import { test, expect } from '@playwright/test';

test('pages expose unique SEO metadata and local share imagery', async ({
  page,
  request,
}) => {
  const titles = new Set<string>();
  for (const route of [
    '/',
    '/fashion',
    '/commercial',
    '/comp-card',
    '/contact',
  ]) {
    await page.goto(route);
    titles.add(await page.title());
    await expect(page.locator('a:not([href])')).toHaveCount(0);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /.+/,
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `https://portfolio.example/images/${route === '/fashion' ? 'share-fashion.jpg' : 'share.jpg'}`,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://portfolio.example${route}`,
    );
    const person = JSON.parse(
      (await page
        .locator('script[type="application/ld+json"]')
        .textContent()) || '{}',
    );
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Kunjal Daga');
    expect(person.affiliation).toBeUndefined();
    expect(person.email).toBeUndefined();
    expect(person.telephone).toBeUndefined();
  }
  expect(titles.size).toBe(5);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain('https://portfolio.example/contact');
  expect(await (await request.get('/robots.txt')).text()).toContain(
    'Sitemap: https://portfolio.example/sitemap.xml',
  );
  expect((await request.get('/images/share.jpg')).status()).toBe(200);
});
