import { t, applyI18n, setLang, catLabel } from './i18n.js';

/* ============================================================
   CBA 博客 — 交互
   1. 网格计算：--u / --gut / --cols / --rows，宽屏钉屏、窄屏流式
   2. 盒子描边绘制、滚动驱动
   3. 首页：精选轮播 / 栏目轮换 / 摘录滚动 / 逐字点亮
   4. 文章：目录高亮 / 阅读进度
   ============================================================ */
(function () {
  'use strict';

  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b === undefined ? 1 : b, Math.max(a || 0, v)); }
  function replay(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function closeLangSelect(sel) {
    if (!sel) return;
    sel.classList.remove('open');
    var tr = $('[data-lang-trigger]', sel);
    if (tr) tr.setAttribute('aria-expanded', 'false');
    var menu = $('[data-lang-menu]', sel);
    if (menu) menu.hidden = true;
  }

  /* ---------------- 背景 ---------------- */
  var bgMod = null, bgLoading = null;
  function bgEnabled() {
    try { return localStorage.getItem('cba-bg') !== 'off'; } catch (e) { return true; }
  }
  function normBgScene(v) {
    return v === 'ghost' || v === 'orb' ? v : 'pond';
  }
  function bgScene() {
    try { return normBgScene(localStorage.getItem('cba-bg-scene')); } catch (e) { return 'pond'; }
  }
  function currentBgScene() {
    return normBgScene(root.dataset.bgScene);
  }
  function syncBgControls(on, scene) {
    $$('[data-bg-toggle]').forEach(function (b) {
      b.setAttribute('aria-checked', String(on));
      b.setAttribute('aria-pressed', String(on));
      var label = $('[data-bg-label]', b);
      if (label) label.textContent = t(on ? 'prefs.bgOn' : 'prefs.bgOff');
    });
    $$('[data-bg-scene-set]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.bgSceneSet === scene));
    });
  }
  function loadBackground() {
    if (bgMod) return Promise.resolve(bgMod);
    if (bgLoading) return bgLoading;
    bgLoading = import('./background.js').then(
      function (m) {
        bgMod = m;
        bgLoading = null;
        return m;
      },
      function (err) {
        bgLoading = null;
        throw err;
      }
    );
    return bgLoading;
  }
  function applyBackground(on, persist, scene) {
    on = !!on;
    scene = scene ? normBgScene(scene) : bgScene();
    root.dataset.bg = on ? 'on' : 'off';
    root.dataset.bgScene = scene;
    syncBgControls(on, scene);
    if (persist) {
      try {
        localStorage.setItem('cba-bg', on ? 'on' : 'off');
        localStorage.setItem('cba-bg-scene', scene);
      } catch (e) {}
    }
    if (on) {
      loadBackground().then(function (m) {
        if (root.dataset.bg === 'off') return;
        m.startBackground(currentBgScene());
      }).catch(function () {});
    } else if (bgMod) {
      bgMod.stopBackground();
    }
  }

  /* ---------------- 主题与配色 ---------------- */
  var PALETTES = ['teal', 'amber', 'indigo', 'rose'];
  function themeName() { return root.dataset.theme === 'light' ? 'light' : 'dark'; }
  function paletteName() {
    var p = root.dataset.palette || 'teal';
    return PALETTES.indexOf(p) >= 0 ? p : 'teal';
  }
  function syncThemeColor() {
    // ClientRouter 换页会替换 head 里的 meta，始终查询当前节点
    var meta = $('[data-theme-color]');
    if (!meta) return;
    var bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (bg) meta.setAttribute('content', bg);
  }
  function syncPaletteControls(p) {
    $$('[data-palette-set]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.dataset.paletteSet === p));
    });
  }
  function applyPalette(p, persist) {
    if (PALETTES.indexOf(p) < 0) p = 'teal';
    root.dataset.palette = p;
    syncPaletteControls(p);
    if (persist) {
      try { localStorage.setItem('cba-palette', p); } catch (e) {}
    }
    if (bgMod) bgMod.syncPalette();
    syncThemeColor();
  }
  function syncThemeControls(theme) {
    var light = theme === 'light';
    $$('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(light));
      if (b.getAttribute('role') === 'switch') b.setAttribute('aria-checked', String(light));
      var label = $('[data-theme-label]', b);
      if (label) label.textContent = t(light ? 'prefs.light' : 'prefs.dark');
    });
  }
  function applyTheme(t, persist) {
    var changed = root.dataset.theme !== t;
    root.dataset.theme = t;
    syncThemeControls(t);
    syncThemeColor();
    if (persist) {
      try { localStorage.setItem('cba-theme', t); } catch (e) {}
    }
    if (bgMod) bgMod.setTheme(t === 'light', changed ? 560 : 0);
    if (artalkMod) artalkMod.updateArtalkTheme();
  }
  applyPalette(paletteName(), false);
  applyTheme(themeName(), false);
  applyI18n();
  applyBackground(bgEnabled(), false);
  // 偏好设置里的开关、配色与语言选项按需渲染，用事件委托兼容 ClientRouter 换页
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var sel = target.closest('[data-lang-select]');
    if (!sel) {
      $$('.lang-select.open').forEach(closeLangSelect);
    }
    var ltrigger = target.closest('[data-lang-trigger]');
    if (ltrigger) {
      var box = ltrigger.closest('[data-lang-select]');
      var isOpen = box.classList.contains('open');
      $$('.lang-select.open').forEach(function (other) {
        if (other !== box) closeLangSelect(other);
      });
      if (isOpen) {
        closeLangSelect(box);
      } else {
        box.classList.add('open');
        ltrigger.setAttribute('aria-expanded', 'true');
        var menu = $('[data-lang-menu]', box);
        if (menu) menu.hidden = false;
      }
      return;
    }
    var lopt = target.closest('[data-lang-option]');
    if (lopt) {
      var box2 = lopt.closest('[data-lang-select]');
      switchContentLang(lopt.dataset.langOption);
      syncThemeControls(themeName());
      syncBgControls(root.dataset.bg !== 'off', currentBgScene());
      closeLangSelect(box2);
      var tr = box2 && $('[data-lang-trigger]', box2);
      if (tr) tr.focus();
      return;
    }
    var lbtn = target.closest('[data-lang-set]');
    if (lbtn) {
      switchContentLang(lbtn.dataset.langSet);
      syncThemeControls(themeName());
      syncBgControls(root.dataset.bg !== 'off', currentBgScene());
      return;
    }
    var btn = target.closest('[data-theme-toggle]');
    if (btn) {
      applyTheme(themeName() === 'light' ? 'dark' : 'light', true);
      return;
    }
    var bgb = target.closest('[data-bg-toggle]');
    if (bgb) {
      applyBackground(!bgEnabled(), true);
      return;
    }
    var bgscene = target.closest('[data-bg-scene-set]');
    if (bgscene) {
      applyBackground(root.dataset.bg !== 'off', true, bgscene.dataset.bgSceneSet);
      return;
    }
    var pbtn = target.closest('[data-palette-set]');
    if (pbtn) applyPalette(pbtn.dataset.paletteSet, true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = $$('.lang-select.open');
    if (!open.length) return;
    e.stopImmediatePropagation();
    open.forEach(function (sel) {
      closeLangSelect(sel);
      var tr = $('[data-lang-trigger]', sel);
      if (tr) tr.focus();
    });
  });
  // 用户没手动选过时，跟随系统切换
  try {
    var mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', function (e) {
      if (!localStorage.getItem('cba-theme')) applyTheme(e.matches ? 'light' : 'dark', false);
    });
  } catch (e) {}

  /* ---------------- 语言切换：中文根路径 <-> 英文 /en 路径 ---------------- */
  function switchContentLang(lang) {
    var next = lang === 'en' ? 'en' : 'zh';
    var cur = location.pathname === '/en' || location.pathname.startsWith('/en/') ? 'en' : 'zh';
    if (next === cur) {
      setLang(next, true);
      return;
    }
    var rest = location.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
    // 应用宣传页等只有中文版的页面，只切界面文案，不改路径
    if (/^\/apps(\/|$)/.test(rest)) {
      setLang(next, true);
      return;
    }
    var dest = next === 'en' ? (rest === '/' ? '/en/' : '/en' + rest) : rest;
    location.href = dest + location.search + location.hash;
  }

  /* ---------------- 剪贴板 ---------------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  }


  // 索引页：作为当前页面上的覆盖层弹出，不切换路由、不重播当前页动画
  var discoverBtn = $('.discover-btn');
  var discoverOverlayTimer = null;
  var discoverLastFocus = null;

  function getDiscoverOverlay() {
    return $('#discover-overlay');
  }

  var prefetchedPages = {};
  var pageHtmlCache = {};
  var pagePrefetching = {};
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  function pageCacheKey(url) {
    return url.origin + url.pathname + url.search;
  }

  function htmlResponse(html) {
    return new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  // 预取页面 HTML 到内存缓存；ClientRouter 的 fetch 命中缓存时直接返回，不再等网络
  if (nativeFetch) {
    window.fetch = function (input, init) {
      try {
        var method = init && init.method ? String(init.method).toUpperCase() : 'GET';
        if (method === 'GET') {
          var raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input && input.url;
          if (raw) {
            var url = new URL(raw, location.href);
            if (url.origin === location.origin) {
              var key = pageCacheKey(url);
              var cached = pageHtmlCache[key];
              if (cached && Date.now() - cached.at < 60000) {
                return Promise.resolve(htmlResponse(cached.html));
              }
              if (pagePrefetching[key]) {
                return pagePrefetching[key].then(function () {
                  var fresh = pageHtmlCache[key];
                  return fresh ? htmlResponse(fresh.html) : nativeFetch(input, init);
                });
              }
            }
          }
        }
      } catch (e) {}
      return nativeFetch(input, init);
    };
  }

  function prefetchPage(href) {
    if (!href || !nativeFetch) return;
    try {
      var url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      url.hash = '';
      var key = pageCacheKey(url);
      if (pagePrefetching[key]) return;
      var existing = pageHtmlCache[key];
      if (existing && Date.now() - existing.at < 50000) return;
      prefetchedPages[key] = 1;
      var req = nativeFetch(key, { headers: { Accept: 'text/html' } })
        .then(function (res) {
          var ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!res.ok || ct.indexOf('text/html') < 0) throw new Error('not html');
          return res.text();
        })
        .then(function (html) {
          pageHtmlCache[key] = { html: html, at: Date.now() };
          delete pagePrefetching[key];
        })
        .catch(function () {
          delete prefetchedPages[key];
          delete pagePrefetching[key];
        });
      pagePrefetching[key] = req;
    } catch (e) {}
  }

  function prefetchOverlayArticles(overlay) {
    if (navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''))) return;
    var links = $$('a[href]', overlay).filter(function (a) {
      try {
        return /\/posts\/[^/]+/.test(new URL(a.href, location.href).pathname);
      } catch (e) {
        return false;
      }
    });
    var run = function () { links.slice(0, 10).forEach(function (a) { prefetchPage(a.href); }); };
    if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 400 });
    else setTimeout(run, 150);
  }

  ['pointerover', 'focusin', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href]');
      if (a) prefetchPage(a.href);
    }, { passive: true });
  });

  var prefetchIO = null;
  function setupLinkPrefetch() {
    if (prefetchIO) { prefetchIO.disconnect(); prefetchIO = null; }
    if (!('IntersectionObserver' in window)) return;
    if (navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''))) return;
    var links = $$('#page a[href]');
    if (!links.length) return;
    prefetchIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        prefetchIO.unobserve(entry.target);
        prefetchPage(entry.target.href);
      });
    }, { rootMargin: '220px 0px' });
    links.forEach(function (a) { prefetchIO.observe(a); });
  }

  function openDiscoverOverlay() {
    var overlay = getDiscoverOverlay();
    if (!overlay) return;
    if (discoverOverlayTimer) {
      clearTimeout(discoverOverlayTimer);
      discoverOverlayTimer = null;
    }
    discoverLastFocus = document.activeElement;
    overlay.hidden = false;
    root.classList.add('disc-open');
    root.style.overflow = '';
    layoutDiscover();
    if (!overlay.dataset.bound) {
      overlay.dataset.bound = '1';
      var scroller = $('.disc-overlay-inner', overlay);
      if (scroller) scroller.addEventListener('scroll', queue, { passive: true });
    }
    void overlay.offsetWidth;
    overlay.classList.add('open');
    discLock = null;
    updateDiscover();
    applyHeaderState();
    prefetchOverlayArticles(overlay);
    var first = $('a, button', overlay);
    if (first && first.focus) {
      try { first.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function closeDiscoverOverlay(immediate) {
    var overlay = getDiscoverOverlay();
    if (!overlay) return;
    if (!overlay.classList.contains('open')) {
      overlay.hidden = true;
    } else {
      overlay.classList.remove('open');
    }
    root.classList.remove('disc-open');
    root.style.overflow = '';
    applyHeaderState();
    if (immediate) {
      overlay.hidden = true;
      var scroller = $('.disc-overlay-inner', overlay);
      if (scroller) scroller.scrollTop = 0;
      return;
    }
    if (overlay.classList.contains('open')) return;
    if (discoverOverlayTimer) clearTimeout(discoverOverlayTimer);
    discoverOverlayTimer = setTimeout(function () {
      discoverOverlayTimer = null;
      if (!overlay.classList.contains('open')) {
        overlay.hidden = true;
        var sc = $('.disc-overlay-inner', overlay);
        if (sc) sc.scrollTop = 0;
      }
    }, 820);
    if (discoverLastFocus && discoverLastFocus.focus) {
      try { discoverLastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-open-discover]') : null;
    if (!btn) return;
    e.preventDefault();
    openDiscoverOverlay();
  });
  if (discoverBtn) {
    discoverBtn.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (root.classList.contains('disc-open')) {
        e.preventDefault();
        e.stopPropagation();
        closeDiscoverOverlay();
        return;
      }
      if (!getDiscoverOverlay()) return;
      e.preventDefault();
      e.stopPropagation();
      openDiscoverOverlay();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (prefsOpen) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closePrefs();
      return;
    }
    if (root.classList.contains('disc-open')) {
      e.preventDefault();
      closeDiscoverOverlay();
    }
  });

  var G = {};
  var K = {};
  function refreshK() {
    K = {};
    $$('[data-k]').forEach(function (el) { (K[el.dataset.k] = K[el.dataset.k] || []).push(el); });
  }
  refreshK();
  function A(k, r1, c1, r2, c2, i) {
    var el = K[k] && K[k][i || 0];
    if (el) el.style.gridArea = r1 + ' / ' + c1 + ' / ' + r2 + ' / ' + c2;
  }
  function box(el, x, y, w, h) {
    if (!el) return;
    var u = G.u;
    el.style.left = (x * u - 1) + 'px';
    el.style.top = (y * u - 1) + 'px';
    el.style.width = (w * u + 1) + 'px';
    el.style.height = (h * u + 1) + 'px';
  }

  // 当前页面的可变状态：PJAX 换页后统一重查绑定
  var home = null;
  var work = null, shot = null, thumbs = null, POSTS = [], pIdx = -1;
  var rot = null, squares = null, sIdx = 0, rotTimer = null;
  var quotes = null, track = null, qN = 0, qIdx = 0, qTimer = null;
  var words = [], wordsEl = null;
  var hero = null, about = null, wl = null, wr = null, labels = [], prog = null, progTick = null;
  var prose = null, tocLinks = [], tocBox = null, tocBtn = null, tocBackdrop = null;
  var revealIO = null, tocIO = null, counters = [];
  var discLinks = [], discSections = [], discLock = null;
  var appAbort = null, appSeq = 0;
  var statusAbort = null, statusTimer = null, statusSeq = 0, statusCloseDrawer = null;
  var aboutClockTimer = null, aboutStatusTimer = null, aboutAbort = null, aboutSeq = 0;
  var lzAbort = null;
  var biliMod = null, biliLoading = null;
  var artalkMod = null, artalkLoading = null, artalkIO = null;
  var musicMod = null, musicLoading = null, musicPendingToggle = false;

  /* ---------------- 网格 ---------------- */
  function layout() {
    var W = root.clientWidth;
    var H = Math.min(innerHeight, root.clientHeight || innerHeight, screen.height || innerHeight);
    var flow = W <= 860;
    if (flow && G.flow && G.W === W) H = G.H; // 手机地址栏收放时行数保持稳定

    var u = flow ? 56 : 75;
    var C = Math.max(5, Math.floor((W - 2 * (flow ? 16 : 45)) / u));
    var gut = Math.floor((W - C * u) / 2);
    var R = Math.max(flow ? 11 : 8, Math.floor(H / u));
    G = { W: W, H: H, flow: flow, u: u, C: C, R: R };

    root.classList.toggle('F', flow);
    root.classList.toggle('L', !flow);
    root.classList.toggle('snap', !flow && !!home);

    var s = root.style;
    s.setProperty('--u', u + 'px');
    s.setProperty('--gut', gut + 'px');
    s.setProperty('--cols', C);
    s.setProperty('--rows', R);
    s.setProperty('--mt', Math.max(2, Math.floor((R - 4) / 2)));

    // 正文栏宽：目标约 660px，按单元格取整，让边框落在网格线上
    var read = clamp(Math.round(660 / u), 6, Math.max(6, C - 6));
    s.setProperty('--read', read);
    s.setProperty('--head', Math.min(C, read + 4));
    // 浮动搜索面板宽度：整格，且与总列数同奇偶，居中后左右边正好压列线
    var sfCols = flow ? C : read + ((C - read) % 2);
    if (sfCols > C) sfCols = C;
    s.setProperty('--sf-cols', sfCols);

    // 文章内容区：从第 1 列开始，最宽 12 格；窄桌面 / 移动端目录收起后铺满整行
    var artCols = C;
    if (!flow && W > 989) artCols = Math.min(12, Math.max(1, C - 4));
    s.setProperty('--art-line', artCols + 1);
    s.setProperty('--art-w', artCols * u + 'px');

    // 右下角悬浮按钮（返回顶部 / 目录）底部对齐到最近一条水平格线
    var cornerLine = Math.floor((innerHeight - 8) / u) * u;
    s.setProperty('--corner-b', Math.max(0, innerHeight - cornerLine) + 'px');

    if (!home) {
      layoutDiscover();
      layoutApp();
      return;
    }

    $$('[data-k]').forEach(function (el) { el.style.gridArea = ''; });
    $$('[data-rows], [data-snap]').forEach(function (el) { el.style.height = ''; });

    var big = C >= 15, top = R >= 11 ? 5 : 4;
    var fc = flow ? (C % 2 ? 3 : 4) : big ? (C % 2 ? 5 : 6) : (C % 2 ? 5 : 4);
    var fc0 = (C - fc) / 2 + 1;
    var form = $('#fg-form');
    var cap = form && form.dataset.sitekey ? 1 : 0;
    var turnstile = $('[data-turnstile]');
    if (turnstile) turnstile.hidden = !cap;

    if (!flow) {
      /* 主视觉 */
      var fr0 = Math.max(2, Math.floor((R - fc) / 2) + 1), fr1 = fr0 + fc;
      var wr = fr0 + Math.floor(fc / 2) - 1;
      var ls = big ? 2 : 1, le = big ? C : C + 1;
      A('frame', fr0, fc0, fr1, fc0 + fc); A('i-frame', fr0, fc0, fr1, fc0 + fc);
      A('tl', fr0, ls, fr0 + 1, fc0); A('tr', fr0, fc0 + fc, fr0 + 1, le);
      A('bl', fr1 - 1, ls, fr1, fc0); A('br', fr1 - 1, fc0 + fc, fr1, le);
      A('wl', wr, big ? 3 : 1, wr + 2, fc0);
      A('wr', wr, fc0 + fc, wr + 2, big ? C - 1 : C + 1);
      A('i-word', wr, 1, wr + 2, C + 1);

      /* 精选文章 */
      var Aw = big ? 5 : 3, T = C >= 17 ? 5 : C >= 12 ? 4 : 3;
      var sh0 = 1 + Aw, sh1 = C - T;
      A('w-head', top - 2, 1, top, C - 2); A('w-cta', top - 1, C - 2, top, C + 1);
      A('p-orb', top, 1, R - 1, sh0); A('p-shot', top, sh0, R - 1, sh1);
      A('p-thumbs', top, sh1, R - 1, sh1 + 1); A('p-text', top, sh1 + 1, R - 1, C + 1);
      A('b-prev', R - 1, 1, R, 2); A('b-link', R - 1, 2, R, 3);
      A('b-name', R - 1, 3, R, C); A('b-next', R - 1, C, R, C + 1);
      placeMock(sh1 - sh0, R - 1 - top);

      /* 栏目 */
      var hasQ = R >= 10, sEnd = hasQ ? R - 2 : R;
      var RW = big ? 6 : 4, SW = big ? 6 : 4, sw2 = SW / 2;
      var q1 = Math.floor((sEnd - top) / 2);
      A('s-head', top - 2, 1, top, C - 2); A('s-cta', top - 1, C - 2, top, C + 1);
      A('rot', top, 1, sEnd, 1 + RW); A('s-orb', top, 1 + RW, sEnd, C + 1 - SW);
      A('st', top, C + 1 - SW, top + q1, C + 1 - sw2, 0);
      A('st', top, C + 1 - sw2, top + q1, C + 1, 1);
      A('st', top + q1, C + 1 - SW, sEnd, C + 1 - sw2, 2);
      A('st', top + q1, C + 1 - sw2, sEnd, C + 1, 3);
      var q = K.quotes && K.quotes[0];
      if (q) {
        q.hidden = !hasQ;
        A('quotes', R - 2, 1, R, C + 1);
        q.style.setProperty('--cw', big ? 6 : 5);
      }

      /* 关于 */
      var OW = big ? 5 : 4, toolN = K.tool && K.tool.length ? K.tool.length : 8;
      var base = Math.floor(C / toolN), rest = C % toolN, c = 1;
      A('a-head', top - 2, 1, top, C + 1);
      A('a-text', top, 1, R - 1, C + 1 - OW); A('a-orb', top, C + 1 - OW, R - 1, C + 1);
      var sum = K['a-text'] && K['a-text'][0];
      if (sum) {
        var asCols = C - OW, asRows = R - 1 - top;
        // 右侧为 4 列 × 2 行信息格；选使右栏列数为 4 的倍数的最窄时钟栏
        var clockMin = 2;
        var asSplit = clockMin, asGridCols = asCols - asSplit;
        for (var sp = clockMin; sp <= asCols - 4; sp++) {
          if ((asCols - sp) % 4 === 0) { asSplit = sp; asGridCols = asCols - sp; break; }
        }
        if (asGridCols % 4 !== 0) {
          asSplit = Math.max(2, asCols - 4);
          asGridCols = asCols - asSplit;
        }
        var asRowA = Math.ceil(asRows / 2), asRowB = asRows - asRowA;
        sum.classList.toggle('is-compact', asRows < 4);
        sum.classList.toggle('is-narrow', asSplit <= 2);
        sum.classList.toggle('is-dense', asGridCols / 4 < 2);
        sum.style.setProperty('--as-cols', asCols);
        sum.style.setProperty('--as-rows', asRows);
        sum.style.setProperty('--as-row-a', asRowA);
        sum.style.setProperty('--as-row-b', asRowB);
        sum.style.setProperty('--as-split', asSplit);
      }
      K.tool && K.tool.forEach(function (t, i) {
        var w = base + (i < rest ? 1 : 0);
        A('tool', R - 1, c, R, c + w, i);
        c += w;
      });

      /* 订阅 */
      var A2 = big ? 5 : 4, F = big ? 5 : 4, gap = big ? 1 : 0;
      var FR = R - 1 - top;
      var minFields = 4 + cap; // 昵称 + 邮箱 + 建议 + 发送按钮（+ Turnstile）
      var compact = FR < minFields;
      A('c-head', top - 2, 1, top, C + 1);
      A('box1', top, 1, top + 2, 1 + A2); A('box2', Math.max(top + 2, R - 3), 1, R - 1, 1 + A2);
      A('c-orb', top, 1 + A2 + gap, R - 1, C + 1 - F - gap);
      A('form', top, C + 1 - F, R - 1, C + 1);
      A('f-copy', R - 1, 1, R, 4); A('f-priv', R - 1, 4, R, 6);
      A('f-terms', R - 1, 6, R, 8); A('f-credit', R - 1, C - 2, R, C + 1);
      var nameField = $('[data-name-field]');
      if (nameField) nameField.hidden = false;
      if (form) {
        form.classList.toggle('compact', compact);
        form.style.setProperty('--msg', compact ? 1 : Math.max(1, FR - cap - 3));
        form.style.setProperty('--fr', FR);
        form.style.setProperty('--frow', compact ? (FR * G.u) / minFields + 'px' : '');
      }
    } else {
      /* 窄屏主视觉 */
      var sumFlow = K['a-text'] && K['a-text'][0];
      if (sumFlow) {
        sumFlow.classList.toggle('odd-cols', C % 2 !== 0);
        sumFlow.classList.remove('is-compact', 'is-narrow', 'is-dense');
      }
      $$('[data-k="tool"]').forEach(function (el, i) {
        el.style.gridColumn = 'span ' + (i % 2 === 0 ? Math.ceil(C / 2) : Math.floor(C / 2));
      });
      var mf0 = Math.max(5, Math.floor((R - fc) / 2) + 1), half = Math.ceil(C / 2) + 1;
      s.setProperty('--hrows', Math.max(R, mf0 + fc + 3));
      A('tl', 2, 1, 3, half); A('tr', 2, half, 3, C + 1);
      A('wl', mf0 - 2, 1, mf0, C + 1);
      A('frame', mf0, fc0, mf0 + fc, fc0 + fc);
      A('wr', mf0 + fc, 1, mf0 + fc + 2, C + 1);
      A('bl', mf0 + fc + 2, 1, mf0 + fc + 3, C + 1);
      A('br', mf0 + fc + 3, 1, mf0 + fc + 4, C + 1);
      var ir = Math.max(2, Math.floor((R - fc) / 2) + 1);
      A('i-frame', ir, fc0, ir + fc, fc0 + fc);
      A('i-word', ir + fc / 2 - 1, 1, ir + fc / 2 + 1, C + 1);
      placeMock(C, 4);
      var qq = K.quotes && K.quotes[0];
      if (qq) { qq.hidden = false; qq.style.setProperty('--cw', C); }
      var nf = $('[data-name-field]');
      if (nf) nf.hidden = false;
      if (form) {
        form.classList.remove('compact');
        form.style.removeProperty('--frow');
        form.style.setProperty('--msg', 3);
        form.style.setProperty('--fr', 6 + cap);
      }
      $$('[data-rows]').forEach(function (el) {
        el.style.height = (+el.dataset.rows * u + (el.matches('.b, .quotes') ? 1 : 0)) + 'px';
      });
      snapFlow();
    }
  }

  // 索引页：PC 左侧目录固定 4 格 + 右侧内容；<=989px 目录收进右下角抽屉（与文章目录共用 .toc）
  function layoutDiscover() {
    var wrap = $('.disc-wrap');
    if (!wrap) return;
    var u = G.u, C = G.C;
    var nav = $('.disc-nav', wrap), main = $('.disc-main', wrap);
    wrap.style.gridTemplateColumns = 'repeat(' + C + ', var(--u))';
    wrap.style.width = (C * u) + 'px';
    wrap.style.marginLeft = 'var(--gut)';
    if (innerWidth <= 989) {
      if (nav) { nav.style.gridColumn = ''; nav.style.gridRow = ''; }
      if (main) {
        main.style.gridColumn = '1 / span ' + C;
        main.style.gridRow = '1';
      }
    } else {
      // 左侧目录固定 4 格，目录右侧留出 2 格空白，再开始右侧内容
      var navCols = 4, gapCols = 2;
      var mainStart = navCols + gapCols + 1;
      var mainCols = Math.max(1, C - navCols - gapCols);
      if (nav) {
        nav.style.gridColumn = '1 / span ' + navCols;
        nav.style.gridRow = '1';
      }
      if (main) {
        main.style.gridColumn = mainStart + ' / span ' + mainCols;
        main.style.gridRow = '1';
      }
    }
  }

  // 应用宣传页：Hero / 接口文档按当前列数左右分栏，能力卡片按 3 列或 2 列排布
  function layoutApp() {
    var page = $('.app-page');
    if (!page) return;
    var C = G.C, flow = G.flow;
    var heroL = flow ? C : Math.min(C - 4, Math.max(6, Math.round(C * 0.58)));
    var heroR = flow ? C : Math.max(1, C - heroL);
    var docsL = flow ? C : Math.min(C - 5, Math.max(6, Math.round(C * 0.58)));
    var docsR = flow ? C : Math.max(1, C - docsL);
    var featCols = flow ? C : C >= 12 ? Math.floor(C / 3) : Math.floor(C / 2);
    var ascControls = flow ? C : Math.min(C - 5, Math.max(5, Math.round(C * 0.42)));
    var ascPreview = flow ? C : C - ascControls;
    var trioCols = flow || C < 12 ? C : Math.floor(C / 3);
    $$('[data-app-span]', page).forEach(function (el) {
      var kind = el.dataset.appSpan;
      var span = C;
      if (kind === 'hero-l') span = heroL;
      else if (kind === 'hero-r') span = heroR;
      else if (kind === 'docs-l') span = docsL;
      else if (kind === 'docs-r') span = docsR;
      else if (kind === 'asc-controls') span = ascControls;
      else if (kind === 'asc-preview') span = ascPreview;
      else if (kind === 'lz-main') span = flow ? C : Math.min(C - 4, Math.max(6, Math.round(C * 0.6)));
      else if (kind === 'lz-side') span = flow ? C : C - Math.min(C - 4, Math.max(6, Math.round(C * 0.6)));
      else if (kind === 'feat') span = featCols;
      else if (kind === 'trio') span = trioCols;
      else if (kind === 'foot-copy') span = flow ? C : 3;
      else if (kind === 'foot-link') span = flow ? Math.max(2, Math.floor(C / 2)) : 2;
      el.style.gridColumn = 'span ' + span;
    });
  }

  function placeMock(S, P) {
    // 预览卡：两侧各留出一格边距，右下角再叠一台手机预览
    var mc = Math.max(2, S >= 6 ? S - 2 : S - 1);
    var mr = Math.max(1, Math.min(3, P - 1, mc - 1));
    var mx = Math.floor((S - mc) / 2);
    // 大预览卡比居中位置再上移一格
    var my = Math.max(0, Math.floor((P - mr) / 2) - 1);
    box($('[data-mock]'), mx, my, mc, mr);
    var phone = $('[data-phone]');
    if (phone) {
      var px = Math.min(S - 1, mx + mc - 1);
      var py = Math.min(my + mr - 1, Math.max(0, P - 2));
      box(phone, px, py, 1, 2);
    }
  }

  // 窄屏：文字块向上取整到整格，保证下方内容仍在网格上
  function snapFlow() {
    if (!G.flow) return;
    $$('[data-snap]').forEach(function (el) {
      el.style.height = '';
      var b = el.matches('.b, .quotes') ? 1 : 0;
      var h = el.getBoundingClientRect().height - b;
      el.style.height = (Math.max(1, Math.ceil((h - 0.5) / G.u)) * G.u + b) + 'px';
    });
  }

  layout();
  root.classList.add('layout-ready');

  /* ---------------- 开场 ---------------- */
  var intro = $('.intro');
  if (root.classList.contains('js-intro') && intro) {
    var letters = $$('.intro-word span', intro);
    var finished = false, leaving = false;
    var done = function () {
      if (finished) return;
      finished = true;
      root.classList.remove('js-intro');
      intro.remove();
      try { sessionStorage.setItem('cba-intro', '1'); } catch (e) {}
      startDraw();
    };
    var leave = function () {
      if (leaving) return;
      leaving = true;
      intro.classList.add('out');
      setTimeout(done, 650);
    };
    intro.addEventListener('click', leave);
    requestAnimationFrame(function () {
      intro.classList.add('in');
      setTimeout(function () {
        if (leaving) return;
        var gap = Math.min(64, innerWidth / (letters.length + 3)), cx = innerWidth / 2;
        letters.forEach(function (l, i) {
          var r = l.getBoundingClientRect();
          l.style.transform = 'translateX(' + (cx + (i - (letters.length - 1) / 2) * gap - (r.left + r.width / 2)) + 'px)';
        });
        setTimeout(leave, 420);
      }, 360 + letters.length * 35);
    });
    setTimeout(done, 4200);
  } else if (intro) {
    intro.remove();
  }

  /* ---------------- 时钟 / 年份 ---------------- */
  var clock = $('[data-clock]');
  if (clock) {
    try {
      var fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: clock.dataset.tz || undefined,
        hour: '2-digit',
        minute: '2-digit'
      });
      var tick = function () { clock.textContent = fmt.format(new Date()); };
      tick();
      setInterval(tick, 15000);
    } catch (e) {}
  }
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------------- 浮动搜索 ---------------- */
  var searchFloat = $('#search-float');
  var searchOpen = false, searchLastFocus = null;
  function openSearch(trigger) {
    if (!searchFloat) return;
    if (prefsOpen) closePrefs(false);
    if (tocBox && tocBox.classList.contains('open')) setToc(false);
    searchLastFocus = trigger || document.activeElement;
    searchFloat.hidden = false;
    searchOpen = true;
    root.style.overflow = 'hidden';
    if (window.__searchFloat && window.__searchFloat.fit) window.__searchFloat.fit();
    if (window.__searchFloat && window.__searchFloat.focus) window.__searchFloat.focus();
    else { var inp = $('#q-float'); if (inp) inp.focus(); }
  }
  function closeSearch() {
    if (!searchFloat || searchFloat.hidden) return;
    searchFloat.hidden = true;
    searchOpen = false;
    root.style.overflow = '';
    if (searchLastFocus && searchLastFocus.focus) searchLastFocus.focus();
  }
  if (searchFloat) {
    $$('[data-search-open]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openSearch(el);
      });
    });
    $$('[data-search-close]', searchFloat).forEach(function (el) {
      el.addEventListener('click', closeSearch);
    });
  }

  /* ---------------- 偏好浮层 ---------------- */
  var prefsFloat = $('#prefs-float');
  var prefsOpen = false, prefsLastFocus = null;
  function syncPrefsButton() {
    $$('[data-prefs-toggle]').forEach(function (b) {
      b.setAttribute('aria-expanded', String(prefsOpen));
    });
  }
  function openPrefs(trigger) {
    if (!prefsFloat) return;
    if (searchOpen) closeSearch();
    prefsLastFocus = trigger || document.activeElement;
    prefsFloat.hidden = false;
    prefsOpen = true;
    root.style.overflow = 'hidden';
    syncPrefsButton();
    var panel = $('.pf-panel', prefsFloat);
    if (panel && panel.focus) {
      try { panel.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function closePrefs(restoreFocus) {
    if (!prefsFloat || prefsFloat.hidden) return;
    $$('.lang-select.open', prefsFloat).forEach(closeLangSelect);
    prefsFloat.hidden = true;
    prefsOpen = false;
    root.style.overflow = root.classList.contains('disc-open') ? 'hidden' : '';
    syncPrefsButton();
    if (restoreFocus !== false && prefsLastFocus && prefsLastFocus.focus) {
      try { prefsLastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var toggle = target.closest('[data-prefs-toggle]');
    if (toggle) {
      e.preventDefault();
      if (prefsOpen) closePrefs();
      else openPrefs(toggle);
      return;
    }
    if (prefsOpen && target.closest('[data-prefs-close]')) closePrefs();
  });

  /* ---------------- 进场 ---------------- */
  function count(el) {
    var to = +el.dataset.count;
    if (RM) { el.textContent = to; return; }
    var t0 = performance.now();
    (function step(t) {
      var p = clamp((t - t0) / 1600);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function initReveal() {
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    counters = $$('[data-count]');
    if (!RM) counters.forEach(function (el) { el.textContent = '0'; });
    if ('IntersectionObserver' in window) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          revealIO.unobserve(e.target);
          e.target.classList.add('in');
          if (e.target.dataset.count) count(e.target);
        });
      }, { rootMargin: '0px 0px -12% 0px' });
      $$('[data-reveal]').concat(counters).forEach(function (el) { revealIO.observe(el); });
    } else {
      $$('[data-reveal]').forEach(function (el) { el.classList.add('in'); });
      counters.forEach(function (el) { el.textContent = el.dataset.count; });
    }
  }

  var drawable = [], drawIO = null;
  function setSlide() {
    var perSection = new Map();
    drawable.forEach(function (el) {
      if (el.classList.contains('drawn')) return;
      var r = el.getBoundingClientRect(), sx;
      if (el.classList.contains('frame') || el.classList.contains('toc-btn') || el.classList.contains('top-btn') ||
          el.classList.contains('music-btn') || el.parentElement.closest('.b') ||
          getComputedStyle(el.parentElement).overflow !== 'visible') sx = 0;
      else if (r.width > innerWidth * 0.6) {
        var sec = el.closest('.sec') || document.body, n = perSection.get(sec) || 0;
        perSection.set(sec, n + 1);
        sx = n % 2 ? 1 : -1;
      } else sx = r.left + r.width / 2 < innerWidth / 2 ? -1 : 1;
      el.style.setProperty('--sx', sx * 56 + 'px');
    });
  }
  function startDraw() {
    if (drawIO) drawable.forEach(function (el) { drawIO.observe(el); });
  }

  /* ---------------- 首页：精选轮播 / 栏目 / 摘录 / 逐字点亮 ---------------- */
  function showPost(i) {
    if (!POSTS.length) return;
    i = (i + POSTS.length) % POSTS.length;
    if (i === pIdx) return;
    var first = pIdx === -1;
    pIdx = i;
    var p = POSTS[i];
    if (shot) shot.style.setProperty('--m-bg', p.bg);
    $$('.mk', shot).forEach(function (mk, j) { mk.classList.toggle('on', j === i); });
    $$('.mp', shot).forEach(function (mp, j) { mp.classList.toggle('on', j === i); });
    var nameEl = $('[data-p-name]');
    if (nameEl) nameEl.textContent = p.name;
    var numEl = $('[data-p-num]');
    if (numEl) numEl.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(POSTS.length).padStart(2, '0');
    var kindEl = $('[data-p-kind]');
    if (kindEl) {
      kindEl.textContent = p.cat
        ? t('home.posts.meta', { cat: catLabel(p.cat), date: p.date, min: p.min })
        : p.meta;
    }
    var t1 = $('[data-p-t1]');
    if (t1) t1.textContent = p.t[0];
    var link = $('[data-p-link]');
    if (link) link.href = p.href;
    $$('button', thumbs).forEach(function (b, j) { b.setAttribute('aria-current', String(j === i)); });
    if (!first && !RM) {
      replay($('[data-p-text]'), 'swap');
      replay($('[data-p-name]'), 'swap');
    }
  }

  function goPost(i) {
    if (!POSTS.length) return;
    i = (i + POSTS.length) % POSTS.length;
    if (!G.flow && work) {
      var top = scrollY + work.getBoundingClientRect().top;
      var span = work.offsetHeight - innerHeight;
      scrollTo({ top: top + span * (i / Math.max(1, POSTS.length - 1)) + 1, behavior: RM ? 'auto' : 'smooth' });
    } else {
      showPost(i);
    }
  }

  var PROJECTS = [
    { a: 'home.projects.biliurl.a', b: 'home.projects.biliurl.b', d: 'projects.biliurl.desc', href: '/apps/biliurl' },
    { a: 'home.projects.lzapi.a', b: 'home.projects.lzapi.b', d: 'projects.lzapi.desc', href: '/apps/lzapi' },
    { a: 'home.projects.iboxapi.a', b: 'home.projects.iboxapi.b', d: 'projects.iboxapi.desc', href: '/apps/iboxapi' },
    { a: 'home.projects.ascify.a', b: 'home.projects.ascify.b', d: 'projects.ascify.desc', href: '/apps/ascify' },
    { a: 'home.projects.status.a', b: 'home.projects.status.b', d: 'projects.status.desc', href: '/status' }
  ];
  function initHome() {
    // 精选轮播
    work = $('.posts'); shot = $('.p-shot'); thumbs = $('[data-p-thumbs]');
    POSTS = []; pIdx = -1;
    var dataEl = $('#post-data');
    if (dataEl) {
      try { POSTS = JSON.parse(dataEl.textContent); } catch (e) { POSTS = []; }
    }
    if (work && POSTS.length) {
      $$('button', thumbs).forEach(function (b) {
        b.addEventListener('click', function () { goPost(+b.dataset.i); });
      });
      var prev = $('[data-p-prev]'), next = $('[data-p-next]');
      if (prev) prev.addEventListener('click', function () { goPost(pIdx - 1); });
      if (next) next.addEventListener('click', function () { goPost(pIdx + 1); });
      showPost(0);
    }

    // 项目轮换
    rot = $('[data-rot]'); squares = $('[data-rot-squares]');
    sIdx = 0;
    if (rot && squares) {
      var rotLink = $('[data-rot-link]');
      var isEn = location.pathname === '/en' || location.pathname.startsWith('/en/');
      var setI18nText = function (el, key) {
        if (!el) return;
        el.setAttribute('data-i18n', key);
        el.textContent = t(key);
      };
      var showProject = function (i) {
        sIdx = (i + PROJECTS.length) % PROJECTS.length;
        var sv = PROJECTS[sIdx];
        var name = t(sv.b);
        setI18nText($('[data-rot-a]'), sv.a);
        setI18nText($('[data-rot-b]'), sv.b);
        setI18nText($('[data-rot-d]'), sv.d);
        if (rotLink) {
          rotLink.setAttribute('href', isEn ? '/en' + sv.href : sv.href);
          rotLink.setAttribute('data-i18n-vars', JSON.stringify({ name: name }));
          rotLink.setAttribute('aria-label', t('home.projects.view', { name: name }));
        }
        $$('button', squares).forEach(function (b, j) {
          b.setAttribute('aria-current', String(j === sIdx));
          b.setAttribute('aria-label', t('home.projects.view', { name: t(PROJECTS[j].b) }));
        });
        if (!RM) replay(rot, 'go');
      };
      var restart = function () {
        clearInterval(rotTimer);
        if (!RM) rotTimer = setInterval(function () { showProject(sIdx + 1); }, 3600);
      };
      PROJECTS.forEach(function (sv, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', t('home.projects.view', { name: t(sv.b) }));
        b.addEventListener('click', function () { showProject(i); restart(); });
        squares.appendChild(b);
      });
      rot.addEventListener('mouseenter', function () { clearInterval(rotTimer); });
      rot.addEventListener('mouseleave', restart);
      rot.addEventListener('focusin', function () { clearInterval(rotTimer); });
      showProject(0);
      rot.classList.remove('go');
      restart();
    }

    // 摘录滚动
    quotes = K.quotes && K.quotes[0];
    qIdx = 0;
    window.__qGo = null;
    if (quotes) {
      track = $('.track', quotes);
      qN = $$('.q', track).length;
      if (!RM) {
        $$('.q', track).forEach(function (q) {
          var copy = q.cloneNode(true);
          copy.setAttribute('aria-hidden', 'true');
          track.appendChild(copy);
        });
      }
      var qGo = function (i, instant) {
        qIdx = i;
        var cw = parseFloat(getComputedStyle(quotes).getPropertyValue('--cw')) || 6;
        track.style.transition = instant ? 'none' : '';
        track.style.transform = 'translateX(' + (-i * cw * G.u) + 'px)';
      };
      track.addEventListener('transitionend', function () { if (qIdx >= qN) qGo(qIdx - qN, true); });
      var qPlay = function () {
        clearInterval(qTimer);
        if (!RM) qTimer = setInterval(function () { qGo(qIdx + 1); }, 3400);
      };
      quotes.addEventListener('mouseenter', function () { clearInterval(qTimer); });
      quotes.addEventListener('mouseleave', qPlay);
      quotes.addEventListener('focusin', function () { clearInterval(qTimer); });
      qPlay();
      window.__qGo = qGo;
    }

    // 关于区逐字点亮（支持中文）
    words = [];
    wordsEl = $('[data-words]');
    if (wordsEl) {
      var raw = wordsEl.textContent.trim();
      var tokens = [];
      var latin = '';
      for (var ci = 0; ci < raw.length; ci++) {
        var ch = raw[ci];
        var isCJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/.test(ch);
        if (isCJK) {
          if (latin) { tokens.push(latin); latin = ''; }
          tokens.push(ch);
        } else if (ch === ' ' || ch === '\n') {
          if (latin) { tokens.push(latin); latin = ''; }
          tokens.push(' ');
        } else {
          latin += ch;
        }
      }
      if (latin) tokens.push(latin);
      wordsEl.textContent = '';
      var inner = document.createElement('span');
      tokens.forEach(function (t) {
        if (t === ' ') { inner.appendChild(document.createTextNode(' ')); return; }
        var sp = document.createElement('span');
        sp.className = 'w';
        sp.textContent = t;
        inner.appendChild(sp);
        words.push(sp);
      });
      wordsEl.appendChild(inner);
    }
  }

  /* ---------------- 滚动状态 ---------------- */
  function refreshScrollRefs() {
    hero = $('.hero'); about = $('.about');
    wl = K.wl && K.wl[0]; wr = K.wr && K.wr[0];
    labels = $$('.h-lab'); prog = $('.prog'); progTick = $('.prog i');
  }
  // 从滚动转折点累计距离，慢滚也能触发；上滚比下滚更灵敏。
  var barAnchor = 0;
  function updateBar(y) {
    if (root.classList.contains('bar-hidden')) {
      barAnchor = Math.max(barAnchor, y);
      if (y > 0 && barAnchor - y < 4) return;
      root.classList.remove('bar-hidden');
    } else {
      barAnchor = Math.min(barAnchor, y);
      if (y < G.u || y - barAnchor < 12) return;
      root.classList.add('bar-hidden');
    }
    barAnchor = y;
  }

  var queued = false;
  function update() {
    queued = false;
    var vh = innerHeight;
    var max = Math.max(0, root.scrollHeight - vh);
    updateBar(clamp(scrollY, 0, max));

    if (hero && wl && wr) {
      var hr = hero.getBoundingClientRect();
      var hp = clamp(-hr.top / Math.max(1, G.flow ? hr.height * 0.8 : hr.height - vh));
      if (!RM) {
        wl.style.transform = 'translateX(' + (-hp * 22) + 'vw)';
        wr.style.transform = 'translateX(' + (hp * 22) + 'vw)';
        wl.style.opacity = wr.style.opacity = String(1 - hp * 1.3);
        labels.forEach(function (l) { l.style.opacity = String(1 - hp * 2); });
      }
      if (!G.flow && work && POSTS.length > 1) {
        var wkr = work.getBoundingClientRect();
        showPost(Math.round(clamp(-wkr.top / Math.max(1, wkr.height - vh)) * (POSTS.length - 1)));
      }
    }

    if (words.length && about) {
      var ar = about.getBoundingClientRect();
      var lit = RM ? words.length : Math.round(clamp((vh * 0.8 - ar.top) / (ar.height * 0.7)) * words.length);
      words.forEach(function (w, i) { w.classList.toggle('lit', i < lit); });
    }

    if (progTick) {
      progTick.style.left = (clamp(scrollY / Math.max(1, max)) * 100) + '%';
      if (prog) prog.style.opacity = String(1 - clamp((scrollY - max + 220) / 160));
    }

    // 返回顶部：滚过约六成首屏后再出现，回到顶部时收起
    if (topBtn) {
      var showTop = scrollY > Math.max(320, Math.min(720, vh * 0.6));
      topBtn.classList.toggle('on', showTop);
      root.classList.toggle('top-on', showTop);
    }

    updateDiscover();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  addEventListener('scroll', queue, { passive: true });
  ['wheel', 'touchstart', 'pointerdown'].forEach(function (ev) {
    addEventListener(ev, function () { discLock = null; }, { passive: true });
  });
  addEventListener('keydown', function (e) {
    if (/^(ArrowDown|ArrowUp|PageDown|PageUp|Home|End| )$/.test(e.key)) discLock = null;
  });

  var lastW = root.clientWidth, lastH = innerHeight;
  addEventListener('resize', function () {
    var wChanged = root.clientWidth !== lastW;
    var hChanged = innerHeight !== lastH;
    if (!wChanged && !hChanged) return;
    lastW = root.clientWidth; lastH = innerHeight;
    // 内容页在手机 Safari 地址栏收放时只有高度变化：不要重排 / 重吸附，否则滚动到评论等位置会跳一下
    if (!wChanged && !home) {
      queue();
      return;
    }
    layout();
    if (root.classList.contains('disc-open')) layoutDiscover();
    if (window.__qGo) window.__qGo(0, true);
    if (tocBox && tocBox.classList.contains('open')) setToc(true);
    else if (innerWidth > 989) setToc(false);
    queue();
    queueSnap();
    if (drawIO) setSlide();
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { snapFlow(); queue(); queueSnap(); });
  }
  addEventListener('load', function () { layout(); if (window.__qGo) window.__qGo(0, true); queue(); queueSnap(); });

  /* ---------------- 文章：目录高亮 + 移动端目录抽屉 ---------------- */
  function initToc() {
    if (tocIO) { tocIO.disconnect(); tocIO = null; }
    tocBox = $('.toc:not(.disc-nav)') || $('.toc');
    tocLinks = tocBox ? $$('a', tocBox) : [];
    if (prose && tocLinks.length) {
      tocLinks[0].classList.add('active');
      var heads = $$('h2, h3', prose);
      if ('IntersectionObserver' in window) {
        tocIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var id = e.target.id;
            tocLinks.forEach(function (a) {
              a.classList.toggle('active', a.getAttribute('href') === '#' + id);
            });
          });
        }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
        heads.forEach(function (h) { tocIO.observe(h); });
      }
    }
    tocBtn = $('[data-toc-toggle]');
    var backdrops = $$('.toc-backdrop');
    tocBackdrop = backdrops.filter(function (el) { return !el.closest('.disc-overlay'); })[0] || backdrops[0] || null;
    if (tocBox && tocBtn) {
      tocBtn.addEventListener('click', function () {
        setToc(!tocBox.classList.contains('open'));
      });
      $$('[data-toc-close]').forEach(function (el) {
        el.addEventListener('click', function () { setToc(false); });
      });
      $$('a', tocBox).forEach(function (a) {
        a.addEventListener('click', function () { setToc(false); });
      });
    }
  }
  function setToc(open) {
    if (!tocBox || !tocBtn) return;
    if (open) closeMusicPanel();
    tocBox.classList.toggle('open', open);
    tocBtn.setAttribute('aria-expanded', String(open));
    if (tocBackdrop) tocBackdrop.hidden = !open;
    root.classList.toggle('toc-open', open);
    if (open) {
      var uNow = G.u || 56;
      var rows = 1 + $$('ol a', tocBox).length;
      var cb = px(getComputedStyle(root).getPropertyValue('--corner-b'));
      var lineBottom = innerHeight - cb - 3 * uNow;
      var maxRows = Math.max(2, Math.floor((lineBottom - 2 * uNow) / uNow));
      tocBox.style.height = (Math.min(rows, maxRows) * uNow + 1) + 'px';
    } else {
      tocBox.style.height = '';
    }
  }

  /* ---------------- 索引页：目录高亮与锚点跳转 ---------------- */
  function updateDiscover() {
    if (!discSections.length) return;
    var overlay = root.classList.contains('disc-open') ? getDiscoverOverlay() : null;
    var scroller = overlay && $('.disc-overlay-inner', overlay);
    var scrollTop = scroller ? scroller.scrollTop : scrollY;
    var viewH = scroller ? scroller.clientHeight : innerHeight;
    var scrollH = scroller ? scroller.scrollHeight : root.scrollHeight;
    var id = '';
    if (discLock) {
      id = discLock.slice(1);
    } else {
      var atBottom = scrollTop + viewH >= scrollH - 2;
      if (atBottom) {
        id = discSections[discSections.length - 1].id;
      } else {
        // 以视口 55% 处为阅读线，取阅读线上方最近的一个分区
        var line = scrollTop + viewH * (G.flow ? 0.35 : 0.55);
        id = discSections[0].id;
        for (var i = 0; i < discSections.length; i++) {
          var top = discSections[i].getBoundingClientRect().top + scrollTop;
          if (top <= line + 1) id = discSections[i].id;
          else break;
        }
      }
    }
    discLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + id);
    });
  }

  function initDiscover() {
    discLinks = [];
    discSections = [];
    discLock = null;
    var nav = $('.disc-nav');
    if (!nav) return;
    discLinks = $$('a[href^="#"]', nav);
    discSections = $$('.disc-sec');
    if (!discLinks.length || !discSections.length) return;

    discLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href').slice(1);
        var target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        // 点击后锁定高亮到目标分区，用户再次主动滚动时再恢复自动跟随
        discLock = '#' + id;
        discLinks.forEach(function (l) { l.classList.toggle('active', l === a); });
        target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
        if (!root.classList.contains('disc-open')) {
          history.replaceState(history.state, '', '#' + id);
        }
      });
    });

    updateDiscover();
  }

  /* ---------------- 应用宣传页：在线解析 / 健康检查 / 复制 ---------------- */
  function initLzApp() {
    var page = $('.lz-page');
    if (!page) return;
    var apiBase = (page.dataset.lzApi || 'https://lz.cba.li').replace(/\/+$/, '');
    var form = $('[data-lz-form]', page);
    var input = $('[data-lz-input]', page);
    var pwdInput = $('[data-lz-pwd]', page);
    var errEl = $('[data-lz-error]', page);
    var statusEl = $('[data-lz-status]', page);
    var dotEl = $('[data-lz-dot]', page);
    var endpoint = $('[data-lz-endpoint]', page);
    var resultEl = $('[data-lz-result]', page);
    var nameEl = $('[data-lz-name]', page);
    var sizeEl = $('[data-lz-size]', page);
    var downEl = $('[data-lz-down]', page);
    var openEl = $('[data-lz-open]', page);
    var copyBtn = $('[data-lz-copy]', page);
    var copyLabel = $('[data-lz-copy-label]', page);
    var currentUrl = '';
    var copyTimer = null;

    function setStatus(state, text) {
      if (dotEl) dotEl.dataset.state = state;
      if (statusEl) statusEl.textContent = text;
    }
    function showError(msg) {
      if (!errEl) return;
      errEl.hidden = !msg;
      errEl.textContent = msg || '';
    }
    function endpointFor(url, pwd, type) {
      var q = '?url=' + encodeURIComponent(url);
      if (pwd) q += '&pwd=' + encodeURIComponent(pwd);
      if (type) q += '&type=' + encodeURIComponent(type);
      return apiBase + '/' + q;
    }
    function parseInput() {
      var raw = input ? input.value.trim() : '';
      var match = raw.match(/https?:\/\/[^\s]+/i);
      var url = match ? match[0] : raw;
      var pwd = pwdInput ? pwdInput.value.trim() : '';
      if (!pwd && raw) {
        var pm = raw.match(/(?:密码|提取码|pwd)\s*[:：]?\s*([A-Za-z0-9]+)/i);
        if (pm) {
          pwd = pm[1];
          if (pwdInput) pwdInput.value = pwd;
        }
      }
      return { url: url, pwd: pwd };
    }
    function syncEndpoint() {
      if (!endpoint) return;
      var parsed = parseInput();
      endpoint.textContent = parsed.url ? endpointFor(parsed.url, parsed.pwd) : apiBase + '/?url=…';
    }
    function showResult(data) {
      currentUrl = data.downUrl || '';
      if (nameEl) nameEl.textContent = data.name || '—';
      if (sizeEl) sizeEl.textContent = [data.filesize, data.fromCache ? 'CACHE' : ''].filter(Boolean).join(' · ');
      if (downEl) downEl.textContent = currentUrl;
      if (openEl) openEl.href = currentUrl;
      if (resultEl) resultEl.hidden = false;
      setStatus('ok', t('lz.status.ok', { size: data.filesize || '—' }));
    }
    if (input) input.addEventListener('input', function () { showError(''); syncEndpoint(); });
    if (pwdInput) pwdInput.addEventListener('input', function () { showError(''); syncEndpoint(); });
    if (form && input) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var parsed = parseInput();
        if (!/^https?:\/\//i.test(parsed.url)) {
          showError(t('lz.error.invalid'));
          input.focus();
          return;
        }
        showError('');
        if (resultEl) resultEl.hidden = true;
        if (lzAbort) lzAbort.abort();
        var ctrl = new AbortController();
        lzAbort = ctrl;
        setStatus('checking', t('lz.status.loading'));
        var timer = setTimeout(function () { ctrl.abort(); }, 20000);
        fetch(endpointFor(parsed.url, parsed.pwd), { cache: 'no-store', signal: ctrl.signal })
          .then(function (res) {
            return res.json().catch(function () { return null; });
          })
          .then(function (data) {
            if (!data) throw new Error('bad response');
            if (data.code === 200 && data.downUrl) {
              showResult(data);
            } else {
              var msg = data.msg || t('lz.error.failed');
              showError(msg);
              setStatus('err', msg);
            }
          })
          .catch(function () {
            if (ctrl.signal.aborted && lzAbort !== ctrl) return;
            showError(t('lz.error.failed'));
            setStatus('err', t('app.status.offline'));
          })
          .finally(function () {
            clearTimeout(timer);
            if (lzAbort === ctrl) lzAbort = null;
          });
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!currentUrl) return;
        copyText(currentUrl, function () {
          if (copyLabel) {
            copyLabel.textContent = t('lz.result.copied');
            clearTimeout(copyTimer);
            copyTimer = setTimeout(function () { copyLabel.textContent = t('lz.result.copy'); }, 1600);
          }
        });
      });
    }
    syncEndpoint();
    setStatus('', t('lz.status.idle'));
  }

  function initApp() {
    var page = $('.app-page');
    if (!page || !$('[data-bili-form]', page)) return;
    var base = (page.dataset.apiBase || '').replace(/\/+$/, '');
    var hpUrl = page.dataset.hpApi || (base + '/bilihp');
    var form = $('[data-bili-form]', page);
    var input = $('[data-bili-input]', page);
    var errEl = $('[data-bili-error]', page);
    var endpoint = $('[data-bili-endpoint]', page);
    var statusEl = $('[data-bili-status]', page);
    var dotEl = $('[data-bili-dot]', page);

    function absUrl(path) {
      if (/^https?:\/\//i.test(path)) return path;
      return location.origin + (path.charAt(0) === '/' ? path : '/' + path);
    }
    function endpointFor(raw) {
      return absUrl(base + '/biliapi?url=' + encodeURIComponent(raw));
    }
    function syncEndpoint() {
      if (!endpoint || !input) return;
      var raw = input.value.trim() || 'https://www.bilibili.com/video/BV1xx411c7mD';
      endpoint.textContent = endpointFor(raw);
    }
    function setError(msg) {
      if (!errEl) return;
      errEl.hidden = !msg;
      errEl.textContent = msg || '';
      if (input) {
        if (msg) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }
    function setStatus(state, text) {
      if (dotEl) dotEl.dataset.state = state;
      if (statusEl) statusEl.textContent = text;
    }

    function checkStatus() {
      if (!statusEl) return;
      if (appAbort) appAbort.abort();
      var seq = ++appSeq;
      var ctrl = new AbortController();
      appAbort = ctrl;
      setStatus('checking', t('app.status.checking'));
      var timer = setTimeout(function () { ctrl.abort(); }, 5000);
      fetch(hpUrl, { cache: 'no-store', signal: ctrl.signal })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (seq !== appSeq) return;
          if (!data || data.status !== 'ok') throw new Error('bad status');
          var cookies = typeof data.cookies === 'number' ? data.cookies : 0;
          setStatus('ok', t('app.status.online', { cookies: cookies, port: data.port ?? '—' }));
        })
        .catch(function () {
          if (seq !== appSeq) return;
          setStatus('err', t('app.status.offline'));
        })
        .finally(function () {
          clearTimeout(timer);
          if (seq === appSeq) appAbort = null;
        });
    }

    if (form && input) {
      input.addEventListener('input', function () {
        setError('');
        syncEndpoint();
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var raw = input.value.trim();
        if (!/BV[0-9A-Za-z]+/.test(raw)) {
          setError(t('app.error.invalid'));
          input.focus();
          return;
        }
        setError('');
        var target = endpointFor(raw);
        if (endpoint) endpoint.textContent = target;
        window.open(target, '_blank', 'noopener');
      });
    }
    syncEndpoint();

    var checkBtn = $('[data-bili-check]', page);
    if (checkBtn) checkBtn.addEventListener('click', checkStatus);

    if (base) checkStatus();
    else setStatus('', t('app.status.idle'));
  }

  function initIboxVersion() {
    var page = $('.ib-page');
    if (!page) return;
    var api = page.dataset.ibVersionApi;
    if (!api) return;
    fetch(api, { cache: 'no-store' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.version) return;
        $$('[data-ib-version]').forEach(function (el) {
          el.textContent = 'v' + data.version;
        });
      })
      .catch(function () {});
  }

  function initCopyButtons() {
    $$('[data-copy-target]').forEach(function (btn) {
      if (btn.dataset.copyBound) return;
      btn.dataset.copyBound = '1';
      var timer = null;
      btn.addEventListener('click', function () {
        var el = $(btn.dataset.copyTarget);
        if (!el) return;
        copyText((el.textContent || '').trim(), function () {
          btn.classList.add('copied');
          clearTimeout(timer);
          timer = setTimeout(function () { btn.classList.remove('copied'); }, 1500);
        });
      });
    });
  }

  /* ---------------- 返回顶部 ---------------- */
  var topBtn = $('[data-to-top]');
  if (topBtn) {
    topBtn.addEventListener('click', function () {
      scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    });
  }

  /* ---------------- 分享：复制链接 ---------------- */
  function initShare() {
    $$('[data-share], [data-share-copy]').forEach(function (btn) {
      var oldHTML = btn.innerHTML;
      var timer = null;
      btn.addEventListener('click', function () {
        copyText(location.href, function () {
          btn.textContent = t('post.copied');
          clearTimeout(timer);
          timer = setTimeout(function () { btn.innerHTML = oldHTML; }, 1600);
        });
      });
    });
  }

  /* ---------------- 代码块：语言标签 + 复制 ---------------- */
  var ICON_COPY =
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  var ICON_CHECK =
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var ICON_DOWN =
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  var ICON_UP =
    '<svg class="lucide" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>';
  function initCode() {
    $$('.prose pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    if (!code) return;
    // Shiki 会在 .line 之间留下换行文本节点，去掉避免行号模式出现空行
    Array.prototype.slice.call(code.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && !n.textContent.trim()) n.remove();
    });
    var lines = $$('.line', code);
    var codeText = function () {
      return lines.map(function (l) { return l.textContent; }).join('\n');
    };
    var lang = pre.getAttribute('data-language') || '';
    if (!lang) {
      var m = (code.className || '').match(/language-([\w+#-]+)/);
      if (m) lang = m[1];
    }
    lang = lang || 'code';

    var wrap = document.createElement('div');
    wrap.className = 'code';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var head = document.createElement('div');
    head.className = 'code-head';
    var name = document.createElement('span');
    name.className = 'code-lang';
    name.textContent = lang.toUpperCase();
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy';
    btn.innerHTML = ICON_COPY;
    btn.setAttribute('aria-label', t('code.copyAria'));
    btn.title = t('code.copyAria');
    var timer = null;
    btn.addEventListener('click', function () {
      copyText(codeText(), function () {
        btn.innerHTML = ICON_CHECK;
        btn.classList.add('done');
        btn.title = t('code.copied');
        btn.setAttribute('aria-label', t('code.copied'));
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.innerHTML = ICON_COPY;
          btn.classList.remove('done');
          btn.title = t('code.copyAria');
          btn.setAttribute('aria-label', t('code.copyAria'));
        }, 1600);
      });
    });
    head.appendChild(name);
    head.appendChild(btn);
    wrap.insertBefore(head, pre);

    var lineCount = lines.length;
    if (lineCount > 12) {
      wrap.classList.add('has-foot', 'is-collapsed');
      var foot = document.createElement('div');
      foot.className = 'code-foot';
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'code-more';
      more.setAttribute('aria-expanded', 'false');
      more.innerHTML =
        '<span class="code-more-label">' + t('code.expand', { n: lineCount }) + '</span>' +
        '<span class="code-more-ico">' + ICON_DOWN + '</span>';
      foot.appendChild(more);
      wrap.appendChild(foot);
      more.addEventListener('click', function () {
        var collapsed = wrap.classList.toggle('is-collapsed');
        more.setAttribute('aria-expanded', String(!collapsed));
        $('.code-more-label', more).textContent = t(collapsed ? 'code.expand' : 'code.collapse', { n: lineCount });
        $('.code-more-ico', more).innerHTML = collapsed ? ICON_DOWN : ICON_UP;
        fitCode(wrap);
      });
    }
  });
  }

  // 代码框外框补到整格高：用行高与上下留白吸收余量，上下边框都压回格线
  function fitCode(el) {
    var head = $('.code-head', el);
    var foot = $('.code-foot', el);
    var pre = $('pre', el);
    var lines = $$('.line', el);
    if (!head || !pre || !lines.length) return;
    var u = px(getComputedStyle(root).getPropertyValue('--u'));
    if (!u) return;
    var H = head.getBoundingClientRect().height + (foot ? foot.getBoundingClientRect().height : 0);
    var F = parseFloat(getComputedStyle(lines[0]).fontSize) || 13.5;
    var N = lines.length;
    var minLine = F * 1.55;
    var maxLine = F * 1.95;
    var compact = u < 75;
    var padMin = compact ? 6 : 12;
    var padCap = compact ? 16 : 24;
    function avail(k) { return k * u + 1 - 2 - H; }
    var k = 1;
    while (avail(k) < N * minLine + padMin) k++;
    var A = avail(k);
    var L = Math.min(maxLine, Math.max(minLine, (A - padMin) / N));
    var pad = (A - N * L) / 2;
    if (pad > padCap) {
      pad = padCap;
      L = (A - 2 * pad) / N;
    }
    var fullH = k * u + 1;
    var collapsedH = 4 * u + 1;
    var targetH = el.classList.contains('is-collapsed') && fullH > collapsedH ? collapsedH : fullH;
    el.style.height = targetH + 'px';
    el.style.setProperty('--code-lh', L.toFixed(2) + 'px');
    pre.style.paddingTop = pad.toFixed(2) + 'px';
    pre.style.paddingBottom = pad.toFixed(2) + 'px';
  }
  $$('.prose .code').forEach(fitCode);

  /* ---------------- 图片：懒加载 + 图注 + 灯箱 ---------------- */
  var lb = $('.lightbox');
  var lbImg = lb ? $('img', lb) : null;
  var lbCap = lb ? $('figcaption', lb) : null;
  var lbClose = lb ? $('.lb-close', lb) : null;
  var lbLastFocus = null;
  function openLightbox(img) {
    if (!lb) return;
    lbLastFocus = img;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || '';
    lbCap.textContent = img.title || img.alt || '';
    lbCap.hidden = !lbCap.textContent;
    lb.hidden = false;
    root.classList.add('lb-open');
    lbClose.focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    root.classList.remove('lb-open');
    if (lbImg) lbImg.removeAttribute('src');
    if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
    lbLastFocus = null;
  }
  if (lb) {
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target === lbClose || (e.target.closest && e.target.closest('.lb-close'))) closeLightbox();
    });
  }
  function initImages() {
    var proseImgs = $$('.prose img');
    if (!proseImgs.length || !lb) return;
    proseImgs.forEach(function (img) {
      img.loading = 'lazy';
      img.decoding = 'async';
      var title = img.getAttribute('title');
      var p = img.parentElement;

      if (p && p.tagName === 'P' && !p.textContent.trim()) {
        var fig = document.createElement('figure');
        fig.className = 'img';
        p.replaceWith(fig);
        fig.appendChild(img);
        if (title) {
          var cap = document.createElement('figcaption');
          var mark = document.createElement('b');
          mark.textContent = 'FIG';
          cap.appendChild(mark);
          cap.appendChild(document.createTextNode(title));
          fig.appendChild(cap);
        }
      }

      if (!img.closest('a')) {
        img.tabIndex = -1;
        img.addEventListener('click', function () { openLightbox(img); });
      }
      // 图片是懒加载的，加载完高度才确定，需要重新吸附一次
      if (!img.complete) img.addEventListener('load', queueSnap);
    });
  }

  /* ---------------- 内容页：把盒子收回网格 ---------------- */
  /* 首页的钉屏由 layout() 直接排进格子；文章 / 归档 / 标签 / 搜索是正常文档流，
     文字高度不可控，盒子会慢慢偏离格线。这里在渲染后把关键盒子的边吸附回 --u 的整数倍，
     让 1px 描边重新压在背景网格上——这是整套视觉的骨架。 */
  function px(v) {
    return parseFloat(v) || 0;
  }
  function snapDoc() {
    if (document.body.classList.contains('home')) return;
    var u = px(getComputedStyle(root).getPropertyValue('--u'));
    if (!u) return;

    var topSel = '.a-meta, .toc, .a-foot > .g12, .pn, .rel-grid, .rel-h, .foot, .page-search main .search-form';
    var tops = $$(topSel);
    var proseEls = $$('.prose > *');
    var all = tops.concat(proseEls).sort(function (a, b) {
      return a.compareDocumentPosition(b) & 4 ? -1 : 1;
    });

    // 先把展示型盒子的高度补到整格：上下篇、相关卡片
    // 行高常有小数像素，留 1px 容差，避免 76.2px 这种被多算一整格
    function cellsFor(h) {
      return Math.max(1, Math.ceil((h - 2) / u));
    }
    $$('.prose .code').forEach(fitCode);
    $$('.pn').forEach(function (pn) {
      var boxes = $$(':scope > .b', pn);
      if (!boxes.length) return;
      boxes.forEach(function (b) { b.style.height = ''; });
      var ks = boxes.map(function (b) {
        return cellsFor(b.getBoundingClientRect().height);
      });
      var kAll = G.flow ? null : Math.max.apply(null, ks);
      boxes.forEach(function (b, i) {
        b.style.height = ((G.flow ? ks[i] : kAll) * u + 1) + 'px';
      });
    });
    $$('.rel-grid').forEach(function (grid) {
      var cards = $$('.rel-card', grid);
      if (!cards.length) return;
      grid.style.gridTemplateColumns = '';
      grid.style.alignItems = '';
      cards.forEach(function (c) { c.style.gridColumn = ''; c.style.height = ''; });
      var cols = Math.max(1, Math.floor(grid.getBoundingClientRect().width / u + 0.01));
      grid.style.gridTemplateColumns = 'repeat(' + cols + ', var(--u))';
      grid.style.alignItems = 'start';
      if (G.flow) {
        cards.forEach(function (c) { c.style.gridColumn = 'span ' + cols; });
        var ks2 = cards.map(function (c) {
          return cellsFor(c.getBoundingClientRect().height);
        });
        cards.forEach(function (c, i) { c.style.height = (ks2[i] * u + 1) + 'px'; });
      } else {
        var base = Math.floor(cols / 3), rem = cols % 3;
        cards.forEach(function (c, i) { c.style.gridColumn = 'span ' + (base + (i < rem ? 1 : 0)); });
        var kMax = 1;
        cards.forEach(function (c) {
          kMax = Math.max(kMax, cellsFor(c.getBoundingClientRect().height));
        });
        cards.forEach(function (c) { c.style.height = (kMax * u + 1) + 'px'; });
      }
    });

    // 正文基线：每格两行文字（--lh = u / 2），所有块的高度与间距都保持半格整数倍
    var lh = u / 2;
    // 图片 / 图注块补到半格整数倍，后续文字继续落在基线上
    // BiliVideo 是自带底色的整块盒子，不能补 padding，否则视频下方会露出一条空带
    $$('.prose figure.img').forEach(function (el) {
      el.style.paddingBottom = '';
      var h = el.getBoundingClientRect().height;
      var rem = ((h % lh) + lh) % lh;
      if (rem > 0.01) el.style.paddingBottom = (lh - rem) + 'px';
    });

    // 先清掉上次的吸附量，再按文档顺序重新量
    tops.forEach(function (el) { el.style.marginTop = ''; });
    proseEls.forEach(function (el) { el.style.marginTop = ''; });

    all.forEach(function (el) {
      if (!el.getClientRects().length) return;
      var box = el.getBoundingClientRect();
      if (!box.height) return;
      if (el.closest('.prose')) {
        // 正文：文字块吸到半格基线，带边框 / 分隔线的块吸到整格线
        var pmt = px(getComputedStyle(el).marginTop);
        var ptop = box.top + scrollY;
        var bordered = el.matches('h2, .code, figure.img, .bili-video, hr, table');
        var grid = bordered ? u : lh;
        // 二级标题：至少空出一整格，并且顶线落在整格线上
        // 盒子高度常带 1px 描边偏移，容差取 1.5px，避免刚好越过格线时多跳一格
        var target2 = el.matches('.prose h2')
          ? Math.ceil((ptop - 1.5) / u) * u
          : Math.round(ptop / grid) * grid;
        var prev2 = el.previousElementSibling;
        while (prev2 && !prev2.getClientRects().length) prev2 = prev2.previousElementSibling;
        if (prev2) {
          var prevBottom = prev2.getBoundingClientRect().bottom + scrollY;
          var minGap = el.matches('.code, h2') ? -2.5 : bordered ? 12 : 0;
          if (target2 < prevBottom + (bordered ? minGap : 0) - 0.5) target2 += grid;
        }
        var d3 = target2 - ptop;
        if (d3 > 0.5 || d3 < -0.5) el.style.marginTop = (pmt + d3) + 'px';
      } else {
        var mt = px(getComputedStyle(el).marginTop);
        var top = box.top + scrollY;
        // 优先吸到最近的格线：能收紧的间距就收紧，避免整页被撑得太空
        // 文末标签/分享行优先向上收半格，避免正文末尾停在半格时多空出一整格
        var target = el.matches('.a-foot > .g12') ? Math.floor((top + 0.5) / u) * u : Math.round(top / u) * u;
        var prev = el.previousElementSibling;
        while (prev && !prev.getClientRects().length) prev = prev.previousElementSibling;
        var wrapPrev = false;
        if (!prev) {
          var wrap = el.closest('.a-wrap');
          if (wrap && wrap.previousElementSibling) {
            prev = wrap.previousElementSibling;
            wrapPrev = true;
          }
        }
        if (prev) {
          var floorOff = wrapPrev || el.matches('.pn, .a-meta, .rel-grid') ? 0 : el.matches('.foot') ? -2 : 20;
          var floor = prev.getBoundingClientRect().bottom + scrollY + floorOff;
          if (target < floor - 0.5) target += u; // 离上一块太近，退到下一根线
        }
        var d2 = target - top;
        if (d2 > 0.5 || d2 < -0.5) el.style.marginTop = (mt + d2) + 'px';
      }
    });

    // 归档 / 标签：每行补到整格，列表从格线开始
    $$('.g12').forEach(function (list) {
      var rows = $$(':scope > .row', list);
      if (!rows.length) return;
      rows.forEach(function (row) { row.style.height = ''; });
      if (list.firstElementChild) list.firstElementChild.style.marginTop = '';
      rows.forEach(function (row) {
        var h = row.getBoundingClientRect().height;
        var k = Math.max(1, Math.ceil((h - 1) / u));
        // +1px 抵消 .b 的 -1px 下边距：下一行的顶边正好落在格线上
        row.style.height = (k * u + 1) + 'px';
      });
      var first = list.firstElementChild;
      if (!first) return;
      var t = first.getBoundingClientRect().top + scrollY;
      var d = Math.ceil((t - 0.5) / u) * u - t;
      if (d > 0.5 && d < u - 0.5) first.style.marginTop = d + 'px';
    });

    // 搜索结果按需渲染：把每条的下边框补到格线上
    $$('.page-search main .search-list .s-item').forEach(function (item) {
      item.style.paddingBottom = '';
    });
    $$('.page-search main .search-list .s-item').forEach(function (item) {
      var pb = px(getComputedStyle(item).paddingBottom);
      var bottom = item.getBoundingClientRect().bottom + scrollY;
      var d = (u - ((((bottom - 1) % u) + u) % u)) % u;
      if (d > 0.5 && d < u - 0.5) item.style.paddingBottom = (pb + d) + 'px';
    });
  }
  function queueSnap() {
    requestAnimationFrame(function () {
      requestAnimationFrame(snapDoc);
    });
  }

  /* ---------------- 键盘 ---------------- */
  addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    var typing =
      t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    if (e.key === 'Tab' && searchOpen && searchFloat) {
      var focusables = $$('a[href], button:not([disabled]), input:not([disabled])', searchFloat).filter(function (el) {
        return !!el.getClientRects().length;
      });
      if (focusables.length) {
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    if (e.key === 'Tab' && prefsOpen && prefsFloat) {
      var pFocusables = $$('button:not([disabled]), a[href]', prefsFloat).filter(function (el) {
        return !!el.getClientRects().length;
      });
      if (pFocusables.length) {
        var pFirst = pFocusables[0], pLast = pFocusables[pFocusables.length - 1];
        var active = document.activeElement;
        if (e.shiftKey && (active === pFirst || active === $('.pf-panel', prefsFloat))) {
          e.preventDefault();
          pLast.focus();
        } else if (!e.shiftKey && active === pLast) {
          e.preventDefault();
          pFirst.focus();
        }
      }
    }
    if (e.key === 'Escape') {
      if (searchOpen) {
        closeSearch();
        return;
      }
      if (tocBox && tocBox.classList.contains('open')) {
        setToc(false);
        return;
      }
      closeLightbox();
      return;
    }
    if (typing) return;
    if (e.key === '/') {
      e.preventDefault();
      if (searchFloat) openSearch(document.activeElement);
      else location.href = root.dataset.locale === 'en' ? '/en/search' : '/search';
      return;
    }
    if (prose && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      if (t && t.closest && t.closest('pre')) return;
      var link = $(e.key === 'ArrowLeft' ? '.pn-prev[href]' : '.pn-next[href]');
      if (link) {
        e.preventDefault();
        location.href = link.getAttribute('href');
      }
    }
  });

  /* ---------------- 订阅表单 ---------------- */
  var captchaPending = null;
  function mountCaptcha(node, siteKey) {
    if (!node || !siteKey) return;
    function render() {
      if (!window.turnstile) return;
      window.turnstile.ready(function () {
        node.dataset.widgetId = window.turnstile.render(node, {
          sitekey: siteKey, theme: 'dark', language: document.documentElement.lang || 'auto'
        });
      });
    }
    if (window.turnstile) return render();
    if (captchaPending) { captchaPending.then(render); return; }
    captchaPending = new Promise(function (resolve) {
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.addEventListener('load', function () { render(); resolve(); }, { once: true });
      script.addEventListener('error', function () { captchaPending = null; resolve(); }, { once: true });
      document.head.appendChild(script);
    });
  }
  function initSubscribe() {
    var form = $('#fg-form');
    if (!form) return;
    {
    var send = $('.send', form), sendLabel = $('[data-send-label]', form), status = $('[data-status]', form);
    var sendText = sendLabel.textContent;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      send.disabled = true;
      sendLabel.textContent = t('home.form.sending');
      status.textContent = '';
      status.classList.remove('err');
      var nameEl = form.elements.namedItem('name');
      var name = nameEl ? (nameEl.value || '').trim() : '';

      var succeed = function () {
        $('[data-sent-name]', form).textContent = name || t('home.form.you');
        form.reset();
        form.classList.add('is-sent');
        $('.sent', form).focus();
        send.disabled = false;
        sendLabel.textContent = sendText;
      };

      // 演示模式：还没填自己的 Formgong key 时，本地模拟一次成功
      if (form.dataset.demo === '1') {
        setTimeout(succeed, 600);
        return;
      }

      fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
        .then(function (res) { return res.json().catch(function () { return null; }); })
        .then(function (result) {
          if (result && result.success === true) {
            succeed();
          } else {
            status.textContent = (result && result.message) || t('home.form.errServer');
            status.classList.add('err');
          }
        })
        .catch(function () {
          status.textContent = t('home.form.errNetwork');
          status.classList.add('err');
        })
        .finally(function () {
          send.disabled = false;
          sendLabel.textContent = sendText;
          var widget = $('[data-turnstile]', form).dataset.widgetId;
          if (widget !== undefined && window.turnstile) window.turnstile.reset(widget);
        });
    });
    $('[data-again]', form).addEventListener('click', function () {
      form.classList.remove('is-sent');
      var f = $('#f-email');
      if (f) f.focus();
    });
    mountCaptcha($('[data-turnstile]', form), form.dataset.sitekey);
  }
  }

  /* ---------------- 悬浮音乐播放器（按需动态加载） ---------------- */
  function closeMusicPanel() {
    musicPendingToggle = false;
    if (musicMod) musicMod.closeMusic();
  }
  function loadMusic() {
    if (musicMod) return Promise.resolve(musicMod);
    if (musicLoading) return musicLoading;
    musicLoading = import('./music.js').then(
      function (m) {
        m.initMusic({
          closeToc: function () {
            if (tocBox && tocBox.classList.contains('open')) setToc(false);
          },
        });
        musicMod = m;
        return m;
      },
      function (err) {
        musicLoading = null;
        throw err;
      }
    );
    return musicLoading;
  }
  function setupMusic() {
    if (!$('[data-music-toggle]')) return;
    function warm() {
      if (!musicMod && !musicLoading) loadMusic().catch(function () {});
    }
    // 悬停或聚焦时预取，避免首次点击等待
    document.addEventListener('pointerover', function (e) {
      var target = e.target;
      if (target && target.closest && target.closest('[data-music-toggle]')) warm();
    });
    document.addEventListener('focusin', function (e) {
      var target = e.target;
      if (target && target.closest && target.closest('[data-music-toggle]')) warm();
    });
    // 模块还没加载时接管首次点击，加载完成后按队列状态开/关面板
    document.addEventListener('click', function (e) {
      if (musicMod) return;
      var target = e.target;
      if (!target || !target.closest || !target.closest('[data-music-toggle]')) return;
      musicPendingToggle = !musicPendingToggle;
      loadMusic().then(function (m) {
        if (!musicPendingToggle) return;
        musicPendingToggle = false;
        m.toggleMusic();
      }).catch(function () {
        musicPendingToggle = false;
      });
    });
    // 只在用户悬停 / 聚焦 / 点击音乐按钮时再加载音乐模块和封面，避免首屏下载几百 KB 图片
  }

  /* ---------------- 进场绘制 / 页面初始化 ---------------- */
  function initDraw() {
    if (drawIO) { drawIO.disconnect(); drawIO = null; }
    drawable = $$('header .b, #page .b, #page [data-slide], #page .frame, #page .toc-btn, .top-btn, .music-btn');
    if (!root.classList.contains('lines')) return;
    setSlide();
    drawIO = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) {
          return a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left;
        })
        .forEach(function (e, n) {
          drawIO.unobserve(e.target);
          e.target.style.setProperty('--dd', Math.min(n, 9) * 70 + 'ms');
          e.target.classList.add('drawn');
        });
    }, { threshold: 0.15 });
    if (!root.classList.contains('js-intro')) startDraw();
  }

  function updateYears() {
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  function cleanupPage() {
    if (drawIO) { drawIO.disconnect(); drawIO = null; }
    if (prefetchIO) { prefetchIO.disconnect(); prefetchIO = null; }
    if (artalkIO) { artalkIO.disconnect(); artalkIO = null; }
    if (statusAbort) { statusAbort.abort(); statusAbort = null; }
    if (statusTimer) { clearInterval(statusTimer); statusTimer = null; }
    if (aboutClockTimer) { clearInterval(aboutClockTimer); aboutClockTimer = null; }
    if (aboutStatusTimer) { clearInterval(aboutStatusTimer); aboutStatusTimer = null; }
    if (aboutAbort) { aboutAbort.abort(); aboutAbort = null; }
    aboutSeq++;
    if (statusCloseDrawer) { statusCloseDrawer(true); statusCloseDrawer = null; }
    root.classList.remove('status-drawer-open');
    if (lzAbort) { lzAbort.abort(); lzAbort = null; }
    statusSeq++;
    appSeq++;
    if (appAbort) { appAbort.abort(); appAbort = null; }
    if (biliMod) biliMod.cleanupBiliVideos();
    if (artalkMod) artalkMod.cleanupArtalk();
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (tocIO) { tocIO.disconnect(); tocIO = null; }
    discLinks = []; discSections = []; discLock = null;
    clearInterval(rotTimer); rotTimer = null;
    clearInterval(qTimer); qTimer = null;
    window.__qGo = null;
    if (tocBox && tocBox.classList.contains('open')) setToc(false);
    root.classList.remove('toc-open');
  }

  function loadBiliVideos() {
    var p = biliMod
      ? Promise.resolve(biliMod)
      : (biliLoading || (biliLoading = import('./bili-video.js').then(function (m) {
          biliMod = m;
          return m;
        })));
    p.then(function (m) {
      if (m && $('[data-bili-video]')) m.initBiliVideos();
    });
  }

  function loadArtalk() {
    var p = artalkMod
      ? Promise.resolve(artalkMod)
      : (artalkLoading || (artalkLoading = import('./artalk.js').then(function (m) {
          artalkMod = m;
          return m;
        })));
    p.then(function (m) {
      if (m && $('[data-artalk]')) m.initArtalk();
    });
  }

  function scheduleArtalk() {
    var el = $('[data-artalk]');
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      loadArtalk();
      return;
    }
    artalkIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (artalkIO) { artalkIO.disconnect(); artalkIO = null; }
        loadArtalk();
      });
    }, { rootMargin: '500px 0px' });
    artalkIO.observe(el);
  }


  /* ---------------- 首页：实时站点摘要 ---------------- */
  function initAboutSummary() {
    var box = $('[data-about-summary]');
    if (!box) return;
    var statusUrl = box.dataset.statusApi;
    var serversUrl = box.dataset.serversApi;
    var clockTime = $('[data-about-clock]', box);
    var clockDate = $('[data-about-date]', box);
    var statusText = $('[data-about-status-text]', box);
    var statusDot = $('[data-about-dot]', box);
    var uptimeEl = $('[data-about-uptime]', box);
    var avgEl = $('[data-about-avg]', box);
    var sitesData = null, serversData = null;

    if (clockTime || clockDate) {
      try {
        var tf = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Shanghai',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        });
        var df = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        });
        var isEn = (document.documentElement.lang || 'zh').toLowerCase().indexOf('en') === 0;
        var wf = new Intl.DateTimeFormat(isEn ? 'en-US' : 'zh-CN', {
          timeZone: 'Asia/Shanghai',
          weekday: 'short'
        });
        var tickClock = function () {
          var now = new Date();
          if (clockTime) clockTime.textContent = tf.format(now);
          if (clockDate) clockDate.textContent = df.format(now).replace(/-/g, '.') + ' · ' + wf.format(now);
        };
        tickClock();
        if (aboutClockTimer) clearInterval(aboutClockTimer);
        aboutClockTimer = setInterval(tickClock, 1000);
      } catch (e) {}
    }

    function setStatus(key, cls) {
      if (!statusText) return;
      statusText.setAttribute('data-i18n', key);
      statusText.textContent = t(key);
      if (statusDot) statusDot.className = 'as-dot' + (cls ? ' ' + cls : '');
    }
    function toMs(v) {
      if (!v) return 0;
      var n = Number(v);
      if (isNaN(n)) n = Date.parse(v);
      if (!n || isNaN(n)) return 0;
      return n < 1e12 ? n * 1000 : n;
    }
    function serverOnline(sv) {
      return sv && typeof sv.ram_total === 'number' && sv.ram_total > 0 &&
        (typeof sv.cpu === 'number' || typeof sv.ram_used === 'number');
    }
    function fmtClock(ts) {
      if (!ts) return '—';
      try {
        return new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false
        }).format(new Date(ts));
      } catch (e) {
        var d = new Date(ts);
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      }
    }
    function summaryStats() {
      var vals = [], up = 0, down = 0, total = 0, latest = 0;
      var monitorTotal = 0, monitorUp = 0;
      if (sitesData && Array.isArray(sitesData.monitors)) {
        monitorTotal = sitesData.monitors.length;
        monitorUp = sitesData.summary && sitesData.summary.up != null
          ? Number(sitesData.summary.up)
          : sitesData.monitors.filter(function (m) { return m && m.status === 'up'; }).length;
        var beats = [];
        var fallbackUptimes = [];
        sitesData.monitors.forEach(function (m) {
          if (m && m.uptime_30d && typeof m.uptime_30d.uptime_pct === 'number') {
            fallbackUptimes.push(m.uptime_30d.uptime_pct);
          }
          (m && m.heartbeats || []).forEach(function (h) {
            if (!h) return;
            var st = String(h.status || '');
            var t = toMs(h.checked_at);
            if (t > latest) latest = t;
            if (st === 'down') down++;
            else if (st === 'up') up++;
            if (st === 'down') return;
            var v = Number(h.latency_ms);
            if (!isFinite(v) || v < 0) return;
            beats.push({ t: t, v: v });
          });
        });
        beats.sort(function (a, b) { return a.t - b.t; });
        beats.slice(-24).forEach(function (b) { vals.push(b.v); });
        total = up + down;
        if (!total && fallbackUptimes.length) {
          var sumU = fallbackUptimes.reduce(function (a, b) { return a + b; }, 0);
          up = sumU / fallbackUptimes.length;
          total = 100;
        }
      }
      if (!vals.length && serversData && Array.isArray(serversData.servers)) {
        serversData.servers.forEach(function (sv) {
          if (!sv || String(sv.is_hidden) === '1' || sv.ping_ct == null) return;
          var v = Number(sv.ping_ct);
          if (isFinite(v) && v >= 0) vals.push(v);
        });
      }
      var avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
      var uptime = total > 0 ? (up / total) * 100 : null;
      var online = null, serversTotal = 0, cpuSum = 0, cpuN = 0, ramSum = 0, ramN = 0;
      if (serversData) {
        var list = Array.isArray(serversData.servers) ? serversData.servers : [];
        var stats = serversData.stats || {};
        serversTotal = stats.total != null ? Number(stats.total) : list.filter(function (s) { return String(s.is_hidden) !== '1'; }).length;
        online = stats.online != null ? Number(stats.online) : list.filter(serverOnline).length;
        list.forEach(function (sv) {
          if (!sv || String(sv.is_hidden) === '1') return;
          if (sv.last_updated) {
            var lt = toMs(sv.last_updated);
            if (lt > latest) latest = lt;
          }
          if (!serverOnline(sv)) return;
          if (typeof sv.cpu === 'number' && isFinite(sv.cpu)) { cpuSum += sv.cpu; cpuN++; }
          if (typeof sv.ram_used === 'number' && typeof sv.ram_total === 'number' && sv.ram_total > 0) {
            ramSum += (sv.ram_used / sv.ram_total) * 100; ramN++;
          }
        });
      }
      if (sitesData && sitesData.generated_at) {
        var gt = toMs(sitesData.generated_at);
        if (gt > latest) latest = gt;
      }
      return {
        vals: vals,
        avg: avg,
        uptime: uptime,
        monitorUp: monitorUp,
        monitorTotal: monitorTotal,
        serversOnline: online,
        serversTotal: serversTotal,
        cpu: cpuN ? cpuSum / cpuN : null,
        memory: ramN ? ramSum / ramN : null,
        latest: latest
      };
    }
    function drawPulse() {
      var st = summaryStats();
      if (uptimeEl) uptimeEl.textContent = st.uptime == null ? '—' : st.uptime.toFixed(1) + '%';
      if (avgEl) avgEl.textContent = st.avg == null ? '—' : Math.round(st.avg) + ' ms';
    }
    function renderSummary() {
      if (!sitesData && !serversData) return;
      var down = false, maintenance = false;
      if (sitesData) {
        if (sitesData.overall_status === 'down') down = true;
        if (sitesData.overall_status === 'maintenance') maintenance = true;
        if (sitesData.summary && sitesData.summary.down > 0) down = true;
      }
      if (serversData) {
        var st = serversData.stats || {};
        if (st.offline > 0) down = true;
      }
      if (down) setStatus('home.about.status.down', 'down');
      else if (maintenance) setStatus('home.about.status.maintenance', 'maintenance');
      else setStatus('home.about.status.up', 'up');
    }
    function loadAboutStatus() {
      if (!statusUrl && !serversUrl) return;
      if (aboutAbort) aboutAbort.abort();
      var ctrl = new AbortController();
      aboutAbort = ctrl;
      var my = ++aboutSeq;
      var timer = setTimeout(function () { ctrl.abort(); }, 10000);
      function grab(url) {
        if (!url) return Promise.reject(new Error('missing'));
        return fetch(url, { signal: ctrl.signal, cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        });
      }
      Promise.allSettled([grab(statusUrl), grab(serversUrl)]).then(function (results) {
        if (my !== aboutSeq) return;
        clearTimeout(timer);
        var ok = false;
        if (results[0].status === 'fulfilled') {
          sitesData = results[0].value;
          ok = true;
          try { localStorage.setItem('cba-status-cache-sites', JSON.stringify(sitesData)); } catch (e) {}
        }
        if (results[1].status === 'fulfilled') {
          serversData = results[1].value;
          ok = true;
          try { localStorage.setItem('cba-status-cache-servers', JSON.stringify(serversData)); } catch (e) {}
        }
        if (ok) {
          renderSummary();
          drawPulse();
        } else if (!sitesData && !serversData) {
          setStatus('home.about.status.error', 'error');
          if (uptimeEl) uptimeEl.textContent = '—';
          if (avgEl) avgEl.textContent = '—';
        }
      }).catch(function () {
        if (my !== aboutSeq) return;
        clearTimeout(timer);
        if (!sitesData && !serversData) {
          setStatus('home.about.status.error', 'error');
          if (uptimeEl) uptimeEl.textContent = '—';
          if (avgEl) avgEl.textContent = '—';
        }
      });
    }

    try {
      var c1 = JSON.parse(localStorage.getItem('cba-status-cache-sites') || 'null');
      var c2 = JSON.parse(localStorage.getItem('cba-status-cache-servers') || 'null');
      if (c1) sitesData = c1;
      if (c2) serversData = c2;
    } catch (e) {}
    if (sitesData || serversData) {
      renderSummary();
      drawPulse();
    }
    loadAboutStatus();
    if (aboutStatusTimer) clearInterval(aboutStatusTimer);
    aboutStatusTimer = setInterval(function () {
      if (!document.hidden && box.isConnected) loadAboutStatus();
    }, 60000);
  }

  function initStatus() {
    var page = $('[data-status-page]');
    if (!page) return;
    var statusUrl = page.dataset.statusApi;
    var serversUrl = page.dataset.serversApi;
    var siteHost = $('[data-site-monitors]', page);
    var serverHost = $('[data-server-monitors]', page);
    var overallEl = $('[data-status-overall]', page);
    var sitesSummaryEl = $('[data-status-sites-summary]', page);
    var serversSummaryEl = $('[data-servers-summary]', page);
    var updatedEl = $('[data-status-updated]', page);
    var sitesUpdatedEl = $('[data-status-sites-updated]', page);
    var serversUpdatedEl = $('[data-servers-updated]', page);
    var drawer = $('[data-status-drawer]');
    var drawerTitle = $('[data-status-drawer-title]');
    var drawerSub = $('[data-status-drawer-sub]');
    var drawerBody = $('[data-status-drawer-body]');
    var drawerCloseBtn = drawer ? $('.status-drawer-close', drawer) : null;
    var drawerTimer = null;
    var activeServerId = null;
    var lastFocus = null;
    var serverMap = {};
    var siteOverallData = null;
    var serverStatsData = null;
    var seq = ++statusSeq;

    function esc(v) {
      return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
        return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;';
      });
    }
    function fmtClock(ts) {
      if (!ts) return '—';
      var d = new Date(Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts));
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    }
    function fmtDateTime(ts) {
      if (!ts) return '—';
      var d = new Date(Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts));
      if (isNaN(d.getTime())) return '—';
      function p(n) { return String(n).padStart(2, '0'); }
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    function pct(a, b) {
      if (typeof a !== 'number' || typeof b !== 'number' || !b) return null;
      return Math.max(0, Math.min(100, (a / b) * 100));
    }
    function meter(label, value) {
      if (value == null) return '';
      var p = Math.max(0, Math.min(100, value));
      var cls = p >= 90 ? 'bad' : p >= 75 ? 'warn' : '';
      return (
        '<div class="status-meter"><span>' + esc(label) + '</span>' +
        '<div class="status-meter-track"><i class="' + cls + '" style="--p:' + p.toFixed(1) + '%"></i></div>' +
        '<b>' + p.toFixed(0) + '%</b></div>'
      );
    }
    function updateOverall() {
      if (!overallEl) return;
      var siteDown = false;
      var siteMaintenance = false;
      if (siteOverallData) {
        siteDown = siteOverallData.overall_status === 'down' || (siteOverallData.summary && siteOverallData.summary.down > 0);
        siteMaintenance = siteOverallData.overall_status === 'maintenance';
      }
      var serverDown = false;
      if (serverStatsData) {
        serverDown = Number(serverStatsData.offline || 0) > 0;
      }
      if (siteDown || serverDown) {
        overallEl.textContent = t('status.overallDown');
      } else if (siteMaintenance) {
        overallEl.textContent = t('status.maintenance');
      } else if (siteOverallData || serverStatsData) {
        overallEl.textContent = t('status.overallUp');
      } else {
        overallEl.textContent = t('status.overallUnknown');
      }
    }
    function renderSites(data) {
      if (!siteHost) return;
      siteOverallData = data;
      var monitors = Array.isArray(data.monitors) ? data.monitors : [];
      var summary = data.summary || {};
      updateOverall();
      if (sitesSummaryEl) {
        sitesSummaryEl.textContent = t('status.sitesLine', {
          up: summary.up != null ? summary.up : monitors.filter(function (m) { return m.status === 'up'; }).length,
          total: monitors.length,
        });
      }
      var ts = data.generated_at ? data.generated_at * 1000 : Date.now();
      var clock = fmtClock(ts);
      if (updatedEl) updatedEl.textContent = clock;
      if (sitesUpdatedEl) sitesUpdatedEl.textContent = t('status.updatedAt', { time: clock });
      if (!monitors.length) {
        siteHost.innerHTML = '<p class="status-empty">' + esc(t('status.empty')) + '</p>';
        return;
      }
      siteHost.innerHTML =
        '<div class="status-cards">' +
        monitors.map(function (m) {
          var st = String(m.status || 'unknown');
          var dot = /up|down|maintenance/.test(st) ? st : '';
          var label = t('status.' + (st === 'up' || st === 'down' || st === 'maintenance' || st === 'paused' ? st : 'unknown'));
          var upPct = m.uptime_30d && typeof m.uptime_30d.uptime_pct === 'number' ? m.uptime_30d.uptime_pct.toFixed(2) + '%' : '—';
          var days = (m.uptime_days || []).slice(-30);
          var bars = days.map(function (d) {
            var cls = d.downtime_sec > 0 ? 'down' : d.unknown_sec > 0 ? 'unknown' : '';
            return '<i class="' + cls + '" title="' + esc(fmtDateTime(d.day_start_at * 1000).slice(0, 10) + ' · ' + Number(d.uptime_pct || 0).toFixed(1) + '%') + '"></i>';
          }).join('');
          var heartbeats = (m.heartbeats || [])
            .slice()
            .sort(function (a, b) { return (b.checked_at || 0) - (a.checked_at || 0); })
            .slice(0, 30)
            .reverse();
          var hbMax = 1;
          heartbeats.forEach(function (hb) {
            var lat = Number(hb.latency_ms);
            if (isFinite(lat) && lat > hbMax) hbMax = lat;
          });
          var probes = heartbeats.map(function (hb) {
            var st = String(hb.status || 'unknown');
            var lat = Number(hb.latency_ms) || 0;
            var pct = Math.max(8, Math.min(100, (lat / hbMax) * 100));
            var cls = st === 'down' ? 'down' : st === 'up' ? '' : 'unknown';
            var stLabel = t('status.' + (st === 'up' || st === 'down' || st === 'maintenance' ? st : 'unknown'));
            return '<i class="' + cls + '" style="height:' + pct.toFixed(0) + '%" title="' + esc(fmtDateTime(hb.checked_at) + ' · ' + stLabel + ' · ' + Math.round(lat) + ' ms') + '"></i>';
          }).join('');
          var lastProbe = heartbeats.length ? heartbeats[heartbeats.length - 1] : null;
          var probeSummary = heartbeats.length
            ? t('status.probeCount', { n: heartbeats.length }) + ' · ' + fmtDateTime(lastProbe.checked_at)
            : '—';
          return (
            '<article class="status-card">' +
              '<div class="status-card-head"><div><div class="status-name">' + esc(m.name || 'Monitor') + '</div>' +
              '<div class="status-sub">' + esc(m.group_name || (m.type || 'http')) + '</div></div>' +
              '<span class="status-state"><i class="status-dot ' + dot + '"></i>' + esc(label) + '</span></div>' +
              '<div class="status-meta">' +
                '<span>' + esc(t('status.latency')) + ' <b>' + (m.last_latency_ms != null ? esc(t('status.ms', { n: Math.round(m.last_latency_ms) })) : '—') + '</b></span>' +
                '<span>' + esc(t('status.lastCheck')) + ' <b>' + esc(fmtDateTime(m.last_checked_at)) + '</b></span>' +
              '</div>' +
              '<div class="status-chart-head"><span>' + esc(t('status.uptime')) + '</span><b>' + esc(upPct) + '</b></div>' +
              (bars ? '<div class="status-bars">' + bars + '</div>' : '') +
              '<div class="status-chart-head"><span>' + esc(t('status.probes')) + '</span><b>' + esc(probeSummary) + '</b></div>' +
              (probes ? '<div class="status-probes">' + probes + '</div>' : '<p class="status-empty-inline">' + esc(t('status.noHistory')) + '</p>') +
            '</article>'
          );
        }).join('') +
        '</div>';
    }
    function fmtMB(v) {
      if (typeof v !== 'number' || !isFinite(v)) return '—';
      return v >= 1024 ? (v / 1024).toFixed(1) + ' GB' : Math.round(v) + ' MB';
    }
    function fmtBytes(v) {
      if (typeof v !== 'number' || !isFinite(v)) return '—';
      if (v >= 1024 * 1024 * 1024) return (v / 1024 / 1024 / 1024).toFixed(2) + ' GB';
      if (v >= 1024 * 1024) return (v / 1024 / 1024).toFixed(1) + ' MB';
      if (v >= 1024) return (v / 1024).toFixed(1) + ' KB';
      return Math.round(v) + ' B';
    }
    function fmtPair(a, b) {
      if (typeof a !== 'number' && typeof b !== 'number') return '';
      return fmtMB(a) + ' / ' + fmtMB(b);
    }
    function fmtUptime(bootMs) {
      if (!bootMs) return '—';
      var sec = Math.max(0, Math.floor((Date.now() - Number(bootMs)) / 1000));
      if (!isFinite(sec)) return '—';
      var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
      return (d ? d + 'd ' : '') + h + 'h ' + m + 'm';
    }
    function renderPingRows(s) {
      var lines = ['ct', 'cu', 'cm', 'bd'];
      var pings = Array.isArray(s.ping) ? s.ping.slice(-20) : [];
      var losses = Array.isArray(s.loss) ? s.loss.slice(-20) : [];
      var html = lines.map(function (key) {
        var vals = pings.map(function (p) { return p && p[key]; });
        var nums = vals.filter(function (v) { return typeof v === 'number' && isFinite(v); });
        if (!nums.length) return '';
        var max = Math.max.apply(null, nums.concat(1));
        var n = vals.length;
        var pts = [];
        vals.forEach(function (v, i) {
          if (typeof v !== 'number' || !isFinite(v)) return;
          var x = n > 1 ? (i / (n - 1)) * 120 : 60;
          var y = 21 - (v / max) * 17;
          pts.push(x.toFixed(1) + ',' + y.toFixed(1));
        });
        var latest = nums[nums.length - 1];
        var lossVal = losses.length && losses[losses.length - 1] ? losses[losses.length - 1][key] : null;
        return (
          '<div class="status-ping-row"><span class="status-ping-name">' + esc(t('status.line.' + key)) + '</span>' +
          '<svg viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.2" points="' + pts.join(' ') + '" /></svg>' +
          '<b>' + esc(Math.round(latest)) + ' ms' + (lossVal != null ? ' · ' + esc(t('status.packetLoss', { p: Number(lossVal).toFixed(1) })) : '') + '</b></div>'
        );
      }).join('');
      return html || '<p class="status-empty-inline">' + esc(t('status.noHistory')) + '</p>';
    }
    function detailItem(label, value) {
      if (value == null || value === '' || value === '—') return '';
      return '<div><span class="status-k">' + esc(label) + '</span><span class="status-detail-v">' + esc(value) + '</span></div>';
    }
    function renderServerDetails(s) {
      var cpuText = [s.cpu_info, s.cpu_cores ? t('status.cores', { n: s.cpu_cores }) : ''].filter(Boolean).join(' · ');
      var netTotal = s.net_rx != null || s.net_tx != null ? '↓' + fmtBytes(s.net_rx) + ' / ↑' + fmtBytes(s.net_tx) : '';
      var netMonth = s.net_rx_monthly != null || s.net_tx_monthly != null ? '↓' + fmtBytes(s.net_rx_monthly) + ' / ↑' + fmtBytes(s.net_tx_monthly) : '';
      var conn = s.tcp_conn != null || s.udp_conn != null ? 'TCP ' + (s.tcp_conn != null ? s.tcp_conn : '—') + ' / UDP ' + (s.udp_conn != null ? s.udp_conn : '—') : '';
      var items = [
        detailItem(t('status.os'), s.os),
        detailItem('Arch', s.arch),
        detailItem(t('status.cpuInfo'), cpuText),
        detailItem('Kernel', s.kernel_version),
        detailItem(t('status.uptimeTime'), fmtUptime(s.boot_time)),
        detailItem(t('status.ram'), fmtPair(s.ram_used, s.ram_total)),
        detailItem(t('status.swap'), fmtPair(s.swap_used, s.swap_total)),
        detailItem(t('status.disk'), fmtPair(s.disk_used, s.disk_total)),
        detailItem(t('status.load'), s.load_avg),
        detailItem(t('status.traffic'), netTotal),
        detailItem(t('status.monthly'), netMonth),
        detailItem(t('status.connections'), conn),
        detailItem(t('status.processes'), s.processes != null ? String(s.processes) : ''),
        detailItem(t('status.ipv4'), s.ip_v4 === '1' ? t('status.yes') : s.ip_v4 === '0' ? t('status.no') : ''),
        detailItem(t('status.ipv6'), s.ip_v6 === '1' ? t('status.yes') : s.ip_v6 === '0' ? t('status.no') : ''),
        detailItem(t('status.lastCheck'), fmtClock(s.last_updated)),
      ].join('');
      return (
        '<div class="status-server-detail">' +
          (items ? '<div class="status-detail-grid">' + items + '</div>' : '') +
          '<div class="status-ping-block"><div class="status-k">' + esc(t('status.pingHistory')) + '</div>' +
          '<div class="status-ping">' + renderPingRows(s) + '</div></div>' +
        '</div>'
      );
    }
    function serverOnline(s) {
      return typeof s.ram_total === 'number' && s.ram_total > 0 && (typeof s.cpu === 'number' || typeof s.ram_used === 'number');
    }
    function serverDetailHTML(s) {
      var on = serverOnline(s);
      var ramP = pct(s.ram_used, s.ram_total);
      var diskP = pct(s.disk_used, s.disk_total);
      var cpuP = typeof s.cpu === 'number' ? Math.max(0, Math.min(100, s.cpu)) : null;
      return (
        (on
          ? meter(t('status.cpu'), cpuP) + meter(t('status.memory'), ramP) + meter(t('status.disk'), diskP)
          : '') +
        renderServerDetails(s)
      );
    }
    function renderDrawer(id) {
      if (!drawer) return;
      var s = serverMap[id];
      if (!s) return;
      activeServerId = id;
      var on = serverOnline(s);
      var meta = [s.region, s.os].filter(Boolean).join(' · ');
      if (drawerTitle) drawerTitle.textContent = s.name || 'Server';
      if (drawerSub) drawerSub.textContent = (meta || s.server_group || '') + ' · ' + t(on ? 'status.online' : 'status.offline');
      if (drawerBody) drawerBody.innerHTML = serverDetailHTML(s);
    }
    function openDrawer(id) {
      if (!drawer) return;
      var s = serverMap[id];
      if (!s) return;
      if (drawerTimer) { clearTimeout(drawerTimer); drawerTimer = null; }
      lastFocus = document.activeElement;
      renderDrawer(id);
      drawer.hidden = false;
      drawer.setAttribute('aria-hidden', 'false');
      root.classList.add('status-drawer-open');
      requestAnimationFrame(function () {
        drawer.classList.add('open');
        if (drawerCloseBtn && drawerCloseBtn.focus) {
          try { drawerCloseBtn.focus({ preventScroll: true }); } catch (e) {}
        }
      });
    }
    function closeDrawer(immediate) {
      if (!drawer || drawer.hidden) return;
      activeServerId = null;
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      root.classList.remove('status-drawer-open');
      if (lastFocus && lastFocus.focus) {
        try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
      }
      if (immediate) {
        drawer.hidden = true;
        return;
      }
      if (drawerTimer) clearTimeout(drawerTimer);
      drawerTimer = setTimeout(function () {
        drawerTimer = null;
        if (!drawer.classList.contains('open')) drawer.hidden = true;
      }, 360);
    }
    if (drawer) {
      statusCloseDrawer = closeDrawer;
      $$('[data-status-drawer-close]', drawer).forEach(function (el) {
        el.addEventListener('click', function () { closeDrawer(); });
      });
      drawer.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeDrawer();
        }
      });
    }
    function renderServers(data) {
      if (!serverHost) return;
      var servers = Array.isArray(data.servers) ? data.servers : [];
      var stats = data.stats || {};
      var hiddenCount = servers.filter(function (s) { return String(s.is_hidden) === '1'; }).length;
      var onlineCount = stats.online != null ? stats.online : servers.filter(serverOnline).length;
      serverStatsData = {
        offline: stats.offline != null ? stats.offline : Math.max(0, servers.length - hiddenCount - onlineCount),
      };
      updateOverall();
      serverMap = {};
      servers.forEach(function (s) { if (s && s.id != null) serverMap[String(s.id)] = s; });
      if (activeServerId && serverMap[activeServerId]) renderDrawer(activeServerId);
      else if (activeServerId && !serverMap[activeServerId]) closeDrawer();
      var online = stats.online != null ? stats.online : servers.filter(serverOnline).length;
      if (serversSummaryEl) serversSummaryEl.textContent = (online != null ? online : '—') + ' / ' + (stats.total != null ? stats.total : servers.length);
      var latest = 0;
      servers.forEach(function (s) { if (s.last_updated && s.last_updated > latest) latest = s.last_updated; });
      if (serversUpdatedEl) serversUpdatedEl.textContent = t('status.updatedAt', { time: fmtClock(latest || Date.now()) });
      if (!servers.length) {
        serverHost.innerHTML = '<p class="status-empty">' + esc(t('status.empty')) + '</p>';
        return;
      }
      serverHost.innerHTML =
        '<div class="status-cards">' +
        servers.filter(function (s) { return String(s.is_hidden) !== '1'; }).map(function (s) {
          var on = serverOnline(s);
          var ramP = pct(s.ram_used, s.ram_total);
          var diskP = pct(s.disk_used, s.disk_total);
          var cpuP = typeof s.cpu === 'number' ? Math.max(0, Math.min(100, s.cpu)) : null;
          var meta = [s.region, s.os].filter(Boolean).join(' · ');
          var load = s.load_avg ? String(s.load_avg).split(/\s+/)[0] : '';
          var net = s.net_in_speed != null || s.net_out_speed != null
            ? '↓' + Math.round(Number(s.net_in_speed || 0)) + ' KB/s ↑' + Math.round(Number(s.net_out_speed || 0)) + ' KB/s'
            : '';
          var id = String(s.id || '');
          return (
            '<article class="status-card" data-server-id="' + esc(id) + '" data-server-open role="button" tabindex="0" aria-label="' + esc(t('status.details') + ' ' + (s.name || 'Server')) + '">' +
              '<div class="status-card-head"><div><div class="status-name">' + esc(s.name || 'Server') + '</div>' +
              '<div class="status-sub">' + esc(meta || (s.server_group || '')) + '</div></div>' +
              '<span class="status-state"><i class="status-dot ' + (on ? 'up' : 'down') + '"></i>' + esc(t(on ? 'status.online' : 'status.offline')) + '</span></div>' +
              (on
                ? '<div class="status-meta">' +
                    (s.ping_ct != null ? '<span>' + esc(t('status.latency')) + ' <b>' + esc(s.ping_ct + ' ms') + '</b></span>' : '') +
                    (load ? '<span>' + esc(t('status.load')) + ' <b>' + esc(load) + '</b></span>' : '') +
                    (net ? '<span>' + esc(t('status.net')) + ' <b>' + esc(net) + '</b></span>' : '') +
                  '</div>' +
                  meter(t('status.cpu'), cpuP) +
                  meter(t('status.memory'), ramP) +
                  meter(t('status.disk'), diskP)
                : '<div class="status-meta"><span>' + esc(t('status.lastCheck')) + ' <b>' + esc(fmtClock(s.last_updated)) + '</b></span></div>'
              ) +
            '</article>'
          );
        }).join('') +
        '</div>';
    }
    function loadStatus() {
      if (statusAbort) statusAbort.abort();
      var ctrl = new AbortController();
      statusAbort = ctrl;
      var my = ++seq;
      statusSeq = my;
      var timer = setTimeout(function () { ctrl.abort(); }, 10000);
      function grab(url) {
        return fetch(url, { signal: ctrl.signal, cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        });
      }
      Promise.allSettled([grab(statusUrl), grab(serversUrl)]).then(function (results) {
        if (my !== statusSeq) return;
        clearTimeout(timer);
        if (results[0].status === 'fulfilled') {
          try { localStorage.setItem('cba-status-cache-sites', JSON.stringify(results[0].value)); } catch (e) {}
          renderSites(results[0].value);
        } else if (siteHost) {
          siteHost.innerHTML = '<p class="status-error">' + esc(t('status.error')) + '</p>';
        }
        if (results[1].status === 'fulfilled') {
          try { localStorage.setItem('cba-status-cache-servers', JSON.stringify(results[1].value)); } catch (e) {}
          renderServers(results[1].value);
        } else if (serverHost) {
          serverHost.innerHTML = '<p class="status-error">' + esc(t('status.error')) + '</p>';
        }
      }).catch(function () {});
    }
    // 先用上次缓存的快照占位，避免进入页面时整块空白
    try {
      var c1 = JSON.parse(localStorage.getItem('cba-status-cache-sites') || 'null');
      var c2 = JSON.parse(localStorage.getItem('cba-status-cache-servers') || 'null');
      if (c1) renderSites(c1);
      if (c2) renderServers(c2);
    } catch (e) {}
    if (serverHost) {
      serverHost.addEventListener('click', function (e) {
        var card = e.target && e.target.closest ? e.target.closest('[data-server-open]') : null;
        if (!card) return;
        openDrawer(card.getAttribute('data-server-id') || '');
      });
      serverHost.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var card = e.target && e.target.closest ? e.target.closest('[data-server-open]') : null;
        if (!card) return;
        e.preventDefault();
        openDrawer(card.getAttribute('data-server-id') || '');
      });
    }
    loadStatus();
    statusTimer = setInterval(function () {
      if (!document.hidden) loadStatus();
    }, 60000);
  }

  function initPage() {
    cleanupPage();
    root.classList.remove('disc-open', 'bar-hidden');
    barAnchor = scrollY;
    root.style.overflow = '';
    var staleIntro = $('.intro');
    if (staleIntro && !root.classList.contains('js-intro')) staleIntro.remove();
    // 重置页面级引用
    home = $('.home');
    work = null; shot = null; thumbs = null; POSTS = []; pIdx = -1;
    rot = null; squares = null; sIdx = 0;
    quotes = null; track = null; qN = 0; qIdx = 0;
    words = []; wordsEl = null;
    hero = null; about = null; wl = null; wr = null; labels = []; prog = null; progTick = null;
    prose = $('.prose'); tocLinks = []; tocBox = null; tocBtn = null; tocBackdrop = null;
    refreshK();
    updateYears();
    layout();
    root.classList.add('layout-ready');
    refreshScrollRefs();
    var instantEnter = root.classList.contains('no-enter-anim');
    if (!instantEnter) initReveal();
    if (home) {
      initHome();
      initSubscribe();
      initAboutSummary();
    }
    if (prose) {
      initToc();
      initShare();
      initCode();
      initImages();
    }
    if ($('.disc-wrap')) {
      if (!prose) initToc();
      initDiscover();
    }
    if ($('.app-page')) initApp();
    if ($('.lz-page')) initLzApp();
    if ($('.ib-page')) initIboxVersion();
    initCopyButtons();
    if ($('[data-status-page]')) initStatus();
    if ($('[data-bili-video]')) loadBiliVideos();
    if ($('[data-artalk]')) scheduleArtalk();
    $$('.prose .code').forEach(fitCode);
    if (!instantEnter) initDraw();
    setupLinkPrefetch();
    update();
    queueSnap();
    if (location.hash) {
      var id = location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch (e) {}
      var target = id && document.getElementById(id);
      if (target) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { target.scrollIntoView(); });
        });
      }
    }
  }

  window.__cbaSnap = queueSnap;
  function closeOverlays() {
    // 索引覆盖层不提前收起，等新页面 DOM 就绪并切换时再一起替换，避免中间露出底页干等
    if (prefsOpen) closePrefs(false);
    if (searchOpen) closeSearch();
    if (tocBox && tocBox.classList.contains('open')) setToc(false);
    closeMusicPanel();
    closeLightbox();
  }

  // Astro ClientRouter 换页生命周期：顶栏 / 索引入口 / 搜索浮层 / 灯箱 / 粒子画布都通过 persist 常驻，
  // 换页时只需要同步顶栏状态、恢复主题类并重新初始化 #page 内容。
  var nextHeader = null;
  document.addEventListener('astro:before-preparation', closeOverlays);
  document.addEventListener('astro:before-swap', function (event) {
    var doc = event.newDocument;
    if (!doc) return;
    var bar = doc.querySelector('body > header.bar');
    var back = bar && bar.querySelector('.back');
    nextHeader = bar ? {
      cls: bar.className,
      back: back ? {
        hidden: back.hasAttribute('hidden'),
        href: back.getAttribute('href'),
        label: back.getAttribute('aria-label'),
        title: back.getAttribute('title')
      } : null
    } : null;
  });
  function applyHeaderState() {
    var isEn = location.pathname === '/en' || location.pathname.startsWith('/en/');
    var base = isEn ? '/en' : '';
    var overlayOpen = root.classList.contains('disc-open');
    var disc = $('.discover-btn');
    if (disc) {
      var dkey = overlayOpen ? 'nav.closeDiscover' : 'nav.discover';
      disc.setAttribute('data-i18n-aria', dkey);
      disc.setAttribute('data-i18n-title', dkey);
      disc.setAttribute('aria-label', t(dkey));
      disc.setAttribute('title', t(dkey));
      disc.setAttribute('aria-expanded', String(overlayOpen));
      if (overlayOpen) disc.setAttribute('aria-current', 'page');
      else disc.removeAttribute('aria-current');
    }
    if (nextHeader) {
      var bar = $('body > header.bar');
      if (bar) {
        bar.className = nextHeader.cls;
        var back = $('.back', bar);
        if (back && nextHeader.back) {
          back.hidden = nextHeader.back.hidden;
          var href = nextHeader.back.href || (isEn ? '/en/' : '/');
          back.setAttribute('href', href);
          var bkey = '';
          if (!back.hidden) bkey = href === base + '/' || (isEn && href === '/en/') ? 'nav.backHome' : href === base + '/posts' ? 'nav.backPosts' : '';
          if (bkey) {
            back.setAttribute('data-i18n-aria', bkey);
            back.setAttribute('data-i18n-title', bkey);
            back.setAttribute('aria-label', t(bkey));
            back.setAttribute('title', t(bkey));
          } else {
            back.setAttribute('data-i18n-aria', 'nav.back');
            back.removeAttribute('data-i18n-title');
            back.setAttribute('aria-label', t('nav.back'));
            if (nextHeader.back.title) back.setAttribute('title', nextHeader.back.title);
            else back.removeAttribute('title');
          }
        }
      }
      nextHeader = null;
    }
  }
  function restoreRoot() {
    var t = '', p = '';
    try {
      t = localStorage.getItem('cba-theme') || '';
      p = localStorage.getItem('cba-palette') || '';
    } catch (e) {}
    if (t !== 'light' && t !== 'dark') {
      t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    if (PALETTES.indexOf(p) < 0) p = paletteName();
    var lang = location.pathname === '/en' || location.pathname.startsWith('/en/') ? 'en' : 'zh';
    root.dataset.locale = lang;
    root.dataset.lang = lang;
    applyPalette(p, false);
    applyTheme(t, false);
    applyI18n();
    applyBackground(bgEnabled(), false);
    root.classList.add('js');
    if (!RM && 'IntersectionObserver' in window) root.classList.add('lines');
  }
  document.addEventListener('astro:after-swap', function () {
    // 顶栏和页面内容进场动画只在首次打开站点时播放，站内换页不重播
    root.classList.add('header-settled', 'no-enter-anim');
    restoreRoot();
    applyHeaderState();
  });

  setupMusic();

  var initialLoadDone = document.readyState === 'complete';
  document.addEventListener('astro:page-load', function () {
    if (!initialLoadDone) { initialLoadDone = true; return; }
    initPage();
  });
  initPage();
})();
