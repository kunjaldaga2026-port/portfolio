import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('profile schema rejects missing name and invalid measurement visibility', async () => {
  const { profileSchema } = await import('../../src/lib/content-schemas.ts');
  const profile = JSON.parse(
    await readFile('src/content/profile/main.json', 'utf8'),
  );
  assert.equal(profileSchema.safeParse(profile).success, true);
  assert.equal(
    profileSchema.safeParse({ ...profile, name: '' }).success,
    false,
  );
  assert.equal(
    profileSchema.safeParse({ ...profile, showMeasurements: 'yes' }).success,
    false,
  );
});

test('images reject remote image URLs and invalid categories', async () => {
  const { imageSchema } = await import('../../src/lib/content-schemas.ts');
  const image = JSON.parse(
    await readFile('src/content/images/look-01.json', 'utf8'),
  );
  assert.equal(imageSchema.safeParse(image).success, true);
  assert.equal(
    imageSchema.safeParse({ ...image, src: 'https://example.com/image.jpg' })
      .success,
    false,
  );
  assert.equal(
    imageSchema.safeParse({ ...image, category: 'unknown' }).success,
    false,
  );
});

test('focal points default to face-safe coordinates and reject invalid percentages', async () => {
  const { imageSchema } = await import('../../src/lib/content-schemas.ts');
  const image = JSON.parse(
    await readFile('src/content/images/look-02.json', 'utf8'),
  );
  delete image.focalPoint;
  assert.deepEqual(imageSchema.parse(image).focalPoint, { x: 50, y: 20 });
  for (const focalPoint of [
    { x: -1, y: 20 },
    { x: 50, y: 101 },
    { x: '50', y: 20 },
  ]) {
    assert.equal(
      imageSchema.safeParse({ ...image, focalPoint }).success,
      false,
    );
  }
});

test('shoot media validates local image references and canonical Instagram reels', async () => {
  const { imageSchema } = await import('../../src/lib/content-schemas.ts');
  const image = JSON.parse(
    await readFile('src/content/images/look-03.json', 'utf8'),
  );
  assert.equal(
    imageSchema.safeParse({
      ...image,
      media: [
        {
          type: 'instagram',
          url: 'https://www.instagram.com/reel/DHxaBq4R6z9/',
        },
        { type: 'image', imageId: 'look-03' },
      ],
    }).success,
    true,
  );
  assert.equal(
    imageSchema.safeParse({ ...image, reelPosterId: '' }).success,
    false,
  );
  for (const media of [
    [],
    [{ type: 'instagram', url: 'javascript:alert(1)' }],
    [{ type: 'instagram', url: 'https://example.com/reel/DHxaBq4R6z9/' }],
    [{ type: 'image', imageId: '' }],
    [{ type: 'video', url: 'https://www.instagram.com/reel/DHxaBq4R6z9/' }],
  ]) {
    assert.equal(imageSchema.safeParse({ ...image, media }).success, false);
  }
});
