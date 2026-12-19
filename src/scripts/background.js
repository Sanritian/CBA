/* ============================================================
   网站背景：ASCII 鬼域（ascii-ghost）/ ASCII 池塘（ascii-pond）/ 粒子球（orb）
   - 三个场景三选一，由偏好里的「背景」开关和「背景样式」选择控制
   - 都跟随站点的明暗主题和配色，互不同时出现
   - 首页和文章页上，鬼域的幽灵和池塘的锦鲤会沿粒子球的锚点轨迹跟随，随后慢慢散开
   - 关闭时销毁实例、停掉动画
   ============================================================ */
import { mount as mountGhost } from './backgrounds/ghost/scene.js';
import { mount as mountPond } from './backgrounds/pond/pond.js';
import { mount as mountOrb } from './backgrounds/orb.js';
import { createTrajectory } from './backgrounds/trajectory.js';

var root = document.documentElement;
var ghost = null;
var pond = null;
var orb = null;
var traj = null;
var started = false;
var activeScene = '';
var tagging = false;

// 与 base.css 中各配色的 --bg / --accent 保持一致；池塘画布的字符块会往 page / bg 混合
var PAGE_RGB = {
  teal: { dark: [28, 28, 28], light: [244, 244, 241] },
  amber: { dark: [29, 26, 22], light: [246, 241, 232] },
  indigo: { dark: [20, 24, 33], light: [238, 242, 248] },
  rose: { dark: [27, 20, 23], light: [247, 239, 242] },
};
var ACCENT_RGB = {
  teal: { dark: [67, 202, 188], light: [18, 137, 125] },
  amber: { dark: [231, 164, 76], light: [163, 95, 12] },
  indigo: { dark: [93, 169, 255], light: [31, 99, 196] },
  rose: { dark: [240, 127, 160], light: [192, 61, 104] },
};

function currentPalette() {
  var p = root.dataset.palette || 'teal';
  return PAGE_RGB[p] ? p : 'teal';
}

