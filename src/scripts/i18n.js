/* ============================================================
   CBA 轻量 i18n：界面文案字典 + data-i18n 属性翻译
   语言存放在 localStorage 的 cba-lang（zh / en），默认中文
   ============================================================ */
export const LANGS = ['zh', 'en'];

const CAT_KEY = { 笔记: 'notes', 资源: 'resources', 作品: 'works' };

export const MESSAGES = {
  zh: {
    // 通用 / 导航 / 无障碍
    'a11y.skip': '跳到正文',
    'a11y.lightbox': '查看大图',
    'a11y.close': '关闭',
    'nav.logo': 'CBA.LI 首页',
    'nav.discover': '发现',
    'nav.closeDiscover': '关闭发现',
    'nav.home': '首页',
    'nav.allPosts': '全部文章',
    'nav.archive': '归档',
    'nav.back': '返回',
    'nav.backHome': '返回首页',
    'nav.backPosts': '返回全部文章',
    'nav.search': '搜索',
    'nav.searchAria': '搜索文章',
    'nav.searchTitle': '搜索（/）',
    'nav.top': '返回顶部',
    'nav.about': '关于',
    'nav.subscribe': '订阅',
    'nav.email': '邮箱',
    'nav.all': '全部',
    'site.author': '林澈',

    // 搜索
    'search.fulltext': '全文检索',
    'search.prompt': '输入关键词开始搜索',
    'search.closeAria': '关闭搜索',
    'search.closeTitle': '关闭搜索（Esc）',
    'search.placeholder': '例如：网格、Astro、行高',
    'search.clearAria': '清空搜索',
    'search.clearTitle': '清空',
    'search.localIndex': 'Pagefind · 本地索引',
    'search.hotkeys': '/ 打开 · Esc 关闭',
    'search.title': '搜索',
    'search.sub': '输入关键词，匹配标题、摘要与正文。索引在构建时生成，查询不经过服务器。',
    'search.searching': '搜索中…',
    'search.results': '{n} 条结果',
    'search.resultsOne': '1 条结果',
    'search.resultsZero': '0 条结果',
    'search.showing': ' · 显示前 {n} 条',
    'search.notFound': '没有找到',
    'search.quote': '「{q}」',
    'search.unavailable': '索引不可用',
    'search.indexMissing1': '搜索索引还没有生成。开发模式下请先运行',
    'search.indexMissing2': '，再用 preview 打开；部署时构建脚本会自动生成索引。',

    // 分类与计数
    'cat.notes': '笔记',
    'cat.resources': '资源',
    'cat.works': '作品',
    'cat.notes.desc': '把写代码、做设计和阅读时反复试错的过程记下来，先写清楚，再谈结论。',
    'cat.resources.desc': '排版、字体、网格和前端实践里真正用得上的资料、方法与参考。',
    'cat.works.desc': '自己做的站点、界面和实验，连同过程里的取舍一起放在这里。',
    'unit.posts': '{n} 篇',
    'unit.postsOne': '{n} 篇',
    'unit.minutes': '{n} 分钟',
    'unit.approxMinutes': '约 {n} 分钟',
    'unit.chars': '{n} 字',
    'unit.api': '接口',
    'unit.years': '{n} 年',
    'unit.yearsOne': '{n} 年',

    // 目录
    'toc.aria': '目录',
    'toc.count': '目录 / {n}',
    'toc.openAria': '打开页面目录',
    'toc.title': '页面目录',
    'toc.openArticleAria': '打开文章目录',
    'toc.articleTitle': '文章目录',

    // 文档标题
    'doc.home': 'CBA.LI — Code·Build·Archive',
    'doc.discover': '发现 · CBA.LI',
    'doc.posts': '全部文章 · CBA.LI',
    'doc.search': '搜索 · CBA.LI',
    'doc.biliurl': 'BiliURL · CBA.LI',
    'doc.category': '分类：{category} · CBA.LI',
    'doc.tag': '标签：{tag} · CBA.LI',
    'doc.notFound': '页面不存在 · CBA.LI',
    'notFound.label': '页面不存在',
    'notFound.title': '这里什么也没有',
    'notFound.sub': '这个地址不存在，或者页面已经搬走了。可以回到首页，或者去全部文章里找找。',
    'notFound.home': '返回首页',

    // 首页
    'home.hero.aria': '站点介绍',
    'home.hero.k1': 'Code（代码与逻辑）',
    'home.hero.k2': 'Build（构建与创造）',
    'home.hero.k3': 'Archive（归档与沉淀）',
    'home.hero.k4': 'Life & Ideas（生活与灵感）',
    'home.hero.t1a': '把想法',
    'home.hero.t1b': '排上网格',
    'home.hero.t2a': '让阅读',
    'home.hero.t2b': '自带节奏',
    'home.posts.sub': '按主题挑出来的几篇，适合从任意一篇开始。',
    'home.posts.h1a': '精选',
    'home.posts.h1b': '文章',
    'home.posts.prev': '上一篇',
    'home.posts.read': '阅读这篇',
    'home.posts.next': '下一篇',
    'home.posts.view': '查看：{title}',
    'home.posts.meta': '{cat} · {date} · {min} 分钟',
    'home.topics.sub': '三个分类，一个作者，一条主线。',
    'home.topics.h1a': '写什么',
    'home.topics.h1b': '为什么写',
    'home.topics.cta': '按标签浏览',
    'home.services.notes.a': '笔记',
    'home.services.notes.b': '思考',
    'home.services.notes.d': '把写代码、做设计和阅读时反复试错的过程记下来，先写清楚，再谈结论。',
    'home.services.resources.a': '资源',
    'home.services.resources.b': '清单',
    'home.services.resources.d': '排版、字体、网格和前端实践里真正用得上的资料、方法与参考。',
    'home.services.works.a': '作品',
    'home.services.works.b': '项目',
    'home.services.works.d': '自己做的站点、界面和实验，连同过程里的取舍一起放在这里。',
    'home.services.view': '查看「{name}」',
    'home.stats.write1': '写下去',
    'home.stats.write2': '才想得清楚',
    'home.stats.posts': '篇文章',
    'home.stats.chars': '总字数',
    'home.stats.years': '持续写作年数',
    'home.quotes.aria': '文章摘录',
    'home.about.sub': '一个人维护的站点，更新不算勤，但每篇都改过三遍。',
    'home.about.h1a': '关于',
    'home.about.h1b': '这个站',
    'home.about.text': '我做前端与版式设计，喜欢把网页当成排印来做：先定网格，再定字号，最后才是内容。这个博客记录我在两者之间反复试错的过程。',
    'home.about.toolsAria': '常用工具与关注点',
    'home.tools.grid': '网格系统',
    'home.tools.typography': '中文排版',
    'home.tools.motion': 'CSS 动效',
    'home.tools.a11y': '可访问性',
    'home.tools.reading': '阅读体验',
    'home.sub.sub': '新文章大约每月一到两篇，不发广告，随时可以退订。',
    'home.sub.h1a': '订阅',
    'home.sub.h1b': '更新',
    'home.sub.location': '湖南·中国',
    'home.sub.reply': '回信通常在两天内',
    'home.sub.tz': 'GMT+8 · 不定期更新',
    'home.form.name': '01 / 昵称（可选）',
    'home.form.namePlaceholder': '怎么称呼你',
    'home.form.email': '02 / 邮箱',
    'home.form.message': '03 / 建议（可选）',
    'home.form.messagePlaceholder': '你有什么建议或需求？',
    'home.form.send': '订阅更新',
    'home.form.sending': '发送中…',
    'home.form.you': '你',
    'home.form.sentLabel': '已订阅',
    'home.form.sentPrefix': '收到，',
    'home.form.sentSuffix': '。下一篇文章发布时会通知你，不会发别的东西。',
    'home.form.again': '换个邮箱再订',
    'home.form.errServer': '发送失败，请稍后再试。',
    'home.form.errNetwork': '发送失败，请检查网络后重试。',
    'home.form.botcheck': '请留空',

    // 发现页
    'discover.kicker': '发现',
    'discover.stats': '{posts} 篇文章 · {tags} 个标签',
    'discover.title': '发现',
    'discover.intro': '左侧是目录，右侧按分类、我的项目、最近文章、标签、站点入口和偏好逐项展开。',
    'discover.navCategories': '分类',
    'discover.navProjects': '我的项目',
    'discover.navRecent': '最近文章',
    'discover.navTags': '标签',
    'discover.navSites': '站点入口',
    'discover.navPrefs': '偏好',
    'discover.secCategories': '分类',
    'discover.secProjects': '我的项目',
    'discover.secRecent': '最近文章',
    'discover.secTags': '标签',
    'discover.secSites': '站点入口',
    'discover.secPrefs': '偏好',
    'discover.allPosts': '全部 {n} 篇',
    'projects.biliurl.desc': 'B 站视频直链解析服务：一个 GET 请求，返回 302 直链。',
    'prefs.appearanceGroup': '外观',
    'prefs.appearance': '外观',
    'prefs.appearanceDesc': '在深色与浅色主题之间切换。',
    'prefs.lightModeSwitch': '浅色模式',
    'prefs.themeToggleTitle': '切换明暗主题',
    'prefs.dark': '深色',
    'prefs.light': '浅色',
    'prefs.palette': '配色',
    'prefs.paletteDesc': '切换站点强调色',
    'prefs.language': '语言',
    'prefs.languageDesc': '界面语言',
    'prefs.languageGroup': '语言',
    'palette.teal.aria': '青绿配色',
    'palette.teal.title': '青绿 · 含日夜两版',
    'palette.amber.aria': '琥珀配色',
    'palette.amber.title': '琥珀 · 含日夜两版',
    'palette.indigo.aria': '靛蓝配色',
    'palette.indigo.title': '靛蓝 · 含日夜两版',
    'palette.rose.aria': '玫瑰配色',
    'palette.rose.title': '玫瑰 · 含日夜两版',

    // 归档 / 分类 / 标签
    'posts.kicker': '按时间倒序',
    'posts.stats': '{posts} 篇 · {years} 年',
    'posts.sub': '没有订阅按钮的打扰，这里就是全部。按年份分组，点标题进入正文。',
    'category.sub': '「{category}」分类下的文章，按时间倒序排列。',
    'tag.sub': '同一个标签下的文章，通常可以按顺序读。',

    // 文章页
    'post.comments': '评论',
    'post.share': '分享',
    'post.shareWeibo': '分享到微博',
    'post.shareX': '分享到 X',
    'post.copyLink': '复制本文链接',
    'post.copyTitle': '复制链接',
    'post.copied': '已复制',
    'post.pnAria': '上下篇',
    'post.prev': '上一篇',
    'post.next': '下一篇',
    'post.first': '这是最早的一篇',
    'post.latest': '这是最新的一篇',
    'post.related': '继续读',
    'code.copyAria': '复制代码',
    'code.copied': '已复制',
    'code.expand': '展开全部 {n} 行',
    'code.collapse': '收起代码',

    // BiliVideo 视频组件
    'bili.play': '播放视频',
    'bili.error': '视频解析失败，请检查 BiliURL 服务或网络',
    'bili.retry': '重新解析',
    'bili.volume': '音量',
    'bili.ctrlPlay': '播放',
    'bili.ctrlPause': '暂停',
    'bili.progress': '播放进度',
    'bili.mute': '静音',
    'bili.unmute': '取消静音',
    'bili.fullscreen': '全屏',
    'bili.exitFullscreen': '退出全屏',
    'bili.unsupported': '你的浏览器不支持 HTML5 视频。',
    'bili.fallback': '在 B 站观看',

    // 音乐播放器
    'music.toggleAria': '音乐播放器',
    'music.title': '音乐',
    'music.panelAria': '音乐播放器',
    'music.closeAria': '关闭音乐播放器',
    'music.closeTitle': '关闭',
    'music.progressAria': '播放进度',
    'music.prevAria': '上一首',
    'music.nextAria': '下一首',
    'music.playAria': '播放',
    'music.pauseAria': '暂停',
    'music.listAria': '播放列表',

    // BiliURL 宣传页
    'app.kicker': '项目 / BILIURL',
    'app.crumb': 'v{version} · 302 直链',
    'app.tagline': '把 B 站视频链接，变成一条直链。',
    'app.lead': '面向自部署场景的 B 站视频直链解析服务。接收完整视频链接，解析可用直链并通过 302 跳转返回，适合接入自己的站点、播放器或自动化流程。',
    'app.actions.demo': '在线解析',
    'app.actions.api': '接口文档',
    'app.heroCardAria': '接口响应示例',
    'app.sec.demo': '在线解析',
    'app.sec.features': '能力',
    'app.sec.api': '接口',
    'app.sec.deploy': '部署',
    'app.form.label': '粘贴 B 站视频链接',
    'app.form.submit': '解析并播放',
    'app.form.check': '检测服务',
    'app.form.note': '解析成功时服务返回 302，浏览器会跟随 Location 跳转到视频直链。直链存在时效性，不建议长期缓存；需要指定分 P 时在链接里保留 p 参数。',
    'app.copyEndpointAria': '复制解析地址',
    'app.copyEndpointTitle': '复制解析地址',
    'app.status.checking': '正在检测服务状态…',
    'app.status.online': '服务在线 · {cookies} 个 Cookie · 端口 {port}',
    'app.status.offline': '未检测到服务 · 请配置 PUBLIC_BILIURL_API 或同源反代 /biliapi、/bilihp',
    'app.status.idle': '同源接口 · 点击「检测服务」确认连接',
    'app.error.invalid': '请输入包含 BV 号的完整 B 站视频链接',
    'app.feat.1.title': '直链解析',
    'app.feat.1.desc': '接收完整 B 站视频链接，解析成功后返回 302，Location 即视频直链。',
    'app.feat.2.title': '分 P 定位',
    'app.feat.2.desc': '自动读取链接里的 p 参数并定位对应分 P；没有参数时默认第 1 P。',
    'app.feat.3.title': '多 Cookie 轮换',
    'app.feat.3.desc': '支持 COOKIE1 到 COOKIE6 随机抽取；未配置 Cookie 时退回基础清晰度。',
    'app.feat.4.title': '健康检查',
    'app.feat.4.desc': '/bilihp 返回服务状态、已加载 Cookie 数量与当前监听端口。',
    'app.feat.5.title': '自部署',
    'app.feat.5.desc': '支持 npm start、Docker 与 Docker Compose，默认监听 23233 端口。',
    'app.feat.6.title': '接入简单',
    'app.feat.6.desc': '一个 GET 请求即可接入自己的站点、播放器或自动化流程。',
    'app.doc.commentHealth': '# 健康检查',
    'app.doc.commentParse': '# 解析视频直链',
    'app.doc.parseLabel': '解析',
    'app.doc.healthLabel': '健康检查',
    'app.doc.api0': 'GET 参数',
    'app.doc.api1': '：完整 B 站视频链接。成功返回 302，Location 为视频直链；失败返回 JSON 错误信息。',
    'app.doc.hp0': '返回',
    'app.doc.hp1': '、',
    'app.doc.hp2': '、',
    'app.doc.hp3': '，用于检测服务是否在线及已加载的 Cookie 数量。',
    'app.step.source': '源码运行',
    'app.step.docker': 'Docker 镜像',
    'app.step.compose': 'Docker Compose',
  },
  en: {
    'a11y.skip': 'Skip to content',
    'a11y.lightbox': 'View image',
    'a11y.close': 'Close',
    'nav.logo': 'CBA.LI home',
    'nav.discover': 'Discover',
    'nav.closeDiscover': 'Close discover',
    'nav.home': 'Home',
    'nav.allPosts': 'All posts',
    'nav.archive': 'Archive',
    'nav.back': 'Back',
    'nav.backHome': 'Back to home',
    'nav.backPosts': 'Back to all posts',
    'nav.search': 'Search',
    'nav.searchAria': 'Search posts',
    'nav.searchTitle': 'Search (/)',
    'nav.top': 'Back to top',
    'nav.about': 'About',
    'nav.subscribe': 'Subscribe',
    'nav.email': 'Email',
    'nav.all': 'All',
    'site.author': 'Lin Che',

    'search.fulltext': 'Full-text search',
    'search.prompt': 'Type a keyword to start searching',
    'search.closeAria': 'Close search',
    'search.closeTitle': 'Close search (Esc)',
    'search.placeholder': 'e.g. grid, Astro, line-height',
    'search.clearAria': 'Clear search',
    'search.clearTitle': 'Clear',
    'search.localIndex': 'Pagefind · local index',
    'search.hotkeys': '/ open · Esc close',
    'search.title': 'Search',
    'search.sub': 'Search titles, excerpts and content. The index is built at build time; queries never hit a server.',
    'search.searching': 'Searching…',
    'search.results': '{n} results',
    'search.resultsOne': '1 result',
    'search.resultsZero': '0 results',
    'search.showing': ' · showing first {n}',
    'search.notFound': 'Nothing found for',
    'search.quote': '“{q}”',
    'search.unavailable': 'Search index unavailable',
    'search.indexMissing1': 'The search index has not been built yet. In dev, run',
    'search.indexMissing2': 'then open with preview; deployment builds generate the index automatically.',

    'cat.notes': 'Notes',
    'cat.resources': 'Resources',
    'cat.works': 'Works',
    'cat.notes.desc': 'Notes from writing code, designing and reading—write the process clearly first, then draw conclusions.',
    'cat.resources.desc': 'Practical resources, methods and references for typography, fonts, grids and front-end craft.',
    'cat.works.desc': 'Sites, interfaces and experiments I built, including the trade-offs along the way.',
    'unit.posts': '{n} posts',
    'unit.postsOne': '{n} post',
    'unit.minutes': '{n} min',
    'unit.approxMinutes': '~{n} min',
    'unit.chars': '{n} chars',
    'unit.api': 'API',
    'unit.years': '{n} years',
    'unit.yearsOne': '{n} year',

    'toc.aria': 'Contents',
    'toc.count': 'Contents / {n}',
    'toc.openAria': 'Open page contents',
    'toc.title': 'Page contents',
    'toc.openArticleAria': 'Open article contents',
    'toc.articleTitle': 'Article contents',

    'doc.home': 'CBA.LI — Code·Build·Archive',
    'doc.discover': 'Discover · CBA.LI',
    'doc.posts': 'All Posts · CBA.LI',
    'doc.search': 'Search · CBA.LI',
    'doc.biliurl': 'BiliURL · CBA.LI',
    'doc.category': 'Category: {category} · CBA.LI',
    'doc.tag': 'Tag: {tag} · CBA.LI',
    'doc.notFound': 'Page not found · CBA.LI',
    'notFound.label': 'Page not found',
    'notFound.title': 'Nothing here',
    'notFound.sub': 'This address does not exist, or the page has moved. Head back home, or browse all posts.',
    'notFound.home': 'Back home',

    'home.hero.aria': 'Site introduction',
    'home.hero.k1': 'Code (code & logic)',
    'home.hero.k2': 'Build (build & create)',
    'home.hero.k3': 'Archive (archive & preserve)',
    'home.hero.k4': 'Life & Ideas (life & inspiration)',
    'home.hero.t1a': 'Put ideas',
    'home.hero.t1b': 'on a grid',
    'home.hero.t2a': 'Read',
    'home.hero.t2b': 'with rhythm',
    'home.posts.sub': 'A few picks by theme—start with any of them.',
    'home.posts.h1a': 'Featured',
    'home.posts.h1b': 'Posts',
    'home.posts.prev': 'Previous post',
    'home.posts.read': 'Read this post',
    'home.posts.next': 'Next post',
    'home.posts.view': 'View: {title}',
    'home.posts.meta': '{cat} · {date} · {min} min',
    'home.topics.sub': 'Three categories, one author, one thread.',
    'home.topics.h1a': 'What I write',
    'home.topics.h1b': 'Why I write',
    'home.topics.cta': 'Browse by tag',
    'home.services.notes.a': 'Notes',
    'home.services.notes.b': 'Thinking',
    'home.services.notes.d': 'Recording the trial and error of coding, designing and reading—write it clearly first, then draw conclusions.',
    'home.services.resources.a': 'Resources',
    'home.services.resources.b': 'Lists',
    'home.services.resources.d': 'Practical resources, methods and references for typography, fonts, grids and front-end craft.',
    'home.services.works.a': 'Works',
    'home.services.works.b': 'Projects',
    'home.services.works.d': 'Sites, interfaces and experiments I built, including the trade-offs along the way.',
    'home.services.view': 'View “{name}”',
    'home.stats.write1': 'Keep writing',
    'home.stats.write2': 'to think clearly',
    'home.stats.posts': 'Posts',
    'home.stats.chars': 'Total words',
    'home.stats.years': 'Years writing',
    'home.quotes.aria': 'Post excerpts',
    'home.about.sub': 'A solo-run site—not updated often, but every post has been revised three times.',
    'home.about.h1a': 'About',
    'home.about.h1b': 'this site',
    'home.about.text': 'I work on front-end and editorial design, treating the web like typography: grid first, type scale second, content last. This blog records my back-and-forth between the two.',
    'home.about.toolsAria': 'Tools and topics',
    'home.tools.grid': 'Grid systems',
    'home.tools.typography': 'Chinese typography',
    'home.tools.motion': 'CSS motion',
    'home.tools.a11y': 'Accessibility',
    'home.tools.reading': 'Reading experience',
    'home.sub.sub': 'Roughly one or two new posts a month. No ads; unsubscribe anytime.',
    'home.sub.h1a': 'Subscribe',
    'home.sub.h1b': 'to updates',
    'home.sub.location': 'Hunan, China',
    'home.sub.reply': 'Usually replies within two days',
    'home.sub.tz': 'GMT+8 · Updated irregularly',
    'home.form.name': '01 / Nickname (optional)',
    'home.form.namePlaceholder': 'What should I call you?',
    'home.form.email': '02 / Email',
    'home.form.message': '03 / Suggestions (optional)',
    'home.form.messagePlaceholder': 'Any suggestions or requests?',
    'home.form.send': 'Subscribe',
    'home.form.sending': 'Sending…',
    'home.form.you': 'you',
    'home.form.sentLabel': 'Subscribed',
    'home.form.sentPrefix': 'Got it, ',
    'home.form.sentSuffix': ". You'll hear from me when the next post is out—nothing else.",
    'home.form.again': 'Use another email',
    'home.form.errServer': 'Sending failed, please try again later.',
    'home.form.errNetwork': 'Sending failed, please check your connection and try again.',
    'home.form.botcheck': 'Leave blank',

    'discover.kicker': 'Discover',
    'discover.stats': '{posts} posts · {tags} tags',
    'discover.title': 'Discover',
    'discover.intro': 'Contents on the left; categories, projects, recent posts, tags, links and preferences on the right.',
    'discover.navCategories': 'Categories',
    'discover.navProjects': 'Projects',
    'discover.navRecent': 'Recent',
    'discover.navTags': 'Tags',
    'discover.navSites': 'Links',
    'discover.navPrefs': 'Preferences',
    'discover.secCategories': 'Categories',
    'discover.secProjects': 'Projects',
    'discover.secRecent': 'Recent posts',
    'discover.secTags': 'Tags',
    'discover.secSites': 'Links',
    'discover.secPrefs': 'Preferences',
    'discover.allPosts': 'All {n} posts',
    'projects.biliurl.desc': 'Bilibili direct-link API: one GET request, returns a 302 to the video URL.',
    'prefs.appearanceGroup': 'Appearance',
    'prefs.appearance': 'Appearance',
    'prefs.appearanceDesc': 'Switch between dark and light themes.',
    'prefs.lightModeSwitch': 'Light mode',
    'prefs.themeToggleTitle': 'Toggle light/dark theme',
    'prefs.dark': 'Dark',
    'prefs.light': 'Light',
    'prefs.palette': 'Palette',
    'prefs.paletteDesc': 'Change the site accent color',
    'prefs.language': 'Language',
    'prefs.languageDesc': 'Interface language',
    'prefs.languageGroup': 'Language',
    'palette.teal.aria': 'Teal palette',
    'palette.teal.title': 'Teal · day & night',
    'palette.amber.aria': 'Amber palette',
    'palette.amber.title': 'Amber · day & night',
    'palette.indigo.aria': 'Indigo palette',
    'palette.indigo.title': 'Indigo · day & night',
    'palette.rose.aria': 'Rose palette',
    'palette.rose.title': 'Rose · day & night',

    'posts.kicker': 'Newest first',
    'posts.stats': '{posts} posts · {years} years',
    'posts.sub': 'No subscribe button in the way—this is everything. Grouped by year; click a title to read.',
    'category.sub': 'Posts in this category, newest first.',
    'tag.sub': 'Posts under the same tag usually read well in order.',

    'post.comments': 'Comments',
    'post.share': 'Share',
    'post.shareWeibo': 'Share on Weibo',
    'post.shareX': 'Share on X',
    'post.copyLink': 'Copy link to this post',
    'post.copyTitle': 'Copy link',
    'post.copied': 'Copied',
    'post.pnAria': 'Previous and next posts',
    'post.prev': 'Previous',
    'post.next': 'Next',
    'post.first': 'This is the earliest post',
    'post.latest': 'This is the latest post',
    'post.related': 'Keep reading',
    'code.copyAria': 'Copy code',
    'code.copied': 'Copied',
    'code.expand': 'Expand all {n} lines',
    'code.collapse': 'Collapse code',

    'bili.play': 'Play video',
    'bili.error': 'Could not resolve the video. Check the BiliURL service or network',
    'bili.retry': 'Retry',
    'bili.volume': 'Volume',
    'bili.ctrlPlay': 'Play',
    'bili.ctrlPause': 'Pause',
    'bili.progress': 'Playback progress',
    'bili.mute': 'Mute',
    'bili.unmute': 'Unmute',
    'bili.fullscreen': 'Fullscreen',
    'bili.exitFullscreen': 'Exit fullscreen',
    'bili.unsupported': 'Your browser does not support HTML5 video.',
    'bili.fallback': 'Watch on Bilibili',

    'music.toggleAria': 'Music player',
    'music.title': 'Music',
    'music.panelAria': 'Music player',
    'music.closeAria': 'Close music player',
    'music.closeTitle': 'Close',
    'music.progressAria': 'Playback progress',
    'music.prevAria': 'Previous track',
    'music.nextAria': 'Next track',
    'music.playAria': 'Play',
    'music.pauseAria': 'Pause',
    'music.listAria': 'Playlist',

    'app.kicker': 'Project / BILIURL',
    'app.crumb': 'v{version} · 302 direct link',
    'app.tagline': 'Turn a Bilibili video link into a direct link.',
    'app.lead': 'A self-hosted direct-link API for Bilibili videos. Give it a full video URL and it returns a 302 redirect to the resolved video link—ready for your site, player or automation.',
    'app.actions.demo': 'Live demo',
    'app.actions.api': 'API reference',
    'app.heroCardAria': 'Sample API response',
    'app.sec.demo': 'Live demo',
    'app.sec.features': 'Capabilities',
    'app.sec.api': 'API',
    'app.sec.deploy': 'Deploy',
    'app.form.label': 'Paste a Bilibili video URL',
    'app.form.submit': 'Resolve & play',
    'app.form.check': 'Check service',
    'app.form.note': 'On success the service returns a 302 and the browser follows Location to the direct video link. Direct links expire, so avoid caching them; keep the p parameter in the URL to select a part.',
    'app.copyEndpointAria': 'Copy resolve URL',
    'app.copyEndpointTitle': 'Copy resolve URL',
    'app.status.checking': 'Checking service status…',
    'app.status.online': 'Service online · {cookies} cookies · port {port}',
    'app.status.offline': 'Service unreachable · configure PUBLIC_BILIURL_API or proxy /biliapi and /bilihp',
    'app.status.idle': 'Same-origin API · click “Check service” to verify',
    'app.error.invalid': 'Enter a full Bilibili video URL containing a BV id',
    'app.feat.1.title': 'Direct-link resolve',
    'app.feat.1.desc': 'Takes a full Bilibili video URL and returns a 302 whose Location is the direct video link.',
    'app.feat.2.title': 'Part selection',
    'app.feat.2.desc': 'Reads the p parameter to target a specific part; defaults to part 1.',
    'app.feat.3.title': 'Cookie rotation',
    'app.feat.3.desc': 'Randomly picks one of COOKIE1–COOKIE6; falls back to basic quality when none are set.',
    'app.feat.4.title': 'Health check',
    'app.feat.4.desc': '/bilihp reports service status, loaded cookie count and listening port.',
    'app.feat.5.title': 'Self-hosted',
    'app.feat.5.desc': 'Runs with npm start, Docker or Docker Compose; listens on port 23233 by default.',
    'app.feat.6.title': 'Simple to integrate',
    'app.feat.6.desc': 'One GET request plugs into your site, player or automation.',
    'app.doc.commentHealth': '# Health check',
    'app.doc.commentParse': '# Resolve direct video link',
    'app.doc.parseLabel': 'Resolve',
    'app.doc.healthLabel': 'Health check',
    'app.doc.api0': 'GET parameter',
    'app.doc.api1': ': full Bilibili video URL. Returns 302 with Location set to the direct video link; returns JSON errors on failure.',
    'app.doc.hp0': 'Returns',
    'app.doc.hp1': ', ',
    'app.doc.hp2': ', ',
    'app.doc.hp3': '—used to check whether the service is online and how many cookies are loaded.',
    'app.step.source': 'From source',
    'app.step.docker': 'Docker image',
    'app.step.compose': 'Docker Compose',
  },
};

