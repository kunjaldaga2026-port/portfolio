import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';

await mkdir('reports/lighthouse', { recursive: true });
const server = spawn(
  process.execPath,
  [
    'node_modules/astro/bin/astro.mjs',
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    '4322',
    '--ignore-lock',
  ],
  { stdio: 'ignore' },
);
let chrome;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try {
      const response = await fetch('http://127.0.0.1:4322');
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      ready = false;
    }
    await setTimeout(100);
  }
  if (!ready) throw new Error('Preview server did not start.');
  chrome = await launch({
    chromePath:
      process.env.CHROME_PATH ||
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    chromeFlags: ['--headless', '--disable-gpu'],
  });
  const scores = [];
  for (const route of ['/', '/fashion', '/commercial']) {
    const result = await lighthouse(`http://127.0.0.1:4322${route}`, {
      port: chrome.port,
      output: ['html', 'json'],
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      formFactor: 'mobile',
      logLevel: 'error',
    });
    const name = route === '/' ? 'entry' : route.slice(1);
    await writeFile(`reports/lighthouse/${name}.html`, result.report[0]);
    await writeFile(`reports/lighthouse/${name}.json`, result.report[1]);
    const row = {
      route,
      ...Object.fromEntries(
        Object.entries(result.lhr.categories).map(([key, category]) => [
          key,
          Math.round(category.score * 100),
        ]),
      ),
    };
    scores.push(row);
    console.log(JSON.stringify(row));
  }
  await writeFile(
    'reports/lighthouse/scores.json',
    JSON.stringify(scores, null, 2) + '\n',
  );
  if (
    scores.some(
      (row) =>
        row.performance < 90 ||
        row.accessibility !== 100 ||
        row['best-practices'] !== 100 ||
        row.seo !== 100,
    )
  )
    process.exitCode = 1;
} finally {
  await chrome?.kill();
  server.kill('SIGTERM');
}