function mixC(a, b, k) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function luma(c) {
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

// 把站点强调色的饱和度压低，只留一点主题色相，避免背景比正文还抢眼
function desat(c, k) {
  var g = luma(c);
  return [
    Math.round(c[0] + (g - c[0]) * k),
    Math.round(c[1] + (g - c[1]) * k),
    Math.round(c[2] + (g - c[2]) * k),
  ];
}

function rampStops(from, to, ks) {
  return ks.map(function (k) { return mixC(from, to, k); });
}

function pondTileBg(rgb, light) {
  // 暗色下字符块往略偏冷一点的黑色混合，留出一点字符的轮廓
  return light ? rgb.slice() : [rgb[0], rgb[1], Math.min(255, rgb[2] + 8)];
}

function pondTheme(pal, theme) {
  var rgb = PAGE_RGB[pal][theme];
  var accent = ACCENT_RGB[pal][theme];
  var dark = theme === 'dark';
  var page = rgb;
  var muted = desat(accent, dark ? 0.5 : 0.34);
  var white = dark ? mixC(page, [205, 210, 208], 0.6) : [124, 120, 116];
  var fin = dark ? mixC(page, white, 0.72) : [152, 146, 140];
  var black = dark ? mixC(page, [84, 88, 96], 0.62) : [52, 48, 54];
  var eye = dark ? [14, 16, 18] : [24, 22, 26];
  var hi = dark
    ? rampStops(page, muted, [0.3, 0.4, 0.5, 0.6, 0.7, 0.8])
    : rampStops(page, muted, [0.92, 0.83, 0.74, 0.65, 0.56, 0.48]);
  var water = dark ? mixC(page, [168, 178, 174], 0.5) : mixC(page, [80, 88, 84], 0.5);
  var pellet = mixC(page, muted, dark ? 0.55 : 0.65);

  return {
    page: page.slice(),
    bg: pondTileBg(page, !dark),
    white: white,
    red: hi[2],
    black: black,
    fin: fin,
    eye: eye,
    hi: hi,
    water: water,
    pellet: pellet,
    shadowAlpha: dark ? 0.38 : 0.16,
    alpha: dark ? 0.74 : 0.8,
    depthFloor: dark ? 0.36 : 0.5,
    tile: dark ? [0.5, 0.82] : [0.72, 0.48],
    ink: dark ? 0.36 : 0.4,
  };
}

function pondPalette() {
  var pal = currentPalette();
  return { dark: pondTheme(pal, 'dark'), light: pondTheme(pal, 'light') };
}

function syncPondPalette() {
  if (!pond || !pond.renderer || !pond.renderer.themes) return;
  var pal = currentPalette();
  var dark = pond.renderer.themes.dark;
  var light = pond.renderer.themes.light;
  if (dark) Object.assign(dark, pondTheme(pal, 'dark'));
  if (light) Object.assign(light, pondTheme(pal, 'light'));
}

/** 让场景避开顶栏、并在正文文字下面变淡，避免干扰阅读 */
function tagPage() {
  var page = document.getElementById('page');
  if (page) {
    page.setAttribute('data-pond-dim', '');
    page.setAttribute('data-sky-dim', '');
  }
  var bar = document.querySelector('header.bar');
  if (bar) bar.setAttribute('data-sky-avoid', '');
}

function refresh() {
  if (traj) {
    try { traj.refresh(); } catch (e) {}
  }
  if (ghost || pond) tagPage();
  if (ghost) {
    try { ghost.measure(); } catch (e) {}
  }
  if (pond) {
    try { pond.measure(); } catch (e) {}
  }
  if (orb) {
    try { orb.refresh(); } catch (e) {}
  }
}

function clearCanvases() {
  ['[data-bg-ghost]', '[data-bg-pond]', '.orb'].forEach(function (sel) {
    var canvas = document.querySelector(sel);
    if (!canvas) return;
    try {
      var ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    } catch (e) {}
  });
}

export function startBackground(scene) {
  scene = scene === 'ghost' ? 'ghost' : scene === 'orb' ? 'orb' : 'pond';
  if (started && activeScene === scene) return;
  if (started) stopBackground();
  var light = root.dataset.theme === 'light';
  var canvas;

  if (scene === 'orb') {
    canvas = document.querySelector('.orb');
    if (!canvas) return;
    try {
      orb = mountOrb(canvas);
    } catch (e) {
      orb = null;
    }
  } else {
    traj = createTrajectory();
    if (scene === 'ghost') {
      canvas = document.querySelector('[data-bg-ghost]');
      if (!canvas) { traj = null; return; }
      tagPage();
      try {
        ghost = mountGhost(canvas, {
          theme: light ? 'light' : 'dark',
          transparent: true,
          trajectory: traj,
          fps: innerWidth < 700 ? 24 : 30,
          maxDpr: function () { return innerWidth < 700 ? 1 : 1.5; },
        });
      } catch (e) {
        ghost = null;
      }
    } else {
      canvas = document.querySelector('[data-bg-pond]');
      if (!canvas) { traj = null; return; }
      tagPage();
      try {
        pond = mountPond(canvas, {
          theme: light ? 'light' : 'dark',
          avoid: 'header.bar',
          dim: '#page',
          trajectory: traj,
          palette: pondPalette(),
        });
      } catch (e) {
        pond = null;
      }
    }
  }

  started = !!(orb || ghost || pond);
  activeScene = started ? scene : '';
}

export function stopBackground() {
  if (!started) return;
  try { ghost && ghost.destroy(); } catch (e) {}
  try { pond && pond.destroy(); } catch (e) {}
  try { orb && orb.destroy(); } catch (e) {}
  ghost = null;
  pond = null;
  orb = null;
  traj = null;
  started = false;
  activeScene = '';
  clearCanvases();
}

export function setTheme(light, duration) {
  if (!started) return;
  if (ghost) {
    try { ghost.setTheme(!!light, { duration: duration || 0 }); } catch (e) {}
  }
  if (pond) {
    try { pond.setTheme(!!light); } catch (e) {}
  }
  if (orb) {
    try { orb.setTheme(!!light); } catch (e) {}
  }
}

export function syncPalette() {
  syncPondPalette();
}

if (!tagging) {
  tagging = true;
  document.addEventListener('astro:page-load', function () {
    refresh();
  });
}
