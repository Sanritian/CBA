// 首页 / 文章页的 [data-orb] 锚点轨迹。
// 粒子球和幽灵 / 池塘的散开效果共用同一套选取与距离逻辑，滚动时才会走同一条路。

export const SHAPES = {
  sphere: [0.035, 0],
  blob: [0.13, 0],
  dust: [0.05, 0.38],
};

export function createTrajectory() {
  var anchors = [];
  var lastPick = -1e9;
  var tgt = {
    x: innerWidth / 2,
    y: innerHeight / 2,
    r: 0,
    blob: 0.035,
    dust: 0,
    a: 0,
    name: 'sphere',
    color: 'white',
    el: null,
  };

  function refresh() {
    anchors = Array.prototype.slice.call(document.querySelectorAll('main [data-orb]'));
    lastPick = -1e9;
  }

  function pick(now) {
    if (now - lastPick < 160) return tgt;
    lastPick = now;
    var best = null;
    var bd = Infinity;
    var vc = innerHeight / 2;
    for (var k = 0; k < anchors.length; k++) {
      var rc = anchors[k].getBoundingClientRect();
      if (rc.bottom < 0 || rc.top > innerHeight || rc.width === 0) continue;
      var d = Math.abs((rc.top + rc.bottom) / 2 - vc);
      if (d < bd) {
        bd = d;
        best = { el: anchors[k], rc: rc };
      }
    }
    if (!best) {
      tgt.a = 0;
      tgt.el = null;
      return tgt;
    }
    var el = best.el;
    var rc2 = best.rc;
    var sh = SHAPES[el.dataset.orb] || SHAPES.sphere;
    tgt.x = rc2.left + rc2.width / 2;
    tgt.y = rc2.top + rc2.height / 2;
    tgt.r = Math.min(rc2.width, rc2.height) * (+el.dataset.orbScale || 0.3);
    tgt.blob = sh[0];
    tgt.dust = sh[1];
    tgt.a = 1;
    tgt.name = el.dataset.orb;
    tgt.color = el.dataset.orbColor || 'white';
    tgt.el = el;
    return tgt;
  }

  refresh();
  return { refresh: refresh, pick: pick, target: tgt };
}
