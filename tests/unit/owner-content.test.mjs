import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const generator = path.resolve('scripts/generate-placeholders.mjs');

test('JSON-LD serialization cannot terminate its script element', async () => {
  const { serializeJson } = await import('../../src/lib/serialize-json.ts');
  const data = { name: '</script><script>alert(1)</script>' };
  const serialized = serializeJson(data);
  assert.equal(serialized.includes('<'), false);
  assert.deepEqual(JSON.parse(serialized), data);
});

test('build-time placeholder generation preserves owner files', async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'portfolio-images-'));
  try {
    await mkdir(path.join(cwd, 'src/content/images'), { recursive: true });
    await mkdir(path.join(cwd, 'public/images'), { recursive: true });
    const seed = JSON.parse(
      await readFile('src/content/images/look-05.json', 'utf8'),
    );
    await writeFile(
      path.join(cwd, 'src/content/images/look-05.json'),
      JSON.stringify(seed),
    );
    await writeFile(
      path.join(cwd, 'public/images/look-05.webp'),
      'owner image',
    );
    await writeFile(
      path.join(cwd, 'public/images/share.jpg'),
      'owner share image',
    );
    execFileSync(process.execPath, [generator], { cwd });
    assert.equal(
      await readFile(path.join(cwd, 'public/images/look-05.webp'), 'utf8'),
      'owner image',
    );
    assert.equal(
      await readFile(path.join(cwd, 'public/images/share.jpg'), 'utf8'),
      'owner share image',
    );
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});
