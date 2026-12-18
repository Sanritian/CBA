/**
 * 站点级配置：改这里，全站生效。
 * 域名仍在 astro.config.mjs 的 site 里改。
 */
export const SITE = {
  name: 'CBA.LI',
  label: 'CBA.LI',
  /** 浏览器标题后缀、OG site_name */
  title: 'CBA.LI — Code·Build·Archive',
  description: 'Code·Build·Archive',
  author: '林澈',
  email: 'hi@cba.li',
  github: 'https://github.com/Sanritian',
  locale: 'zh_CN',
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

/** 健康检查走同源/Worker 代理，避免被 bili.cba.li 的 CORS 策略拦截 */
function hpApi() {
  const raw = (import.meta.env.PUBLIC_BILIURL_HP_API || '').trim();
  return raw || 'https://cba-ai-proxy.sanritian-e06.workers.dev/bili/hp';
}

export const IBOXAPI = {
  name: 'iBoxAPI',
  slug: 'iboxapi',
  version: '2',
  repo: 'https://github.com/Sanritian/iboxapi',
  endpoint: 'http://iboxapi.cc.cd:8000',
  webUrl: 'https://iboxapi.cc.cd',
  adminUrl: 'https://iboxapi.cc.cd/admin',
  healthUrl: 'https://iboxapi.cc.cd/healthz',
  versionApi: 'https://cba-ai-proxy.sanritian-e06.workers.dev/ibox/version',
  tagline: '影视源、直播源与软件下载的统一订阅入口。',
  description:
    '面向个人自托管的影视源管理系统。使用同一套应用管理影视源、直播源和软件下载，并发布 TVBox 订阅配置，支持草稿、发布快照与版本回滚。',
};

function lzApiBase() {
  const raw = (import.meta.env.PUBLIC_LZAPI_BASE || 'https://lz.cba.li').trim();
  return raw.replace(/\/+$/, '');
}

export const LZAPI = {
  name: 'LZAPI',
  slug: 'lzapi',
  version: '1.0.0',
  repo: 'https://github.com/Sanritian/LZAPI',
  apiBase: lzApiBase(),
  tagline: '把蓝奏云分享链接，变成一条直链。',
  description:
    '蓝奏云单文件分享直链解析服务。支持无提取码与带提取码分享，可返回 JSON 直链或直接 302 跳转下载，适合接入站点、下载器或自动化流程。',
};

export const BILIURL = {
  name: 'BiliURL',
  slug: 'biliurl',
  version: '1.0.0',
  repo: 'https://github.com/Sanritian/BiliURL',
  apiBase: apiBase(),
  hpApi: hpApi(),
  tagline: '把 B 站视频链接，变成一条直链。',
  description:
    '面向自部署场景的 B 站视频直链解析服务。接收完整视频链接，解析可用直链并通过 302 跳转返回，适合接入自己的站点、播放器或自动化流程。',
};

/**
 * Artalk 评论（自建服务，环境变量可覆盖）。
 * 服务地址与站点名默认按 cba.li 的部署填写；本地联调可用 .env 覆盖。
 */
const artalkServerEnv = (import.meta.env.PUBLIC_ARTALK_SERVER || 'https://pl.cba.li').trim();
const artalkSiteEnv = (import.meta.env.PUBLIC_ARTALK_SITE || 'CBA.LI').trim();
export const ARTALK = {
  server: artalkServerEnv.replace(/\/+$/, ''),
  site: artalkSiteEnv,
};

/**
 * <BiliVideo> 组件默认使用的 BiliURL 解析接口（完整地址，可用 PUBLIC_BILI_VIDEO_API 覆盖）。
 * 没有配置时退回同源 /biliapi，不把私有服务地址打进客户端 bundle。
 */
const videoApiEnv = (import.meta.env.PUBLIC_BILI_VIDEO_API || '').trim();
const biliUrlBase = BILIURL.apiBase ? `${BILIURL.apiBase}/biliapi` : '';
export const BILI_VIDEO_API = videoApiEnv || biliUrlBase || '/biliapi';
