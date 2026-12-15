import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';
import { BILIURL } from '../../lib/site';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: BILIURL.name,
    description: 'B 站视频直链解析服务：一个 GET 请求，返回 302 直链。',
    kicker: 'CBA.LI / API',
    meta: `${BILIURL.version} · 自部署 · DOCKER · 302`,
    tint: '#43cabc',
    label: 'API',
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
