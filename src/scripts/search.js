import { t, catLabel } from './i18n.js';

/* ============================================================
   搜索：Pagefind 运行时 API + 与站点同款的列表排版
   任意带 [data-search-root] 的容器都可以初始化一份搜索：
   - 独立搜索页 /search
   - 全站浮动面板 #search-float
   索引在 npm run build 之后由 pagefind 生成到 dist/pagefind/
   ============================================================ */
(function () {
  'use strict';

  var pf = null;
  var instances = [];

  function load() {
    if (pf) return pf;
    // 绝对路径，避免 Vite 尝试打包构建产物里的 pagefind
    var url = new URL('/pagefind/pagefind.js', location.origin).href;
    pf = import(/* @vite-ignore */ url).then(function (mod) {
      var api = mod.default || mod;
      return (api.options ? api.options({ excerptLength: 26 }) : Promise.resolve()).then(function () {
        return api;
      });
    });
    return pf;
  }

  function init(root, isFloat) {
    var form = root.querySelector('.search-form');
    var input = root.querySelector('input[type="search"]');
    var meta = root.querySelector('[data-search-meta]');
    var list = root.querySelector('[data-search-results]');
    var empty = root.querySelector('[data-search-empty]');
    var clearBtn = root.querySelector('[data-clear]');
    if (!form || !input || !meta || !list || !empty) return null;

    var seq = 0;
    var timer = null;

    function syncClear() {
      if (clearBtn) clearBtn.hidden = !input.value;
    }

    function showEmpty(query) {
      empty.hidden = false;
      empty.textContent = '';
      var span = document.createElement('span');
      span.textContent = t('search.notFound');
      empty.appendChild(span);
      if (query) {
        empty.appendChild(document.createTextNode(' '));
        var b = document.createElement('b');
        b.textContent = t('search.quote', { q: query });
        empty.appendChild(b);
      }
    }

    // 浮动面板里的结果行：每行高度补到整格，下边框正好压在面板内部格线上
    function alignFloat() {
      if (!isFloat || !root.getClientRects().length) return;
      var body = root.querySelector('.sf-body');
      if (body) body.scrollTop = 0;
      var items = Array.prototype.slice.call(root.querySelectorAll('.search-list .s-item'));
      items.forEach(function (it) { it.style.height = ''; });
      var u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 75;
      items.forEach(function (it) {
        var h = it.getBoundingClientRect().height;
        var k = Math.max(1, Math.ceil((h - 0.5) / u));
        it.style.height = (k * u) + 'px';
      });
    }

    // 浮动面板定位：宽高按整格算，上下左右四条边都落在背景网格线上
    // （--cols / --rows / --gut / --u / --sf-cols 由 site.js 的 layout() 写在 :root 上）
    function fitFloat() {
      if (!isFloat || !root.getClientRects().length) return;
      var cs = getComputedStyle(document.documentElement);
      var u = parseFloat(cs.getPropertyValue('--u')) || 75;
      var C = parseInt(cs.getPropertyValue('--cols'), 10) || 12;
      var gut = parseFloat(cs.getPropertyValue('--gut')) || 0;
      var P = parseInt(cs.getPropertyValue('--sf-cols'), 10) || Math.min(C, 9);
      var R = parseInt(cs.getPropertyValue('--rows'), 10) || Math.max(3, Math.floor(innerHeight / u));

      var items = Array.prototype.slice.call(root.querySelectorAll('.search-list .s-item'));
      var emptyEl = root.querySelector('.search-empty');
      var contentRows = 2;
      if (items.length) {
        contentRows = 0;
        items.forEach(function (it) {
          contentRows += Math.max(1, Math.round(it.getBoundingClientRect().height / u));
        });
      } else if (emptyEl && !emptyEl.hidden) {
        contentRows = Math.max(2, Math.ceil(emptyEl.getBoundingClientRect().height / u));
      }

      var need = 3 + contentRows; // 头部 + 搜索框 + 结果区 + 底部提示
      var maxRows = Math.max(3, R - 2); // 上下至少留 1 格
      var n = need;
      if ((R - n) % 2 !== 0) n += 1; // 与总行数同奇偶，居中后上下都在格线上
      if (n > maxRows) n = maxRows;
      if ((R - n) % 2 !== 0 && n < maxRows) n += 1;

      root.style.left = (gut + ((C - P) / 2) * u) + 'px';
      root.style.width = (P * u + 1) + 'px';
      root.style.height = (n * u + 1) + 'px';
      root.style.top = (((R - n) / 2) * u) + 'px';
    }

    function render(rows) {
      list.textContent = '';
      rows.forEach(function (d) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.className = 's-item';
        a.href = d.url;

        var m = document.createElement('span');
        m.className = 's-meta';
        m.textContent = [d.meta.category ? catLabel(d.meta.category) : '', d.meta.date].filter(Boolean).join(' · ');

        var t = document.createElement('strong');
        t.textContent = d.meta.title || d.url;

        var p = document.createElement('p');
        // Pagefind 生成的摘要，已转义正文并只插入 <mark>
        p.innerHTML = d.excerpt;

        a.appendChild(m);
        a.appendChild(t);
        a.appendChild(p);
        li.appendChild(a);
        list.appendChild(li);
      });
      // 独立搜索页渲染完再让结果的分隔线落回网格；浮动面板自己对齐并定尺寸
      if (isFloat) {
        alignFloat();
        fitFloat();
      } else if (window.__cbaSnap) window.__cbaSnap();
    }

    function run(value) {
      var q = (value || '').trim();
      var my = ++seq;

      if (!isFloat) {
        var url = new URL(location.href);
        if (q) url.searchParams.set('q', q);
        else url.searchParams.delete('q');
        history.replaceState(history.state, '', url);
      }

      list.textContent = '';
      empty.hidden = true;
      if (isFloat) fitFloat();

      if (!q) {
        meta.textContent = t('search.prompt');
        return;
      }

      meta.textContent = t('search.searching');
      load()
        .then(function (api) {
          return api.search(q);
        })
        .then(function (res) {
          if (my !== seq) return;
          var isEn = location.pathname === '/en' || location.pathname.startsWith('/en/');
          return Promise.all(res.results.slice(0, 20).map(function (r) { return r.data(); })).then(function (rows) {
            if (my !== seq) return;
            // 中英文页面共用一份索引，按当前路径过滤掉另一种语言的结果
            rows = rows.filter(function (d) {
              var path = new URL(d.url, location.origin).pathname;
              var dEn = path === '/en' || path.startsWith('/en/');
              return dEn === isEn;
            });
            var total = rows.length;
            if (!rows.length) {
              meta.textContent = t('search.resultsZero');
              showEmpty(q);
              if (isFloat) fitFloat();
              return;
            }
            var label = total === 1 ? t('search.resultsOne') : t('search.results', { n: total });
            meta.textContent = label + (total > rows.length ? t('search.showing', { n: rows.length }) : '');
            render(rows);
          });
        })
        .catch(function () {
          if (my !== seq) return;
          meta.textContent = t('search.unavailable');
          empty.hidden = false;
          empty.textContent = '';
          var p1 = document.createElement('span');
          p1.textContent = t('search.indexMissing1');
          var code = document.createElement('code');
          code.textContent = 'npm run build';
          var p2 = document.createElement('span');
          p2.textContent = t('search.indexMissing2');
          empty.appendChild(p1);
          empty.appendChild(code);
          empty.appendChild(p2);
          if (isFloat) fitFloat();
        });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      run(input.value);
    });

    input.addEventListener('input', function () {
      syncClear();
      clearTimeout(timer);
      timer = setTimeout(function () { run(input.value); }, 240);
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        input.value = '';
        syncClear();
        run('');
        input.focus();
      });
    }

    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (input.value) {
        // 有内容时先清空，不让 Esc 直接关掉浮动面板
        e.preventDefault();
        e.stopPropagation();
        input.value = '';
        syncClear();
        run('');
      } else if (!isFloat) {
        input.blur();
      }
    });

    if (isFloat) {
      addEventListener('resize', function () {
        requestAnimationFrame(function () {
          alignFloat();
          fitFloat();
        });
      });
    } else {
      var q0 = new URL(location.href).searchParams.get('q');
      if (q0) {
        input.value = q0;
        syncClear();
        run(q0);
      } else {
        input.focus();
      }
    }

    return {
      root: root,
      focus: function () { input.focus(); },
      fit: function () {
        alignFloat();
        fitFloat();
      },
      refresh: function () {
        run(input.value);
      }
    };
  }

  function scan() {
    instances = instances.filter(function (inst) { return inst && inst.root && inst.root.isConnected; });
    var list = Array.prototype.slice.call(document.querySelectorAll('[data-search-root]'));
    list.forEach(function (root) {
      if (root.dataset.searchReady === '1') return;
      root.dataset.searchReady = '1';
      var isFloat = !!root.closest('.search-float');
      var inst = init(root, isFloat);
      if (inst) instances.push(inst);
      if (isFloat && inst) window.__searchFloat = inst;
    });
  }
  scan();
  document.addEventListener('astro:page-load', scan);
  document.addEventListener('cba:langchange', function () {
    instances.forEach(function (inst) {
      if (inst && inst.root && inst.root.isConnected) inst.refresh();
    });
  });
})();
