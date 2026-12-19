import { pagePath } from '../lib/site-path';
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const routes = ['/', '/fashion', '/commercial', '/comp-card', '/contact'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((route) => `<url><loc>${new URL(pagePath(route), site).href}</loc></url>`).join('')}</urlset>`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