export function getLang() {
  var l = document.documentElement.dataset.lang || 'zh';
  return l === 'en' ? 'en' : 'zh';
}

export function t(key, vars) {
  var lang = getLang();
  var table = MESSAGES[lang] || MESSAGES.zh;
  var useKey = key;
  if (vars && vars.n === 1 && table[key + 'One'] !== undefined) useKey = key + 'One';
  else if (vars && vars.n === 0 && table[key + 'Zero'] !== undefined) useKey = key + 'Zero';
  var str = table[useKey];
  if (str === undefined) str = table[key];
  if (str === undefined) str = MESSAGES.zh[useKey];
  if (str === undefined) str = MESSAGES.zh[key];
  if (str === undefined) return key;
  if (vars) {
    str = str.replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m;
    });
  }
  return str;
}

export function catLabel(name) {
  var k = CAT_KEY[name];
  return k ? t('cat.' + k) : name;
}

function parseVars(el) {
  var raw = el.dataset ? el.dataset.i18nVars : '';
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function syncLangControls(lang) {
  Array.prototype.forEach.call(document.querySelectorAll('[data-lang-set]'), function (btn) {
    btn.setAttribute('aria-checked', String(btn.dataset.langSet === lang));
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-lang-option]'), function (btn) {
    btn.setAttribute('aria-selected', String(btn.dataset.langOption === lang));
  });
}

