<h1 align="center">CBA.LI</h1>

<p align="center">
  把 <a href="https://lattice.formgong.com/">Lattice</a> 的网格视觉语言，改造成一个中文技术 / 设计博客。
</p>

<p align="center">
  <img alt="Astro 5" src="https://img.shields.io/badge/Astro-5-FF5D01?logo=astro&logoColor=white" />
  <img alt="Pagefind" src="https://img.shields.io/badge/Search-Pagefind-4B8BBE" />
  <img alt="Sveltia CMS" src="https://img.shields.io/badge/CMS-Sveltia-6E56CF" />
  <img alt="Artalk" src="https://img.shields.io/badge/Comments-Artalk-4B8BBE" />
</p>

---

CBA.LI 是一个把内容排上网格的中文技术 / 设计博客。视觉语言来自 Lattice：75px 单元格、1px 压线、钉屏首页、粒子球和开场动画；文章页则回到普通文档流，优先保证长文阅读。

项目基于 Astro + Markdown / MDX 内容集合，没有客户端框架，构建产物是纯静态页面。

## 目录

- [快速开始](#快速开始)
- [特性](#特性)
- [项目结构](#项目结构)
- [写文章](#写文章)
- [内容后台](#内容后台)
- [评论](#评论)
- [搜索](#搜索)
- [SEO 与分享](#seo-与分享)
- [主题与多语言](#主题与多语言)
- [部署](#部署)
- [配置地图](#配置地图)
- [应用页](#应用页)
- [订阅表单](#订阅表单)
- [文章内视频](#文章内视频)
- [设计说明](#设计说明)
- [致谢](#致谢)

## 快速开始

**环境要求：** Node.js 20+。

```bash
git clone https://github.com/Sanritian/CBA.git
cd CBA
npm install
npm run dev
```

打开 `http://localhost:4321`。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 启动开发服务器 |
| `npm run build` | Astro 构建 + Pagefind 索引，输出到 `dist/` |
| `npm run preview` | 本地预览构建产物 |
| `npm run deploy` | 本地构建后用 Wrangler 部署到 Cloudflare Workers |

> [!TIP]
> Pagefind 索引在 `astro build` 之后生成，写入 `dist/pagefind/`。开发模式下搜索页会提示“索引还没有生成”，要看真实搜索请用 `npm run build && npm run preview`。

## 特性

| 模块 | 说明 |
| --- | --- |
| 视觉 | 75px 网格、1px 描边压线、首页钉屏滚动、粒子球、开场动画 |
| 阅读 | 半格基线、严格中文排版、右侧目录、图片灯箱、长代码折叠 |
| 内容 | Markdown / MDX 双集合，frontmatter 与 `src/content.config.ts` 对齐 |
| 后台 | Sveltia CMS，本地 / 线上工作流，中文界面，手机可写 |
| 搜索 | Pagefind + 手写浮动面板，顶栏放大镜与 `/` 快捷键 |
| 评论 | 自建 Artalk，页面内渲染，样式对齐 Lattice |
| 主题 | 深 / 浅双主题 + 4 套配色 + 中英界面 |
| 部署 | 纯静态，适配 Cloudflare Workers Static Assets / Pages / Vercel / Netlify / 对象存储 |
| 应用页 | `/apps/...` 展示各项目并提供在线能力：BiliURL、LZAPI、iBoxAPI、GoFree、Ascify、Reimg |
| 视频 | MDX 中嵌入 B 站视频，自定义控制条与按需加载 |

### 音乐播放器

右侧间隔里有一个迷你音乐按钮，点击向左展开 4×3 格的播放面板。播放器使用原生 `<audio>`，支持播放 / 暂停、上一首 / 下一首、播放列表、拖动进度、中英双语标签和跨页面继续播放。

歌单优先读取 Meting API，并在 `localStorage` 缓存 2 小时；页面空闲时后台预取，悬停 / 聚焦 / 点击音乐按钮时提前预热，过期后按 stale-while-revalidate 静默刷新。首次无缓存时先显示本地示例歌单，请求失败或用户已开始播放时保留本地歌单。

| 环境变量 | 说明 |
| --- | --- |
| `PUBLIC_METING_API` | Meting API 地址，默认 `https://music-api.kzmqvq.com/api` |
| `PUBLIC_METING_SERVER` | 音乐平台，默认 `netease` |
| `PUBLIC_METING_TYPE` | 歌单类型，默认 `playlist` |
| `PUBLIC_METING_ID` | 歌单 ID，默认 `7783760543` |
| `PUBLIC_METING_AUTH` | 可选鉴权参数 |

本地示例歌单在 `src/lib/music.ts`，音频文件在 `public/audio/`。Meting API 需要允许跨域，或在部署层做同源反代，模板见 `.env.example`。

## 项目结构

```text
.
├─ public/
│  ├─ admin/                # Sveltia CMS：入口、配置、字体、语言补丁
│  ├─ audio/                # 本地示例歌单
│  ├─ fonts/                # 自托管拉丁字体
│  ├─ images/               # 文章图片
│  └─ _headers              # 缓存与安全响应头（Cloudflare Workers / Pages）
├─ wrangler.jsonc          # Cloudflare Workers Static Assets 配置（name: cba，目录 dist，404 页）
├─ src/
│  ├─ components/           # Header、Intro、BiliVideo、LangFlag
│  ├─ content/posts/        # .md / .mdx 文章
│  ├─ layouts/Base.astro    # 全站布局、主题、SEO、ClientRouter
│  ├─ lib/                  # site / posts / music / og
│  ├─ pages/                # 首页、归档、分类、标签、搜索、RSS、OG…
│  ├─ scripts/              # site / search / music / bili-video / i18n
│  └─ styles/               # base / home / post / search / discover…
├─ astro.config.mjs         # 站点、MDX、Shiki、Pagefind、dev 路由
├─ src/content.config.ts    # 文章 schema
└─ package.json
```

## 写文章

在 `src/content/posts/` 新建 `.md` 或 `.mdx` 文件，文件名就是 URL：

```text
src/content/posts/grid-as-interface.md
→ /posts/grid-as-interface
```

```md
---
title: 标题
description: 一句话摘要，用于列表、搜索和 RSS
date: 2026-11-28
category: 笔记        # 笔记 | 资源 | 作品
tags: [网格, 排版]
featured: true        # 进入首页精选轮播（可选）
draft: false          # true 则不出现在任何列表（可选）
---

正文……

![图片说明](/images/example.svg "图注：会显示在图下方，也可以点开看大图")
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 是 | 文章标题 |
| `description` | string | 是 | 摘要，用于列表、搜索和 RSS |
| `date` | date | 是 | 发布日期 |
| `category` | enum | 是 | `笔记` / `资源` / `作品` |
| `tags` | string[] | 否 | 标签，默认 `[]` |
| `featured` | boolean | 否 | 首页精选，默认 `false` |
| `draft` | boolean | 否 | 草稿，默认 `false` |

约定：

- `category` 决定预览卡和分类筛选的色调，色值在 `src/lib/posts.ts` 的 `CAT` 里改
- 阅读时长按中文 380 字 / 分钟估算，代码块不计入
- 正文的 `##` / `###` 自动生成右侧目录锚点
- 归档页按年份分组，用分类筛选；标签页按 `tags` 聚合
- 正文图片自动加 `loading="lazy"`；单独成段的图片会变成 `<figure>`，`title` 作为图注，点击打开灯箱，`Esc` 关闭
- 代码块带语言标签、复制按钮、行号槽和 1px 分隔线；超过 12 行默认折叠为 4 格高，带渐隐与「展开全部 / 收起代码」底栏
- 代码块不进入搜索索引，避免摘要被语法高亮片段污染

## 内容后台

站点自带一个静态内容后台：`public/admin/index.html` + `public/admin/config.yml`，使用 [Sveltia CMS](https://sveltiacms.com/)。它直接读写仓库里的 Markdown / MDX 文件，不依赖数据库。

访问地址：

```text
/admin/
/admin
/admin/index.html
```

开发环境下这三条地址都能打开，`astro.config.mjs` 里有一个只在 dev 生效的重写。

### 本地使用

只要本地有 Git 仓库和 Chromium 浏览器（Chrome / Edge / Brave），不需要任何登录配置：

```bash
npm run dev
# 打开 http://localhost:4321/admin/index.html
```

点击「使用本地仓库」，选择项目根目录，即可直接新建 / 编辑 `src/content/posts/` 里的文章和 `public/images/` 里的图片。保存后本地文件立即更新，用 `git diff` 检查后按平常流程提交即可。

也可以在 CMS 的「设置 → 开发者」里开启自动提交。

### 线上使用

1. 把仓库推到 GitHub，并在部署平台配置构建命令 `npm run build` 与发布目录 `dist/`
2. 打开 `public/admin/config.yml`，确认 `backend.repo` 是你的仓库 `owner/repo`
3. 登录方式二选一：
   - **访问令牌**：在登录页点「使用访问令牌登录」，粘贴 GitHub Personal Access Token。细粒度令牌给 Contents 读写权限即可；以后要用 Editorial Workflow 再加 Pull requests 权限。令牌只保存在当前浏览器里
   - **OAuth**：按 [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) 部署到 Cloudflare Workers，把地址填到 `config.yml` 的 `base_url`，登录页会出现「使用 GitHub 登录」

### 内容集合

| 集合 | 文件 | 编辑方式 |
| --- | --- | --- |
| 文章 | `.md` | 富文本 / 源码双模式 |
| MDX 文章 | `.mdx` | 源码模式，保留 `<BiliVideo>` 与 `import` |

两个集合的字段与 `src/content.config.ts` 对齐：标题、摘要、日期、分类、标签、首页精选、草稿、正文。

- 内容支持中 / 英双语：中文是默认语言，文件为 `slug.md` / `slug.mdx`；英文译文保存为 `slug.en.md` / `slug.en.mdx`。Sveltia 已配置 `i18n` 多语言和 AI 翻译入口，在编辑器的英文语言栏点击翻译即可（模型 API Key 在后台「设置 → AI」里由用户自己填写）
- 没有英文译文的文章在 `/en/...` 页面会自动回退显示中文原文
- 图片上传到 `public/images/`，正文引用路径为 `/images/文件名`，文件名自动按「日期 + 短 UUID」生成
- 修改 slug 不会写入 Astro 未定义的 `aliases` 字段（`aliases_field: false`）
- `config.yml` 里的键名（`backend`、`collections`、`fields`、`widget`）必须保持英文

### 中文界面与字体

- 后台默认简体中文：`index.html` 在 CMS 启动前给 `localStorage` 的 `sveltia-cms.prefs` 补一个 `locale: zh-CN`，只在用户没设置过时写入。想用英文可点右上角头像 → User Settings → Language 切换，选择会被记住
- 官方 `zh-CN` 语言包比英文少 281 个键。`public/admin/locale-zh-CN-extra.json` 补齐了其中 134 个常用键，`index.html` 在 CMS 启动前包一层 `fetch`，把补丁合并进官方语言包，并在缓存里写入 `_cbaLocalePatch` 标记
- 后台字体放在 `public/admin/fonts/`。Sveltia 原生从 `cdn.jsdelivr.net` 拉字体，国内网络常被重置，图标会退化成 `add`、`edit`、`bookmark_manager` 这样的文字；改为本地字体后不再依赖该 CDN

> [!NOTE]
> 升级 Sveltia 版本时，把 `index.html` 里的 `PATCH` 常量和 `locale-zh-CN-extra.json` 里的 `_cbaLocalePatch` 一起改成新版本号，旧缓存会自动失效并重新合并。剩下的 `additions.*` 只有启用 Sveltia CMS Additions 才会出现，保持英文。

### 配置编辑器

开启「设置 → 开发者 → 开发者模式」后，侧边栏会多出一个「CMS 配置」页面（`#/config`）。

- 这一页显示的 `publish_mode`、`media_folder`、`simple`、`frontmatter` 是 **配置文件里的键名和取值本身**，DOM 和保存出去的内容必须保持英文
- 中文由外挂脚本 `public/admin/config-zh.js` 叠在显示层：给键名和取值元素加 `data-cba-zh` 属性，再用 CSS `::before` / `::after` 画出中文。脚本覆盖 schema 里全部 299 个键和 100 多个下拉取值，只加属性和伪元素，不改 `textContent`、`input.value` 或 Sveltia 的表单状态，保存逻辑不受影响
- 脚本只在 `#/config` 且界面语言为中文时生效；想移除这个外挂，删掉 `index.html` 里的 `<script src="/admin/config-zh.js" defer></script>` 即可
- 未点击「编辑」时，页面显示的是原始 YAML 源码，键名和取值保持英文；点击「编辑」进入表单后才会出现中文标注
- 界面按钮（放弃 / 保存 / 正在编辑 / 全局设置 / 集合 / 后端 / 默认值）和下拉框选项已随中文语言包翻译

> [!WARNING]
> 在配置编辑器里保存会 **丢掉 `config.yml` 里的注释**，格式也可能被重新排版。日常改配置建议直接编辑 `public/admin/config.yml`。

### 后台注意

- 后台页面已加 `noindex`，不会进入 sitemap、RSS 和 Pagefind 索引
- 登录令牌 / OAuth 凭据不要写进仓库；`config.yml` 里只放仓库名和 OAuth 代理地址
- Sveltia 的脚本、中文语言包、代码高亮等按需 chunk 仍从 `unpkg.com` 加载（字体已本地化），需要能访问 `unpkg.com`。网络不通时后台会一直空白，可把 `@sveltia/cms` 装成本地依赖再改成同源路径
- 如果图标显示成 `add` / `edit` 之类的文字，说明图标字体没加载成功：检查 `/admin/fonts/material-symbols-outlined.woff2` 是否可访问

## 评论

评论使用自建 [Artalk](https://artalk.js.org/)，服务在 `https://pl.cba.li`，站点名 `CBA.LI`。

| 配置项 | 默认值 | 覆盖方式 |
| --- | --- | --- |
| 服务地址 | `https://pl.cba.li` | `.env` 的 `PUBLIC_ARTALK_SERVER` |
| 站点名 | `CBA.LI` | `.env` 的 `PUBLIC_ARTALK_SITE` |

### 服务端要求

在 Artalk 控制台打开 **Site Management → 站点 `CBA.LI` → Site URLs**，填入博客域名（多个用逗号分隔），否则浏览器会因 CORS 拦住评论请求：

- `https://cba.li`
- 本地联调再加 `http://localhost:4321`

Artalk 的数据保存在服务器本地的数据库里（Docker 部署通常是 SQLite），记得定期备份。

### 前端接入

- 文章页底部的 `[data-artalk]` 容器由 `src/scripts/artalk.js` 初始化，Artalk 的 JS 和 CSS 只在文章页按需加载
- `pageKey` 取 `Astro.url.pathname`，`pageTitle` 取文章标题；文章 slug 改了旧评论会对不上
- `src/styles/artalk.css` 把 Artalk 默认样式覆盖成 Lattice：1px 压线、直角、mono 标签、透明底、悬浮只亮主题色；配色直接读站点的 CSS 变量，深浅色与 4 套配色自动跟随
- 支持 Markdown（输入框内的眼睛图标可切换 Markdown 预览）；表情使用同源 `public/artalk-emoticons.json` 里的本地 Unicode 列表，不依赖 jsDelivr CDN；图片上传和版本检查已关闭，减少外部依赖

## 搜索

搜索默认是 **浮动面板**（`#search-float`，在 `Header.astro` 里）：顶栏放大镜（桌面和移动端都有）以及 `/` 快捷键都会在当前位置打开，不跳转页面。独立页面 `/search` 仍然保留，用于直接链接、无 JS 回退和 `?q=` 查询。

- 面板宽度是 `--sf-cols` 个整格，高度是 `n` 个整格 + 1px 边框，`n` 与视口行数同奇偶，四条边都压在背景网格线上
- 面板内部按整格排：头部 1 格、搜索框 1 格、结果行每条 1 格高、底部提示 1 格；结果多时只滚动中间区域
- 顶栏放大镜在无 JS 时是普通链接，回退到 `/search`
- 索引范围：带 `data-pagefind-body` 的正文（文章页的 `.prose`）
- 标题、分类、日期、标签通过 `data-pagefind-meta` 提供给 Pagefind，标题命中权重更高
- 搜索结果 UI 是手写的，没有用 Pagefind 默认样式；`src/scripts/search.js` 会为每个 `[data-search-root]` 初始化一份
- 构建命令是 `astro build && pagefind --site dist --force-language zh`，不要只跑 `astro build`
- 静态托管时把 `dist/` 整个上传，`dist/pagefind/` 不能漏

| 快捷键 | 作用 |
| --- | --- |
| `/` | 打开搜索 |
| `←` / `→` | 上一篇 / 下一篇 |
| `Esc` | 关闭搜索 / 目录 / 灯箱 |

## SEO 与分享

| 产物 | 位置 | 说明 |
| --- | --- | --- |
| sitemap | `/sitemap.xml` | 构建时列出首页、归档、文章、分类页和标签页 |
| RSS | `/rss.xml` | 文章订阅源 |
| robots | `public/robots.txt` | 记得把 sitemap 域名换成自己的 |
| OG 图 | `/og/[slug].png` | `sharp` + SVG 构建时生成 1200×630 PNG |
| JSON-LD | 文章页 / 首页 | 文章输出 `BlogPosting`，首页 / 列表页输出 `WebSite` |

文章页会输出 `og:*`、`twitter:*`、`article:*` 和 `BlogPosting` JSON-LD。

OG 图版式由 `src/lib/og.ts` 控制，本机需要有中文字体（Noto Sans CJK / PingFang / 思源），否则中文可能渲染成方框。

## 主题与多语言

- 主题由 `html[data-theme="dark"]` / `html[data-theme="light"]` 控制，颜色 token 在 `src/styles/base.css` 的 `:root` 与 `html[data-theme="light"]` 里
- 首帧内联脚本（`src/layouts/Base.astro`）先读 `localStorage` 的 `cba-theme`，没有就用系统偏好，避免刷新闪白 / 闪黑
- 在顶栏「偏好」弹窗里切换明暗主题、配色、背景和语言
- 站点背景三选一，互不同时出现：[ascii-pond](https://github.com/stqfdyr/ascii-pond)（锦鲤池塘）、[ascii-ghost](https://github.com/Ethan2258/ascii-ghost)（幽灵鬼域）和粒子球（orb）；前两者源码内嵌在 `src/scripts/backgrounds/`（均为 MIT 许可），由 `src/scripts/background.js` 按选择挂载一个场景并跟随明暗主题与配色（池塘的锦鲤配色按当前强调色去饱和、混入页面底色，避免比正文更抢眼）；粒子球只在首页与文章页沿 `[data-orb]` 锚点滚动；这些页面上鬼域的幽灵和池塘的锦鲤也会复用同一滚动轨迹，追着锚点游动 / 飘移，随后慢慢散开；偏好里的「背景」开关存入 `cba-bg`，「背景样式」存入 `cba-bg-scene`（`pond` / `ghost` / `orb`，默认 `pond` 锦鲤池塘），首帧脚本同步 `html[data-bg]` 与 `html[data-bg-scene]`，关闭或切换场景时销毁旧动画实例
- 配色存入 `cba-palette`，切换后同步 `<meta name="theme-color">`、代码高亮、粒子球颜色、背景池塘配色和顶栏 Logo 强调色

| 配色 | key |
| --- | --- |
| 青绿（默认） | `teal` |
| 琥珀 | `amber` |
| 靛蓝 | `indigo` |
| 玫瑰 | `rose` |

界面支持中 / 英双语，通过顶栏「偏好 → 语言」切换：中文在根路径，英文在 `/en/...` 路径下（例如 `/en/posts`、`/en/rss.xml`）。索引页不再单独占用路由，点击顶栏按钮时以覆盖层弹出在当前页面上。字典在 `src/scripts/i18n.js`，使用 `data-i18n` / `data-i18n-aria` / `data-i18n-title` / `data-i18n-placeholder` / `data-i18n-cat` 与 `data-i18n-vars` 切换文案，兼容 `<ClientRouter />`。文章内容也支持中 / 英双语，缺少译文时回退中文原文；界面、首页、索引、归档、分类、标签、搜索、文章页控件和 BiliURL 宣传页均已翻译。

## 部署

```bash
npm run build
# 输出目录：dist/
```

把 `dist/` 交给任意静态托管即可，没有服务端依赖。Cloudflare 官方现在推荐新项目用 **Workers（Static Assets）**：免费、自带 HTTPS、推送即部署，`_headers` 也原生支持；还能用 Cloudflare Tunnel 把 BiliAPI 变成 HTTPS 子域，顺便解决混合内容与源站暴露。仓库已带 `wrangler.jsonc`，Worker 名称是 `cba`。

### Cloudflare Workers（Static Assets）

1. **把域名交给 Cloudflare**：控制台 Add a site → `cba.li` → Free 计划，拿到两条 NS，到 Crazy Domains 把 nameserver 换成它们。`cba.li` 目前解析到 Crazy Domains 的停放页（`27.124.125.171`），换完 NS 才生效
2. **连接仓库**：Workers & Pages → Create → Import a repository / Connect to Git，选 `Sanritian/CBA`，生产分支 `main`
3. **Worker 名称**：填 `cba`（必须与 `wrangler.jsonc` 里的 `name` 一致；如果界面已用了别的名字，改 `wrangler.jsonc` 的 `name` 并提交）
4. **构建配置**：
   - Build command：`npm run build`
   - Deploy command：`npx wrangler deploy`
   - Preview command：`npx wrangler versions upload`（或保留默认 `npx wrangler preview`）
   - Path / Root directory：`/`（留空即仓库根目录）
   - API token：选 Cloudflare 自动创建的新 token；不要选缺权限的旧 token
5. **构建变量（Build variables and secrets）**：这些是构建期变量，不是 Worker 运行时变量。`NODE_VERSION` 必填，`PUBLIC_*` 按下表填；不填 `PUBLIC_BILI_VIDEO_API`
6. **绑定域名**：Worker → Settings → Domains & Routes → Add → Custom domain，添加 `cba.li` 与 `www.cba.li`，证书自动签发；建议加一条 Redirect Rule 把 `www` 301 到裸域

| 变量 | 值 |
| --- | --- |
| `NODE_VERSION` | `22` |
| `PUBLIC_METING_API` | `https://music-api.kzmqvq.com/api` |
| `PUBLIC_METING_SERVER` | `netease` |
| `PUBLIC_METING_TYPE` | `playlist` |
| `PUBLIC_METING_ID` | `7783760543` |
| `PUBLIC_BILIURL_API` | `https://bili-api.cba.li` |
| `PUBLIC_ARTALK_SERVER` | `https://pl.cba.li` |
| `PUBLIC_ARTALK_SITE` | `CBA.LI` |
| `PUBLIC_BILI_VIDEO_API` | 可选，通常留空；仅 BiliVideo 要单独用别的接口时填 |

`PUBLIC_*` 会打进客户端 bundle，这里只能放公开地址；BiliAPI 的真实 IP 和端口不要写进仓库。

部署成功后默认会得到 `https://cba.<你的子域>.workers.dev`；绑定 `cba.li` 后在 Worker 的 Settings → Domains & Routes 添加自定义域名。Workers Builds 会使用仓库 `package.json` 里锁定的 `wrangler` 版本，`npm ci` 后即可复现本地构建。

- `PUBLIC_BILIURL_API` 是 BiliURL 服务的**基地址**（不带 `/biliapi`），宣传页会自己拼 `/biliapi` 和 `/bilihp`
- `PUBLIC_BILI_VIDEO_API` 是 `<BiliVideo>` 用的**完整解析地址**；留空时自动用 `PUBLIC_BILIURL_API + /biliapi`，两者都没配才退回同源 `/biliapi`
- 所以一般只填 `PUBLIC_BILIURL_API` 就够了，BiliVideo 会自动复用

> [!NOTE]
> Cloudflare 已经收敛到 Workers，旧的 Pages 项目仍可继续使用；两种方式都读取 `dist/` 与 `_headers`。

> [!TIP]
> 如果 push 后 Workers 没有新增构建记录，检查 GitHub 的 **Installed GitHub Apps** 和 **Authorized GitHub Apps** 是否都包含 Cloudflare Workers & Pages，并在 Worker 的 Settings → Builds 里重新连接仓库。面板上的「重试部署」只会重建旧 commit，要验证 push 触发需要提交一次真实改动。

### 视频接口

BiliAPI 监听 `23233`，而 Cloudflare Workers 的出站请求不支持这种非标准端口，所以不要用 Pages Function 去反代 IP。用 Cloudflare Tunnel 更稳，也不需要开放防火墙端口：

```bash
# 在跑 BiliAPI 的机器上
cloudflared tunnel login
cloudflared tunnel create bili-api
cloudflared tunnel route dns bili-api bili-api.cba.li
```

`~/.cloudflared/config.yml`：

```yaml
tunnel: bili-api
credentials-file: /root/.cloudflared/<tunnel-id>.json
ingress:
  - hostname: bili-api.cba.li
    service: http://localhost:23233
  - service: http_status:404
```

```bash
sudo cloudflared service install
```

之后用 `https://bili-api.cba.li/biliapi?url=...` 解析，HTTPS、无端口、源站不暴露。

### 后台登录

- **访问令牌**：直接在登录页粘贴 GitHub PAT，开箱即用
- **OAuth**：把 [sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) 部署到 Cloudflare Workers，把地址填进 `public/admin/config.yml` 的 `base_url`，并在 GitHub OAuth App 里把回调地址设为 Worker 地址

### 其他平台

| 平台 | 国内访问 | 备案 | 说明 |
| --- | --- | --- | --- |
| Cloudflare Workers / Pages | 中等 | 不需要 | 官方推荐 Workers，静态请求免费 |
| 腾讯 EdgeOne Pages | 较好 | 大陆加速需备案 | 换可备案域名后再考虑 |
| 对象存储 + CDN | 最好 | 必须备案 | `.li` 不在可备案后缀里，当前域名用不了 |
| Vercel / Netlify | 差 | 不需要 | 默认域名国内常被墙，不建议做主站 |
| GitHub Pages | 慢 | 不需要 | 无函数、无自定义 header，仅适合临时演示 |

### 部署后确认

- `https://cba.li/rss.xml`、`https://cba.li/sitemap.xml` 可访问，且域名是 `cba.li`
- `/pagefind/` 已上传，搜索可用
- `/admin/` 能打开，`config.yml` 里的仓库地址正确
- 本地用 `grep -rE 'https?://[0-9]+\.' dist` 检查，产物里不应出现任何私有 IP 或端口

## 配置地图

| 要改的东西 | 位置 |
| --- | --- |
| 站点域名（RSS / sitemap / OG） | `astro.config.mjs` 的 `site` |
| 站点名、作者、邮箱、BiliURL | `src/lib/site.ts` |
| 文章分类、色调、阅读时长 | `src/lib/posts.ts` |
| 文章 schema | `src/content.config.ts` |
| 首页文案、统计、关于、订阅 | `src/pages/index.astro` |
| 顶栏、索引入口、搜索 / 偏好入口 | `src/components/Header.astro` |
| 偏好弹窗 | `src/components/PrefsPanel.astro`、`src/styles/prefs.css` |
| 颜色 / 字号 / 网格 | `src/styles/base.css` |
| 首页版式 | `src/styles/home.css` |
| 文章、归档、搜索排版 | `src/styles/post.css` |
| 索引覆盖层 | `src/styles/discover.css` |
| 交互与网格计算 | `src/scripts/site.js` |
| 搜索页逻辑 | `src/scripts/search.js` |
| 评论服务地址 / 站点名 | `src/lib/site.ts`（或 `.env` 的 `PUBLIC_ARTALK_*`） |
| 评论区交互 | `src/scripts/artalk.js` |
| 评论区样式 | `src/styles/artalk.css` |
| 音乐播放器 | `src/scripts/music.js` + `src/styles/music.css` |
| BiliVideo | `src/components/BiliVideo.astro` + `src/scripts/bili-video.js` |
| 中英文文案 | `src/scripts/i18n.js` |
| OG 图版式 | `src/lib/og.ts` |
| CMS 配置 | `public/admin/config.yml` |
| CMS 入口 / 字体 / 语言补丁 | `public/admin/index.html` |
| 配置编辑器中文标注 | `public/admin/config-zh.js` |
| 缓存与安全响应头 | `public/_headers` |
| Worker 名称与静态资源目录 | `wrangler.jsonc` |

上线前需要替换的占位内容：

| 占位 | 位置 |
| --- | --- |
| `hi@cba.li` | `src/lib/site.ts`（换成真实邮箱） |
| `https://github.com/` | `src/lib/site.ts`（换成真实主页） |
| 作者名 | `src/lib/site.ts` 的 `SITE.author` |
| Formgong `access_key` | `src/pages/index.astro` |
| BiliURL API | `.env` 的 `PUBLIC_BILIURL_API` |
| BiliVideo API | `.env` 的 `PUBLIC_BILI_VIDEO_API` |

## 应用页

`/apps/biliurl` 是 BiliURL 的独立宣传页，包含在线解析、`/bilihp` 服务状态检测、能力介绍、接口参考和部署命令。入口已加入索引页「我的项目」、sitemap 和 OG 图 `/og/biliurl.png`。

对接 BiliURL 有两种方式：

1. 构建时配置 API 地址：

   ```bash
   PUBLIC_BILIURL_API=https://bili.example.com npm run build
   ```

   或在 `.env` 里填写 `PUBLIC_BILIURL_API`，模板见 `.env.example`

2. 留空走同源：在部署层把 `/biliapi` 与 `/bilihp` 反代到 BiliURL 服务

在线解析会在新标签页打开 `<API>/biliapi?url=...`，由 BiliURL 返回 302 跳转到视频直链。页面加载时会请求 `<API>/bilihp` 显示服务状态、Cookie 数量与端口。

BiliURL 已支持 `Access-Control-Allow-Origin: *`，可以直接跨域检测；如果使用旧版本，请同步更新 BiliURL 或改用同源反代。

宣传页的布局由 `site.js` 的 `layoutApp()` 按整站列数分配，交互由 `initApp()` 在 `astro:page-load` 后初始化，并跟随 `<ClientRouter />` 清理。

### Reimg 图像工具

`/apps/reimg` 是 Reimg 的独立宣传页，包含在线图片转换与压缩、项目特色和部署方式，入口已加入索引页「我的项目」、sitemap 与 OG 图 `/og/reimg.png`。

在线转换通过 `cba-ai-proxy` Worker 的 `/reimg/*` 路由转发到 `https://reimg.cba.li/api/v1/*`：Worker 会把 `Origin` 重写为 `https://reimg.cba.li` 以满足 Reimg 的同源校验，并给 `cba.li` 来源补上 CORS 头；浏览器端用 `POST /jobs` 返回的 job token 通过 `Authorization: Bearer` 完成上传、轮询和一次性下载。代理地址可用 `PUBLIC_REIMG_API` 覆盖（模板见 `.env.example`）。

Reimg 本身无持久存储，上传与结果只暂存在 tmpfs，下载、取消、重启或 15 分钟后自动删除，适合在博客中作为临时图像工具使用。完整工作台与批量能力见 `https://reimg.cba.li/`。

## 订阅表单

首页「05 / 订阅」里有一个邮件订阅表单，默认是 **演示模式**：不发送任何请求，点提交只会在本地模拟一次成功。表单代码在 `src/pages/index.astro`，交互在 `src/scripts/site.js` 的 `initSubscribe()`。

要接上真实收件，用 [Formgong](https://formgong.com/)（也可以换成任何支持 `multipart/form-data` 的表单服务）：

1. 注册 Formgong，创建一个表单，拿到 `access_key`
2. 把 `index.astro` 里的 `value="fk_替换成你的_key"` 换成你的 key
3. 删掉 `<form>` 上的 `data-demo="1"`

```html
<form
  id="fg-form"
  action="https://formgong.com/submit"
  method="POST"
  enctype="multipart/form-data"
>
  <input type="hidden" name="access_key" value="fk_你的_key" />
```

可选：如果表单开了 Cloudflare Turnstile，把站点 key 填到 `data-sitekey`，脚本会按需加载 Turnstile 并渲染验证码；留空则不加载。

| 元素 | 作用 |
| --- | --- |
| `access_key` | Formgong 表单标识 |
| `data-demo="1"` | 演示模式，不发请求；接真实服务时删掉 |
| `data-sitekey` | Turnstile 站点 key，留空则跳过验证码 |
| `botcheck` | 蜜罐字段，正常用户不可见 |
| `_lang` | 邮件通知语言，默认 `zh` |

脚本用 `fetch` 提交而不是原生表单跳转，成功后在原位显示「已订阅」卡片，失败则在 `.status` 里显示错误；按钮文案会切成「发送中……」，过程中禁用重复提交。

## 文章内视频

文章内容集合同时支持 `.md` 与 `.mdx`（`@astrojs/mdx`）。在 `.mdx` 里可以这样嵌入 B 站视频：

```mdx
import BiliVideo from '../../components/BiliVideo.astro';

<BiliVideo url="https://www.bilibili.com/video/BV1zs41147qk/" />
```

- 组件在 `src/components/BiliVideo.astro`，样式在 `src/styles/bili-video.css`
- 默认请求构建时配置的 BiliURL 解析接口（`PUBLIC_BILI_VIDEO_API` / `BILIURL.apiBase`），可用组件 `api` 属性单独覆盖
- 解析接口地址不会渲染进文章 HTML，点击封面后才由脚本拼出请求地址
- `page` 属性可指定分 P；默认 `preload="none"`，点击封面时才调用 `video.play()` 并触发 BiliURL 的 302 解析
- 不使用浏览器原生控制条，改为自定义控制条：播放 / 暂停、进度拖动、时间、音量图标与滑块、静音、全屏；颜色跟随主题，支持中英文无障碍标签
- 双击画面切换全屏；横屏全屏时画面铺满屏幕，竖屏保持完整画面不裁切
- 播放时约 2.6 秒无操作会自动淡出控件条，鼠标移入 / 移动会滑入呼出；隐藏时底部保留细进度条
- 视频交互脚本 `src/scripts/bili-video.js` 只在包含 BiliVideo 的文章页按需加载
- 示例文章：`src/content/posts/bili-video-test.mdx`

> [!WARNING]
> 站点部署在 HTTPS 时，BiliVideo 使用的 BiliURL 接口也必须是 HTTPS，否则会被浏览器按混合内容拦截。

## 设计说明

### 网格

`--u` 是单元格边长，`--cols` / `--rows` 由脚本按视口计算。所有盒子用 `grid-area` 落到整格上，描边压在网格线上。

内容页（文章 / 归档 / 标签 / 搜索）的网格随正文一起滚动，不固定在视口上，长文像铺在一张连续的坐标纸上。内容页是普通文档流，文字高度会不断把盒子推离格线；`site.js` 的 `snapDoc()` 会在渲染、字体 / 图片加载和窗口缩放后，把 `.a-meta`、`h2` 分隔线、代码块、图片、相关卡片、上下篇、归档行和搜索结果分隔线重新吸附到 `--u` 的整数倍，并在原地保留 1px 描边压线。

### 响应式

- 断点 860px：宽屏钉屏，窄屏自动切成流式单列
- 窄屏左右边距用 `--gut`，内容列和背景网格竖线始终对齐
- 文章页文末的标签 / 分享是一格一个的网格单元；上下篇、相关卡片的列宽和高度都补到整格
- 移动端目录面板从右侧悬浮图标向左展开，占右侧 4 列，底部与图标对齐

### 阅读

- 文章内容区从最左一列开始，最宽 12 格，右侧是最右四格的目录
- 正文阅读字号桌面 18.5px、移动端 17.5px；目录 14.5px
- 正文走半格基线：`--lh = --u / 2`（桌面 37.5px / 移动端 28px，每格两行）
- 中文排版：`text-autospace: normal` 自动补中西文间距、`text-spacing-trim: space-first` 挤压标点、`line-break: strict` 严格避头尾、`overflow-wrap: break-word`；标题 `text-wrap: balance`，正文段落 `text-wrap: pretty`
- 日期 / 编号等等宽数字使用 `tabular-nums`；代码块内关闭自动间距以保持对齐
- 正文不首行缩进，用段距分隔

### 动效与性能

- 首页每个 `.sec` 高度是 `100vh + N * 70vh`，内部 `.screen` 用 `position: sticky` 固定，滚动进度驱动轮播、栏目轮换和摘录
- 所有进场动画在 `prefers-reduced-motion: reduce` 下关闭；没有开场动画时首帧直接绘制
- 粒子 canvas 的像素比封顶 1.5，没有可见球体时停止重绘
- 顶栏和工具条用近实底而不是 `backdrop-filter`，避免整屏 canvas 每帧触发背景模糊把 GPU 拖垮

### 字体

- 中文走系统字体栈（PingFang / 冬青黑 / 思源 / 雅黑）
- 拉丁字 Montserrat / IBM Plex Mono 自托管在 `public/fonts/`，不依赖 Google Fonts，网络受限时也不会阻塞首屏
- 后台字体 Source Sans 3 / Noto Mono / Material Symbols 在 `public/admin/fonts/`

### 预览卡

预览卡是程序化生成的 DOM（浏览器预览卡 + 右下角叠放的手机预览），不依赖任何截图资源；换文章后两边同步切换。

## 致谢

- 视觉语言：[Lattice](https://lattice.formgong.com/)
- 框架：[Astro](https://astro.build/)
- 搜索：[Pagefind](https://pagefind.app/)
- 后台：[Sveltia CMS](https://sveltiacms.com/)
- 评论：[Artalk](https://artalk.js.org/)
- 图标：[Lucide](https://lucide.dev/)
- OG 图：[sharp](https://sharp.pixelplumbing.com/)
- 字体：Montserrat、IBM Plex Mono、Source Sans 3、Noto Mono、Material Symbols
