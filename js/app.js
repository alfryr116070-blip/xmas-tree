import { TreeEngine, PALETTES, LIGHT_SETS, SHAPES, DEFAULT, paletteOf, BGS } from './engine.js';
import { TOPPERS, topperIcon, METALS, DECOS, DECO_COLORS, LIGHT_COLORS, MINE, prepareImage, setMineDeco } from './shapes.js';
import { GIFEncoder, quantize, applyPalette } from '../vendor/gifenc.esm.js';

const $ = s => document.querySelector(s);
const KEY = 'xmas-tree-v1';
const stage = $('#stage'), cv = $('#c');

// ---------- 状态 ----------
let cfg = JSON.parse(JSON.stringify(DEFAULT));
let decos = [];
const undoStack = [];
let tool = 'ball', toolColor = { ball: 'red', bell: 'gold', bow: 'red', star: 'gold', gift: 'blue', light: 'warm' }, toolSize = 1;

function loadState() {
  const m = location.hash.match(/#t=([\w-]+)/);
  try {
    if (m) { const j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); return unpack(j); }
    const s = localStorage.getItem(KEY); if (s) return unpack(JSON.parse(s));
  } catch (e) { console.warn(e); }
  return false;
}
function unpack(j) {
  if (!j || !j.c) return false;
  cfg = { ...JSON.parse(JSON.stringify(DEFAULT)), ...j.c, shape: { ...DEFAULT.shape, ...(j.c.shape || {}) }, bg: { ...DEFAULT.bg, ...(j.c.bg || {}) } };
  decos = (j.d || []).map(a => ({ t: a[0], c: a[1], s: a[2], u: a[3], th: a[4], seed: a[5], born: 0 }));
  return true;
}
const r3 = v => Math.round(v * 1000) / 1000;
function pack() { return { c: cfg, d: decos.map(d => [d.t, d.c, d.s, r3(d.u), r3(d.th), d.seed]) }; }
let saveT = 0;
function persist() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch (e) { } }, 300); }

const fromLink = loadState();
const eng = new TreeEngine(cv);
eng.setConfig(cfg, { regrow: true }); eng.setDecos(decos);
addEventListener('resize', () => eng.resize());
new ResizeObserver(() => eng.resize()).observe(stage);

let raf = 0, pend = {};
function apply(opts = {}) {   // 每一帧最多更新一次：拖滑块时树跟着手一点点变
  Object.assign(pend, opts);
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; const o = pend; pend = {}; eng.setConfig(cfg, o); persist(); });
}

// ---------- 拖动转树、点树挂装饰 ----------
let down = null;
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('#replay,#preview')) return;
  stage.setPointerCapture(e.pointerId);
  down = { x: e.clientX, y: e.clientY, last: e.clientX, moved: 0, t: performance.now() };
  eng.drag = true;
});
stage.addEventListener('pointermove', e => {
  if (!down) return;
  const dx = e.clientX - down.last; down.last = e.clientX; down.moved += Math.abs(dx) + Math.abs(e.clientY - down.y) * 0.1;
  eng.rot += dx * 0.007; eng.vel = dx * 0.42;
});
stage.addEventListener('pointerup', e => {
  if (!down) return;
  const tap = down.moved < 8 && performance.now() - down.t < 500;
  down = null; eng.drag = false;
  if (tap && activeTab === 'deco' && !document.body.classList.contains('preview')) place(e.clientX, e.clientY);
});
stage.addEventListener('pointercancel', () => { down = null; eng.drag = false; });

