import sharp from 'sharp';
import { existsSync } from 'node:fs';
import { imageSchema } from '../src/lib/content-schemas.ts';
import { mkdir, readFile, readdir } from 'node:fs/promises';

await mkdir('public/images', { recursive: true });
const names = await readdir('src/content/images');
for (const name of names) {
  const image = imageSchema.parse(
    JSON.parse(await readFile(`src/content/images/${name}`, 'utf8')),
  );
  if (
    !/^look-\d{2}$/.test(image.id) ||
    image.src !== `/images/${image.id}.webp` ||
    existsSync(`public${image.src}`)
  )
    continue;
  const shade = 160 + (Number(image.id.split('-').at(-1)) % 5) * 12;
  await sharp({
    create: {
      width: 1440,
      height: 1920,
      channels: 3,
      background: { r: shade, g: shade, b: shade },
    },
  })
    .webp({ quality: 75 })
    .toFile(`public${image.src}`);
}
