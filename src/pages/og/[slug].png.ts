import type { APIRoute, GetStaticPaths } from 'astro';
import { allPosts, fmtDate, readingTime, tint, postSlug } from '../../lib/posts';
import { renderOg } from '../../lib/og';

export const getStaticPaths = (async () => {
  const [zhPosts, enPosts] = await Promise.all([allPosts('zh'), allPosts('en')]);
  const posts = new Map<string, (typeof zhPosts)[number]>();
  for (const post of [...zhPosts, ...enPosts]) {
    const slug = postSlug(post);
    if (!posts.has(slug)) posts.set(slug, post);
  }
  return [...posts.entries()].map(([slug, post]) => ({ params: { slug }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { post } = props as { post: Awaited<ReturnType<typeof allPosts>>[number] };
  const png = await renderOg({
    title: post.data.title,
    description: post.data.description,
    tint: tint(post.data.category),
    meta: `${fmtDate(post.data.date)} · ${post.data.category} · ${readingTime(post.body)} MIN`,
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
