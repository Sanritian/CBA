import type { APIRoute } from 'astro';
import { allPosts, allTags, CATEGORIES } from '../lib/posts';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;'
  );

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://cba.blog');
  const posts = await allPosts();
  const tags = allTags(posts);

  const entries: Array<{ path: string; lastmod?: string }> = [
    { path: '/' },
    { path: '/posts' },
    { path: '/discover' },
    { path: '/apps/biliurl' },
    ...posts.map((p) => ({ path: `/posts/${p.id}`, lastmod: p.data.date.toISOString() })),
    ...tags.map(([tag]) => ({ path: `/tags/${tag}` })),
    ...CATEGORIES.map((category) => ({ path: `/categories/${category}` })),
  ];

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
