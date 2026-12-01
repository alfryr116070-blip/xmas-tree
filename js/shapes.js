// 树顶的形状和挂件的形状。树顶先在一块小画布上画出剪影，再变成有厚度、有受光面的点。
// 坐标：x 向右、y 向上、z 朝外（朝着看的人）。

const TAU = Math.PI * 2;

// ---------- 树顶 ----------
// 画在 [-1,1] 的方框里，y 朝上。natural=true 时用它自己的颜色，否则统一用一种颜色。
function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); }
function ell(ctx, x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill(); }
function line(ctx, pts, w) { ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
function starPts(n, ro, ri, rot = Math.PI / 2) { const p = []; for (let k = 0; k < n * 2; k++) { const a = rot + k / (n * 2) * TAU, r = k % 2 ? ri : ro; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }

// ---------- 自己导入的图片 ----------
export const MINE = { top: null, deco: null, decoCells: null };
// 把一张图缩到最长边 256，去掉背景：本来就透明就保留透明；否则从四周的底色开始往里“抹掉”相近的颜色
export function prepareImage(img, max = 256) {
  const k = Math.min(1, max / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0, w, h);
  const id = c.getImageData(0, 0, w, h), d = id.data;
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 200) clear++;
  if (clear < w * h * 0.03) {
    const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
    const cols = edge.map(i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]).sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const bg = cols[cols.length >> 1], tol = 48, seen = new Uint8Array(w * h), st = [];
    const near = i => Math.abs(d[i * 4] - bg[0]) + Math.abs(d[i * 4 + 1] - bg[1]) + Math.abs(d[i * 4 + 2] - bg[2]) < tol * 1.8;
    for (const i of edge) if (!seen[i] && near(i)) { seen[i] = 1; st.push(i); }
    while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; d[i * 4 + 3] = 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !seen[j] && near(j)) { seen[j] = 1; st.push(j); } }
    c.putImageData(id, 0, 0);
  }
  return cv;
}
function drawMine(c, img) {   // 画到 [-1,1] 的方框里（y 朝上，所以要翻过来）
  if (!img) return; const s = 1.9 / Math.max(img.width, img.height), w = img.width * s, h = img.height * s;
  c.save(); c.scale(1, -1); c.drawImage(img, -w / 2, -h / 2, w, h); c.restore();
}
export function setMineDeco(cv) {   // 挂件用：先把图片里不透明的像素记下来
  MINE.deco = cv; if (!cv) { MINE.decoCells = null; return; }
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, cells = [], m = Math.max(cv.width, cv.height);
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (d[i + 3] > 110) cells.push([(x - cv.width / 2) / m * 2, -(y - cv.height / 2) / m * 2, d[i], d[i + 1], d[i + 2]]); }
  MINE.decoCells = cells;
}

// ---------- 鹿：用参数画出来的剪影（选的是第 8 版：扬蹄直立、大鹿角） ----------
const D2R = Math.PI / 180;
const P = (x, y) => [x, y];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const dirv = (deg, l) => [Math.cos(deg * D2R) * l, Math.sin(deg * D2R) * l];
function spline(c, pts, closed = true) {   // 过所有点的平滑曲线
  const n = pts.length, g = i => pts[(i + n) % n];
  c.beginPath(); c.moveTo(...pts[0]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = closed ? g(i - 1) : pts[Math.max(0, i - 1)], p1 = g(i), p2 = closed ? g(i + 1) : pts[Math.min(n - 1, i + 1)], p3 = closed ? g(i + 2) : pts[Math.min(n - 1, i + 2)];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) c.closePath();
}
function taper(c, pts, w0, w1) {   // 一头粗一头细的肢体
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * i / (n - 1)) / 2, nx = -dy / l * w, ny = dx / l * w;
    L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]);
  }
  spline(c, [...L, ...R.reverse()]); c.fill();
  for (let i = 0; i < n; i++) { const w = (w0 + (w1 - w0) * i / (n - 1)) / 2; c.beginPath(); c.arc(pts[i][0], pts[i][1], w, 0, TAU); c.fill(); }
}
function chain(root, segs) { const pts = [root]; let p = root; for (const [a, l] of segs) { p = add(p, dirv(a, l)); pts.push(p); } return pts; }
const rot = (p, o, a) => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };

// 一只鹿：身体、脖子、头、耳朵、四条腿、尾巴、鹿角都由参数决定
function deer(c, o) {
  const k = o.scale || 1, cx = o.x || 0, cy = o.y || 0, L = 0.9 * k * (o.long || 1), H = 0.36 * k * (o.deep || 1), tilt = o.tilt || 0, O = [cx, cy];
  const B = (x, y) => rot([cx + x * L, cy + y * H], O, tilt);
  const near = o.color || '#e2b765', far = o.far || '#a8803e';
  const legW = (o.legW || 1) * 0.062 * k, hl = H * 1.3 * (o.legLen || 1);
  const sh = B(-0.32, -0.15), hp = B(0.33, -0.02);
  const leg = (root, segs, w0, w1, col) => { c.fillStyle = col; const pts = chain(root, segs); taper(c, pts, w0, w1); const e = pts[pts.length - 1]; c.beginPath(); c.ellipse(e[0], e[1] - 0.005, w1 * 0.75, w1 * 0.55, 0, 0, TAU); c.fill(); return pts; };
  const F = o.front || [[-92, 0.5], [-90, 0.62]], F2 = o.front2 || F.map(([a, l]) => [a + 8, l]);
  const Hd = o.hind || [[-102, 0.55], [-62, 0.5], [-95, 0.55]], H2 = o.hind2 || Hd.map(([a, l]) => [a - 8, l]);
  const sc = segs => segs.map(([a, l]) => [a + (o.world ? 0 : tilt), l * hl]);
  // 远侧的腿
  leg(add(sh, [0.05 * k, 0]), sc(F2), legW * 1.5, legW * 0.52, far);
  leg(add(hp, [-0.05 * k, 0.02 * k]), sc(H2), legW * 2, legW * 0.52, far);
  // 远侧鹿角
  const nb = B(-0.4, 0.32), nA = (o.neck != null ? o.neck : 118) + (o.world ? 0 : tilt), nL = (o.neckLen || 0.42) * k;
  const hb = add(nb, dirv(nA, nL)), hA = (o.head != null ? o.head : 205) + (o.world ? 0 : tilt);
  if (o.antler !== 'none') antlers(c, add(hb, dirv(hA + 160, 0.03 * k)), k * (o.antlerK || 1), o, far, true);
  // 身体
  c.fillStyle = near;
  spline(c, [B(-0.47, 0.3), B(-0.28, 0.48), B(0.1, 0.36), B(0.42, 0.4), B(0.54, 0.12), B(0.44, -0.26), B(0.25, -0.3), B(0.02, -0.26), B(-0.3, -0.46), B(-0.52, -0.12)]); c.fill();
  // 脖子、头
  taper(c, [B(-0.36, 0.05), add(B(-0.38, 0.3), dirv(nA, nL * 0.5)), hb], H * 0.95, H * 0.42);
  const tip = add(hb, dirv(hA, 0.27 * k * (o.headLen || 1)));
  taper(c, [add(hb, dirv(hA + 180, 0.02 * k)), add(hb, dirv(hA, 0.15 * k)), tip], H * 0.55, H * 0.22);
  c.beginPath(); const ea = hA + (o.earA || 140), eb = add(hb, dirv(hA + 90, 0.04 * k));   // 耳朵
  const et = add(eb, dirv(ea, 0.14 * k * (o.ear || 1)));
  c.moveTo(...add(eb, dirv(ea + 90, 0.03 * k))); c.quadraticCurveTo(...add(add(eb, et).map(v => v / 2), dirv(ea + 90, 0.05 * k * (o.ear || 1))), ...et);
  c.quadraticCurveTo(...add(add(eb, et).map(v => v / 2), dirv(ea - 90, 0.02 * k)), ...add(eb, dirv(ea - 90, 0.02 * k))); c.fill();
  // 近侧腿
  leg(sh, sc(F), legW * 1.7, legW * 0.55, near);
  leg(hp, sc(Hd), legW * 2.3, legW * 0.55, near);
  c.fillStyle = near; { const q = B(0.38, -0.02); c.beginPath(); c.ellipse(q[0], q[1], H * 0.3, H * 0.44, (tilt - 20) * D2R, 0, TAU); c.fill(); }   // 后腿根的肌肉
  // 尾巴
  const tb = B(0.52, 0.32); taper(c, [tb, add(tb, dirv(30 + tilt + (o.tailA || 0), 0.06 * k * (o.tail || 1))), add(tb, dirv(60 + tilt + (o.tailA || 0), 0.1 * k * (o.tail || 1)))], 0.06 * k, 0.02 * k);
  if (o.antler !== 'none') antlers(c, hb, k * (o.antlerK || 1), o, o.horn || near, false);
  // 眼睛、斑点等镂空
  c.globalCompositeOperation = 'destination-out';
  const eye = add(hb, dirv(hA, 0.09 * k)); c.beginPath(); c.ellipse(...add(eye, dirv(hA + 90, 0.025 * k)), 0.016 * k, 0.011 * k, hA * D2R, 0, TAU); c.fill();
  if (o.spots) for (const [x, y, r] of o.spots) { const q = B(x, y); c.beginPath(); c.arc(q[0], q[1], r * k, 0, TAU); c.fill(); }
  if (o.cuts) { c.lineWidth = 0.014; c.strokeStyle = '#000'; for (const seg of o.cuts) { c.beginPath(); seg.forEach((p, i) => { const q = B(...p); i ? c.lineTo(...q) : c.moveTo(...q); }); c.stroke(); } }
  c.globalCompositeOperation = 'source-over';
  return { hb, hA, tip, sh, hp };
}
function antlers(c, base, k, o, col, isFar) {
  c.fillStyle = col; c.strokeStyle = col;
  const style = o.antler || 'branch', back = (o.antlerA != null ? o.antlerA : 78) + (o.world ? 0 : (o.tilt || 0)) + (isFar ? -14 : 0), w = 0.042 * k * (o.antlerW || 1); k *= 1.25;
  const off = isFar ? dirv(back + 90, 0.04 * k) : [0, 0], b0 = add(base, off);
  if (style === 'branch' || style === 'stars') {
    const beam = chain(b0, [[back + 18, 0.14 * k], [back, 0.16 * k], [back - 22, 0.16 * k], [back - 45, 0.12 * k]]);
    taper(c, beam, w, w * 0.45);
    const tines = [[1, back + 60, 0.12], [2, back + 48, 0.14], [3, back + 30, 0.1]];
    if (!isFar) tines.push([1, back + 140, 0.07]);
    for (const [i, a, l] of tines) { const t = chain(beam[i], [[a, l * 0.6 * k], [a - 15, l * 0.4 * k]]); taper(c, t, w * 0.8, w * 0.35);
      if (style === 'stars') starAt(c, t[t.length - 1], 0.035 * k); }
    if (style === 'stars') starAt(c, beam[beam.length - 1], 0.04 * k);
  } else if (style === 'curl') {   // 卷曲的、像装饰艺术的鹿角
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = (back + 10 - t * 200) * D2R, r = (0.05 + 0.25 * t) * k; pts.push(add(b0, [Math.cos(a) * r * 0.9 - 0.08 * k * t, Math.sin(a) * r + 0.25 * k * t])); }
    taper(c, pts, w, w * 0.5);
  } else if (style === 'snow') {   // 雪花一样的鹿角
    const beam = chain(b0, [[back + 10, 0.18 * k], [back, 0.18 * k], [back - 10, 0.12 * k]]);
    taper(c, beam, w, w * 0.5);
    for (let i = 1; i < beam.length; i++) for (const s of [1, -1]) { const t = chain(beam[i], [[back + s * 50, 0.08 * k]]); taper(c, t, w * 0.6, w * 0.3); }
  } else if (style === 'simple') {
    const beam = chain(b0, [[back + 15, 0.16 * k], [back - 10, 0.16 * k]]); taper(c, beam, w, w * 0.4);
    taper(c, chain(beam[1], [[back + 55, 0.1 * k]]), w * 0.7, w * 0.3);
  }
}
function starAt(c, p, r) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k / 10 * TAU, rr = k % 2 ? r * 0.42 : r; const q = [p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr]; k ? c.lineTo(...q) : c.moveTo(...q); } c.closePath(); c.fill(); }