export function applyI18n() {
  var lang = getLang();
  var root = document.documentElement;
  root.lang = lang === 'en' ? 'en' : 'zh-CN';

  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
    el.textContent = t(el.dataset.i18n, parseVars(el));
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-cat]'), function (el) {
    el.textContent = catLabel(el.dataset.i18nCat);
  });
  [
    ['aria', 'aria-label'],
    ['title', 'title'],
    ['placeholder', 'placeholder'],
  ].forEach(function (pair) {
    var attr = 'data-i18n-' + pair[0];
    Array.prototype.forEach.call(document.querySelectorAll('[' + attr + ']'), function (el) {
      var key = el.getAttribute(attr);
      if (key) el.setAttribute(pair[1], t(key, parseVars(el)));
    });
  });

  var titleKey = root.dataset.titleKey;
  if (titleKey) {
    var tv = {};
    if (root.dataset.titleVars) {
      try {
        tv = JSON.parse(root.dataset.titleVars);
      } catch (e) {}
    }
    if (root.dataset.titleCat) tv.category = catLabel(root.dataset.titleCat);
    document.title = t(titleKey, tv);
  }
  syncLangControls(lang);
  root.classList.remove('i18n-wait');
  document.dispatchEvent(new CustomEvent('cba:langchange', { detail: { lang: lang } }));
}

export function setLang(lang, persist) {
  var next = lang === 'en' ? 'en' : 'zh';
  document.documentElement.dataset.lang = next;
  if (persist) {
    try {
      localStorage.setItem('cba-lang', next);
    } catch (e) {}
  }
  applyI18n();
  return next;
}
