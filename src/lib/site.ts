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
  email: 'hi@cba.blog',
  github: 'https://github.com/',
  locale: 'zh_CN',
};

/**
 * Giscus 评论（基于 GitHub Discussions，零后端）。
 * 填好这四项并重新构建即可启用；留空则显示配置提示。
 * 参数在 https://giscus.app 选完仓库后复制。
 */
export const GISCUS = {
  repo: '',
  repoId: '',
  category: 'Announcements',
  categoryId: '',
  mapping: 'pathname',
  strict: '0',
  reactionsEnabled: '1',
  emitMetadata: '0',
  inputPosition: 'top',
  lang: 'zh-CN',
};