const RAMP = { world: true, tilt: -55, y: 0.05, neck: 100, head: 205, neckLen: 0.4, tailA: 50, tail: 1.5,
  hind: [[-112, 0.42], [-70, 0.42], [-100, 0.5]], hind2: [[-145, 0.4], [-90, 0.4], [-128, 0.42]],
  front: [[160, 0.56], [-105, 0.58]], front2: [[132, 0.56], [-140, 0.54]] };

// 先在一块大画布上画一次量出范围，再缩放到 [-1,1] 的方框里
const FIT = {};
function fitDraw(c, key, fn) {
  if (!FIT[key]) { const N = 600, cv = document.createElement('canvas'); cv.width = cv.height = N; const b = cv.getContext('2d', { willReadFrequently: true });
    b.translate(N / 2, N / 2); b.scale(N / 6, -N / 6); fn(b, h => h);
    const d = b.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = 0, y1 = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const u = v => (v - N / 2) / (N / 6); FIT[key] = { cx: (u(x0) + u(x1)) / 2, cy: -(u(y0) + u(y1)) / 2, s: 1.96 / Math.max(u(x1) - u(x0), u(y1) - u(y0)) }; }
  const f = FIT[key]; c.save(); c.scale(f.s, f.s); c.translate(-f.cx, -f.cy); fn(c); c.restore();
}

