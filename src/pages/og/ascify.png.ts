import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';
import { ASCIFY } from '../../lib/ascify';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: ASCIFY.name,
    description: '把照片与动图转换成字符画。在线预览，导出 TXT、PNG、SVG、GIF 或 WebP。',
    kicker: 'CBA.LI / CREATIVE TOOL',
    meta: 'IMAGE → TEXT · TXT · PNG · SVG · GIF · WEBP',
    tint: '#43cabc',
    label: 'ASCII',
  });
  return new Response(png, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
};
