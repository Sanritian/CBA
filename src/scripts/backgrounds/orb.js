// 粒子球背景：首页和文章页跟随 [data-orb] 锚点滚动，其它页面自动隐藏。
// 从 site.js 抽出，作为背景样式之一按需挂载，和幽灵 / 池塘互斥。
import { createTrajectory } from './trajectory.js';

var root = document.documentElement;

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

function themeName() {
  return root.dataset.theme === 'light' ? 'light' : 'dark';
}

function themeCol(name) {
  var pal = PALETTE_COLORS[root.dataset.palette] || PALETTE_COLORS.teal;
  var set = pal[themeName()] || pal.dark;
  return set[name] || set.white;
}

export function mount(canvas) {
  var ctx = canvas.getContext('2d');
  if (!ctx) return null;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var traj = createTrajectory();
  var anchors = [];
  var refreshAnchors = function () {
    traj.refresh();
    anchors = Array.prototype.slice.call(document.querySelectorAll('main [data-orb]'));
  };
  anchors = Array.prototype.slice.call(document.querySelectorAll('main [data-orb]'));

  var N = innerWidth < 700 ? 280 : innerWidth < 1200 ? 680 : 960;
  var pts = new Float32Array(N * 3);
  var seed = new Float32Array(N);
  for (var i = 0; i < N; i++) {
    var y = 1 - ((i + 0.5) / N) * 2;
    var r = Math.sqrt(1 - y * y);
    var th = i * 2.399963;
    pts[i * 3] = Math.cos(th) * r;
    pts[i * 3 + 1] = y;
    pts[i * 3 + 2] = Math.sin(th) * r;
    seed[i] = Math.random();
  }

  var col0 = themeCol('white').slice();
  var cur = { x: innerWidth / 2, y: innerHeight / 2, r: 0, blob: 0.035, dust: 0, a: 0, col: col0.slice() };
  var tgtCol = col0.slice();
  var mx = 0;
  var my = 0;
  var smx = 0;
  var smy = 0;
  var dpr = 1;
  var W = 0;
  var H = 0;
  var readout = document.querySelector('[data-readout]');
  var pMeta = document.querySelector('[data-p-meta]');
  var lastRead = 0;
  var cleared = true;
  var alive = true;
  var raf = 0;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5);
    W = innerWidth;
    H = innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cleared = true;
  }

  function draw(t) {
    if (!alive) return;
    if (!RM && t - lastFrame < 32) {
      raf = requestAnimationFrame(draw);
      return;
    }
    lastFrame = t;
    var tgt = traj.pick(t);
    tgtCol = themeCol(tgt.color);
    var k = RM ? 1 : 0.12;
    var kc = RM ? 1 : 0.06;
    if (cur.r === 0) {
      cur.x = tgt.x;
      cur.y = tgt.y;
    }
    cur.x += (tgt.x - cur.x) * k;
    cur.y += (tgt.y - cur.y) * k;
    cur.r += (tgt.r - cur.r) * k;
    cur.blob += (tgt.blob - cur.blob) * kc;
    cur.dust += (tgt.dust - cur.dust) * kc;
    cur.a += (tgt.a - cur.a) * kc;
    for (var c = 0; c < 3; c++) cur.col[c] += (tgtCol[c] - cur.col[c]) * kc;
    smx += (mx - smx) * 0.05;
    smy += (my - smy) * 0.05;
    if (cur.a > 0.01 && cur.r > 2) {
      cleared = false;
      ctx.clearRect(0, 0, W, H);
      var time = RM ? 0 : t;
      var ry = time * 0.00018 + smx * 0.6;
      var rx = 0.35 + smy * 0.4;
      var cy = Math.cos(ry);
      var sy = Math.sin(ry);
      var cx = Math.cos(rx);
      var sx = Math.sin(rx);
      ctx.fillStyle = 'rgb(' + (cur.col[0] | 0) + ',' + (cur.col[1] | 0) + ',' + (cur.col[2] | 0) + ')';
      for (var i2 = 0; i2 < N; i2++) {
        var x = pts[i2 * 3];
        var y2 = pts[i2 * 3 + 1];
        var z = pts[i2 * 3 + 2];
        var d2 = 1 + cur.blob * 2.2 * Math.sin(x * 3.1 + time * 0.0011) * Math.sin(y2 * 2.7 + time * 0.0013) * Math.sin(z * 3.3 + time * 0.0009);
        d2 += cur.dust * (seed[i2] - 0.5) * 2 * (0.7 + 0.3 * Math.sin(time * 0.0006 + seed[i2] * 6.28));
        x *= d2; y2 *= d2; z *= d2;
        var x1 = x * cy + z * sy;
        var z1 = -x * sy + z * cy;
        var y1 = y2 * cx - z1 * sx;
        var z2 = y2 * sx + z1 * cx;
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
    if (!RM) raf = requestAnimationFrame(draw);
  }
  var lastFrame = -1e9;

  function onMove(e) {
    mx = (e.clientX / innerWidth) * 2 - 1;
    my = (e.clientY / innerHeight) * 2 - 1;
  }
  function onResize() {
    size();
    if (RM) draw(0);
  }
  function onScroll() {
    if (!RM) return;
    requestAnimationFrame(function () { if (alive) draw(0); });
  }

  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('resize', onResize);
  if (RM) addEventListener('scroll', onScroll, { passive: true });

  function refresh() {
    refreshAnchors();
    readout = document.querySelector('[data-readout]');
    pMeta = document.querySelector('[data-p-meta]');
    lastFrame = -1e9;
    if (RM) draw(0);
  }

  size();
  if (RM) draw(0);
  else raf = requestAnimationFrame(draw);

  return {
    refresh: refresh,
    setTheme: function () {},
    destroy: function () {
      alive = false;
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', onMove);
      removeEventListener('resize', onResize);
      if (RM) removeEventListener('scroll', onScroll);
      try { ctx.clearRect(0, 0, W, H); } catch (e) {}
      if (readout) readout.textContent = '';
      if (pMeta) pMeta.textContent = '';
    },
  };
}