export const TOPPERS = {
  star: { name: '五角星', size: 0.17, style: 'facet', metal: 'gold' },
  north: { name: '北极星', size: 0.24, metal: 'gold', style: 'facet', bevel: 0.9, thick: 0.07,
    draw(c, col) { c.fillStyle = col('#e9c46a'); const p = [], R8 = [1, 0.4, 0.62, 0.4, 0.8, 0.4, 0.62, 0.4];
      for (let k = 0; k < 8; k++) { const a = Math.PI / 2 + k / 8 * TAU; p.push([Math.cos(a) * R8[k], Math.sin(a) * R8[k]]);
        const b = a + TAU / 16; p.push([Math.cos(b) * 0.17, Math.sin(b) * 0.17]); }
      poly(c, p); } },
  deer: { name: '小鹿', size: 0.35, metal: 'gold', style: 'pillow', thick: 0.028, bevel: 0.06, edge: 0.45,
    draw(c, col = h => h) { fitDraw(c, 'deer8', (b, cc = col) => deer(b, { ...RAMP, antlerK: 1.45, antlerW: 1.15, color: cc('#c4925a'), far: cc('#8e6438'), horn: cc('#dcb977') })); } },
  bird: { name: '小鸟', size: 0.27, metal: 'snow', style: 'pillow', thick: 0.035, bevel: 0.09, edge: 0.5,
    // 展翅的白鸽，翅膀末端是一片片羽毛
    draw(c, col) {
      const w = col('#f2efe8'), sh = col('#cfc8bc');
      c.fillStyle = sh; c.beginPath(); c.moveTo(-0.05, 0.08); c.bezierCurveTo(-0.2, 0.4, -0.34, 0.6, -0.46, 0.74);
      for (const [x, y] of [[-0.36, 0.6], [-0.4, 0.52], [-0.3, 0.44], [-0.32, 0.34], [-0.2, 0.26], [-0.18, 0.14]]) c.lineTo(x, y); c.closePath(); c.fill();
      c.fillStyle = w; c.beginPath(); c.moveTo(-0.12, 0.04);
      c.bezierCurveTo(-0.3, 0.02, -0.46, 0.04, -0.56, 0.1); c.quadraticCurveTo(-0.66, 0.16, -0.62, 0.22); c.quadraticCurveTo(-0.52, 0.26, -0.42, 0.18);
      c.bezierCurveTo(-0.2, 0.18, 0.1, 0.12, 0.4, -0.02); c.lineTo(0.9, 0.02); c.lineTo(0.78, -0.08); c.lineTo(0.92, -0.16); c.lineTo(0.74, -0.2); c.lineTo(0.84, -0.3); c.lineTo(0.42, -0.16);
      c.bezierCurveTo(0.1, -0.12, -0.04, -0.06, -0.12, 0.04); c.fill();
      c.beginPath(); c.moveTo(-0.1, 0.1); c.bezierCurveTo(-0.02, 0.5, 0.14, 0.82, 0.44, 0.96);
      for (const [x, y] of [[0.4, 0.8], [0.5, 0.72], [0.4, 0.64], [0.48, 0.52], [0.36, 0.46], [0.42, 0.32], [0.28, 0.26], [0.3, 0.12], [0.12, 0.08]]) c.lineTo(x, y); c.closePath(); c.fill();
      c.fillStyle = col('#d9a441'); poly(c, [[-0.64, 0.2], [-0.76, 0.17], [-0.63, 0.15]]);
      c.globalCompositeOperation = 'destination-out'; ell(c, -0.55, 0.18, 0.018, 0.018); c.globalCompositeOperation = 'source-over';
    } },
  snowflake: { name: '雪花', hang: true, size: 0.22, metal: 'silver', style: 'facet', thick: 0.03, bevel: 0.05,
    draw(c, col) { c.strokeStyle = c.fillStyle = col('#e8f1f8');
      for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k / 6 * TAU, d = [Math.cos(a), Math.sin(a)];
        line(c, [[0, 0], [d[0] * 0.95, d[1] * 0.95]], 0.09);
        for (const [t, l] of [[0.42, 0.3], [0.68, 0.22]]) for (const s of [1, -1]) { const b = a + s * Math.PI / 3, e = [Math.cos(b), Math.sin(b)];
          line(c, [[d[0] * t, d[1] * t], [d[0] * t + e[0] * l, d[1] * t + e[1] * l]], 0.075); } }
      poly(c, starPts(6, 0.2, 0.2, 0)); } },
  heart: { name: '爱心', size: 0.18, metal: 'red', style: 'pillow', thick: 0.06, bevel: 0.35,
    draw(c, col) { c.fillStyle = col('#c8243a'); const p = [];
      for (let i = 0; i < 80; i++) { const t = i / 80 * TAU, s = Math.sin(t); p.push([16 * s * s * s / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 + 0.08]); }
      poly(c, p); } },
  moon: { name: '月亮', size: 0.2, metal: 'gold', style: 'pillow', thick: 0.05, bevel: 0.3,
    draw(c, col) { c.fillStyle = col('#f0d58a'); ell(c, 0, 0, 0.86, 0.86);
      c.globalCompositeOperation = 'destination-out'; ell(c, 0.36, 0.18, 0.72, 0.72); c.globalCompositeOperation = 'source-over'; } },
  bell: { name: '铃铛', hang: true, size: 0.19, metal: 'gold', style: 'pillow', thick: 0.06, bevel: 0.3,
    draw(c, col) { c.fillStyle = col('#d9a63e'); ell(c, 0, 0.8, 0.12, 0.12);
      c.beginPath(); c.moveTo(0, 0.74); c.bezierCurveTo(-0.38, 0.74, -0.44, 0.3, -0.5, -0.18); c.quadraticCurveTo(-0.56, -0.44, -0.78, -0.52);
      c.lineTo(0.78, -0.52); c.quadraticCurveTo(0.56, -0.44, 0.5, -0.18); c.bezierCurveTo(0.44, 0.3, 0.38, 0.74, 0, 0.74); c.fill();
      ell(c, 0, -0.64, 0.15, 0.15); c.fillStyle = col('#b8202c'); poly(c, [[-0.38, 0.6], [-0.05, 0.7], [-0.36, 0.86]]); poly(c, [[0.38, 0.6], [0.05, 0.7], [0.36, 0.86]]); } },
  snowman: { name: '雪人', size: 0.24, metal: 'snow', style: 'pillow', thick: 0.06, bevel: 0.3, edge: 0.35,
    draw(c, col) { c.fillStyle = col('#eef2f6'); ell(c, 0, -0.48, 0.44, 0.42); ell(c, 0, 0.08, 0.33, 0.31); ell(c, 0, 0.52, 0.24, 0.23);
      c.fillStyle = col('#c0283a'); poly(c, [[-0.3, 0.3], [0.3, 0.3], [0.28, 0.22], [-0.28, 0.22]]); poly(c, [[0.12, 0.26], [0.26, 0.26], [0.3, -0.06], [0.18, -0.06]]);
      c.fillStyle = col('#1c1c22'); poly(c, [[-0.32, 0.7], [0.32, 0.7], [0.32, 0.76], [-0.32, 0.76]]); poly(c, [[-0.2, 0.74], [0.2, 0.74], [0.2, 1.0], [-0.2, 1.0]]);
      c.globalCompositeOperation = 'destination-out';
      ell(c, -0.08, 0.58, 0.032, 0.032); ell(c, 0.08, 0.58, 0.032, 0.032); for (const y of [0.1, -0.02, -0.38, -0.54]) ell(c, 0, y, 0.035, 0.035);
      poly(c, [[-0.34, 0.765], [0.34, 0.765], [0.34, 0.735], [-0.34, 0.735]]); c.globalCompositeOperation = 'source-over';
      c.fillStyle = col('#e8862a'); poly(c, [[0, 0.53], [0, 0.47], [-0.22, 0.49]]); } },
  mine: { name: '我的图片', size: 0.24, style: 'pillow', thick: 0.03, bevel: 0.08, edge: 0.3, metal: 'natural', draw(c) { drawMine(c, MINE.top); } },
  none: { name: '不要' },
};
TOPPERS.star.draw = (c, col) => { c.fillStyle = col('#e9c46a'); poly(c, starPts(5, 1, 0.41)); };

