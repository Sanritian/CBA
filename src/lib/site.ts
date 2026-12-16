/**
 * 站点级配置：改这里，全站生效。
 * 域名仍在 astro.config.mjs 的 site 里改。
 */
export const SITE = {
  name: 'CBA.LI',
  label: 'CBA.LI',
  /** 浏览器标题后缀、OG site_name */
  title: 'CBA.LI — 设计与工程的笔记',
  description: '关于版式、前端与阅读体验的笔记。一个把内容排上网格的博客。',
  author: '林澈',
  email: 'hi@cba.li',
  github: 'https://github.com/',
  locale: 'zh_CN',
};

/**
 * Giscus 评论（基于 GitHub Discussions，零后端）。
 * 填好 repo、repoId、categoryId 并重新构建即可启用；缺项时显示配置提示。
 * 参数在 https://giscus.app 选完仓库后复制。
 */
export const GISCUS = {
  repo: 'Sanritian/CBA',
  repoId: 'R_kgDOWVbjnA',
  category: 'Announcements',
  categoryId: 'DIC_kwDOWVbjnM4DNmp3',
  mapping: 'pathname',
  strict: '0',
  reactionsEnabled: '1',
  emitMetadata: '0',
  inputPosition: 'top',
  lang: 'zh-CN',
};

/**
 * 应用宣传页配置。
 * BiliURL 的在线解析 / 健康检查地址：
 * - 构建时设置环境变量 PUBLIC_BILIURL_API=https://bili.example.com
 * - 或留空，默认走同源 /biliapi 与 /bilihp（需要在部署层反代到 BiliURL）
 */
function apiBase() {
  const raw = (import.meta.env.PUBLIC_BILIURL_API || '').trim();
  return raw.replace(/\/+$/, '');
}

export const BILIURL = {
  name: 'BiliURL',
  slug: 'biliurl',
  version: '1.0.0',
  repo: 'https://github.com/Sanritian/BiliURL',
  apiBase: apiBase(),
  tagline: '把 B 站视频链接，变成一条直链。',
  description:
    '面向自部署场景的 B 站视频直链解析服务。接收完整视频链接，解析可用直链并通过 302 跳转返回，适合接入自己的站点、播放器或自动化流程。',
};

/**
 * <BiliVideo> 组件默认使用的 BiliURL 解析接口（完整地址，可用 PUBLIC_BILI_VIDEO_API 覆盖）。
 * 没有配置时退回同源 /biliapi，不把私有服务地址打进客户端 bundle。
 */
const videoApiEnv = (import.meta.env.PUBLIC_BILI_VIDEO_API || '').trim();
const biliUrlBase = BILIURL.apiBase ? `${BILIURL.apiBase}/biliapi` : '';
export const BILI_VIDEO_API = videoApiEnv || biliUrlBase || '/biliapi';
