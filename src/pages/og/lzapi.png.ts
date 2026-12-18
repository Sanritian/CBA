import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';
import { LZAPI } from '../../lib/site';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: LZAPI.name,
    description: '蓝奏云文件直链解析服务：支持提取码与 JSON / 302 两种返回。',
    kicker: 'CBA.LI / API',
    meta: `${LZAPI.version} · 自部署 · DOCKER · 302`,
    tint: '#d9a441',
    label: 'API',
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