// 画一个小图标（界面里选树顶用）
export function topperIcon(type, px = 64) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d');
  const T = TOPPERS[type]; if (!T.draw) return cv;
  c.translate(px / 2, px / 2); c.scale(px * 0.44, -px * 0.44); T.draw(c, h => h); return cv;
}

// 树顶变成点：返回 [x,y,z, nx,ny,nz, r,g,b] 的列表，以树尖上的“星心”为原点
export function topperPoints(type, R, n) {
  const T = TOPPERS[type]; if (!T || !T.draw || (type === 'mine' && !MINE.top)) return [];
  const out = [];
  if (type === 'star') {                      // 五角星用真正的棱面，最锐利
    const ro = 0.17, ri = 0.07, d = 0.065, rim = [], tris = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + Math.PI / 2, r = k % 2 ? ri : ro; rim.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
    for (const side of [1, -1]) for (let k = 0; k < 10; k++) {
      const A = [0, 0, side * d], B = rim[k], C = rim[(k + 1) % 10];
      const e1 = B.map((v, j) => v - A[j]), e2 = C.map((q, j) => q - A[j]);
      let nn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const cc = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
      if (nn[0] * cc[0] + nn[1] * cc[1] + nn[2] * cc[2] < 0) nn = nn.map(q => -q);
      const l = Math.hypot(...nn); tris.push([A, B, C, nn.map(q => q / l)]);
    }
    const gold = [0.82, 0.6, 0.22];
    for (let i = 0; i < n; i++) {
      const [A, B, C, nn] = tris[(R() * tris.length) | 0];
      let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
      if (R() < 0.3) { if (R() < 0.5) b = 0; else a = 1 - b; }
      out.push([A[0] + (B[0] - A[0]) * a + (C[0] - A[0]) * b, A[1] + (B[1] - A[1]) * a + (C[1] - A[1]) * b, A[2] + (B[2] - A[2]) * a + (C[2] - A[2]) * b, ...nn, ...gold]);
    }
    return out;
  }
  // 其它形状：画到画布上，按到边缘的距离鼓起来（facet 是斜面，pillow 是圆鼓鼓的）
  const N = 192, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true });
  c.translate(N / 2, N / 2); c.scale(N / 2 * 0.98, -N / 2 * 0.98); T.draw(c, h => h);
  const img = c.getImageData(0, 0, N, N).data, inside = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) inside[i] = img[i * 4 + 3] > 110 ? 1 : 0;
  const dist = new Float32Array(N * N), BIG = 1e9, S2 = Math.SQRT2;
  for (let i = 0; i < N * N; i++) dist[i] = inside[i] ? BIG : 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (!dist[i]) continue;
    let d = dist[i]; if (x > 0) d = Math.min(d, dist[i - 1] + 1); else d = Math.min(d, 1); if (y > 0) { d = Math.min(d, dist[i - N] + 1); if (x > 0) d = Math.min(d, dist[i - N - 1] + S2); if (x < N - 1) d = Math.min(d, dist[i - N + 1] + S2); } else d = Math.min(d, 1); dist[i] = d; }
  for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x; if (!dist[i]) continue;
    let d = dist[i]; if (x < N - 1) d = Math.min(d, dist[i + 1] + 1); if (y < N - 1) { d = Math.min(d, dist[i + N] + 1); if (x < N - 1) d = Math.min(d, dist[i + N + 1] + S2); if (x > 0) d = Math.min(d, dist[i + N - 1] + S2); } dist[i] = d; }
  const S = T.size, px = 2 * S / (N * 0.98), bev = (T.bevel || 0.2) * N / 2, th = T.thick || 0.05;
  const hgt = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { if (!inside[i]) continue; const k = Math.min(dist[i] / bev, 1);
    hgt[i] = th * (T.style === 'facet' ? k : Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)))); }
  const cells = [], edges = []; let miny = 1e9;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) if (inside[y * N + x]) { cells.push(y * N + x); if (dist[y * N + x] <= 1.6) edges.push(y * N + x); miny = Math.min(miny, -((y + 0.5) / N * 2 - 1) * S / 0.98); }
  if (!cells.length) return out;
  const lin = v => Math.pow(v / 255, 2.2);
  const lift = -0.05 - miny;                  // 形状中心要比树尖高这么多，底边才刚好落在树尖上
  out.lift = lift;
  for (let k = 0; k < n; k++) {
    const fromEdge = edges.length && R() < (T.edge || 0.3), list = fromEdge ? edges : cells;
    const i = list[(R() * list.length) | 0], x = i % N, y = (i / N) | 0;
    const gx = (hgt[i + 1] - hgt[i - 1]) / (2 * px), gy = -(hgt[i + N] - hgt[i - N]) / (2 * px);
    const wx = ((x + R()) / N * 2 - 1) * S / 0.98, wy = -((y + R()) / N * 2 - 1) * S / 0.98;
    const front = R() < 0.5 ? 1 : -1, h = hgt[i] * front;
    let nx = -gx, ny = -gy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz = front / l;
    out.push([wx, wy, h, nx, ny, nz, lin(img[i * 4]), lin(img[i * 4 + 1]), lin(img[i * 4 + 2])]);
  }
  return out;
}

