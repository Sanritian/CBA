import { t, applyI18n, setLang, catLabel } from './i18n.js';

/* ============================================================
   CBA 博客 — 交互
   1. 网格计算：--u / --gut / --cols / --rows，宽屏钉屏、窄屏流式
   2. 盒子描边绘制、滚动驱动、粒子球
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
    syncThemeColor();
  }
  function giscusTheme() {
    return themeName() === 'light' ? 'light' : 'dark_dimmed';
  }
  function syncGiscus() {
    var t = giscusTheme();
    $$('iframe.giscus-frame').forEach(function (f) {
      try {
        f.contentWindow.postMessage({ giscus: { setConfig: { theme: t } } }, 'https://giscus.app');
      } catch (e) {}
    });
    return t;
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
    root.dataset.theme = t;
    syncThemeControls(t);
    syncThemeColor();
    if (persist) {
      try { localStorage.setItem('cba-theme', t); } catch (e) {}
    }
    syncGiscus();
  }
  applyPalette(paletteName(), false);
  applyTheme(themeName(), false);
  applyI18n();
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
      setLang(lopt.dataset.langOption, true);
      syncThemeControls(themeName());
      closeLangSelect(box2);
      var tr = box2 && $('[data-lang-trigger]', box2);
      if (tr) tr.focus();
      return;
    }
    var lbtn = target.closest('[data-lang-set]');
    if (lbtn) {
      setLang(lbtn.dataset.langSet, true);
      syncThemeControls(themeName());
      return;
    }
    var btn = target.closest('[data-theme-toggle]');
    if (btn) {
      applyTheme(themeName() === 'light' ? 'dark' : 'light', true);
      return;
    }
    var pbtn = target.closest('[data-palette-set]');
    if (pbtn) applyPalette(pbtn.dataset.paletteSet, true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.lang-select.open').forEach(function (sel) {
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


  // 发现页：指南针按钮变为关闭按钮；从站内进入则返回上一页，直接打开时按 href="/" 回落首页
  var discoverBtn = $('.discover-btn');
  if (discoverBtn) {
    discoverBtn.addEventListener('click', function (e) {
      if (discoverBtn.getAttribute('aria-current') !== 'page') return;
      var state = history.state;
      if (state && typeof state.index === 'number' && state.index > 0) {
        e.preventDefault();
        e.stopPropagation();
        history.back();
      }
    });
  }

  // <BiliVideo>：全屏状态同步（每个视频的事件在 initBiliVideos 中绑定）
  document.addEventListener('fullscreenchange', function () {
    $$('[data-bili-video]').forEach(function (fig) {
      var on = document.fullscreenElement === fig;
      fig.classList.toggle('is-fullscreen', on);
      var btn = $('[data-bili-fullscreen]', fig);
      if (btn) {
        var key = on ? 'bili.exitFullscreen' : 'bili.fullscreen';
        btn.setAttribute('data-i18n-aria', key);
        btn.setAttribute('data-i18n-title', key);
        btn.setAttribute('aria-label', t(key));
        btn.setAttribute('title', t(key));
      }
    });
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
  var musicBtn = null, musicPanel = null;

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
      var OW = big ? 5 : 4, base = Math.floor(C / 6), rest = C % 6, c = 1;
      A('a-head', top - 2, 1, top, C + 1);
      A('a-text', top, 1, R - 1, C + 1 - OW); A('a-orb', top, C + 1 - OW, R - 1, C + 1);
      K.tool && K.tool.forEach(function (t, i) {
        var w = base + (i < rest ? 1 : 0);
        A('tool', R - 1, c, R, c + w, i);
        c += w;
      });

      /* 订阅 */
      var A2 = big ? 5 : 4, F = big ? 5 : 4, gap = big ? 1 : 0;
      var FR = R - 1 - top, keep = FR - cap - 3 >= 2;
      A('c-head', top - 2, 1, top, C + 1);
      A('box1', top, 1, top + 2, 1 + A2); A('box2', Math.max(top + 2, R - 3), 1, R - 1, 1 + A2);
      A('c-orb', top, 1 + A2 + gap, R - 1, C + 1 - F - gap);
      A('form', top, C + 1 - F, R - 1, C + 1);
      A('f-copy', R - 1, 1, R, 4); A('f-priv', R - 1, 4, R, 6);
      A('f-terms', R - 1, 6, R, 8); A('f-credit', R - 1, C - 2, R, C + 1);
      var nameField = $('[data-name-field]');
      if (nameField) nameField.hidden = !keep;
      if (form) {
        form.style.setProperty('--msg', Math.max(1, FR - cap - (keep ? 3 : 2)));
        form.style.setProperty('--fr', FR);
      }
    } else {
      /* 窄屏主视觉 */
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
      if (form) { form.style.setProperty('--msg', 3); form.style.setProperty('--fr', 6 + cap); }
      $$('[data-rows]').forEach(function (el) {
        el.style.height = (+el.dataset.rows * u + (el.matches('.b, .quotes') ? 1 : 0)) + 'px';
      });
      snapFlow();
    }
  }

  // 发现页：PC 左侧目录固定 4 格 + 右侧内容；<=989px 目录收进右下角抽屉（与文章目录共用 .toc）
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
    var trioCols = flow || C < 12 ? C : Math.floor(C / 3);
    $$('[data-app-span]', page).forEach(function (el) {
      var kind = el.dataset.appSpan;
      var span = C;
      if (kind === 'hero-l') span = heroL;
      else if (kind === 'hero-r') span = heroR;
      else if (kind === 'docs-l') span = docsL;
      else if (kind === 'docs-r') span = docsR;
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
      setTimeout(done, 1000);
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
        setTimeout(leave, 1300);
      }, 900 + letters.length * 70);
    });
    setTimeout(done, 7000);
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
    var t1 = $('[data-p-t1]'), t2 = $('[data-p-t2]');
    if (t1) t1.textContent = p.t[0];
    if (t2) t2.textContent = p.t[1] || '';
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

  var SERVICES = [
    { a: 'home.services.notes.a', b: 'home.services.notes.b', d: 'home.services.notes.d' },
    { a: 'home.services.resources.a', b: 'home.services.resources.b', d: 'home.services.resources.d' },
    { a: 'home.services.works.a', b: 'home.services.works.b', d: 'home.services.works.d' }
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

    // 栏目轮换
    rot = $('[data-rot]'); squares = $('[data-rot-squares]');
    sIdx = 0;
    if (rot && squares) {
      var setI18nText = function (el, key) {
        if (!el) return;
        el.setAttribute('data-i18n', key);
        el.textContent = t(key);
      };
      var showService = function (i) {
        sIdx = (i + SERVICES.length) % SERVICES.length;
        var sv = SERVICES[sIdx];
        setI18nText($('[data-rot-a]'), sv.a);
        setI18nText($('[data-rot-b]'), sv.b);
        setI18nText($('[data-rot-d]'), sv.d);
        $$('button', squares).forEach(function (b, j) {
          b.setAttribute('aria-current', String(j === sIdx));
          b.setAttribute('aria-label', t('home.services.view', { name: t(SERVICES[j].a) }));
        });
        if (!RM) replay(rot, 'go');
      };
      var restart = function () {
        clearInterval(rotTimer);
        if (!RM) rotTimer = setInterval(function () { showService(sIdx + 1); }, 3600);
      };
      SERVICES.forEach(function (sv, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', t('home.services.view', { name: t(sv.a) }));
        b.addEventListener('click', function () { showService(i); restart(); });
        squares.appendChild(b);
      });
      rot.addEventListener('mouseenter', function () { clearInterval(rotTimer); });
      rot.addEventListener('mouseleave', restart);
      rot.addEventListener('focusin', function () { clearInterval(rotTimer); });
      showService(0);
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
  var queued = false;
  function update() {
    queued = false;
    var vh = innerHeight;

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
      var max = root.scrollHeight - vh;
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
    if (root.clientWidth === lastW && innerHeight === lastH) return;
    lastW = root.clientWidth; lastH = innerHeight;
    layout();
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
    tocLinks = $$('.toc a');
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
    tocBox = $('.toc');
    tocBtn = $('[data-toc-toggle]');
    tocBackdrop = $('.toc-backdrop');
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

  /* ---------------- 发现页：目录高亮与锚点跳转 ---------------- */
  function updateDiscover() {
    if (!discSections.length) return;
    var id = '';
    if (discLock) {
      id = discLock.slice(1);
    } else {
      var atBottom = scrollY + innerHeight >= root.scrollHeight - 2;
      if (atBottom) {
        id = discSections[discSections.length - 1].id;
      } else {
        // 以视口 55% 处为阅读线，取阅读线上方最近的一个分区
        var line = scrollY + innerHeight * (G.flow ? 0.35 : 0.55);
        id = discSections[0].id;
        for (var i = 0; i < discSections.length; i++) {
          var top = discSections[i].getBoundingClientRect().top + scrollY;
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
        history.replaceState(history.state, '', '#' + id);
      });
    });

    updateDiscover();
  }

  /* ---------------- 应用宣传页：在线解析 / 健康检查 / 复制 ---------------- */
  function initApp() {
    var page = $('.app-page');
    if (!page) return;
    var base = (page.dataset.apiBase || '').replace(/\/+$/, '');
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
      fetch(base + '/bilihp', { cache: 'no-store', signal: ctrl.signal })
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

    $$('[data-copy-target]', page).forEach(function (btn) {
      var timer = null;
      btn.addEventListener('click', function () {
        var el = $(btn.dataset.copyTarget, page);
        if (!el) return;
        copyText((el.textContent || '').trim(), function () {
          btn.classList.add('copied');
          clearTimeout(timer);
          timer = setTimeout(function () { btn.classList.remove('copied'); }, 1500);
        });
      });
    });

    if (base) checkStatus();
    else setStatus('', t('app.status.idle'));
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

    // 先把展示型盒子的高度补到整格：上下篇、相关卡片、评论占位框
    // 行高常有小数像素，留 1px 容差，避免 76.2px 这种被多算一整格
    function cellsFor(h) {
      return Math.max(1, Math.ceil((h - 2) / u));
    }
    $$('.prose .code').forEach(fitCode);
    $$('.c-note').forEach(function (el) {
      el.style.height = '';
      el.style.paddingTop = '';
      el.style.paddingBottom = '';
      var h = el.getBoundingClientRect().height;
      if (!h) return;
      var target = cellsFor(h) * u + 1;
      el.style.height = target + 'px';
      var extra = target - h;
      if (extra > 0.5) {
        var pt = px(getComputedStyle(el).paddingTop);
        var pb = px(getComputedStyle(el).paddingBottom);
        el.style.paddingTop = (pt + extra / 2) + 'px';
        el.style.paddingBottom = (pb + extra / 2) + 'px';
      }
    });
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
        var target2 = el.matches('.prose h2')
          ? Math.ceil((ptop - 0.5) / u) * u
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
      else location.href = '/search';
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

  /* ---------------- Giscus 评论 ---------------- */
  function initGiscus() {
    var giscusBox = $('[data-giscus]');
    if (!giscusBox || !giscusBox.dataset.repo) return;
    var gs = document.createElement('script');
    gs.src = 'https://giscus.app/client.js';
    gs.async = true;
    gs.crossOrigin = 'anonymous';
    var ga = {
      'data-repo': giscusBox.dataset.repo,
      'data-repo-id': giscusBox.dataset.repoId,
      'data-category': giscusBox.dataset.category,
      'data-category-id': giscusBox.dataset.categoryId,
      'data-mapping': giscusBox.dataset.mapping || 'pathname',
      'data-strict': giscusBox.dataset.strict || '0',
      'data-reactions-enabled': giscusBox.dataset.reactionsEnabled || '1',
      'data-emit-metadata': giscusBox.dataset.emitMetadata || '0',
      'data-input-position': giscusBox.dataset.inputPosition || 'top',
      'data-theme': giscusTheme(),
      'data-lang': giscusBox.dataset.lang || 'zh-CN',
      'data-loading': 'lazy',
    };
    Object.keys(ga).forEach(function (k) {
      if (ga[k]) gs.setAttribute(k, ga[k]);
    });
    giscusBox.appendChild(gs);
  }

  /* ---------------- 粒子球 ---------------- */
  (function () {
    var canvas = $('.orb');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var anchors = $$('main [data-orb]');
    var N = innerWidth < 700 ? 900 : 1700;
    var pts = new Float32Array(N * 3), seed = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      var y = 1 - ((i + 0.5) / N) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      pts[i * 3] = Math.cos(th) * r; pts[i * 3 + 1] = y; pts[i * 3 + 2] = Math.sin(th) * r;
      seed[i] = Math.random();
    }
    var SHAPES = { sphere: [0.035, 0], blob: [0.13, 0], dust: [0.05, 0.38] };
    var PALETTE_COLORS = {
      teal: {
        dark: { white: [250, 250, 250], teal: [67, 202, 188], amber: [217, 164, 65], rose: [224, 138, 124] },
        light: { white: [23, 23, 26], teal: [18, 137, 125], amber: [156, 109, 19], rose: [180, 85, 63] },
      },
      amber: {
        dark: { white: [251, 247, 239], teal: [231, 164, 76], amber: [214, 179, 111], rose: [230, 142, 118] },
        light: { white: [28, 24, 19], teal: [163, 95, 12], amber: [127, 103, 24], rose: [176, 82, 60] },
      },
      indigo: {
        dark: { white: [244, 248, 255], teal: [93, 169, 255], amber: [224, 179, 92], rose: [232, 144, 158] },
        light: { white: [18, 23, 34], teal: [31, 99, 196], amber: [138, 100, 22], rose: [178, 74, 97] },
      },
      rose: {
        dark: { white: [253, 244, 247], teal: [240, 127, 160], amber: [224, 176, 106], rose: [196, 155, 230] },
        light: { white: [29, 20, 24], teal: [192, 61, 104], amber: [142, 105, 27], rose: [118, 83, 181] },
      },
    };
    function themeCol(name) {
      var pal = PALETTE_COLORS[root.dataset.palette] || PALETTE_COLORS.teal;
      var set = pal[themeName()] || pal.dark;
      return set[name] || set.white;
    }
    var col0 = themeCol('white').slice();
    var cur = { x: innerWidth / 2, y: innerHeight / 2, r: 0, blob: 0.035, dust: 0, a: 0, col: col0.slice() };
    var tgt = { x: cur.x, y: cur.y, r: 0, blob: 0.035, dust: 0, a: 0, col: col0.slice(), name: 'sphere' };
    var mx = 0, my = 0, smx = 0, smy = 0, dpr = 1, W = 0, H = 0;
    var readout = $('[data-readout]'), pMeta = $('[data-p-meta]'), lastRead = 0;
    document.addEventListener('astro:page-load', function () {
      anchors = $$('main [data-orb]');
      readout = $('[data-readout]');
      pMeta = $('[data-p-meta]');
    });

    var cleared = true;
    function size() {
      // 高分屏上把画布像素比封顶到 1.5：点阵本身很小，再高的倍率只会白烧 GPU
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cleared = true;
    }
    function pick() {
      var best = null, bd = Infinity, vc = H / 2;
      for (var k = 0; k < anchors.length; k++) {
        var rc = anchors[k].getBoundingClientRect();
        if (rc.bottom < 0 || rc.top > H || rc.width === 0) continue;
        var d = Math.abs((rc.top + rc.bottom) / 2 - vc);
        if (d < bd) { bd = d; best = { el: anchors[k], rc: rc }; }
      }
      if (!best) { tgt.a = 0; return; }
      var el = best.el, rc2 = best.rc, sh = SHAPES[el.dataset.orb] || SHAPES.sphere;
      tgt.x = rc2.left + rc2.width / 2;
      tgt.y = rc2.top + rc2.height / 2;
      tgt.r = Math.min(rc2.width, rc2.height) * (+el.dataset.orbScale || 0.3);
      tgt.blob = sh[0]; tgt.dust = sh[1]; tgt.a = 1;
      tgt.col = themeCol(el.dataset.orbColor);
      tgt.name = el.dataset.orb;
    }
    function draw(t) {
      pick();
      var k = RM ? 1 : 0.12, kc = RM ? 1 : 0.06;
      if (cur.r === 0) { cur.x = tgt.x; cur.y = tgt.y; }
      cur.x += (tgt.x - cur.x) * k; cur.y += (tgt.y - cur.y) * k; cur.r += (tgt.r - cur.r) * k;
      cur.blob += (tgt.blob - cur.blob) * kc; cur.dust += (tgt.dust - cur.dust) * kc;
      cur.a += (tgt.a - cur.a) * kc;
      for (var c = 0; c < 3; c++) cur.col[c] += (tgt.col[c] - cur.col[c]) * kc;
      smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
      if (cur.a > 0.01 && cur.r > 2) {
        cleared = false;
        ctx.clearRect(0, 0, W, H);
        var time = RM ? 0 : t;
        var ry = time * 0.00018 + smx * 0.6, rx = 0.35 + smy * 0.4;
        var cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
        ctx.fillStyle = 'rgb(' + (cur.col[0] | 0) + ',' + (cur.col[1] | 0) + ',' + (cur.col[2] | 0) + ')';
        for (var i2 = 0; i2 < N; i2++) {
          var x = pts[i2 * 3], y2 = pts[i2 * 3 + 1], z = pts[i2 * 3 + 2];
          var d2 = 1 + cur.blob * 2.2 * Math.sin(x * 3.1 + time * 0.0011) * Math.sin(y2 * 2.7 + time * 0.0013) * Math.sin(z * 3.3 + time * 0.0009);
          d2 += cur.dust * (seed[i2] - 0.5) * 2 * (0.7 + 0.3 * Math.sin(time * 0.0006 + seed[i2] * 6.28));
          x *= d2; y2 *= d2; z *= d2;
          var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
          var y1 = y2 * cx - z1 * sx, z2 = y2 * sx + z1 * cx;
          var p2 = 2.8 / (2.8 - z2);
          var sz = (0.55 + (z2 + 1) * 0.5) * (cur.dust > 0.2 ? 0.8 : 1);
          ctx.globalAlpha = Math.max(0, (0.14 + (z2 + 1) * 0.36) * cur.a);
          ctx.fillRect(cur.x + x1 * cur.r * p2, cur.y + y1 * cur.r * p2, sz, sz);
        }
        ctx.globalAlpha = 1;
      } else if (!cleared) {
        ctx.clearRect(0, 0, W, H);
        cleared = true;
      }
      if (t - lastRead > 250) {
        lastRead = t;
        if (readout) readout.textContent = 'points ' + N + ' · rot ' + ((t * 0.00018) % 6.283).toFixed(2) + ' rad · blob ' + cur.blob.toFixed(2);
        if (pMeta) pMeta.textContent = 'shape ' + tgt.name + ' · ' + cur.blob.toFixed(2);
      }
      if (!RM) requestAnimationFrame(draw);
    }
    addEventListener('pointermove', function (e) {
      mx = (e.clientX / innerWidth) * 2 - 1;
      my = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
    addEventListener('resize', function () { size(); if (RM) draw(0); });
    size();
    if (RM) {
      addEventListener('scroll', function () { requestAnimationFrame(function () { draw(0); }); }, { passive: true });
      draw(0);
    } else {
      requestAnimationFrame(draw);
    }
  })();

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

  /* ---------------- 悬浮音乐播放器（原生 audio） ---------------- */
  function closeMusicPanel() {
    if (musicPanel) {
      musicPanel.hidden = true;
      musicPanel.classList.remove('list-open');
      var mainEl = $('[data-music-main]', musicPanel);
      if (mainEl) mainEl.hidden = false;
      var listEl = $('[data-music-list]', musicPanel);
      if (listEl) listEl.hidden = true;
      var listBtn = $('[data-music-list-toggle]', musicPanel);
      if (listBtn) listBtn.setAttribute('aria-expanded', 'false');
    }
    if (musicBtn) musicBtn.setAttribute('aria-expanded', 'false');
  }
  function initMusic() {
    musicBtn = $('[data-music-toggle]');
    musicPanel = $('[data-music-panel]');
    if (!musicBtn || !musicPanel) return;
    var audio = $('[data-music-audio]', musicPanel);
    var dataEl = $('#music-data');
    if (!audio || !dataEl) return;
    var conf = {};
    try {
      conf = JSON.parse(dataEl.textContent || '{}');
    } catch (e) {
      conf = {};
    }
    var localTracks = Array.isArray(conf) ? conf : Array.isArray(conf.local) ? conf.local : [];
    var metingUrl = !Array.isArray(conf) && conf.meting ? String(conf.meting) : '';
    var tracks = localTracks.slice();
    if (!tracks.length && !metingUrl) return;

    var titleEl = $('[data-music-title]', musicPanel);
    var artistEl = $('[data-music-artist]', musicPanel);
    var artEl = $('[data-music-art]', musicPanel);
    var coverEl = $('[data-music-cover]', musicPanel);
    var indexEl = $('[data-music-index]', musicPanel);
    var posEl = $('[data-music-pos]', musicPanel);
    var countEl = $('[data-music-count]', musicPanel);
    var totalEl = $('[data-music-total]', musicPanel);
    var curEl = $('[data-music-cur]', musicPanel);
    var durEl = $('[data-music-dur]', musicPanel);
    var rangeEl = $('[data-music-range]', musicPanel);
    var playBtn = $('[data-music-play]', musicPanel);
    var prevBtn = $('[data-music-prev]', musicPanel);
    var nextBtn = $('[data-music-next]', musicPanel);
    var closeBtn = $('[data-music-close]', musicPanel);
    var mainEl = $('[data-music-main]', musicPanel);
    var listEl = $('[data-music-list]', musicPanel);
    var listBtn = $('[data-music-list-toggle]', musicPanel);
    var rows = [];
    var musicIdx = 0, loaded = false, started = false;

    function pad(n) {
      return String(n).padStart(2, '0');
    }
    function fmt(sec) {
      if (!isFinite(sec) || sec < 0) sec = 0;
      var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function absUrl(u) {
      if (!u) return '';
      try {
        return new URL(String(u), location.href).href;
      } catch (e) {
        return String(u);
      }
    }
    function mapMeting(data) {
      var arr = Array.isArray(data)
        ? data
        : data && Array.isArray(data.data)
          ? data.data
          : data && Array.isArray(data.songs)
            ? data.songs
            : [];
      return arr
        .map(function (item, i) {
          return {
            title: String(item.title || item.name || 'Track ' + (i + 1)),
            artist: String(item.author || item.artist || ''),
            src: absUrl(item.url || item.src || ''),
            cover: absUrl(item.pic || item.cover || ''),
          };
        })
        .filter(function (tr) {
          return !!tr.src;
        });
    }
    function syncRows() {
      rows.forEach(function (row) {
        row.setAttribute('aria-current', String(Number(row.dataset.musicTrack) === musicIdx));
      });
    }
    function renderRows() {
      if (countEl) countEl.textContent = pad(tracks.length);
      if (totalEl) totalEl.textContent = pad(tracks.length);
      if (!listEl) return;
      listEl.textContent = '';
      rows = [];
      tracks.forEach(function (tr, i) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'music-row';
        btn.setAttribute('role', 'listitem');
        btn.dataset.musicTrack = String(i);
        btn.setAttribute('aria-current', i === musicIdx ? 'true' : 'false');
        var n = document.createElement('span');
        n.className = 'music-row-i mono';
        n.textContent = pad(i + 1);
        var title = document.createElement('span');
        title.className = 'music-row-title';
        title.textContent = tr.title || '';
        var artist = document.createElement('span');
        artist.className = 'music-row-artist mono';
        artist.textContent = tr.artist || '';
        btn.appendChild(n);
        btn.appendChild(title);
        btn.appendChild(artist);
        btn.addEventListener('click', function () {
          started = true;
          loadTrack(i, true);
        });
        listEl.appendChild(btn);
        rows.push(btn);
      });
    }
    function setTrackInfo(i) {
      if (!tracks.length) return;
      musicIdx = (i + tracks.length) % tracks.length;
      var tr = tracks[musicIdx] || {};
      if (titleEl) titleEl.textContent = tr.title || '';
      if (artistEl) artistEl.textContent = tr.artist || '';
      if (indexEl) indexEl.textContent = pad(musicIdx + 1);
      if (posEl) posEl.textContent = pad(musicIdx + 1);
      if (artEl && coverEl) {
        if (tr.cover) {
          artEl.classList.add('has-cover');
          coverEl.hidden = false;
          coverEl.onerror = function () {
            coverEl.hidden = true;
            coverEl.removeAttribute('src');
            artEl.classList.remove('has-cover');
          };
          coverEl.src = tr.cover;
        } else {
          coverEl.onerror = null;
          coverEl.hidden = true;
          coverEl.removeAttribute('src');
          artEl.classList.remove('has-cover');
        }
      }
      if (rangeEl) rangeEl.value = '0';
      if (curEl) curEl.textContent = '0:00';
      if (durEl) durEl.textContent = '0:00';
      syncRows();
    }
    function setPlayUi() {
      var playing = !audio.paused && !audio.ended;
      musicPanel.classList.toggle('playing', playing);
      musicBtn.classList.toggle('playing', playing);
      var key = playing ? 'music.pauseAria' : 'music.playAria';
      playBtn.setAttribute('data-i18n-aria', key);
      playBtn.setAttribute('data-i18n-title', key);
      playBtn.setAttribute('aria-label', t(key));
      playBtn.setAttribute('title', t(key));
    }
    function loadTrack(i, autoplay) {
      if (!tracks.length) return;
      setTrackInfo(i);
      loaded = true;
      audio.src = tracks[musicIdx].src || '';
      setPlayUi();
      if (autoplay) {
        var p = audio.play();
        if (p && p.catch) p.catch(function () { setPlayUi(); });
      }
    }
    function ensureLoaded() {
      if (!loaded && tracks.length) loadTrack(0, false);
    }
    function applyTracks(newTracks) {
      if (!newTracks.length || started) return;
      tracks = newTracks;
      musicIdx = 0;
      loaded = false;
      if (!audio.paused) audio.pause();
      audio.removeAttribute('src');
      try { audio.load(); } catch (e) {}
      renderRows();
      setTrackInfo(0);
      setPlayUi();
    }
    function fetchMeting(url) {
      fetch(url, { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          var mapped = mapMeting(data);
          if (!mapped.length) throw new Error('empty playlist');
          applyTracks(mapped);
        })
        .catch(function (err) {
          // 请求失败时保留本地示例歌单
          try {
            console.warn('[CBA music] Meting playlist failed, using local fallback:', err && err.message ? err.message : err);
          } catch (e) {}
        });
    }
    function setListView(open) {
      if (!mainEl || !listEl || !listBtn) return;
      musicPanel.classList.toggle('list-open', open);
      mainEl.hidden = open;
      listEl.hidden = !open;
      listBtn.setAttribute('aria-expanded', String(open));
    }
    function openMusic(open) {
      if (open) {
        if (tocBox && tocBox.classList.contains('open')) setToc(false);
        ensureLoaded();
        musicPanel.hidden = false;
        musicPanel.classList.add('drawn');
        musicBtn.setAttribute('aria-expanded', 'true');
      } else {
        closeMusicPanel();
      }
    }

    musicPanel.classList.add('drawn');
    renderRows();
    if (tracks.length) setTrackInfo(0);
    musicBtn.addEventListener('click', function () {
      openMusic(musicPanel.hidden);
    });
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        openMusic(false);
        musicBtn.focus();
      });
    }
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (!tracks.length) return;
        started = true;
        ensureLoaded();
        if (audio.paused) {
          var p = audio.play();
          if (p && p.catch) p.catch(function () { setPlayUi(); });
        } else {
          audio.pause();
        }
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (!tracks.length) return;
        started = true;
        var was = !audio.paused;
        ensureLoaded();
        loadTrack(musicIdx - 1, was);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (!tracks.length) return;
        started = true;
        var was = !audio.paused;
        ensureLoaded();
        loadTrack(musicIdx + 1, was);
      });
    }
    if (listBtn) {
      listBtn.addEventListener('click', function () {
        setListView(!musicPanel.classList.contains('list-open'));
      });
    }
    if (rangeEl) {
      rangeEl.addEventListener('input', function () {
        if (!loaded || !isFinite(audio.duration) || audio.duration <= 0) return;
        audio.currentTime = (Number(rangeEl.value) / 1000) * audio.duration;
      });
    }
    audio.addEventListener('loadedmetadata', function () {
      if (durEl) durEl.textContent = fmt(audio.duration);
    });
    audio.addEventListener('durationchange', function () {
      if (durEl) durEl.textContent = fmt(audio.duration);
    });
    audio.addEventListener('timeupdate', function () {
      if (curEl) curEl.textContent = fmt(audio.currentTime);
      if (rangeEl && isFinite(audio.duration) && audio.duration > 0) {
        rangeEl.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
      }
    });
    audio.addEventListener('play', setPlayUi);
    audio.addEventListener('pause', setPlayUi);
    audio.addEventListener('ended', function () {
      if (tracks.length > 1) loadTrack(musicIdx + 1, true);
      else if (tracks.length) {
        audio.currentTime = 0;
        setPlayUi();
      }
    });

    document.addEventListener('click', function (e) {
      if (musicPanel.hidden) return;
      var target = e.target;
      if (target && target.closest && (target.closest('[data-music-panel]') || target.closest('[data-music-toggle]'))) return;
      closeMusicPanel();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || musicPanel.hidden) return;
      closeMusicPanel();
      musicBtn.focus();
    });
    setPlayUi();
    if (metingUrl) fetchMeting(metingUrl);
  }

  /* ---------------- 文章内 BiliVideo 自定义控件 ---------------- */
  function initBiliVideos() {
    $$('[data-bili-video]').forEach(function (fig) {
      if (fig.dataset.biliReady === '1') return;
      var video = $('video[data-bili-player]', fig);
      if (!video) return;
      fig.dataset.biliReady = '1';
      var stage = $('.bili-video-stage', fig);
      var cover = $('[data-bili-play]', fig);
      var toggle = $('[data-bili-play-toggle]', fig);
      var range = $('[data-bili-range]', fig);
      var curEl = $('[data-bili-cur]', fig);
      var durEl = $('[data-bili-dur]', fig);
      var volRange = $('[data-bili-volume]', fig);
      var progressFill = $('[data-bili-progress-fill]', fig);
      var muteBtn = $('[data-bili-mute]', fig);
      var fsBtn = $('[data-bili-fullscreen]', fig);
      var lastVol = 1;
      var hideTimer = null;
      var dragging = false;
      var HIDE_DELAY = 2600;

      function clearHide() {
        if (hideTimer) {
          clearTimeout(hideTimer);
          hideTimer = null;
        }
      }
      function showControls() {
        fig.classList.remove('controls-idle');
      }
      function hasKeyboardFocus() {
        var ae = document.activeElement;
        if (!ae || !fig.contains(ae)) return false;
        try {
          return ae.matches(':focus-visible');
        } catch (e) {
          return true;
        }
      }
      function hideControlsNow() {
        if (!video.paused && !video.ended && !dragging && !hasKeyboardFocus()) {
          fig.classList.add('controls-idle');
        }
      }
      function scheduleHide(delay) {
        clearHide();
        if (video.paused || video.ended || fig.classList.contains('is-error')) return;
        hideTimer = setTimeout(hideControlsNow, delay || HIDE_DELAY);
      }
      function activity() {
        showControls();
        scheduleHide();
      }

      function fmt(sec) {
        if (!isFinite(sec) || sec < 0) sec = 0;
        var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
      }
      function syncProgress() {
        var ratio = 0;
        if (isFinite(video.duration) && video.duration > 0) {
          ratio = Math.min(1, Math.max(0, video.currentTime / video.duration));
        }
        if (progressFill) progressFill.style.width = (ratio * 100).toFixed(2) + '%';
        if (range && isFinite(video.duration) && video.duration > 0) {
          range.value = String(Math.round(ratio * 1000));
        }
      }
      function setBtnLabel(btn, key) {
        if (!btn) return;
        btn.setAttribute('data-i18n-aria', key);
        btn.setAttribute('data-i18n-title', key);
        btn.setAttribute('aria-label', t(key));
        btn.setAttribute('title', t(key));
      }
      function syncErrorUi() {
        var err = fig.classList.contains('is-error');
        setBtnLabel(cover, err ? 'bili.retry' : 'bili.play');
      }
      function syncPlay() {
        var playing = !video.paused && !video.ended;
        fig.classList.toggle('is-playing', playing);
        if (playing) {
          fig.classList.add('is-started');
          if (fig.classList.contains('is-error')) {
            fig.classList.remove('is-error');
            syncErrorUi();
          }
          showControls();
          scheduleHide();
        } else {
          clearHide();
          showControls();
        }
        setBtnLabel(toggle, playing ? 'bili.ctrlPause' : 'bili.ctrlPlay');
      }
      function syncMute() {
        var muted = video.muted || video.volume === 0;
        fig.classList.toggle('is-muted', muted);
        if (!muted && video.volume > 0) lastVol = video.volume;
        if (volRange) volRange.value = muted ? '0' : String(Math.round(video.volume * 100));
        setBtnLabel(muteBtn, muted ? 'bili.unmute' : 'bili.mute');
      }
      function syncFull() {
        var on = document.fullscreenElement === fig;
        fig.classList.toggle('is-fullscreen', on);
        setBtnLabel(fsBtn, on ? 'bili.exitFullscreen' : 'bili.fullscreen');
      }
      function tryPlay(retry) {
        fig.classList.remove('is-error');
        syncErrorUi();
        if (retry) {
          try { video.load(); } catch (e) {}
        }
        var p;
        try {
          p = video.play();
        } catch (e) {
          fig.classList.add('is-error');
          syncErrorUi();
          return;
        }
        if (p && p.catch) {
          p.catch(function () {
            if (video.error || video.networkState === 3) {
              fig.classList.add('is-error');
              syncErrorUi();
            }
            syncPlay();
          });
        }
      }
      function togglePlay() {
        if (video.paused || video.ended) tryPlay();
        else video.pause();
      }

      if (cover) {
        cover.addEventListener('click', function () {
          tryPlay(fig.classList.contains('is-error'));
        });
      }
      if (toggle) {
        toggle.addEventListener('click', function () {
          togglePlay();
          activity();
        });
      }
      if (stage) {
        stage.addEventListener('mouseenter', activity);
        stage.addEventListener('mousemove', activity);
        stage.addEventListener('mouseleave', function () {
          clearHide();
          if (!video.paused && !video.ended && !dragging) hideControlsNow();
        });
        stage.addEventListener('touchstart', activity, { passive: true });
      }
      fig.addEventListener('focusin', function () {
        clearHide();
        showControls();
      });
      fig.addEventListener('focusout', function (e) {
        if (e.relatedTarget && fig.contains(e.relatedTarget)) return;
        scheduleHide(800);
      });
      fig.addEventListener('pointerdown', function () {
        activity();
      });
      video.addEventListener('click', function () {
        if (!fig.classList.contains('is-started')) return;
        togglePlay();
        activity();
      });
      video.addEventListener('dblclick', function () {
        if (!document.fullscreenElement) {
          var p = fig.requestFullscreen && fig.requestFullscreen();
          if (p && p.catch) p.catch(function () {});
        } else if (document.exitFullscreen) {
          document.exitFullscreen();
        }
      });
      if (range) {
        range.addEventListener('input', function () {
          if (!isFinite(video.duration) || video.duration <= 0) return;
          video.currentTime = (Number(range.value) / 1000) * video.duration;
          if (curEl) curEl.textContent = fmt(video.currentTime);
          syncProgress();
        });
        range.addEventListener('pointerdown', function () {
          dragging = true;
          clearHide();
          showControls();
        });
      }
      if (volRange) {
        volRange.addEventListener('input', function () {
          var v = Number(volRange.value) / 100;
          if (v > 0 && video.muted) video.muted = false;
          video.volume = v;
          if (v > 0) lastVol = v;
          syncMute();
        });
        volRange.addEventListener('pointerdown', function () {
          dragging = true;
          clearHide();
          showControls();
        });
      }
      document.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        scheduleHide();
      });
      if (muteBtn) {
        muteBtn.addEventListener('click', function () {
          if (video.muted || video.volume === 0) {
            video.muted = false;
            if (video.volume === 0) video.volume = lastVol > 0 ? lastVol : 0.6;
          } else {
            lastVol = video.volume;
            video.muted = true;
          }
          syncMute();
          activity();
        });
      }
      if (fsBtn) {
        fsBtn.addEventListener('click', function () {
          if (!document.fullscreenElement) {
            var p = fig.requestFullscreen && fig.requestFullscreen();
            if (p && p.catch) p.catch(function () {});
          } else if (document.exitFullscreen) {
            document.exitFullscreen();
          }
          activity();
        });
      }
      video.addEventListener('loadedmetadata', function () {
        if (durEl) durEl.textContent = fmt(video.duration);
        syncProgress();
      });
      video.addEventListener('durationchange', function () {
        if (durEl) durEl.textContent = fmt(video.duration);
        syncProgress();
      });
      video.addEventListener('timeupdate', function () {
        if (curEl) curEl.textContent = fmt(video.currentTime);
        syncProgress();
      });
      video.addEventListener('play', syncPlay);
      video.addEventListener('pause', syncPlay);
      video.addEventListener('ended', function () {
        syncPlay();
        syncProgress();
      });
      video.addEventListener('volumechange', syncMute);
      video.addEventListener('error', function () {
        clearHide();
        fig.classList.add('is-error');
        fig.classList.remove('is-playing', 'controls-idle');
        syncPlay();
        syncErrorUi();
      });
      syncPlay();
      syncMute();
      syncFull();
      syncErrorUi();
      syncProgress();
    });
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
    appSeq++;
    if (appAbort) { appAbort.abort(); appAbort = null; }
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (tocIO) { tocIO.disconnect(); tocIO = null; }
    discLinks = []; discSections = []; discLock = null;
    clearInterval(rotTimer); rotTimer = null;
    clearInterval(qTimer); qTimer = null;
    window.__qGo = null;
    if (tocBox && tocBox.classList.contains('open')) setToc(false);
    root.classList.remove('toc-open');
  }

  function initPage() {
    cleanupPage();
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
    refreshScrollRefs();
    initReveal();
    if (home) {
      initHome();
      initSubscribe();
    }
    if (prose) {
      initToc();
      initShare();
      initCode();
      initImages();
      initGiscus();
    }
    if ($('.disc-wrap')) {
      initToc();
      initDiscover();
    }
    if ($('.app-page')) initApp();
    initBiliVideos();
    $$('.prose .code').forEach(fitCode);
    initDraw();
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
    if (searchOpen) closeSearch();
    if (tocBox && tocBox.classList.contains('open')) setToc(false);
    closeMusicPanel();
    closeLightbox();
  }

  // Astro ClientRouter 换页生命周期：顶栏 / 发现入口 / 搜索浮层 / 灯箱 / 粒子画布都通过 persist 常驻，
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
    var isDisc = location.pathname === '/discover' || location.pathname.startsWith('/discover/');
    var disc = $('.discover-btn');
    if (disc) {
      var dkey = isDisc ? 'nav.closeDiscover' : 'nav.discover';
      disc.setAttribute('data-i18n-aria', dkey);
      disc.setAttribute('data-i18n-title', dkey);
      disc.setAttribute('aria-label', t(dkey));
      disc.setAttribute('title', t(dkey));
      disc.setAttribute('href', isDisc ? '/' : '/discover');
      if (isDisc) disc.setAttribute('aria-current', 'page');
      else disc.removeAttribute('aria-current');
    }
    if (nextHeader) {
      var bar = $('body > header.bar');
      if (bar) {
        bar.className = nextHeader.cls;
        var back = $('.back', bar);
        if (back && nextHeader.back) {
          back.hidden = nextHeader.back.hidden;
          var href = nextHeader.back.href || '/';
          back.setAttribute('href', href);
          var bkey = '';
          if (!back.hidden) bkey = href === '/' ? 'nav.backHome' : href === '/posts' ? 'nav.backPosts' : '';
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
    var t = '', p = '', lang = '';
    try {
      t = localStorage.getItem('cba-theme') || '';
      p = localStorage.getItem('cba-palette') || '';
      lang = localStorage.getItem('cba-lang') || '';
    } catch (e) {}
    if (t !== 'light' && t !== 'dark') {
      t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    if (PALETTES.indexOf(p) < 0) p = paletteName();
    if (lang !== 'en' && lang !== 'zh') lang = root.dataset.lang === 'en' ? 'en' : 'zh';
    root.dataset.lang = lang;
    applyPalette(p, false);
    applyTheme(t, false);
    applyI18n();
    root.classList.add('js');
    if (!RM && 'IntersectionObserver' in window) root.classList.add('lines');
  }
  document.addEventListener('astro:after-swap', function () {
    restoreRoot();
    applyHeaderState();
  });

  initMusic();

  var initialLoadDone = document.readyState === 'complete';
  document.addEventListener('astro:page-load', function () {
    if (!initialLoadDone) { initialLoadDone = true; return; }
    initPage();
  });
  initPage();
})();
