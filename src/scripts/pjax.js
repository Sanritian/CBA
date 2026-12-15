/* ============================================================
   PJAX：拦截站内链接，局部换页，不整页刷新
   - 只替换 #page，保留顶栏 / 搜索浮层 / 粒子画布 / 灯箱
   - 自动切换页面 CSS、同步 head 元信息、顶栏返回按钮和菜单高亮
   - 换页后调用 site.js 的 __cbaInitPage() 与 search.js 的 cba:page
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var page = document.getElementById('page');
  if (!page || !window.fetch || !window.DOMParser) return;

  // 让前进 / 后退由脚本恢复滚动位置
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  var controller = null;
  var navSeq = 0;
  var scrollMap = {};
  var currentKey = (history.state && history.state.key) || ('pjax-' + Date.now());

  function isInternal(url, a) {
    if (url.origin !== location.origin) return false;
    if (url.protocol !== location.protocol) return false;
    if (url.pathname.startsWith('/pagefind/') || url.pathname.startsWith('/og/')) return false;
    if (/\.(?:png|jpe?g|gif|webp|avif|svg|ico|xml|pdf|zip|woff2?)$/i.test(url.pathname)) return false;
    if (a.hasAttribute('download')) return false;
    if (a.target && a.target !== '_self') return false;
    if (a.dataset.noPjax !== undefined) return false;
    return true;
  }

  function saveScroll() {
    scrollMap[currentKey] = scrollY;
    var st = history.state && typeof history.state === 'object' ? history.state : {};
    st.pjax = true;
    st.key = currentKey;
    st.scrollY = scrollY;
    try { history.replaceState(st, '', location.href); } catch (e) {}
  }

  function syncStyles(doc) {
    var wanted = Array.prototype.map.call(doc.querySelectorAll('link[rel="stylesheet"]'), function (l) {
      return l.getAttribute('href');
    });
    var current = Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"]'));
    var have = current.map(function (l) { return l.getAttribute('href'); });
    var loads = wanted.filter(function (href) { return href && have.indexOf(href) === -1; }).map(function (href) {
      return new Promise(function (resolve) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', resolve, { once: true });
        document.head.appendChild(link);
        setTimeout(resolve, 1500);
      });
    });
    return Promise.all(loads).then(function () {
      current.forEach(function (link) {
        if (wanted.indexOf(link.getAttribute('href')) === -1) link.remove();
      });
    });
  }

  function syncMeta(doc, selector, attr) {
    var cur = document.querySelector(selector);
    var next = doc.querySelector(selector);
    if (cur && next) cur.setAttribute(attr, next.getAttribute(attr));
    else if (!cur && next) document.head.appendChild(document.importNode(next, true));
    else if (cur && !next) cur.remove();
  }

  function syncHead(doc) {
    document.title = doc.title;
    [
      ['meta[name="description"]', 'content'],
      ['meta[property="og:site_name"]', 'content'],
      ['meta[property="og:title"]', 'content'],
      ['meta[property="og:description"]', 'content'],
      ['meta[property="og:type"]', 'content'],
      ['meta[property="og:url"]', 'content'],
      ['meta[property="og:image"]', 'content'],
      ['meta[property="og:image:alt"]', 'content'],
      ['meta[name="twitter:title"]', 'content'],
      ['meta[name="twitter:description"]', 'content'],
      ['meta[name="twitter:image"]', 'content'],
      ['meta[name="robots"]', 'content'],
    ].forEach(function (pair) { syncMeta(doc, pair[0], pair[1]); });
    syncMeta(doc, 'link[rel="canonical"]', 'href');

    var curLd = document.querySelector('script[type="application/ld+json"]');
    var nextLd = doc.querySelector('script[type="application/ld+json"]');
    if (curLd && nextLd) curLd.textContent = nextLd.textContent;
    else if (curLd && !nextLd) curLd.remove();
    else if (!curLd && nextLd) document.head.appendChild(document.importNode(nextLd, true));
  }

  function syncHeader(doc) {
    var bar = document.querySelector('body > header.bar');
    var nextBar = doc.querySelector('body > header.bar');
    if (bar && nextBar) {
      bar.className = nextBar.className;
      var back = bar.querySelector('.back');
      var nextBack = nextBar.querySelector('.back');
      if (back && nextBack) {
        back.hidden = nextBack.hidden;
        ['href', 'aria-label', 'title'].forEach(function (attr) {
          if (nextBack.hasAttribute(attr)) back.setAttribute(attr, nextBack.getAttribute(attr));
          else back.removeAttribute(attr);
        });
      }
    }
    var menu = document.getElementById('menu');
    var nextMenu = doc.getElementById('menu');
    if (menu && nextMenu) {
      var map = {};
      Array.prototype.forEach.call(nextMenu.querySelectorAll('a'), function (a) {
        map[a.getAttribute('href')] = a;
      });
      Array.prototype.forEach.call(menu.querySelectorAll('a'), function (a) {
        var na = map[a.getAttribute('href')];
        if (!na) return;
        if (na.hasAttribute('aria-current')) a.setAttribute('aria-current', na.getAttribute('aria-current'));
        else a.removeAttribute('aria-current');
      });
    }
  }

  function scrollToHash(hash) {
    if (!hash) { scrollTo(0, 0); return; }
    var id = hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    var target = document.getElementById(id);
    if (!target) { scrollTo(0, 0); return; }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { target.scrollIntoView(); });
    });
  }

  function load(url, opts) {
    opts = opts || {};
    var seq = ++navSeq;
    if (!opts.pop) saveScroll();
    if (controller) controller.abort();
    controller = new AbortController();
    var target = new URL(url, location.href);

    return fetch(target.href, { signal: controller.signal, headers: { 'X-PJAX': '1' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (html) {
        if (seq !== navSeq) return;
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var nextPage = doc.getElementById('page');
        if (!nextPage) throw new Error('missing #page');
        return syncStyles(doc).then(function () {
          if (seq !== navSeq) return;
          syncHead(doc);
          syncHeader(doc);
          document.body.className = doc.body.className;
          root.dataset.intro = doc.documentElement.dataset.intro || '0';
          var current = document.getElementById('page');
          current.replaceWith(document.importNode(nextPage, true));
          if (window.__cbaInitPage) window.__cbaInitPage();
          document.dispatchEvent(new CustomEvent('cba:page'));
          if (opts.pop) {
            currentKey = opts.key || currentKey;
            var restore = opts.restore;
            scrollTo(0, 0);
            requestAnimationFrame(function () {
              if (typeof restore === 'number') scrollTo(0, restore);
              else scrollToHash(target.hash);
            });
          } else {
            currentKey = 'pjax-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
            scrollMap[currentKey] = 0;
            history[opts.replace ? 'replaceState' : 'pushState']({ pjax: true, key: currentKey, scrollY: 0 }, '', target.href);
            scrollToHash(target.hash);
          }
        });
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (seq === navSeq) location.href = target.href;
      });
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (!isInternal(url, a)) return;

    // 同页锚点交给浏览器处理；同页无 hash 链接直接回到顶部
    if (url.pathname === location.pathname && url.search === location.search) {
      if (url.hash) return;
      e.preventDefault();
      if (window.__cbaBeforeNavigate) window.__cbaBeforeNavigate();
      scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }

    e.preventDefault();
    if (window.__cbaBeforeNavigate) window.__cbaBeforeNavigate();
    load(url.href);
  });

  addEventListener('popstate', function (e) {
    var st = e.state && typeof e.state === 'object' ? e.state : null;
    var outgoingScroll = scrollY;
    scrollMap[currentKey] = outgoingScroll;
    if (window.__cbaBeforeNavigate) window.__cbaBeforeNavigate();
    var key = st && st.key;
    var restore = key && typeof scrollMap[key] === 'number'
      ? scrollMap[key]
      : st && typeof st.scrollY === 'number' ? st.scrollY : null;
    load(location.href, { pop: true, key: key, restore: restore });
  });

  saveScroll();
})();