export const METALS = {
  gold: { name: '金', c: [0.95, 0.7, 0.28] },
  silver: { name: '银', c: [0.82, 0.85, 0.9] },
  rose: { name: '玫瑰金', c: [0.95, 0.58, 0.48] },
  red: { name: '红', c: [0.8, 0.08, 0.1] },
  snow: { name: '雪白', c: [0.92, 0.95, 1] },
  natural: { name: '原色', c: [1, 1, 1] },
};

// ---------- 挂件 ----------
// 每个点：[x,y,z, nx,ny,nz, r,g,b, 光泽, 种类(13 有光泽的实体 / 3 发光), 大小]
export const DECO_COLORS = {
  red: [0.5, 0.035, 0.05], gold: [0.72, 0.5, 0.18], silver: [0.62, 0.64, 0.68], blue: [0.06, 0.13, 0.4],
  green: [0.03, 0.22, 0.12], white: [0.8, 0.8, 0.77], pink: [0.75, 0.32, 0.42], purple: [0.3, 0.13, 0.42],
};
export const LIGHT_COLORS = { warm: [1, 0.74, 0.38], white: [0.9, 0.95, 1], red: [1, 0.25, 0.2], green: [0.35, 0.95, 0.4], blue: [0.35, 0.55, 1] };

function sph(out, R, c, r, n, col, gloss, size) {
  for (let i = 0; i < n; i++) { const z = R() * 2 - 1, a = R() * TAU, w = Math.sqrt(1 - z * z), o = [w * Math.cos(a), z, w * Math.sin(a)];
    out.push([c[0] + o[0] * r, c[1] + o[1] * r, c[2] + o[2] * r, ...o, ...col, gloss, 13, size]); }
}
function tube(out, R, path, rad, n, colAt, gloss, size) {   // 沿一条折线的圆管
  const seg = []; let L = 0;
  for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]); seg.push(l); L += l; }
  for (let k = 0; k < n; k++) {
    let s = R() * L, i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    const a = path[i], b = path[i + 1], t = s / seg[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map(v => v / seg[i]);
    const up = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const lu = Math.hypot(...u); u = u.map(v => v / lu);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const ang = R() * TAU, o = u.map((q, j) => q * Math.cos(ang) + v[j] * Math.sin(ang));
    const p = [a[0] + (b[0] - a[0]) * t + o[0] * rad, a[1] + (b[1] - a[1]) * t + o[1] * rad, a[2] + (b[2] - a[2]) * t + o[2] * rad];
    out.push([...p, ...o, ...colAt(p, ang, (path.slice(0, i).length ? 0 : 0) + i + t), gloss, 13, size]);
  }
}
function arc(cx, cy, r, a0, a1, n, z = 0) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]); } return p; }

