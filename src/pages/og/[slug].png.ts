import type { APIRoute, GetStaticPaths } from 'astro';
import { allPosts, fmtDate, readingTime, tint } from '../../lib/posts';
import { renderOg } from '../../lib/og';

export const getStaticPaths = (async () => {
  const posts = await allPosts();
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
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