function snapshot() { undoStack.push(JSON.stringify(decos)); if (undoStack.length > 60) undoStack.shift(); }
function commitDecos() { eng.setDecos(decos); persist(); $('#undo').disabled = !undoStack.length; }
function place(x, y) {
  if (tool === 'erase') {
    const i = eng.hitDeco(x, y, 26); if (i < 0) return hint('点在已经挂好的装饰上就能取下');
    snapshot(); decos.splice(i, 1); commitDecos(); return;
  }
  const hit = eng.pick(x, y); if (!hit) return hint('点在树上才能挂');
  snapshot();
  decos.push({ t: tool, c: toolColor[tool] || '', s: toolSize, u: hit.u, th: hit.th, seed: (Math.random() * 1e6) | 0, born: performance.now() / 1000 });
  commitDecos();
}
let hintT = 0;
function hint(t) { const h = $('#hint'); h.textContent = t; h.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('on'), 2200); }

// ---------- 面板 ----------
let activeTab = 'shape';
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  activeTab = b.dataset.tab;
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.id === 't-' + activeTab));
  eng.auto = activeTab !== 'deco';
  stage.classList.toggle('placing', activeTab === 'deco');
  if (activeTab === 'deco') hint('点树上的位置挂上去，拖动可以转树');
}));

function chips(el, items, get, set) {
  el.innerHTML = '';
  for (const [k, label] of items) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = label; b.dataset.k = k;
    b.addEventListener('click', () => { set(k); sync(); }); el.appendChild(b); }
  el._sync = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(get())));
}
const syncers = [];
function sync() { syncers.forEach(f => f()); }
const reg = el => { syncers.push(() => el._sync && el._sync()); return el; };

// 树形
reg($('#presets'));
chips($('#presets'), Object.entries(SHAPES).map(([k, v]) => [k, v.name]), () => cfg.preset, k => { cfg.preset = k; cfg.shape = { ...SHAPES[k] }; delete cfg.shape.name; apply(); });
const SL = [['h', '高矮', 2.4, 4.1, 0.05], ['w', '胖瘦', 0.85, 1.85, 0.01], ['curve', '轮廓', 0.55, 1.25, 0.01], ['full', '茂密', 0.5, 1.4, 0.01],
  ['droop', '下垂', 0, 1, 0.01], ['tiers', '分层', 0, 1, 0.01], ['wild', '随性', 0, 1, 0.01]];
