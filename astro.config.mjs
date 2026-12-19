import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://portfolio.example',
  base: process.env.SITE_BASE || '/',
  output: 'static',
  trailingSlash: process.env.SITE_BASE ? 'always' : 'never',
  vite: { build: { cssMinify: true } },
});
