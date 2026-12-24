import type { APIRoute } from 'astro';
import { allPosts, allTags, CATEGORIES, postSlug } from '../lib/posts';
import { localePath, LOCALES } from '../lib/locale';
import { APPS } from '../lib/projects';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'
  );

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://cba.li');
  const entries: Array<{ path: string; lastmod?: string }> = [];

  for (const locale of LOCALES) {
    const posts = await allPosts(locale);
    const tags = allTags(posts);
    entries.push(
      { path: localePath(locale, '/') },
      { path: localePath(locale, '/posts') },
      { path: localePath(locale, '/status') },
      { path: localePath(locale, '/search') },
      ...posts.map((p) => ({
        path: localePath(locale, `/posts/${postSlug(p)}`),
        lastmod: p.data.date.toISOString(),
      })),
      ...tags.map(([tag]) => ({ path: localePath(locale, `/tags/${encodeURIComponent(tag)}`) })),
      ...CATEGORIES.map((category) => ({
        path: localePath(locale, `/categories/${encodeURIComponent(category)}`),
      }))
    );
  }
  for (const app of APPS) entries.push({ path: app.href });

  const urls = entries
    .map(({ path, lastmod }) => {
      const loc = new URL(path, base).href;
      return `  <url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