const sliders = $('#sliders');
function paintRange(r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
for (const [k, label, mn, mx, st] of SL) {
  const row = document.createElement('div'); row.className = 'row';
  row.innerHTML = `<label for="s-${k}">${label}</label><input type="range" id="s-${k}" min="${mn}" max="${mx}" step="${st}">`;
  sliders.appendChild(row);
  const r = row.querySelector('input');
  r.addEventListener('input', () => { cfg.shape[k] = +r.value; cfg.preset = ''; paintRange(r); $('#presets')._sync(); apply(); });
  syncers.push(() => { r.value = cfg.shape[k]; paintRange(r); });
}
$('#reseed').addEventListener('click', () => { cfg.seed = (Math.random() * 1e5) | 0; apply(); });

// 颜色
function swatches(el, items, get, set, named) {
  el.innerHTML = '';
  for (const [k, label, color] of items) { const b = document.createElement('button'); b.dataset.k = k; b.setAttribute('aria-label', label);
    if (named) { b.innerHTML = `<i style="background:${color}"></i>${label}`; } else b.style.background = color;
    b.addEventListener('click', () => { set(k); sync(); }); el.appendChild(b); }
  el._sync = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(get())));
  reg(el);
}
const css = (c, g = 1.6) => `rgb(${c.map(v => Math.round(Math.pow(Math.min(1, v * g), 1 / 2.2) * 255)).join(',')})`;
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
let bellId = 0;
function bellSvg(stops, dir) {   // 和小程序里一样的“铃铛”色块：金色的顶、亮面高光、底下的小铃舌
  const id = 'bg' + (bellId++), [x1, y1, x2, y2] = dir === 'v' ? [0, 1, 0, 0] : [0, 0, 1, 1];
  const st = stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
  const body = 'M20 8C11.5 8 9.5 15.5 9.5 23.5c0 6-2.2 9-5.5 11.5h32c-3.3-2.5-5.5-5.5-5.5-11.5C30.5 15.5 28.5 8 20 8z';
  return `<svg viewBox="0 0 40 44"><defs><linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st}</linearGradient>
    <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e2b6"/><stop offset="1" stop-color="#a8803e"/></linearGradient></defs>
    <circle cx="20" cy="40" r="3" fill="url(#${id}g)"/>
    <path d="${body}" fill="url(#${id})"/><path d="${body}" fill="url(#${id}s)"/>
    <rect x="3" y="33.6" width="34" height="3.2" rx="1.6" fill="url(#${id})"/><rect x="3" y="33.6" width="34" height="3.2" rx="1.6" fill="#000" opacity=".25"/>
    <ellipse cx="15" cy="17" rx="2.6" ry="6" transform="rotate(18 15 17)" fill="#fff" opacity=".42"/>
    <circle cx="20" cy="5.2" r="3" fill="none" stroke="url(#${id}g)" stroke-width="1.8"/>
    <path class="ring" d="M20 5.5C9.5 5.5 7 14.5 7 23c0 5-1.8 8-5.5 10.6V38.5h37v-4.9C34.8 31 33 28 33 23c0-8.5-2.5-17.5-13-17.5z"/></svg>`;
}
function palSwatch(k) {
  const f = paletteOf({ ...cfg, palette: k }), P = PALETTES[k], sw = c => css(mix3(c[0], c[2], 0.25), 1.45);
  if (P.group === 'mix') return bellSvg([[0, sw(P.mix[0])], [0.5, sw(P.mix[0])], [0.5, sw(P.mix[1])], [1, sw(P.mix[1])]], 'd');
  if (P.group === 'grad') return bellSvg([[0, sw(f(0.05))], [0.5, sw(f(0.5))], [1, sw(f(0.95))]], 'v');
  return bellSvg([[0, css(f(0.5)[2], 1.05)], [1, sw(f(0.5))]], 'd');
}
for (const grp of ['solid', 'mix', 'grad']) {
  const el = $('#pal-' + grp); el.innerHTML = '';
  for (const [k, v] of Object.entries(PALETTES)) { if (v.group !== grp) continue;
    const b = document.createElement('button'); b.dataset.k = k; b.innerHTML = `${palSwatch(k)}${v.name}`;
    b.addEventListener('click', () => { cfg.palette = k; sync(); apply(); }); el.appendChild(b); }
  el._sync = () => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cfg.palette)); reg(el);
}
const custom = () => (cfg.custom = cfg.custom || { a: '#1f6b45', b: '#d8b46a', mode: 'grad' });
for (const id of ['cA', 'cB']) { const inp = $('#' + id);
  inp.addEventListener('input', () => { custom()[id === 'cA' ? 'a' : 'b'] = inp.value; cfg.palette = 'custom'; sync(); apply(); });
  syncers.push(() => { inp.value = custom()[id === 'cA' ? 'a' : 'b']; }); }
reg($('#cMode'));
chips($('#cMode'), [['grad', '渐变'], ['mix', '撞色'], ['solid', '纯色']], () => cfg.palette === 'custom' ? custom().mode : '', k => { custom().mode = k; cfg.palette = 'custom'; apply(); });
reg($('#lightsets'));
chips($('#lightsets'), Object.entries(LIGHT_SETS).map(([k, v]) => [k, v.name]), () => cfg.lights, k => { cfg.lights = k; apply(); });
function range(id, key) { const r = $('#' + id); r.addEventListener('input', () => { cfg[key] = +r.value; paintRange(r); apply(); }); syncers.push(() => { r.value = cfg[key]; paintRange(r); }); }
range('nLights', 'nLights'); range('snow', 'snow'); range('berries', 'berries');
function toggle(id, key) { const b = $('#' + id); b.addEventListener('click', () => { cfg[key] = !cfg[key]; sync(); apply(); }); syncers.push(() => b.setAttribute('aria-pressed', !!cfg[key])); }
toggle('twinkle', 'twinkle'); toggle('sparkle', 'sparkle');

