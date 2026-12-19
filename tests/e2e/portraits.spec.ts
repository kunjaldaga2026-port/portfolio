import { test, expect } from '@playwright/test';

const routes = ['/', '/fashion', '/commercial', '/comp-card'];
const widths = [360, 768, 1440];

test('every rendered photo frame has a computed 3:4 aspect ratio', async ({
  page,
}) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      const frames = page.locator('.photo-frame:visible');
      expect(await frames.count()).toBeGreaterThan(0);
      for (const frame of await frames.all()) {
        const data = await frame.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const ratio = getComputedStyle(element)
            .aspectRatio.split('/')
            .map(Number);
          return {
            ratio: ratio[0] / ratio[1],
            rendered: rect.width / rect.height,
          };
        });
        expect(
          Math.abs(data.ratio - 0.75),
          `${route} at ${width}px`,
        ).toBeLessThan(0.01);
        expect(
          Math.abs(data.rendered - 0.75),
          `${route} at ${width}px`,
        ).toBeLessThan(0.01);
      }
    }
  }
});

test('portraits retain their intended crops at all required widths', async ({
  page,
}) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      for (const frame of await page.locator('.photo-frame:visible').all()) {
        const data = await frame.evaluate((element) => {
          const image = element.querySelector('img')!;
          const rect = element.getBoundingClientRect();
          const photo = image.getBoundingClientRect();
          return {
            frameRatio: rect.width / rect.height,
            imageRatio: photo.width / photo.height,
            src: image.getAttribute('src'),
            position: getComputedStyle(image).objectPosition,
            widthDifference: Math.abs(rect.width - photo.width),
            fit: getComputedStyle(image).objectFit,
            srcset: image.getAttribute('srcset'),
            sizes: image.getAttribute('sizes'),
          };
        });
        if (data.src === '/images/commercial-chaitanya-greens.webp') {
          expect(data.imageRatio).toBeCloseTo(707 / 917, 3);
          expect(data.position).toBe('50% 0%');
          expect(data.widthDifference).toBeLessThan(1);
        } else {
          expect(Math.abs(data.frameRatio - data.imageRatio)).toBeLessThan(
            0.01,
          );
        }
        expect(data.fit).toBe('cover');
        expect(data.srcset).toContain('480w');
        expect(data.srcset).toContain('720w');
        expect(data.srcset).toContain('960w');
        expect(data.srcset).toContain('1440w');
        expect(data.sizes).toBeTruthy();
      }
    }
  }
});

test('Fashion shows four portrait tiles in one viewport row with responsive columns and safe offsets', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fashion');
  await page.evaluate(() => document.fonts.ready);
  const tiles = page.locator('.fashion-tile');
  await expect(tiles).toHaveCount(4);
  const boxes = await tiles.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.x, y: rect.y, bottom: rect.bottom };
    }),
  );
  expect(new Set(boxes.map(({ x }) => x)).size).toBe(4);
  expect(Math.abs(boxes[1].y - boxes[0].y - 56)).toBeLessThan(1);
  expect(Math.abs(boxes[2].y - boxes[0].y)).toBeLessThan(1);
  expect(Math.abs(boxes[3].y - boxes[0].y - 56)).toBeLessThan(1);
  expect(Math.max(...boxes.map(({ bottom }) => bottom))).toBeLessThan(900);
  for (const [width, columns] of [
    [768, 3],
    [360, 2],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    const data = await tiles.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.x, y: rect.y };
      }),
    );
    expect(new Set(data.map(({ x }) => x)).size).toBe(columns);
    if (width === 360) expect(data[0].y).toBe(data[1].y);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test('Commercial portrait moves above copy on mobile and all four cards retain portrait frames', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto('/commercial');
  const image = await page.locator('.commercial-portrait').boundingBox();
  const copy = await page.locator('.commercial-intro').boundingBox();
  expect(image!.y + image!.height).toBeLessThanOrEqual(copy!.y);
  const frames = page.locator('[data-gallery-item]:visible .photo-frame');
  await expect(frames).toHaveCount(4);
  for (const frame of await frames.all()) {
    const box = await frame.boundingBox();
    expect(Math.abs(box!.width / box!.height - 0.75)).toBeLessThan(0.01);
  }
});

test('lightbox contains the source without upscaling and places its mobile caption below the photo', async ({
  page,
}) => {
  for (const viewport of [
    { width: 360, height: 800 },
    { width: 2200, height: 2500 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/fashion');
    await page.locator('[data-lightbox-open]').first().click();
    const image = page.locator('.lightbox-image');
    await expect(image).toHaveCSS('object-fit', 'contain');
    await expect(image).toHaveJSProperty('complete', true);
    const dimensions = await image.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        sourceWidth: element.naturalWidth,
        sourceHeight: element.naturalHeight,
      };
    });
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.sourceWidth);
    expect(dimensions.height).toBeLessThanOrEqual(dimensions.sourceHeight);
    const frame = await page.locator('.lightbox-media').boundingBox();
    const caption = await page.locator('.lightbox-caption').boundingBox();
    expect(caption!.y).toBeGreaterThanOrEqual(frame!.y + frame!.height);
    const dialog = await page.getByRole('dialog').boundingBox();
    expect(dialog!.y + dialog!.height).toBeLessThanOrEqual(viewport.height + 1);
    await page.keyboard.press('Escape');
  }
});