export const DECOS = {
  ball: { name: '彩球', hang: true, colors: true, make(R, col, s, Q) { const o = []; sph(o, R, [0, -0.01 * s, 0], 0.05 * s, Math.round(320 * Q * s * s), col, 0.9, 0.95);
    tube(o, R, [[0, 0.04 * s, 0], [0, 0.056 * s, 0]], 0.011 * s, Math.round(30 * Q), () => DECO_COLORS.gold, 0.8, 0.8); return o; } },
  light: { name: '小灯', light: true, make(R, col, s) { return [[0, 0, 0.01, 0, 0, 1, ...col, 0, 3, 6 + 3 * s]]; } },
  bell: { name: '铃铛', hang: true, colors: true, defaultColor: 'gold', make(R, col, s, Q) { const o = [];
    for (let i = 0, n = Math.round(300 * Q * s * s); i < n; i++) {
      const t = R(), r = (0.014 + 0.03 * Math.pow(t, 2.1) + (t > 0.9 ? (t - 0.9) * 0.12 : 0)) * s, y = (0.04 - 0.085 * t) * s, a = R() * TAU;
      const dr = (0.063 * Math.pow(t, 1.1) + (t > 0.9 ? 0.12 : 0)) * s, ln = Math.hypot(0.085 * s, dr);
      const nn = [Math.cos(a) * 0.085 * s / ln, dr / ln, Math.sin(a) * 0.085 * s / ln];
      o.push([Math.cos(a) * r, y, Math.sin(a) * r, ...nn, ...col, 0.9, 13, 0.95]); }
    sph(o, R, [0, -0.05 * s, 0.004], 0.012 * s, Math.round(26 * Q), col.map(v => v * 0.7), 0.8, 0.9);
    sph(o, R, [0, 0.047 * s, 0], 0.008 * s, Math.round(16 * Q), DECO_COLORS.red, 0.4, 0.9); return o; } },
  bow: { name: '蝴蝶结', colors: true, defaultColor: 'red', make(R, col, s, Q) { const o = [];
    for (const side of [1, -1]) for (let i = 0, n = Math.round(240 * Q * s * s); i < n; i++) {   // 两个扁扁的圈
      const a = R() * TAU, b = R() * TAU, cx = side * 0.034 * s, rx = 0.03 * s, ry = 0.02 * s, rt = 0.008 * s;
      const ex = Math.cos(a), ey = Math.sin(a), en = [ex / rx, ey / ry], le = Math.hypot(...en);
      const nn = [en[0] / le * Math.cos(b), en[1] / le * Math.cos(b), Math.sin(b)];
      o.push([cx + ex * rx + nn[0] * rt, 0.006 * s + ey * ry + nn[1] * rt, nn[2] * rt * 0.6, ...nn, ...col, 0.55, 13, 0.9]); }
    for (const side of [1, -1]) for (let i = 0, n = Math.round(90 * Q * s); i < n; i++) {             // 垂下来的两条带子
      const t = R(), w = (R() - 0.5) * 0.016 * s; o.push([side * (0.008 + 0.03 * t) * s + w * 0.5, -(0.005 + 0.06 * t) * s, 0.004 * s, side * 0.2, 0.1, 0.97, ...col.map(v => v * 0.9), 0.5, 13, 0.9]); }
    sph(o, R, [0, 0.004 * s, 0.006 * s], 0.011 * s, Math.round(40 * Q), col.map(v => v * 0.85), 0.5, 0.9); return o; } },
  cane: { name: '拐杖糖', make(R, col, s, Q) { const o = [];
    const path = [[0.012 * s, -0.06 * s, 0], [0.012 * s, 0.025 * s, 0], ...arc(-0.008 * s, 0.025 * s, 0.02 * s, 0, Math.PI, 8)];
    tube(o, R, path, 0.0075 * s, Math.round(300 * Q * s), (p, ang) => ((p[1] / s * 70 + ang / TAU * 2 + 10) % 2 < 1 ? [0.8, 0.05, 0.06] : [0.95, 0.95, 0.92]), 0.85, 0.85); return o; } },
  flake: { name: '雪花', hang: true, make(R, col, s, Q) { const o = []; const W = [0.92, 0.96, 1];
    for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k / 6 * TAU, d = [Math.cos(a), Math.sin(a)], L = 0.05 * s;
      tube(o, R, [[0, 0, 0], [d[0] * L, d[1] * L, 0]], 0.0035 * s, Math.round(40 * Q * s), () => W, 0.9, 0.75);
      for (const sgn of [1, -1]) { const b = a + sgn * Math.PI / 3, e = [Math.cos(b), Math.sin(b)];
        tube(o, R, [[d[0] * L * 0.55, d[1] * L * 0.55, 0], [d[0] * L * 0.55 + e[0] * L * 0.3, d[1] * L * 0.55 + e[1] * L * 0.3, 0]], 0.003 * s, Math.round(12 * Q * s), () => W, 0.9, 0.75); } }
    return o; } },
  star: { name: '小星星', hang: true, colors: true, defaultColor: 'gold', make(R, col, s, Q) {
    return topperPoints('star', R, Math.round(420 * Q * s * s)).map(p => [p[0] * 0.3 * s, p[1] * 0.3 * s, p[2] * 0.3 * s, p[3], p[4], p[5], ...col, 0.9, 13, 0.85]); } },
  gift: { name: '小礼盒', hang: true, colors: true, defaultColor: 'blue', make(R, col, s, Q) { const o = [], h = 0.028 * s, rib = DECO_COLORS.gold;
    for (let i = 0, n = Math.round(420 * Q * s * s); i < n; i++) {
      const f = (R() * 6) | 0, ax = f >> 1, sg = f & 1 ? 1 : -1, u = (R() * 2 - 1) * h, v = (R() * 2 - 1) * h;
      const p = [0, 0, 0], nn = [0, 0, 0]; p[ax] = sg * h; nn[ax] = sg; const o1 = (ax + 1) % 3, o2 = (ax + 2) % 3; p[o1] = u; p[o2] = v;
      const onRib = (o1 !== 1 && Math.abs(p[o1]) < h * 0.22) || (o2 !== 1 && Math.abs(p[o2]) < h * 0.22) || (ax === 1 && (Math.abs(p[0]) < h * 0.22 || Math.abs(p[2]) < h * 0.22));
      o.push([p[0], p[1] - 0.01 * s, p[2], ...nn, ...(onRib ? rib : col), onRib ? 0.85 : 0.35, 13, 0.9]); }
    for (const side of [1, -1]) sph(o, R, [side * 0.01 * s, h + 0.002 * s - 0.01 * s, 0], 0.009 * s, Math.round(24 * Q), rib, 0.8, 0.85);
    return o; } },
  mine: { name: '我的图片', hang: true, make(R, col, s, Q) { const o = [], C = MINE.decoCells; if (!C || !C.length) return o;
    const lin = v => Math.pow(v / 255, 2.2) * 1.2, S = 0.085 * s;
    for (let i = 0, n = Math.round(900 * Q * s * s); i < n; i++) { const q = C[(R() * C.length) | 0], j = 1 / 128;
      o.push([(q[0] + (R() - 0.5) * j) * S, (q[1] + (R() - 0.5) * j) * S, 0.004 * s * (R() < 0.5 ? 1 : -1), 0, 0, 1, lin(q[2]), lin(q[3]), lin(q[4]), 0.25, 13, 0.8]); }
    return o; } },
  berry: { name: '红果', make(R, col, s, Q) { const o = [];
    for (let b = 0, nb = 3 + ((R() * 3) | 0); b < nb; b++) sph(o, R, [(R() - 0.5) * 0.04 * s, (R() - 0.5) * 0.03 * s, (R() - 0.5) * 0.02 * s], (0.012 + R() * 0.006) * s, Math.round(40 * Q * s), R() < 0.7 ? [0.72, 0.05, 0.06] : [0.85, 0.12, 0.07], 0.75, 0.85);
    return o; } },
};
