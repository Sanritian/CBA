import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';
import { REIMG } from '../../lib/reimg';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: REIMG.name,
    description: '自托管图像转换与优化：格式转换、压缩、调整尺寸与批量处理。',
    kicker: 'CBA.LI / IMAGE TOOL',
    meta: 'CONVERT · RESIZE · COMPRESS · BATCH',
    tint: '#43cabc',
    label: 'IMAGE',
  });
  return new Response(png, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  });
};
