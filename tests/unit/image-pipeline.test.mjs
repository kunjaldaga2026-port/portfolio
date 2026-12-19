import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const pipeline = path.resolve('scripts/image-pipeline.mjs');
async function fixture(images) {
  const cwd = await mkdtemp(path.join(tmpdir(), 'portfolio-pipeline-'));
  await mkdir(path.join(cwd, 'src/content/images'), { recursive: true });
  await mkdir(path.join(cwd, 'public/images'), { recursive: true });
  for (const image of images) {
    const data = {
      id: image.id,
      src: `/images/${image.id}.png`,
      alt: 'Test portrait',
      category: 'fashion',
      shootTitle: '[SHOOT TITLE]',
      photographer: '[PHOTOGRAPHER]',
      year: '[YEAR]',
      featured: true,
      width: image.width,
      height: image.height,
    };
    await writeFile(
      path.join(cwd, `src/content/images/${image.id}.json`),
      JSON.stringify(data),
    );
    const overlays = image.bands
      ? [
          {
            input: await sharp({
              create: {
                width: image.width,
                height: 144,
                channels: 3,
                background: '#ff0000',
              },
            })
              .png()
              .toBuffer(),
            top: 0,
            left: 0,
          },
          {
            input: await sharp({
              create: {
                width: image.width,
                height: 144,
                channels: 3,
                background: '#0000ff',
              },
            })
              .png()
              .toBuffer(),
            top: image.height - 144,
            left: 0,
          },
        ]
      : [];
    await sharp({
      create: {
        width: image.width,
        height: image.height,
        channels: 3,
        background: '#999999',
      },
    })
      .composite(overlays)
      .png()
      .toFile(path.join(cwd, `public/images/${image.id}.png`));
  }
  return cwd;
}

test('portrait validation reports every landscape or undersized source by filename', async () => {
  const cwd = await fixture([
    { id: 'landscape', width: 1600, height: 900 },
    { id: 'small', width: 900, height: 1200 },
  ]);
  try {
    const result = spawnSync(process.execPath, [pipeline], {
      cwd,
      encoding: 'utf8',
    });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /landscape\.png/);
    assert.match(result.stderr, /small\.png/);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('pipeline generates all portrait widths and uncropped 1200x630 social cards without modifying the source', async () => {
  const cwd = await fixture([
    { id: 'portrait', width: 1080, height: 1440, bands: true },
  ]);
  try {
    await mkdir(path.join(cwd, 'assests'));
    await sharp({
      create: { width: 600, height: 800, channels: 3, background: '#999999' },
    })
      .png()
      .toFile(path.join(cwd, 'assests/unused-photo.png'));
    const source = await readFile(path.join(cwd, 'public/images/portrait.png'));
    const result = spawnSync(process.execPath, [pipeline], {
      cwd,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    for (const width of [480, 720, 960, 1440]) {
      const image = await sharp(
        path.join(cwd, `public/images/portrait-${width}.webp`),
      ).metadata();
      assert.equal(image.width, width);
      assert.equal(image.height, (width * 4) / 3);
    }
    for (const name of ['share.jpg', 'share-fashion.jpg']) {
      const image = sharp(path.join(cwd, `public/images/${name}`));
      const metadata = await image.metadata();
      assert.equal(metadata.width, 1200);
      assert.equal(metadata.height, 630);
      const top = await image
        .clone()
        .extract({ left: 600, top: 50, width: 1, height: 1 })
        .raw()
        .toBuffer();
      const bottom = await image
        .clone()
        .extract({ left: 600, top: 579, width: 1, height: 1 })
        .raw()
        .toBuffer();
      assert.ok(top[0] > 180 && top[2] < 80);
      assert.ok(bottom[2] > 180 && bottom[0] < 80);
    }
    assert.ok(
      (await readFile(path.join(cwd, 'public/images/portrait.png'))).equals(
        source,
      ),
    );
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('a smaller owner photo requires an explicit per-image minimum while the default stays 1440', async () => {
  const cwd = await fixture([{ id: 'updated', width: 1122, height: 1402 }]);
  try {
    const run = () =>
      spawnSync(process.execPath, [pipeline], { cwd, encoding: 'utf8' });
    const rejected = run();
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /at least 1440px/);
    const file = path.join(cwd, 'src/content/images/updated.json');
    const content = JSON.parse(await readFile(file, 'utf8'));
    content.minimumLongEdge = 1402;
    await writeFile(file, JSON.stringify(content));
    const accepted = run();
    assert.equal(accepted.status, 0, accepted.stderr);
    const source = await sharp(
      path.join(cwd, 'public/images/updated.png'),
    ).metadata();
    assert.equal(source.width, 1122);
    assert.equal(source.height, 1402);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test('square owner photos require explicit orientation and size exceptions', async () => {
  const cwd = await fixture([{ id: 'square', width: 1254, height: 1254 }]);
  try {
    const file = path.join(cwd, 'src/content/images/square.json');
    const content = JSON.parse(await readFile(file, 'utf8'));
    content.minimumLongEdge = 1254;
    await writeFile(file, JSON.stringify(content));
    const run = () =>
      spawnSync(process.execPath, [pipeline], { cwd, encoding: 'utf8' });
    assert.notEqual(run().status, 0);
    content.allowSquareSource = true;
    await writeFile(file, JSON.stringify(content));
    const accepted = run();
    assert.equal(accepted.status, 0, accepted.stderr);
    const source = await sharp(
      path.join(cwd, 'public/images/square.png'),
    ).metadata();
    assert.equal(source.width, 1254);
    assert.equal(source.height, 1254);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});
