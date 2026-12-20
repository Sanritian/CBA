const ascifyApi = (import.meta.env.PUBLIC_ASCIFY_API || 'https://cba-ai-proxy.sanritian-e06.workers.dev/ascify/render').trim();

export const ASCIFY = {
  name: 'Ascify',
  slug: 'ascify',
  api: ascifyApi,
  service: 'https://ascify.cba.li/',
  repo: 'https://github.com/Sanritian/Ascify',
  description: '把照片与动图转换成字符画。可在线预览，并导出 TXT、PNG、SVG、GIF 或 WebP。',
};
