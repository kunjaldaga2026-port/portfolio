import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE_URL || 'https://portfolio.example',
  output: 'static',
  trailingSlash: 'never',
  vite: { build: { cssMinify: true } },
});
