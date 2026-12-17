import type { APIRoute } from 'astro';
import { allPosts, postSlug } from '../lib/posts';
import { SITE } from '../lib/site';
import { localePath, localeFromPath } from '../lib/locale';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async ({ site, url }) => {
  const base = (site ?? new URL('https://cba.li')).origin;
  const locale = localeFromPath(url.pathname);
  const posts = await allPosts(locale);

  const items = posts
    .map((p) => {
      const url = `${base}${localePath(locale, `/posts/${postSlug(p)}`)}`;
      return `    <item>
      <title>${esc(p.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${p.data.date.toUTCString()}</pubDate>
      <description>${esc(p.data.description)}</description>
${p.data.tags.map((t) => `      <category>${esc(t)}</category>`).join('\n')}
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(SITE.label)}</title>
    <link>${base}${localePath(locale, '/')}</link>
    <description>${esc(SITE.description)}</description>
    <language>${locale === 'en' ? 'en' : 'zh-CN'}</language>
    <atom:link href="${base}${localePath(locale, '/rss.xml')}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