// 树顶
const IMG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5"/><path d="M17 2.5v5M14.5 5h5" stroke-linecap="round"/></svg>';
const tops = $('#toppers');
for (const [k, v] of Object.entries(TOPPERS)) {
  const b = document.createElement('button'); b.className = 'tile'; b.dataset.k = k;
  if (k === 'mine') b.insertAdjacentHTML('beforeend', IMG_ICON); else if (v.draw) b.appendChild(topperIcon(k, 72)); else b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/></svg>');
  b.insertAdjacentHTML('beforeend', `<span>${v.name}</span>`);
  b.addEventListener('click', () => { if (k === 'mine' && (!MINE.top || cfg.top === 'mine')) return pickImage('top'); cfg.top = k; if (v.metal) cfg.metal = v.metal; sync(); apply(); });
  tops.appendChild(b);
}
tops._sync = () => tops.querySelectorAll('.tile').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cfg.top)); reg(tops);
swatches($('#metals'), Object.entries(METALS).map(([k, v]) => [k, v.name, k === 'natural' ? 'conic-gradient(#8a5a36,#d2552a,#eef2f6,#e9c46a,#8a5a36)' : css(v.c.map(x => x * 0.75))]), () => cfg.metal, k => { cfg.metal = k; apply(); }, true);

// 装饰
const ICON = {
  ball: '<circle cx="12" cy="13.5" r="6.5"/><path d="M10.5 7h3v-2h-3z"/><path d="M8.5 11.5c1-1.4 2.4-2 4-2" stroke-linecap="round"/>',
  light: '<path d="M12 4.5c-2.6 0-4.5 2-4.5 4.6 0 1.9 1.2 3.1 2 4.2.5.7.7 1.3.7 2.2h3.6c0-.9.2-1.5.7-2.2.8-1.1 2-2.3 2-4.2 0-2.6-1.9-4.6-4.5-4.6z"/><path d="M10.2 18h3.6M10.8 20h2.4"/>',
  bell: '<path d="M12 4.5v1.2M7.5 16c.6-.7.9-1.7.9-3v-2a3.6 3.6 0 0 1 7.2 0v2c0 1.3.3 2.3.9 3z"/><path d="M5.5 16h13"/><circle cx="12" cy="18.3" r="1.4"/>',
  bow: '<path d="M12 12c-1.8-2.8-6-4.6-6.6-2.4-.6 2.2 0 4.6 0 4.6S10 14.6 12 12zM12 12c1.8-2.8 6-4.6 6.6-2.4.6 2.2 0 4.6 0 4.6S14 14.6 12 12z"/><path d="M12 12l-2.6 7M12 12l2.6 7"/><circle cx="12" cy="12" r="1.3"/>',
  cane: '<path d="M13.5 20V9a3 3 0 0 0-6 0" stroke-width="2.4" stroke-linecap="round"/>',
  flake: '<path d="M12 3.5v17M4.6 7.75l14.8 8.5M4.6 16.25l14.8-8.5M9.8 4.8 12 7l2.2-2.2M9.8 19.2 12 17l2.2 2.2" stroke-linecap="round"/>',
  star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z" stroke-linejoin="round"/>',
  gift: '<rect x="5" y="10" width="14" height="10" rx="1"/><path d="M4 7.5h16V10H4zM12 7.5V20"/><path d="M12 7.5c-1-2.6-4.4-3.2-4.4-1.2 0 1.2 2.4 1.2 4.4 1.2zM12 7.5c1-2.6 4.4-3.2 4.4-1.2 0 1.2-2.4 1.2-4.4 1.2z"/>',
  berry: '<circle cx="9.5" cy="14.5" r="3"/><circle cx="14.8" cy="15.2" r="2.6"/><circle cx="12.2" cy="10.6" r="2.4"/><path d="M12.2 8.2c.6-1.8 2.2-3 4.3-3.2"/>',
  mine: IMG_ICON.replace(/^<svg[^>]*>|<\/svg>$/g, ''),
  erase: '<path d="M8.5 19.5h11M5.3 15.2l8.6-8.6a1.8 1.8 0 0 1 2.5 0l2.5 2.5a1.8 1.8 0 0 1 0 2.5l-6.6 6.6a3 3 0 0 1-2.1.9H9.6z"/><path d="M9.2 11.3l5 5"/>',
};
const toolsEl = $('#tools');
for (const [k, label] of [...Object.entries(DECOS).map(([k, v]) => [k, v.name]), ['erase', '取下']]) {
  const b = document.createElement('button'); b.className = 'tile'; b.dataset.k = k;
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">${ICON[k]}</svg><span>${label}</span>`;
  b.addEventListener('click', () => { if (k === 'mine' && (!MINE.deco || tool === 'mine')) return pickImage('deco'); tool = k; sync(); }); toolsEl.appendChild(b);
}
toolsEl._sync = () => toolsEl.querySelectorAll('.tile').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === tool)); reg(toolsEl);
const decoColorEl = $('#decoColors');
syncers.push(() => {
  const T = DECOS[tool], wrap = $('#decoColorWrap');
  const set = T && T.light ? LIGHT_COLORS : T && T.colors ? DECO_COLORS : null;
  wrap.style.display = set ? '' : 'none';
  if (!set) return;
  const key = Object.keys(set).join();
  if (decoColorEl.dataset.set !== key) {
    decoColorEl.dataset.set = key; decoColorEl.innerHTML = '';
    for (const [k, c] of Object.entries(set)) { const b = document.createElement('button'); b.dataset.k = k; b.style.background = css(c, T.light ? 0.75 : 0.85);
      b.addEventListener('click', () => { toolColor[tool] = k; sync(); }); decoColorEl.appendChild(b); }
  }
  if (!toolColor[tool] || !(toolColor[tool] in set)) toolColor[tool] = Object.keys(set)[0];
  decoColorEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === toolColor[tool]));
});
reg($('#sizes'));
chips($('#sizes'), [['0.75', '小'], ['1', '中'], ['1.35', '大']], () => String(toolSize), k => { toolSize = +k; });
$('#undo').addEventListener('click', () => { if (!undoStack.length) return; decos = JSON.parse(undoStack.pop()); commitDecos(); });
$('#clearDeco').addEventListener('click', () => { if (!decos.length) return; snapshot(); decos = []; commitDecos(); });
$('#scatter').addEventListener('click', () => {
  if (tool === 'erase') return;
  snapshot(); const now = performance.now() / 1000;
  const palette = DECOS[tool].colors ? Object.keys(DECO_COLORS) : null;
  for (let i = 0; i < 12; i++) {
    const u = 0.1 + Math.pow(Math.random(), 0.8) * 0.75, th = Math.random() * Math.PI * 2;
    decos.push({ t: tool, c: (tool === 'ball' && palette && Math.random() < 0.35) ? ['red', 'gold', 'silver'][(Math.random() * 3) | 0] : (toolColor[tool] || ''), s: toolSize * (0.85 + Math.random() * 0.3), u, th, seed: (Math.random() * 1e6) | 0, born: now + i * 0.05 });
  }
  commitDecos();
});

