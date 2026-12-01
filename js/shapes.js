// 树顶的形状和挂件的形状。树顶先在一块小画布上画出剪影，再变成有厚度、有受光面的点。
// 坐标：x 向右、y 向上、z 朝外（朝着看的人）。

const TAU = Math.PI * 2;

// ---------- 树顶 ----------
// 画在 [-1,1] 的方框里，y 朝上。natural=true 时用它自己的颜色，否则统一用一种颜色。
function poly(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); }
function ell(ctx, x, y, rx, ry, a = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill(); }
function line(ctx, pts, w) { ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
function starPts(n, ro, ri, rot = Math.PI / 2) { const p = []; for (let k = 0; k < n * 2; k++) { const a = rot + k / (n * 2) * TAU, r = k % 2 ? ri : ro; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }

export const TOPPERS = {
  star: { name: '五角星', size: 0.17, style: 'facet', metal: 'gold' },
  north: { name: '北极星', size: 0.24, metal: 'gold', style: 'facet', bevel: 0.9, thick: 0.07,
    draw(c, col) { c.fillStyle = col('#e9c46a'); const p = [], R8 = [1, 0.4, 0.62, 0.4, 0.8, 0.4, 0.62, 0.4];
      for (let k = 0; k < 8; k++) { const a = Math.PI / 2 + k / 8 * TAU; p.push([Math.cos(a) * R8[k], Math.sin(a) * R8[k]]);
        const b = a + TAU / 16; p.push([Math.cos(b) * 0.17, Math.sin(b) * 0.17]); }
      poly(c, p); } },
  deer: { name: '小鹿', size: 0.32, metal: 'gold', style: 'pillow', thick: 0.03, bevel: 0.06, edge: 0.5,
    // 侧身扬起前蹄的鹿：后腿蹬地，前腿收起，昂着头，一对向后扬的鹿角
    draw(c, col) {
      const body = col('#b98a52'), horn = col('#d8b46a'), far = col('#8e6438');
      const L = (pts, w, st) => { c.strokeStyle = st; line(c, pts, w); };
      // 远侧的腿和鹿角，颜色略深
      L([[0.14, -0.22], [0.04, -0.46], [0.14, -0.66], [0.08, -0.9]], 0.05, far);
      L([[-0.18, 0.0], [-0.34, -0.1], [-0.27, -0.28]], 0.045, far);
      L([[-0.55, 0.66], [-0.6, 0.8], [-0.56, 0.9], [-0.48, 0.97]], 0.034, far); L([[-0.59, 0.79], [-0.7, 0.86]], 0.026, far); L([[-0.56, 0.9], [-0.64, 0.98]], 0.024, far);
      c.fillStyle = body;
      c.beginPath(); c.moveTo(-0.24, 0.26); c.quadraticCurveTo(0.08, 0.14, 0.3, -0.06); c.quadraticCurveTo(0.44, -0.2, 0.34, -0.36);
      c.quadraticCurveTo(0.12, -0.34, -0.02, -0.2); c.quadraticCurveTo(-0.22, -0.08, -0.33, 0.06); c.quadraticCurveTo(-0.36, 0.22, -0.24, 0.26); c.fill();
      c.beginPath(); c.moveTo(-0.18, 0.22); c.quadraticCurveTo(-0.3, 0.42, -0.4, 0.62); c.lineTo(-0.52, 0.56); c.quadraticCurveTo(-0.44, 0.3, -0.36, 0.06); c.fill();   // 脖子
      ell(c, 0.27, -0.3, 0.11, 0.15);                                                                                 // 后腿根
      c.beginPath(); c.moveTo(-0.42, 0.66); c.quadraticCurveTo(-0.56, 0.66, -0.62, 0.58); c.lineTo(-0.73, 0.52); c.quadraticCurveTo(-0.74, 0.47, -0.69, 0.47);
      c.quadraticCurveTo(-0.56, 0.5, -0.46, 0.53); c.closePath(); c.fill();                                            // 头和吻部
      poly(c, [[-0.45, 0.65], [-0.33, 0.75], [-0.4, 0.62]]);                                                           // 耳朵
      L([[0.3, -0.3], [0.2, -0.54], [0.32, -0.72], [0.27, -0.92]], 0.06, body);                                       // 近侧后腿
      L([[-0.27, 0.06], [-0.47, -0.01], [-0.42, -0.18]], 0.05, body);                                                  // 近侧前腿，收起
      L([[0.36, -0.12], [0.45, -0.02]], 0.05, body);                                                                   // 尾巴
      L([[-0.5, 0.66], [-0.46, 0.8], [-0.36, 0.91], [-0.22, 0.98]], 0.04, horn);
      L([[-0.46, 0.8], [-0.56, 0.9]], 0.03, horn); L([[-0.37, 0.9], [-0.4, 1.0]], 0.028, horn); L([[-0.28, 0.95], [-0.24, 1.04]], 0.026, horn);
      c.globalCompositeOperation = 'destination-out'; ell(c, -0.55, 0.6, 0.018, 0.014); c.globalCompositeOperation = 'source-over';
      c.fillStyle = col('#4a2e18'); for (const [x, y] of [[0.27, -0.94], [0.08, -0.92], [-0.42, -0.2], [-0.27, -0.3]]) ell(c, x, y, 0.035, 0.022);
    } },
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
  const T = TOPPERS[type]; if (!T || !T.draw) return [];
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
  berry: { name: '红果', make(R, col, s, Q) { const o = [];
    for (let b = 0, nb = 3 + ((R() * 3) | 0); b < nb; b++) sph(o, R, [(R() - 0.5) * 0.04 * s, (R() - 0.5) * 0.03 * s, (R() - 0.5) * 0.02 * s], (0.012 + R() * 0.006) * s, Math.round(40 * Q * s), R() < 0.7 ? [0.72, 0.05, 0.06] : [0.85, 0.12, 0.07], 0.75, 0.85);
    return o; } },
};
