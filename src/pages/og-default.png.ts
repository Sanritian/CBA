import type { APIRoute } from 'astro';
import { renderOg } from '../lib/og';
import { SITE } from '../lib/site';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: '把想法排上网格',
    description: SITE.description,
    meta: 'DESIGN · ENGINEERING · NOTES',
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
