/**
 * 悬浮音乐播放器配置。
 * - 本地歌单：替换成自己的音频即可；音频放在 public/audio/ 下
 * - Meting API 歌单：构建时配置 PUBLIC_METING_API / PUBLIC_METING_ID 等环境变量，
 *   播放器会在运行时请求歌单 JSON 并替换本地示例歌单；请求失败时回退到本地歌单
 */
export interface Track {
  title: string;
  artist: string;
  src: string;
  cover?: string;
}

export const TRACKS: Track[] = [
  { title: 'Grid Drift', artist: 'CBA', src: '/audio/grid-drift.mp3' },
  { title: 'Quiet Margin', artist: 'CBA', src: '/audio/quiet-margin.mp3' },
];

export const METING = {
  api: (import.meta.env.PUBLIC_METING_API || 'https://music-api.kzmqvq.com/api').trim().replace(/\/+$/, ''),
  server: (import.meta.env.PUBLIC_METING_SERVER || 'netease').trim(),
  type: (import.meta.env.PUBLIC_METING_TYPE || 'playlist').trim(),
  id: (import.meta.env.PUBLIC_METING_ID || '7783760543').trim(),
  auth: (import.meta.env.PUBLIC_METING_AUTH || '').trim(),
};

export const METING_URL = (() => {
  if (!METING.api || !METING.id) return '';
  const params = new URLSearchParams({
    server: METING.server,
    type: METING.type,
    id: METING.id,
  });
  if (METING.auth) params.set('auth', METING.auth);
  return `${METING.api}${METING.api.includes('?') ? '&' : '?'}${params.toString()}`;
})();