// 保存
reg($('#bgs'));
const bgc = () => { if (!cfg.bg) cfg.bg = {}; for (const k in DEFAULT.bg) if (!(k in cfg.bg)) cfg.bg[k] = DEFAULT.bg[k]; return cfg.bg; };
chips($('#bgs'), [...Object.entries(BGS).map(([k, v]) => [k, v.name]), ['clear', '透明']], () => eng.mode ? 'clear' : bgc().base,
  k => { if (k === 'clear') eng.mode = 1; else { eng.mode = 0; bgc().base = k; apply(); } stage.classList.toggle('clear', !!eng.mode); });
for (const k of ['snow', 'wind', 'glitter', 'stars', 'bokeh']) { const r = $('#b-' + k);
  r.addEventListener('input', () => { bgc()[k] = +r.value; paintRange(r); apply(); }); syncers.push(() => { r.value = bgc()[k]; paintRange(r); }); }
for (const k of ['aurora', 'moon', 'meteor']) { const b = $('#b-' + k);
  b.addEventListener('click', () => { bgc()[k] = !bgc()[k]; sync(); apply(); }); syncers.push(() => b.setAttribute('aria-pressed', !!bgc()[k])); }

// 预览：收起面板，整屏看树，并重播一次开场
function setPreview(on) { document.body.classList.toggle('preview', on); $('#preview').setAttribute('aria-label', on ? '退出预览' : '预览'); if (on) { eng.auto = true; eng.replay(); } else eng.auto = activeTab !== 'deco'; }
$('#preview').addEventListener('click', () => setPreview(!document.body.classList.contains('preview')));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('preview')) setPreview(false); });
$('#replay').addEventListener('click', () => eng.replay());

