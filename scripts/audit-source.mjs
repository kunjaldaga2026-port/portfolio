import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';

const excluded = new Set([
  'node_modules',
  'dist',
  '.astro',
  '.legacy',
  'venv',
  '.taste-skill',
  'reports',
  'test-results',
  'playwright-report',
  '.git',
]);
const findings = [];
let checked = 0;
async function walk(directory) {
  for (const item of await readdir(directory, { withFileTypes: true })) {
    if (excluded.has(item.name)) continue;
    const file = path.join(directory, item.name);
    if (item.isDirectory()) {
      await walk(file);
      continue;
    }
    if (
      !/\.(astro|[cm]?js|[cm]?ts|css|html|svg|json)$/.test(file) ||
      item.name === 'package-lock.json'
    )
      continue;
    checked++;
    const content = await readFile(file, 'utf8');
    if (/\.(astro|html|svg)$/.test(file) && /<!--/.test(content))
      findings.push(file);
    if (/\.(css|astro)$/.test(file) && /\/\*/.test(content))
      findings.push(file);
    const blocks = file.endsWith('.astro')
      ? [
          ...(content.match(/^---\n([\s\S]*?)\n---/)?.slice(1) || []),
          ...[...content.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(
            (match) => match[1],
          ),
        ]
      : /\.([cm]?js|[cm]?ts|json)$/.test(file)
        ? [content]
        : [];
    for (const block of blocks) {
      const source = ts.createSourceFile(
        file,
        block,
        ts.ScriptTarget.Latest,
        true,
      );
      const inspect = (node) => {
        const comments = [
          ...(ts.getLeadingCommentRanges(block, node.pos) || []),
          ...(ts.getTrailingCommentRanges(block, node.end) || []),
        ];
        if (comments.length) findings.push(file);
        ts.forEachChild(node, inspect);
      };
      inspect(source);
    }
  }
}
await walk('.');
console.log(
  `Source comment audit: ${checked} files, ${findings.length} comments.`,
);
if (findings.length) {
  console.error([...new Set(findings)].join('\n'));
  process.exitCode = 1;
}
