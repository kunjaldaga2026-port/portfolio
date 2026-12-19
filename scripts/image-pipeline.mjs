import sharp from 'sharp';
import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { imageSchema } from '../src/lib/content-schemas.ts';
import { portraitWidths, portraitVariant } from '../src/lib/image-urls.ts';

const files = (await readdir('src/content/images'))
  .filter((name) => name.endsWith('.json'))
  .sort();
const images = [];
for (const file of files) {
  try {
    images.push(
      imageSchema.parse(
        JSON.parse(await readFile(`src/content/images/${file}`, 'utf8')),
      ),
    );
  } catch (error) {
    console.error(
      `Invalid image content: src/content/images/${file}: ${error.message}`,
    );
    process.exitCode = 1;
  }
}
if (process.exitCode) process.exit(1);
const sources = new Set(
  images.map((image) => image.source || `public${image.src}`),
);
const failures = [];
for (const source of sources) {
  try {
    const metadata = await sharp(source).metadata();
    const rotate = [5, 6, 7, 8].includes(metadata.orientation);
    const width = rotate ? metadata.height : metadata.width;
    const height = rotate ? metadata.width : metadata.height;
    const entries = images.filter(
      (entry) => (entry.source || `public${entry.src}`) === source,
    );
    const minimumLongEdge = Math.max(
      ...entries.map((image) => image.minimumLongEdge),
    );
    const validOrientation =
      height > width ||
      (height === width && entries.every((image) => image.allowSquareSource));
    if (!width || !height || !validOrientation || height < minimumLongEdge)
      failures.push(
        `${source}: ${width}x${height}; requires portrait orientation (or an explicit square-source exception) and a long edge of at least ${minimumLongEdge}px`,
      );
    for (const image of entries) {
      if (image.width !== width || image.height !== height)
        failures.push(
          `${source}: content dimensions ${image.width}x${image.height} do not match ${width}x${height}`,
        );
    }
  } catch (error) {
    failures.push(`${source}: ${error.message}`);
  }
}
if (failures.length) {
  console.error(`Portrait validation failed:\n${failures.join('\n')}`);
  process.exit(1);
}
for (const image of images) {
  const source = image.source || `public${image.src}`;
  if (image.source)
    await sharp(source)
      .autoOrient()
      .webp({ quality: 84 })
      .toFile(`public${image.src}`);
  for (const width of portraitWidths)
    await sharp(source)
      .autoOrient()
      .resize({ width })
      .webp({ quality: 82 })
      .toFile(`public${portraitVariant(image.src, width)}`);
}
const tokens = await readFile(
  new URL('../src/styles/tokens.css', import.meta.url),
  'utf8',
);
const commercial = images.find((image) => image.id === 'look-12') || images[0];
const fashion =
  images.find((image) => image.category === 'fashion' && image.featured) ||
  commercial;
for (const [name, image, theme] of [
  ['share.jpg', commercial, 'commercial'],
  ['share-fashion.jpg', fashion, 'fashion'],
]) {
  const background = tokens.match(
    new RegExp(`--${theme}-bg:\\s*(#[0-9a-fA-F]{6})`),
  )?.[1];
  if (!background) throw new Error(`Missing ${theme} background token`);
  const portrait = await sharp(image.source || `public${image.src}`)
    .autoOrient()
    .resize({
      width: 480,
      height: 550,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .toBuffer({ resolveWithObject: true });
  await sharp({ create: { width: 1200, height: 630, channels: 3, background } })
    .composite([
      {
        input: portrait.data,
        left: Math.round((1200 - portrait.info.width) / 2),
        top: Math.round((630 - portrait.info.height) / 2),
      },
    ])
    .jpeg({ quality: 88 })
    .toFile(path.join('public/images', name));
}
console.log(
  `Portrait pipeline: validated ${sources.size} sources; generated ${images.length * portraitWidths.length} variants and 2 social cards.`,
);
