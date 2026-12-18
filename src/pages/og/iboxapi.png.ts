import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';
import { IBOXAPI } from '../../lib/site';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    title: IBOXAPI.name,
    description: '影视源、直播源与软件下载的统一订阅入口。',
    kicker: 'CBA.LI / API',
    meta: `${IBOXAPI.version} · 自部署 · TVBOX · DOCKER`,
    tint: '#5da9ff',
    label: 'API',
  });
  return new Response(png, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
