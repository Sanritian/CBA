# CBA.LI

把 [Lattice](https://lattice.formgong.com/) 的网格视觉语言改造成一个中文技术 / 设计博客：
Astro + Markdown 内容集合，零客户端框架，构建产物是纯静态页面。

- 首页保留原模板的 75px 网格、1px 描边、钉屏滚动、粒子球和开场动画
- 文章页 / 归档页回到正常文档流，只保留网格与描边，优先保证长文阅读
- 断点 860px：宽屏钉屏，窄屏自动切成流式单列
- 暗色 / 浅色双主题，跟随系统或手动切换，首帧不闪
- 悬浮音乐播放器：右侧间隔里多了一个迷你音乐按钮，点击向左展开 4×3 格的播放面板（原生 `<audio>`，无第三方播放器依赖）；支持播放/暂停、上一首/下一首、播放列表展开与点击切歌、拖动进度、中英双语标签、跨页面继续播放；歌单在 `src/lib/music.ts`，示例音频在 `public/audio/`，替换文件即可换成自己的音乐；也支持 Meting API 歌单：构建时配置 `PUBLIC_METING_API`、`PUBLIC_METING_SERVER`、`PUBLIC_METING_TYPE`、`PUBLIC_METING_ID`（可选 `PUBLIC_METING_AUTH`），默认已预设 `https://music-api.kzmqvq.com/api` 的网易云歌单 `7783760543`（可用环境变量覆盖），歌单 JSON 会缓存在 `localStorage`（2 小时），页面加载完成后空闲时后台预取、悬停 / 聚焦 / 点击音乐按钮时再提前预热，并给接口源加 `preconnect`，后续打开面板直接读缓存、过期则后台静默刷新（stale-while-revalidate）；首次无缓存时显示本地示例并异步替换（字段映射 `title / author / url / pic`，8 秒超时，请求失败或用户已开始播放时回退/保留本地歌单，点击播放后会中止未完成的歌单请求）；播放列表也只在首次展开列表时渲染行节点；音乐交互脚本独立在 `src/scripts/music.js`，按需异步加载，不阻塞首屏；Meting API 需允许跨域或走同源反代（模板见 `.env.example`）
- 应用宣传页：`/apps/biliurl` 展示 BiliURL（B 站视频直链解析服务），支持在线解析跳转、服务状态检测、能力卡片、接口说明与部署命令（`src/pages/apps/biliurl.astro` / `src/styles/app.css`）
- 顶栏 Logo 旁的指南针按钮进入「发现」页（`/discover`），PC 端左侧 4 格粘性目录 + 空 2 格 + 右侧分类、我的项目、最近文章、标签、站点入口和偏好设置（明暗主题开关）；发现页的指南针按钮变为关闭按钮（回到上一页，直接打开时回落首页），不再显示返回首页按钮；窄屏目录收进右侧间隔的悬浮图标，点击后从图标向左展开 4 列目录面板（与文章目录共用 `.toc` 交互与样式）（`src/styles/discover.css`）
- 搜索、RSS、sitemap、每篇文章的 OG 分享图都在构建时生成，没有服务端
- 后台：`/admin/` 集成 Sveltia CMS（GitHub 后端 + 本地工作流，中文界面自动跟随浏览器），支持在手机 / 桌面浏览器里编辑文章 frontmatter、正文与上传图片；配置在 `public/admin/config.yml`，与 `src/content.config.ts` 的文章字段保持一致
- 全站页面切换使用 Astro 官方 `<ClientRouter />`（View Transitions）：顶栏 / 发现入口 / 搜索浮层 / 粒子画布 / 灯箱通过 `transition:persist` 常驻，`site.js` 监听 `astro:before-swap` / `astro:after-swap` / `astro:page-load` 同步主题、顶栏返回状态并重新初始化 `#page` 内容

## 开发

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # astro build + pagefind，输出到 dist/
npm run preview  # 本地预览构建产物
```

> 搜索索引由 `pagefind` 在 `astro build` 之后生成，写入 `dist/pagefind/`。
> 开发模式下搜索页会提示“索引还没有生成”，要看真实搜索请用 `npm run build && npm run preview`。

## 写文章

在 `src/content/posts/` 新建 `.md` 文件，文件名就是 URL（`my-post.md` → `/posts/my-post`）。

```md
---
title: 标题
description: 一句话摘要，用于列表、搜索和 RSS
date: 2026-11-28
category: 笔记        # 笔记 | 资源 | 作品
tags: [网格, 排版]
featured: true        # 进入首页精选轮播（可选）
draft: false          # true 则不出现在任何列表（可选）
lead: 首页摘录与轮播摘要用的短引言（可选）
---

正文……

![图片说明](/images/example.svg "图注：会显示在图下方，也可以点开看大图")
```

约定：

- `category` 决定预览卡和分类筛选的色调，固定为「笔记 / 资源 / 作品」三类，色值在 `src/lib/posts.ts` 的 `CAT` 里改
- 阅读时长按中文 380 字 / 分钟估算，代码块不计入
- 正文的 `##` / `###` 会自动生成右侧目录锚点
- 归档页按年份分组、用分类筛选（`/categories/笔记|资源|作品`）；标签页按 `tags` 聚合
- 正文里的图片会自动加 `loading="lazy"`；单独成段的图片会变成 `<figure>`，
  图片 `title` 作为图注，点击打开灯箱，`Esc` 关闭
- 代码块带半格标题栏（语言标签 + 复制图标）、行号槽和 1px 分隔线，语法配色跟随明暗主题的语义 token（Shiki `css-variables`）；超过 12 行的长代码默认折叠为 4 格高并带渐隐与「展开全部 N 行 / 收起代码」底栏（示例见 `astro-content-layer` 的 16 行 TS 配置）；代码不进入搜索索引，避免摘要被语法高亮片段污染

## 后台（Sveltia CMS）

站点自带一个静态内容后台：`public/admin/index.html` + `public/admin/config.yml`，使用 [Sveltia CMS](https://sveltiacms.com/)。它直接读写仓库里的 Markdown / MDX 文件，不依赖数据库。

访问地址：`/admin/`、`/admin` 或 `/admin/index.html`（开发环境下这三条也都能打开，`astro.config.mjs` 里加了一个只在 dev 生效的重写）。

后台字体（Source Sans 3 / Noto Mono / Material Symbols 图标）放在 `public/admin/fonts/`，由 `index.html` 覆盖 Sveltia 默认的字体变量。Sveltia 原生从 `cdn.jsdelivr.net` 拉字体，国内网络常被重置，图标会退化成 `add`、`edit`、`bookmark_manager` 这样的文字，整个界面看起来错乱；改为本地字体后不再依赖该 CDN。

官方 `zh-CN` 语言包比英文少 281 个键，最新加的「CMS 配置」编辑器、资源元数据、资源对话框等界面会退回英文。`public/admin/locale-zh-CN-extra.json` 补齐了其中 134 个常用键，`index.html` 在 CMS 启动前包一层 `fetch`，把补丁合并进官方语言包，并在 `localStorage` 缓存里写入 `_cbaLocalePatch` 标记。升级 Sveltia 版本时，把 `index.html` 里的 `PATCH` 常量和补丁文件里的 `_cbaLocalePatch` 一起改成新版本号，旧缓存就会失效并重新合并；剩下的 `additions.*` 只有启用 Sveltia CMS Additions 才会出现，保持英文。

### 本地使用

只要本地有 Git 仓库和 Chromium 浏览器（Chrome / Edge / Brave），不需要任何登录配置：

```bash
npm run dev
# 打开 http://localhost:4321/admin/index.html
```

点击「使用本地仓库」，选择项目根目录，即可直接新建 / 编辑 `src/content/posts/` 里的文章和 `public/images/` 里的图片，保存后本地文件立即更新；用 `git diff` 检查后按平常流程提交即可。也可以在 CMS 设置 → Developer 里开启自动提交。

### 线上使用

1. 把仓库推到 GitHub，并在部署平台配置好构建命令 `npm run build`（包含 Pagefind 索引）与发布目录 `dist/`，之后 CMS 提交后会自动触发部署
2. 打开 `public/admin/config.yml`，确认 `backend.repo` 是你的仓库 `owner/repo`（目前预填 `Sanritian/CBA`）
3. 登录方式二选一：
   - **快速开始**：在登录页点「使用访问令牌登录」，粘贴一个 GitHub Personal Access Token（细粒度令牌给 Contents 读写权限即可；以后要用 Editorial Workflow 再加 Pull requests 权限）。令牌只保存在当前浏览器里
   - **长期使用 OAuth**：按 [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) 文档部署到 Cloudflare Workers，把地址填到 `config.yml` 里取消注释的 `base_url`，即可显示「使用 GitHub 登录」按钮

### 配置编辑器（`#/config`）

开启「设置 → 开发者 → 开发者模式」后，侧边栏会多出一个「CMS 配置」页面，可以直接在浏览器里改 `config.yml`。

注意：

- 这一页显示的 `publish_mode`、`media_folder`、`simple`、`frontmatter` 等是 **配置文件里的键名和取值本身**，不是界面文案。它们是 Sveltia 的 schema 字段名，翻译后会写坏 `config.yml`，所以 DOM 和保存出去的内容必须保持英文
- 中文由外挂脚本 `public/admin/config-zh.js` 叠在显示层：给键名和取值元素加 `data-cba-zh` 属性，再用 CSS `::before` / `::after` 画出中文。脚本覆盖 schema 里全部 299 个键和 100 多个下拉取值，只加属性和伪元素，不改 `textContent`、`input.value` 或 Sveltia 的表单状态，保存逻辑完全不受影响
- 脚本只在 `#/config` 且界面语言为中文时生效；想彻底移除这个外挂，删掉 `index.html` 里的 `<script src="/admin/config-zh.js" defer></script>` 即可，其余代码不依赖它。注意它只是显示层补丁，Sveltia 升级后如果新增了配置键，需要在 `KEY_ZH` / `VALUE_ZH` 里补上对应译文
- 未点击「编辑」时，页面显示的是原始 YAML 源码，键名和取值自然保持英文；点击「编辑」进入表单后，键名和下拉取值才会出现中文标注
- 界面按钮（放弃 / 保存 / 正在编辑 / 全局设置 / 集合 / 后端 / 默认值）和下拉框选项已随中文语言包翻译；Sveltia 的配置 schema 虽然有 1384 条 `description`，但配置编辑器不会渲染它们，翻译 schema 在界面上没有效果，因此没有做这件事
- 在这个页面保存会**丢掉 `config.yml` 里的注释**，日常改配置建议直接编辑 `public/admin/config.yml`

### 内容结构

- **文章**：管理 `.md` 文件，正文支持富文本 / 源码模式切换
- **MDX 文章**：管理 `.mdx` 文件，正文强制为源码模式，保留 `<BiliVideo>` 等组件与 `import`
- 两个集合的字段与 `src/content.config.ts` 对齐：标题、摘要、日期、分类（笔记 / 资源 / 作品）、标签、首页精选、草稿、首页短引言、正文
- 图片上传到 `public/images/`，正文引用路径为 `/images/文件名`
- 修改文章 slug 不会写入 Astro 未定义的 `aliases` 字段（`aliases_field: false`）
- 后台界面默认锁定简体中文：`index.html` 在 CMS 启动前给 `localStorage` 的 `sveltia-cms.prefs` 补一个 `locale: zh-CN`（只在用户没设置过时写入）。Sveltia 原生按 `navigator.languages` 选语言，浏览器第一语言是英文时整个界面就是英文。想用英文可点右上角头像 → User Settings → Language 切换，你的选择会被记住，不会被覆盖
- `config.yml` 里的键名（`backend`、`collections`、`fields`、`widget`）必须保持英文，配置只提供集合名、字段名和提示文字；界面按钮（保存、新建、删除）来自语言包，和配置无关

### 注意

- 后台页面已加 `noindex`，不会进入 sitemap、RSS 和 Pagefind 索引
- 登录令牌 / OAuth 凭据不要写进仓库；`config.yml` 里只放仓库名和 OAuth 代理地址
- Sveltia CMS 的脚本、中文语言包、代码高亮等按需 chunk 仍从 `unpkg.com` 加载（字体已本地化），需要能访问 `unpkg.com`；网络不通时后台会一直空白，可把 `@sveltia/cms` 装成本地依赖再改成同源路径
- 如果图标显示成 `add` / `edit` 之类的文字，说明图标字体没加载成功：检查 `/admin/fonts/material-symbols-outlined.woff2` 是否可访问（部署时 `public/admin/` 会原样复制到 `/admin/`）

## 搜索

搜索默认是**浮动面板**（`#search-float`，在 `Header.astro` 里）：顶栏的放大镜（桌面和移动端都有）以及 `/` 快捷键都会在当前位置打开，不跳转页面。独立页面 `/search` 仍然保留，用于直接链接、无 JS 回退和 `?q=` 查询。

- 浮动面板在页面里居中；宽度是 `--sf-cols` 个整格、高度是 `n` 个整格 + 1px 边框，`n` 与视口行数同奇偶，所以上下左右四条边都压在页面背景网格线上，同时尽量居中（`fitFloat()` 按结果数量实时计算）
- 面板内部按整格排：头部 1 格、搜索框 1 格（输入区 + 清空 + 提交各占整列）、结果行每条 1 格高（摘要单行截断）、底部提示 1 格；结果行分隔线仍按 `--u` 对齐，结果多时只滚动中间区域
- 顶栏放大镜在无 JS 时就是普通链接，会回退到 `/search`；独立搜索页同样按整格排版（按钮 1 列、计数行 1 格）
- 索引范围：带 `data-pagefind-body` 的正文（文章页的 `.prose`）
- 标题、分类、日期、标签通过 `data-pagefind-meta` 提供给 Pagefind，标题命中权重更高
- 搜索结果 UI 是手写的，没有用 Pagefind 默认样式；`src/scripts/search.js` 会为每个 `[data-search-root]`（页面与浮动面板）各初始化一份
- 构建命令已经是 `astro build && pagefind --site dist --force-language zh`，不要只跑 `astro build`
- 开发依赖：`pagefind`；静态托管时把 `dist/` 整个上传，`dist/pagefind/` 不能漏

## SEO / 分享图

- `sitemap.xml`：`src/pages/sitemap.xml.ts` 构建时列首页、归档、文章、分类页和标签页
- `robots.txt`：`public/robots.txt`，记得把 sitemap 域名换成自己的
- OG 图：`src/pages/og/[...slug].png.ts` 用 `sharp` + SVG 在构建时生成 1200×630 PNG
  （`/og/[slug].png`），首页用 `/og-default.png`
- `src/lib/og.ts` 控制标题字号、换行和配色；本机需要有中文字体（Noto Sans CJK /
  PingFang / 思源），否则中文可能渲染成方框
- 文章页会输出 `og:*`、`twitter:*`、`article:*` 和 `BlogPosting` JSON-LD；
  首页 / 列表页输出 `WebSite` JSON-LD

## 评论

评论用 [Giscus](https://giscus.app)（GitHub Discussions，零后端）。配置集中在
`src/lib/site.ts`：

```ts
export const GISCUS = {
  repo: '你的名字/仓库',
  repoId: '...',
  category: 'Announcements',
  categoryId: '...',
  ...
};
```

四项都填好并重新构建即可启用。留空时文章页显示“尚未配置”的说明块，不会加载
第三方 iframe。主题切换会通过 `postMessage` 同步 Giscus 的明暗主题。

## 阅读体验

- 文章内容区从最左一列开始，最宽 12 格，右侧是最右四格的目录（上方粒子球在四格内水平居中；窄桌面 / 移动端目录收进右侧间隔中的迷你「目录」按钮，点击后从图标向左展开 4 列目录面板，内容铺满整行），TOC 锚点高亮
- 正文阅读字号桌面 18.5px、移动端 17.5px；目录 14.5px（PC 与移动端统一），已去掉字号 / 行距切换功能
- 全站中文排版：`text-autospace: normal` 自动补中西文间距、`text-spacing-trim: space-first` 挤压标点、`line-break: strict` 严格避头尾、`overflow-wrap: break-word`；标题 `text-wrap: balance`，正文段落 `text-wrap: pretty`；日期 / 编号等等宽数字使用 `tabular-nums`；代码块内关闭自动间距以保持对齐；正文不首行缩进（用段距分隔）
- 正文走半格基线：`--lh = --u / 2`（桌面 37.5px / 移动端 28px，每格两行），段落、标题、列表、引用、表格的间距与行高都是 `--lh` 的整数倍；`snapDoc()` 把文字块吸到半格基线，把标题分隔线、代码块、图片、表格、分隔线吸到整格线；代码块间隙与段落一致（半格以内），框体保持自然高度，表格补成整格高度
- 浮动目录面板：点遮罩、条目或按 Esc 关闭
- 全站右侧间隔底部有迷你返回顶部按钮，滚过约六成首屏后出现、回到顶部自动收起（出现时目录按钮在间隔内上移叠在其上方，不占用内容格）
- 全站界面图标统一使用 Lucide（`@lucide/astro`），尺寸统一 16px；分享按钮用语义图标（微博 MessageCircle、X Share2、复制链接 Link）
- 上下篇、相关文章（标签重合 ×2 + 同分类 ×1，取 3 篇）
- 分享：微博、X、复制链接；`←` / `→` 翻上下篇，`/` 搜索，`Esc` 关闭搜索 / 目录 / 灯箱
- 输入框内不会触发翻页和搜索快捷键

## 主题

- `html[data-theme="dark"]` / `html[data-theme="light"]`，颜色 token 在
  `src/styles/base.css` 的 `:root` 与 `html[data-theme="light"]` 里
- 首帧内联脚本（`src/layouts/Base.astro`）先读 `localStorage` 的 `cba-theme`，
  没有就用系统偏好，避免刷新闪白 / 闪黑
- 在发现页「06 偏好」里切换明暗主题与配色；顶栏不再放主题按钮，后续可在偏好区继续追加开关
- 配色有 4 套：青绿（默认）、琥珀、靛蓝、玫瑰，每套都包含深色与浅色两版；存入 `localStorage` 的 `cba-palette`，切换后同步 `<meta name="theme-color">`、代码高亮、粒子球颜色和顶栏 Logo 强调色（Logo 由两张透明蒙版按 `--accent` / `--text` 实时着色）
- 界面支持中 / 英双语：在发现页「06 偏好 → 语言」通过带国旗的下拉菜单切换，存入 `localStorage` 的 `cba-lang`；字典在 `src/scripts/i18n.js`，通过 `data-i18n` / `data-i18n-aria` / `data-i18n-title` / `data-i18n-placeholder` / `data-i18n-cat` 与 `data-i18n-vars` 切换文案，兼容 `<ClientRouter />`；文章正文保持原语言，界面、首页、发现、归档、分类、标签、搜索、文章页控件和 BiliURL 宣传页均已翻译；首屏内联脚本提前设置 `data-lang`，英文模式用 `i18n-wait` 避免中文闪屏
- 首页预览卡、灯箱固定为深色；代码块跟随主题切换（浅色主题为浅纸底 + 青 / 琥珀语法色，深色主题为深底 + 同色系高亮）
- 新增颜色别直接写死，优先用 `--text` / `--line` / `--tint-*` 等语义 token

## 改站点信息

| 要改的东西 | 位置 |
| --- | --- |
| 站点域名（RSS / sitemap / OG 用） | `astro.config.mjs` 的 `site` |
| 站点名、作者、邮箱、Giscus | `src/lib/site.ts` |
| 首页文案、统计、关于、订阅 | `src/pages/index.astro` |
| 顶栏、发现入口、搜索入口 | `src/components/Header.astro` |
| 颜色 / 字号 / 网格 | `src/styles/base.css` 顶部的 `:root` |
| 首页各区块版式 | `src/styles/home.css` |
| 文章、归档、搜索、评论排版 | `src/styles/post.css` |
| 交互与网格计算 | `src/scripts/site.js` |
| 搜索页逻辑（页面 + 浮动面板） | `src/scripts/search.js` |
| 搜索页与浮动面板样式 | `src/styles/search.css` |
| OG 图版式 | `src/lib/og.ts` |

占位内容需要替换：`hi@cba.blog`、`https://github.com/`、`https://cba.blog`、
`src/lib/site.ts` 里的作者名，以及 Giscus 的四个 ID。

## 订阅表单（Formgong）

首页订阅表单提交到 Formgong：

1. 在 `src/pages/index.astro` 里把 `access_key` 的 `fk_替换成你的_key` 换成自己的 key
2. 删掉 `<form>` 上的 `data-demo="1"`，本地模拟成功会失效，改为真实请求
3. 需要人机验证时，给 `data-sitekey` 填 Turnstile site key

## 应用宣传页（BiliURL）

`/apps/biliurl` 是 BiliURL 的独立宣传页，包含在线解析、`/bilihp` 服务状态检测、能力介绍、接口参考和部署命令。入口已加入发现页「站点入口」、sitemap 和 OG 图 `/og/biliurl.png`。

对接 BiliURL 有两种方式（二选一）：

1. 构建时配置 API 地址：`PUBLIC_BILIURL_API=https://bili.example.com npm run build`，或在 `.env` 里填写 `PUBLIC_BILIURL_API`（模板见 `.env.example`）
2. 留空走同源：在部署层把 `/biliapi` 与 `/bilihp` 反代到 BiliURL 服务

在线解析会在新标签页打开 `<API>/biliapi?url=...`，由 BiliURL 返回 302 跳转到视频直链；页面加载时会请求 `<API>/bilihp` 显示服务状态、Cookie 数量与端口。BiliURL 已支持 `Access-Control-Allow-Origin: *`，可以直接跨域检测；如果使用旧版本，请同步更新 BiliURL 或改用同源反代。

宣传页的布局由 `site.js` 的 `layoutApp()` 按整站列数分配，交互由 `initApp()` 在 `astro:page-load` 后初始化并跟随 `<ClientRouter />` 清理。

## 文章内视频（BiliVideo）

文章内容集合现在同时支持 `.md` 与 `.mdx`（`@astrojs/mdx`）。在 `.mdx` 里可以这样嵌入 B 站视频：

```mdx
import BiliVideo from '../../components/BiliVideo.astro';

<BiliVideo url="https://www.bilibili.com/video/BV1zs41147qk/" />
```

- 组件：`src/components/BiliVideo.astro`，样式在 `src/styles/bili-video.css`
- 默认请求构建时配置的 BiliURL 解析接口（`PUBLIC_BILI_VIDEO_API` / `BILIURL.apiBase`），可用组件 `api` 属性单独覆盖；解析接口地址不会渲染进文章 HTML，点击封面后才由脚本拼出请求地址
- `page` 属性可指定分 P；默认 `preload="none"`，点击封面时才调用 `video.play()` 并触发 BiliURL 的 302 解析
- 不使用浏览器原生控制条，改为站点自定义控制条（播放/暂停、进度拖动、时间、音量图标与音量滑块、静音、全屏），颜色跟随日夜主题与配色，支持中英文无障碍标签；双击画面也可切换全屏，横屏全屏时画面会铺满屏幕（竖屏保持完整画面不裁切）；播放时约 2.6 秒无操作会自动平滑下滑淡出控件条，鼠标移入 / 移动会平滑滑入呼出、移出画面隐藏，鼠标停留在控件条上不会自动隐藏；隐藏时视频底部保留一条细进度条显示播放进度，暂停时或键盘聚焦控件时控件条保持显示
- 视频交互脚本独立在 `src/scripts/bili-video.js`，只在包含 BiliVideo 的文章页按需动态加载，不增加其他页面首屏脚本体积
- 不渲染顶部标题栏或底部图注，只显示视频画面与控制栏；解析或播放失败会在封面内显示错误提示和「重新解析」按钮
- 示例文章：`src/content/posts/bili-video-test.mdx`
- 注意：站点部署在 HTTPS 时，`BiliVideo` 使用的 BiliURL 接口也必须是 HTTPS，否则会被浏览器按混合内容拦截

## 部署

`npm run build` 之后把 `dist/` 丢给任意静态托管（Cloudflare Pages、Vercel、Netlify、对象存储 + CDN 都可以）。
没有服务端依赖；RSS 在 `/rss.xml`，搜索索引在 `/pagefind/`，sitemap 在 `/sitemap.xml`。

## 设计说明

- 网格：`--u` 为单元格边长，`--cols` / `--rows` 由脚本按视口算，所有盒子用 `grid-area` 落到整格上，描边压在网格线上
- 内容页（文章 / 归档 / 标签 / 搜索）的网格随正文一起滚动，不固定在视口上，长文像铺在一张连续的坐标纸上
- 内容页是普通文档流，文字高度会不断把盒子推离格线；`site.js` 的 `snapDoc()` 会在渲染、字体 / 图片加载和窗口缩放后，把 `.a-meta`、`h2` 分隔线、代码块、图片、相关卡片、上下篇、评论框、归档行和搜索结果分隔线重新吸附到 `--u` 的整数倍，并在原地保留 1px 描边压线
- 归档 / 标签 / 搜索页的头部本身就是整格网格：标签行占 1 格、标题占 1 格、简介占 1 格，筛选标签是 1 格高、按文字宽度占 1~2 列的 `.b` 盒子，头部高度永远是整格，列表从格线起排
- 窄屏流式布局的左右边距用 `--gut`（不再是写死的 16px），内容列和背景网格竖线始终对齐
- 文章页文末的标签 / 分享改成一格一个的网格单元，上下篇、相关卡片的列宽和高度都补到整格；返回顶部 / 目录按钮缩小后放在右侧间隔中，不再占用内容格
- 移动端目录面板从右侧悬浮图标向左展开，占右侧 4 列、底部与图标对齐，标题和每条目录各占 1 格高
- 钉屏：首页每个 `.sec` 高度是 `100vh + N * 70vh`，内部 `.screen` 用 `position: sticky` 固定，滚动进度驱动轮播、栏目轮换和摘录
- 动效：所有进场动画在 `prefers-reduced-motion: reduce` 下关闭；没有开场动画时首帧直接绘制
- 字体：中文走系统字体栈（PingFang / 冬青黑 / 思源 / 雅黑），拉丁字 Montserrat / IBM Plex Mono 自托管在 `public/fonts/`，不依赖 Google Fonts，网络受限时也不会阻塞首屏
- 性能：粒子 canvas 的像素比封顶 1.5，没有可见球体时停止重绘；顶栏和工具条用近实底而不是 `backdrop-filter`，避免整屏 canvas 每帧触发背景模糊把 GPU 拖垮
- 预览卡是程序化生成的 DOM（浏览器预览卡 + 右下角叠放的手机预览），不依赖任何截图资源；换文章后两边同步切换