function download(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
const busy = (t, v) => { $('#busy').classList.toggle('on', t != null); if (t != null) { $('#busyText').textContent = t; $('#busyBar').value = v || 0; } };
const tick = () => new Promise(r => setTimeout(r, 0));
const big = Math.min(innerWidth, innerHeight) < 700 ? 1800 : 2600;

$('#savePng').addEventListener('click', async () => {
  busy('正在画高清图…', 0.3); await tick();
  const [w, h] = eng.exportSize(big);
  const fr = eng.renderOffscreen(w, h, [{ t: 50 + performance.now() / 1000 }]);
  const c = TreeEngine.crop(fr, w, h);
  const cvs = document.createElement('canvas'); cvs.width = c.w; cvs.height = c.h;
  cvs.getContext('2d').putImageData(new ImageData(c.frames[0], c.w, c.h), 0, 0);
  cvs.toBlob(b => { busy(null); download(b, '我的圣诞树.png'); }, 'image/png');
});

async function frames(longSide, n, loop, mode = 1) {
  const [w, h] = eng.exportSize(longSide), out = [];
  for (let i = 0; i < n; i += 6) {   // 分批画，进度条能动
    const batch = []; for (let j = i; j < Math.min(n, i + 6); j++) batch.push({ t: 60 + j / n * loop, loop });
    out.push(...eng.renderOffscreen(w, h, batch, mode));
    busy('正在画第 ' + Math.min(n, i + 6) + ' / ' + n + ' 帧', Math.min(n, i + 6) / n * 0.6); await tick();
  }
  return TreeEngine.crop(out, w, h);
}
$('#saveApng').addEventListener('click', async () => {
  const n = 60, loop = 6, c = await frames(720, n, loop);
  busy('正在压缩动图…', 0.7); await tick();
  const buf = UPNG.encode(c.frames.map(f => f.buffer), c.w, c.h, 256, Array(n).fill(loop * 1000 / n));
  busy(null); download(new Blob([buf], { type: 'image/png' }), '我的圣诞树-动图.png');
});
async function saveGif(withBg) {
  const n = 48, loop = 6, c = await frames(withBg ? 720 : 760, n, loop, withBg ? 0 : 2);   // 8 帧每秒，文件小一些，方便发送
  const gif = GIFEncoder();
  for (let i = 0; i < n; i++) {
    const f = c.frames[i];
    if (withBg) {   // 不透明：颜色更细
      const pal = quantize(f, 256, { format: 'rgb565' }), idx = applyPalette(f, pal, 'rgb565');
      gif.writeFrame(idx, c.w, c.h, { palette: pal, delay: loop * 1000 / n });
    } else {
      for (let p = 3; p < f.length; p += 4) f[p] = f[p] > 127 ? 255 : 0;   // GIF 只有透明和不透明两种
      const pal = quantize(f, 256, { format: 'rgba4444', oneBitAlpha: true, clearAlpha: true, clearAlphaThreshold: 127 });
      const idx = applyPalette(f, pal, 'rgba4444');
      const ti = pal.findIndex(p => p[3] === 0);
      gif.writeFrame(idx, c.w, c.h, { palette: pal, delay: loop * 1000 / n, transparent: ti >= 0, transparentIndex: Math.max(0, ti), dispose: 2 });
    }
    if (i % 4 === 0) { busy('正在压缩 GIF…', 0.6 + 0.4 * i / n); await tick(); }
  }
  gif.finish(); busy(null);
  download(new Blob([gif.bytes()], { type: 'image/gif' }), withBg ? '我的圣诞树-夜空.gif' : '我的圣诞树.gif');
}
$('#saveGif').addEventListener('click', () => saveGif(false));
$('#saveGifBg').addEventListener('click', () => saveGif(true));
$('#share').addEventListener('click', async () => {
  const s = btoa(unescape(encodeURIComponent(JSON.stringify(pack())))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = location.origin + location.pathname + '#t=' + s;
  try { await navigator.clipboard.writeText(url); hint('链接已复制，发给别人就能看到这棵树'); }
  catch (e) { prompt('复制这个链接：', url); }
});

// ---------- 导入自己的图片 ----------
const IMGKEY = 'xmas-tree-img-v1';
const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = 'image/*'; fileIn.style.display = 'none'; document.body.appendChild(fileIn);
let pickFor = 'top';
function pickImage(slot) { pickFor = slot; fileIn.value = ''; fileIn.click(); }
function thumb(slot, cv) {
  const tile = slot === 'top' ? tops.querySelector('.tile[data-k=mine]') : toolsEl.querySelector('.tile[data-k=mine]');
  if (!tile || !cv) return; const old = tile.querySelector('svg,canvas,img'); const t = document.createElement('canvas'); t.width = t.height = 72;
  const c = t.getContext('2d'), k = 64 / Math.max(cv.width, cv.height); c.drawImage(cv, 36 - cv.width * k / 2, 36 - cv.height * k / 2, cv.width * k, cv.height * k);
  old ? old.replaceWith(t) : tile.prepend(t);
}
function useImage(slot, cv, fresh) {
  if (slot === 'top') { MINE.top = cv; if (fresh || cfg.top === 'mine') { cfg.top = 'mine'; if (fresh) cfg.metal = 'natural'; cfg.topImg = Date.now(); sync(); apply(); } }
  else { setMineDeco(cv); if (fresh) { tool = 'mine'; sync(); } eng.buildDecos(); }
  thumb(slot, cv);
}
function saveImages() { try { localStorage.setItem(IMGKEY, JSON.stringify({ top: MINE.top && MINE.top.toDataURL('image/png'), deco: MINE.deco && MINE.deco.toDataURL('image/png') })); } catch (e) { hint('图片太大，这次没能存下来，刷新后需要重新导入'); } }
fileIn.addEventListener('change', () => {
  const f = fileIn.files[0]; if (!f) return;
  const img = new Image(); img.onload = () => { useImage(pickFor, prepareImage(img), true); saveImages(); URL.revokeObjectURL(img.src);
    hint(pickFor === 'top' ? '已经放到树顶。再点一下“我的图片”可以换一张' : '选好了，点树上的位置挂上去'); };
  img.onerror = () => hint('这张图片打不开，换一张试试'); img.src = URL.createObjectURL(f);
});
try { const j = JSON.parse(localStorage.getItem(IMGKEY) || '{}');
  for (const slot of ['top', 'deco']) if (j[slot]) { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0); useImage(slot, cv, false); }; im.src = j[slot]; }
} catch (e) { }

sync(); $('#undo').disabled = true;
if (fromLink && location.hash) hint('这是别人种的树，你也可以接着改');
window.__eng = eng;
