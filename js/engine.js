// 粒子圣诞树的渲染引擎：按配置长出一棵树，挂上树顶和挂件，能点选、能导出透明图。
import { topperPoints, DECOS, DECO_COLORS, LIGHT_COLORS, METALS } from './shapes.js';

const TAU = Math.PI * 2;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const PALETTES = {
  pine: { name: '松绿', c: [[0.04, 0.2, 0.11], [0.03, 0.16, 0.17], [0.26, 0.38, 0.1], [0.4, 0.55, 0.55]] },
  deep: { name: '墨绿', c: [[0.018, 0.1, 0.055], [0.015, 0.085, 0.08], [0.1, 0.2, 0.07], [0.28, 0.42, 0.42]] },
  blue: { name: '蓝杉', c: [[0.07, 0.16, 0.19], [0.08, 0.17, 0.23], [0.2, 0.32, 0.34], [0.5, 0.62, 0.68]] },
  frost: { name: '银霜', c: [[0.36, 0.42, 0.46], [0.3, 0.36, 0.42], [0.55, 0.6, 0.62], [0.78, 0.82, 0.86]] },
  gold: { name: '金色', c: [[0.3, 0.19, 0.05], [0.24, 0.15, 0.04], [0.48, 0.34, 0.1], [0.65, 0.55, 0.35]] },
  pink: { name: '樱粉', c: [[0.4, 0.13, 0.2], [0.32, 0.1, 0.18], [0.58, 0.28, 0.34], [0.75, 0.6, 0.66]] },
};
export const LIGHT_SETS = {
  warm: { name: '暖黄', c: [[1, 0.74, 0.38], [1, 0.74, 0.38], [1, 0.9, 0.7]] },
  white: { name: '冷白', c: [[0.85, 0.92, 1], [1, 1, 1]] },
  color: { name: '彩色', c: [[1, 0.3, 0.25], [0.4, 0.9, 0.45], [0.4, 0.6, 1], [1, 0.8, 0.3], [0.95, 0.45, 0.9]] },
  none: { name: '不要灯', c: [] },
};
export const SHAPES = {
  classic: { name: '经典', h: 3.4, w: 1.4, curve: 0.82, full: 1, droop: 0.5, tiers: 0, wild: 0.5 },
  slim: { name: '修长', h: 3.7, w: 1.02, curve: 0.9, full: 1, droop: 0.4, tiers: 0, wild: 0.4 },
  round: { name: '圆润', h: 3.1, w: 1.6, curve: 0.62, full: 1.15, droop: 0.55, tiers: 0, wild: 0.35 },
  tiered: { name: '层层', h: 3.4, w: 1.45, curve: 0.9, full: 0.9, droop: 0.7, tiers: 0.75, wild: 0.55 },
  wild: { name: '野生', h: 3.5, w: 1.35, curve: 0.95, full: 0.8, droop: 0.65, tiers: 0.3, wild: 1 },
  little: { name: '小矮树', h: 2.5, w: 1.35, curve: 0.75, full: 1.1, droop: 0.4, tiers: 0, wild: 0.4 },
};
export const DEFAULT = {
  shape: { ...SHAPES.classic }, preset: 'classic', palette: 'pine', lights: 'warm', nLights: 200, twinkle: true,
  snow: 0.5, berries: 110, sparkle: true, top: 'star', metal: 'gold', seed: 5,
};

// ---------- 着色器 ----------
const VS = `attribute vec4 a_a,a_b,a_c;attribute vec2 a_d;
uniform float u_t,u_now,u_e,u_es,u_rot,u_tilt,u_k,u_asp,u_f,u_D,u_pass,u_ig,u_sky,u_tl,u_td,u_loop,u_tw,u_yo,u_topnat;
uniform vec2 u_res;uniform vec3 u_c0,u_p0,u_topc;
varying vec4 v_c;varying float v_k;
vec3 roty(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
vec3 tl(vec3 p){float c=cos(u_tilt),s=sin(u_tilt);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
float back(float x){float c=1.4,y=x-1.;return 1.+(c+1.)*y*y*y+c*y*y;}
float qf(float w){return u_loop>0.?max(1.,floor(w*u_loop/6.2832+.5))*6.2832/u_loop:w;}
vec4 proj(vec3 v){float dep=u_D-v.z;return vec4(v.x*u_f*u_k/dep/u_asp,(v.y+u_yo)*u_f*u_k/dep,(dep-3.)/8.,1.);}
float psz(float s,vec3 v){return s*u_res.y/700.*u_D/(u_D-v.z)*sqrt(u_k);}
void main(){
  vec3 p=a_a.xyz;float kind=a_a.w,rho=a_b.w,along=a_c.x,delay=a_c.y,dur=a_c.z,sz=a_c.w,sd=a_d.x;
  vec3 col=a_b.rgb;float al=1.;v_k=kind;v_c=vec4(0.);
  bool opaque=kind<2.5||(kind>8.5&&kind<9.5)||kind>12.5;
  bool halo=(kind>2.5&&kind<3.5)||(kind>7.5&&kind<8.5);
  bool sky=(kind>4.5&&kind<6.5)||(kind>7.5&&kind<8.5);
  gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;
  if(sky&&u_sky<.5)return;
  if(u_pass>1.5){if(!halo)return;}else if((u_pass<.5)!=opaque||(kind>7.5&&kind<8.5))return;
  float TB=u_tl+u_td;vec3 C0=roty(u_c0,u_rot);
  if(kind>12.5){                                   // 挂件：有光泽的实体
    float pop=clamp((u_now-a_d.y)/.35,0.,1.);pop=pop<1.?back(pop):1.;if(pop<.01)return;
    vec3 v=tl(roty(p,u_rot));vec3 n=tl(roty(a_c.xyz,u_rot));
    vec3 L=normalize(vec3(-.55,.65,.55)),Hh=normalize(L+vec3(0.,0.,1.));
    float dif=max(dot(n,L),0.),sp=pow(max(dot(n,Hh),0.),18.+70.*rho)*rho*1.7;
    float rim=pow(1.-max(n.z,0.),3.);
    vec3 c=col*(vec3(.1,.12,.16)+vec3(1.,.9,.75)*dif*1.25)+vec3(1.,.93,.82)*sp+vec3(.12,.2,.32)*rim*.5+col*vec3(.35,.22,.1)*max(0.,-n.z)*.4;
    v_c=vec4(c,1.);gl_Position=proj(v);gl_PointSize=psz(sz*pop,v);v_k=13.;return;}
  if(kind>9.5){vec3 q;float a=0.;
    if(kind<10.5){float ag=sd*sd*.55,s=clamp((u_es-ag-u_tl)/u_td,0.,1.);float h=1.-pow(1.-s,2.2);
      q=mix(u_p0,C0,h)+vec3((a_d.y-.5)*.012*(1.+ag*4.),-ag*ag*.12,(fract(sd*7.)-.5)*.012*(1.+ag*4.));
      float on=step(u_tl,u_es-ag)*step(u_es-ag,TB);a=on*pow(1.-ag/.55,2.5)*1.5;
      if(ag<.03){a*=3.;sz*=1.35;}}
    else{float tt=u_es-TB;q=C0;a=smoothstep(-.15,.1,tt)*exp(-max(tt,0.)*1.6)*2.2;
      vec3 v=tl(q);gl_Position=proj(v);gl_PointSize=min(u_res.y*.11*sqrt(u_k),512.);v_c=vec4(col,a*.45);v_k=12.;return;}
    if(a<.003)return;
    vec3 v=tl(q);gl_Position=proj(v);gl_PointSize=min(psz(sz,v),40.);v_c=vec4(col,a);v_k=4.;return;}
  if(kind>8.5){                                    // 树顶：从光点里转着舒展开
    float sa=sin(u_t*qf(.45))*.55;float tt=u_es-TB;
    float m=smoothstep(0.,1.1,tt-.25*a_d.y*length(p.xy)/.2);float sw=(1.-m)*(1.-m)*2.2;
    vec3 q=roty(roty(p,sw),sa)*m+C0;vec3 v=tl(q);
    vec3 n=tl(roty(col,sa));
    if(tt<0.||n.z<.02&&m>.9)return;
    gl_Position=proj(v);
    float df=max(0.,dot(n,normalize(vec3(-.4,.55,.75))));
    vec3 alb=mix(u_topc,min(a_c.xyz*1.6,vec3(1.)),u_topnat);
    vec3 base=alb*(.2+.95*pow(df,1.6))*1.1+mix(vec3(1.,.95,.85),alb,.4)*(.3*pow(df,14.)+.35*pow(df,48.))*mix(1.,.35,u_topnat);
    vec3 hot=vec3(1.6,1.15,.7);
    v_c=vec4(mix(hot,base,smoothstep(.3,1.,m))+vec3(.45,.3,.12)*exp(-max(tt-1.2,0.)*2.5)*m,1.);v_k=9.;
    gl_PointSize=psz(a_c.w,v);return;}
  if(kind>7.5){vec3 v=p+vec3(sin(u_t*.05+sd*9.),cos(u_t*.04+sd*7.),0.)*.06;v=tl(v);float dep=u_D-v.z;
    gl_Position=vec4(v.x*u_f*u_k/dep/u_asp,(v.y+u_yo)*u_f*u_k/dep,0.,1.);
    gl_PointSize=min((dep-u_D)*26.*sz*u_res.y/900.*sqrt(u_k),300.);
    v_c=vec4(col,.07*rho*smoothstep(3.,6.,u_e)*(.75+.25*sin(u_t*(.2+sd*.3)+sd*20.))/(1.+.15*(dep-u_D-1.)));v_k=8.;return;}
  if(kind>5.5&&kind<6.5){gl_Position=vec4(p.xy,.9999,1.);gl_PointSize=sz*u_res.y/900.*1.3;
    v_c=vec4(col,(.25+.4*sin(u_t*(.5+sd*2.)+sd*60.))*smoothstep(0.,2.,u_e)*.5);return;}
  float grow=1.;
  if(kind<4.5){
    float g=clamp((u_e-delay)/dur,0.,1.);g=g<1.?back(g):1.;
    grow=g>0.?smoothstep(along-.08,along+.02,g):0.;
    float lag=clamp(1.-g,0.,1.);p.xz*=mix(1.,.55+.45*along,lag);p.y+=lag*.05;
  }
  if(kind>4.5&&kind<5.5){float y=mod(p.y-u_t*rho+3.5,7.)-3.5;p=vec3(p.x+sin(u_t*.35+sd*20.)*.25,y,p.z);p=roty(p,u_rot*.2);
    al=.18*smoothstep(3.5,2.5,abs(y))*smoothstep(1.,3.,u_e);}
  if(kind<.5)p.x+=sin(u_t*.8+p.y*2.1+sd*6.)*.004*along;
  vec3 pr=roty(p,u_rot);vec3 v=tl(pr);
  gl_Position=proj(v);
  if(opaque){
    vec3 n=normalize(vec3(p.x,.45*length(p.xz)+.12,p.z));n=tl(roty(n,u_rot));
    vec3 L=normalize(vec3(-.55,.65,.55));
    float dif=max(dot(n,L),0.);float rim=pow(1.-max(n.z,0.),3.)*smoothstep(-.2,.6,n.y+.3);
    float ao=mix(.28,1.,smoothstep(.2,1.,rho));
    vec3 c=col*(vec3(.09,.13,.19)+vec3(1.,.88,.66)*pow(dif,1.5)*1.7)*ao;
    c+=vec3(.18,.32,.5)*rim*.3*ao*(kind<1.5?1.:.4);
    if(kind>.5&&kind<1.5)c=col*(vec3(.3,.36,.45)+vec3(1.,.95,.88)*dif*1.2)*mix(.5,1.,ao)+vec3(.2,.3,.45)*rim*.5;
    v_c=vec4(c,1.);
    gl_PointSize=max(psz(sz,v)*grow,0.);
    if(grow<.01)gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  if(kind>6.5){gl_Position=proj(tl(C0));gl_PointSize=min(u_res.y*.24*sqrt(u_k),512.);
    v_c=vec4(col,u_ig*(.88+.12*sin(u_t*qf(2.1))));return;}
  float tw=1.;
  if(kind>2.5&&kind<3.5){float ph=sin(u_t*qf(.25+fract(sd*7.3)*.45)+sd*40.);
    tw=u_tw<.5?.85:fract(sd*3.7)<.65?pow(smoothstep(-.6,1.,ph),1.6):.72+.28*ph;
    al=1.7*tw*grow;sz*=1.1;if(u_pass>1.5){al=.085*tw*grow;sz*=6.;}}
  else if(kind<4.5){tw=pow(max(0.,sin(u_t*qf(.9+sd*1.8)+sd*80.)),16.);al=1.6*tw*grow;sz*=1.+tw*.6;}
  float front=smoothstep(-1.4,1.,v.z);
  v_c=vec4(col,al*mix(.5,1.,front));
  gl_PointSize=min(psz(sz,v),80.);
}`;
const FS = `precision mediump float;varying vec4 v_c;varying float v_k;uniform highp float u_t;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
  if(v_k<2.5||v_k>8.5&&v_k<9.5||v_k>12.5){if(d>1.)discard;gl_FragColor=vec4(v_c.rgb*(1.-.35*d),1.);return;}
  float a;
  if(v_k>6.5&&v_k<7.5){float l=sqrt(d);a=exp(-d*14.)*.16+exp(-l*5.)*.07;}
  else if(v_k>11.5){float l=sqrt(d);a=exp(-d*40.)*.8+exp(-l*8.)*.2;}
  else if(v_k>7.5&&v_k<8.5){float l=sqrt(d);if(l>1.)discard;
    float edge=smoothstep(1.,.86,l);float rimv=smoothstep(.55,.93,l)*smoothstep(1.,.9,l);
    float tex=.04*sin(l*38.+q.x*6.)+.03*sin(q.x*17.+q.y*13.);
    a=edge*(.62+.22*rimv+tex)+.08*exp(-d*3.);
    vec3 tint=mix(vec3(1.04,1.,.94),vec3(.9,.98,1.12),smoothstep(.7,1.,l));
    vec3 o=v_c.rgb*tint*v_c.a*a;gl_FragColor=vec4(o,max(o.r,max(o.g,o.b)));return;}
  else{if(d>1.)discard;a=v_k>2.5&&v_k<3.5?exp(-d*9.)*1.2+exp(-d*2.2)*.35:exp(-d*4.);}
  vec3 o=v_c.rgb*v_c.a*a;gl_FragColor=vec4(o,max(o.r,max(o.g,o.b)));}`;
const QVS = `attribute vec2 a_v;varying vec2 v_uv;void main(){v_uv=a_v*.5+.5;gl_Position=vec4(a_v,0.,1.);}`;
const DOWN = `precision mediump float;varying vec2 v_uv;uniform sampler2D u_tex;uniform vec2 u_px;
void main(){vec3 c=texture2D(u_tex,v_uv+u_px*vec2(-1.,-1.)).rgb+texture2D(u_tex,v_uv+u_px*vec2(1.,-1.)).rgb+texture2D(u_tex,v_uv+u_px*vec2(-1.,1.)).rgb+texture2D(u_tex,v_uv+u_px*vec2(1.,1.)).rgb;
c*=.25;gl_FragColor=vec4(max(c-.16,0.)*1.5,1.);}`;
const BLUR = `precision mediump float;varying vec2 v_uv;uniform sampler2D u_tex;uniform vec2 u_dir;
void main(){vec3 c=texture2D(u_tex,v_uv).rgb*.2270;
c+=(texture2D(u_tex,v_uv+u_dir*1.3846).rgb+texture2D(u_tex,v_uv-u_dir*1.3846).rgb)*.3162;
c+=(texture2D(u_tex,v_uv+u_dir*3.2308).rgb+texture2D(u_tex,v_uv-u_dir*3.2308).rgb)*.0703;
gl_FragColor=vec4(c,1.);}`;
const COMP = `precision mediump float;varying vec2 v_uv;uniform sampler2D u_scene,u_b1;uniform vec2 u_res;uniform float u_t,u_asp,u_mode;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec4 S=texture2D(u_scene,v_uv);vec3 s=S.rgb;vec3 b=texture2D(u_b1,v_uv).rgb;
  if(u_mode>1.5){vec3 c=1.-exp(-(s+b*1.15)*1.25);float a=step(.98,S.a);gl_FragColor=vec4(c*a,a);return;}
  if(u_mode>.5){vec3 c=1.-exp(-(s+b*1.15)*1.25);float a=clamp(max(S.a,max(c.r,max(c.g,c.b))*1.15),0.,1.);gl_FragColor=vec4(min(c,vec3(a)),a);return;}
  vec2 g=(v_uv-vec2(.5,.42))*vec2(u_asp,1.);
  vec3 bg=mix(vec3(.004,.006,.01),vec3(.03,.045,.06),exp(-dot(g,g)*2.2));
  vec3 c=bg+s+b*1.15;c=1.-exp(-c*1.25);
  vec2 v=(v_uv-.5)*vec2(u_asp,1.);c*=1.-.45*smoothstep(.45,1.1,length(v));
  c+=(h(v_uv*u_res+fract(u_t*7.)*91.)-.5)*.022;
  gl_FragColor=vec4(c,1.);}`;

export class TreeEngine {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl');
    this.small = Math.min(innerWidth, innerHeight) < 700;
    this.Q = this.small ? 0.55 : 1;
    this.F = 2.45; this.D = 6.2; this.TILT = 0.1; this.TL = 0.4; this.TD = 2.6;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    this.pT = prog(VS, FS); this.pD = prog(QVS, DOWN); this.pB = prog(QVS, BLUR); this.pC = prog(QVS, COMP);
    this.uc = new Map();
    this.bQ = this.buffer(new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
    this.bTree = null; this.nTree = 0; this.bDeco = null; this.nDeco = 0;
    this.rot = 0.4; this.vel = 0.09; this.auto = true; this.drag = null;
    this.mode = 0; this.sky = 1;
    this.t0 = performance.now(); this.e0 = this.t0; this.es0 = this.t0;
    this.cfg = null; this.decos = [];
    this.T = {}; this.resize();
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  u(p, n) { const k = n + (p === this.pT ? 'T' : p === this.pC ? 'C' : p === this.pB ? 'B' : 'D'); if (!this.uc.has(k)) this.uc.set(k, this.gl.getUniformLocation(p, n)); return this.uc.get(k); }
  buffer(d, b) { const gl = this.gl; b = b || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  target(w, h, depth) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let rb = null;
    if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
    return { t, f, w, h, rb };
  }
  resize(w, h) {   // w,h：画布的像素尺寸；不给就按页面上的大小
    const gl = this.gl;
    if (w == null) { const r = this.cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); w = Math.max(2, Math.round(r.width * dpr)); h = Math.max(2, Math.round(r.height * dpr)); }
    this.W = this.cv.width = w; this.H = this.cv.height = h;
    for (const k in this.T) { gl.deleteTexture(this.T[k].t); gl.deleteFramebuffer(this.T[k].f); if (this.T[k].rb) gl.deleteRenderbuffer(this.T[k].rb); }
    this.T = { s: this.target(w, h, true), a: this.target(Math.max(1, w >> 2), Math.max(1, h >> 2)), b: this.target(Math.max(1, w >> 2), Math.max(1, h >> 2)) };
    this.fit();
  }
  fit() {
    if (!this.geo) { this.K = 1; this.yo = 0.12; return; }
    const g = this.geo, asp = this.W / this.H;
    const top = g.YB + g.H + 0.34 + (this.cfg.top === 'none' ? -0.2 : 0), bot = g.YB - 0.18, yc = (top + bot) / 2, hh = (top - bot) / 2;
    const halfW = g.w * 1.08 + 0.12;
    this.yo = -yc;
    const Dn = this.D - halfW * 0.75;   // 前面的枝离镜头更近，看起来更大，按近处算
    this.K = Math.min(1.2, 0.92 * Dn / (hh * this.F), 0.92 * Dn * asp / (halfW * this.F));
  }

  // ---------- 树的形状 ----------
  geometry(cfg) {
    const s = cfg.shape, H = s.h, YB = -H / 2 - 0.05;
    let sd = (cfg.seed || 5) * 7919 + 13; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const wildK = s.wild * 2, nT = 9;
    const leanX = (R() - 0.5) * 0.14 * s.wild, leanZ = (R() - 0.5) * 0.14 * s.wild;
    const ph = R();
    const tierCut = u => { if (s.tiers <= 0) return 1; const f = (u * nT + ph) % 1; return 1 - s.tiers * 0.42 * f; };
    const env = u => s.w * Math.pow(Math.max(0, 1 - u), s.curve) * tierCut(u);
    const wob = th => (0.09 * Math.sin(th * 3 + 1.3) + 0.06 * Math.sin(th * 5 + 4.1)) * wildK;
    const envAt = (u, th) => env(u) * (0.9 + wob(th) * (1 - u));
    return { H, YB, R, env, envAt, wob, leanX, leanZ, wildK, nT, ph, w: s.w };
  }

  setConfig(cfg, { regrow = false } = {}) {
    const oldTop = this.cfg && this.cfg.top;
    this.cfg = JSON.parse(JSON.stringify(cfg));
    this.geo = this.geometry(this.cfg);
    this.buildTree();
    this.buildDecos();
    this.fit();
    const now = performance.now();
    if (regrow) { this.e0 = this.es0 = now; }
    else if (oldTop !== undefined && oldTop !== this.cfg.top) { this.e0 = Math.min(this.e0, now - 20000); this.es0 = now - (this.TL + this.TD - 0.05) * 1000; }
  }
  replay() { this.e0 = this.es0 = performance.now(); }

  buildTree() {
    const cfg = this.cfg, g = this.geo, { H, YB, R, env, wob, leanX, leanZ } = g, s = cfg.shape, Q = this.Q;
    const pal = PALETTES[cfg.palette] || PALETTES.pine, [C1, C2, TIP, FROST] = pal.c;
    const P = [], add = (p, kind, c, rho, along, delay, dur, size) => P.push(p[0], p[1], p[2], kind, c[0], c[1], c[2], rho, along, delay, dur, size, R(), 0);
    const TL = this.TL, TD = this.TD;
    const reach = u => TL + TD * (1 - Math.pow(1 - clamp((u * H + 0.3) / (H + 0.35), 0, 1), 1 / 2.2));
    const spots = [], snowP = (cfg.snow || 0) * 2;
    function put(x, y, z, u, along, delay, dur, base, up, t) {
      const lean = (y - YB) / H, pos = [x + leanX * lean, y, z + leanZ * lean];
      const rho = Math.min(1, Math.hypot(x, z) / Math.max(env(u) * 1.1, 0.06));
      let c = mix(base, TIP, t * t * 0.6 * R());
      if (R() < 0.035) c = mix(c, FROST, 0.6);
      if (snowP > 0 && t > 0.45 && up && rho > 0.6 && along < 1 && R() < (0.02 + u * 0.025) * snowP) {
        const w = 0.025 + R() * 0.03;
        for (let m = 0, mm = 6 + Math.floor(R() * 8); m < mm; m++) { const a = R() * TAU, r = Math.sqrt(R()) * w;
          add([pos[0] + Math.cos(a) * r, pos[1] + 0.008 + (1 - r / w) * 0.012 * R(), pos[2] + Math.sin(a) * r], 1, [0.86, 0.9, 0.95], rho, along, delay, dur, 0.9 + R() * 0.6); }
      } else add(pos, 0, c, rho, along, delay, dur, 0.75 + R() * 0.75);
      if (R() < 0.02) spots.push([pos, rho, u, delay + dur]);
    }
    const dScale = s.droop * 2, nScale = 0.7 + 0.3 * s.full;
    function branch(u, th, L, delay, dur) {
      const y0 = YB + u * H, dx = Math.cos(th), dz = Math.sin(th);
      const rise = (0.12 - u * 0.06) * (1.5 - s.droop), droop = (0.18 + 0.12 * R()) * dScale, curl = (0.1 + 0.1 * R()) * (0.5 + s.droop);
      const base = R() < 0.5 ? C1 : R() < 0.75 ? C2 : mix(C1, TIP, 0.5);
      const at = t => { const r = L * t; return [dx * r, y0 + L * (rise * t - droop * t * t + curl * Math.pow(t, 5)), dz * r]; };
      const nMain = Math.round((L * 70 + 2) * Q * nScale);
      for (let j = 0; j < nMain; j++) { const t = Math.pow(R(), 0.8), q = at(t), sp = 0.018 + 0.045 * t, oy = (R() - 0.5) * sp;
        put(q[0] + (R() - 0.5) * sp, q[1] + oy, q[2] + (R() - 0.5) * sp, u, t, delay, dur, base, oy > 0, t); }
      const nt = Math.round(L * 6) + 2;
      for (let i = 0; i < nt; i++) {
        const t0 = 0.12 + 0.86 * (i + R() * 0.6) / nt, b = at(t0), side = i % 2 ? 1 : -1;
        const ang = th + side * (0.55 + 0.4 * R()), l = (0.16 + 0.24 * R()) * L * (1 - 0.5 * t0) + 0.04;
        const tx = Math.cos(ang), tz = Math.sin(ang), n = Math.round((l * 120 + 2) * Q * nScale);
        for (let j = 0; j < n; j++) {
          const ss = Math.pow(R(), 0.75), sp = 0.016 + 0.05 * ss, oy = (R() - 0.5) * sp * 0.8;
          put(b[0] + tx * l * ss + (R() - 0.5) * sp, b[1] - 0.06 * ss * ss * l * (2 + droop * 3) + oy, b[2] + tz * l * ss + (R() - 0.5) * sp,
            u, Math.min(1, t0 + ss * 0.12), delay, dur, base, oy > 0, Math.min(1, t0 * 0.7 + ss * 0.4));
        }
      }
    }
    const NBR = Math.round((this.small ? 520 : 820) * s.full);
    for (let i = 0; i < NBR; i++) {
      let u = 0.02 + 0.93 * Math.pow((i + R()) / NBR, 0.92);
      if (s.tiers > 0) { const k = u * g.nT + g.ph, f = k % 1; u = u - (f / g.nT) * s.tiers * 0.75; u = Math.max(0.02, u); }
      const th = i * 2.39996 + R() * 0.5;
      const L = env(u) * (0.82 + 0.26 * R() * g.wildK + wob(th) * (1 - u)) * (R() < 0.07 * g.wildK ? 1.22 : 1);
      branch(u, th, L, reach(u) - 0.05 + R() * 0.35 + (R() < 0.1 ? R() * 0.5 : 0), 0.6 + Math.pow(R(), 1.5) * 1.6);
    }
    for (let i = 0, n = Math.round(9000 * Q * s.full * (1 - 0.75 * s.tiers)); i < n; i++) {
      const u = 0.02 + 0.98 * (1 - Math.sqrt(R())), th = R() * TAU, k = Math.pow(R(), 0.45);
      const r = env(u) * (0.88 + wob(th) * (1 - u) + (R() - 0.5) * 0.12) * k, y = YB + u * H - 0.05 * k + (R() - 0.5) * 0.05;
      put(Math.cos(th) * r, y, Math.sin(th) * r, u, 1, reach(u) + 0.3 + R() * 0.6, 0.8, R() < 0.6 ? C1 : C2, R() < 0.5, k);
    }
    for (let j = 0, n = Math.round(260 * Q); j < n; j++) {
      const t = R(), y = YB + H * (0.91 + 0.08 * t), sp = 0.03 + 0.07 * Math.pow(1 - t, 1.3);
      put((R() - 0.5) * sp, y, (R() - 0.5) * sp, 0.97, 1, reach(0.97 + 0.03 * t), 0.5, C1, R() < 0.5, 0.6);
    }
    for (let i = 0, n = Math.round(1800 * Q); i < n; i++) {
      const u = Math.pow(R(), 1.3) * 0.92, y = YB - 0.2 + u * (H + 0.2), a = R() * TAU, r = (0.075 - 0.065 * u) * (0.7 + 0.3 * R());
      add([Math.cos(a) * r + leanX * u, y, Math.sin(a) * r + leanZ * u], 2, [0.2, 0.12, 0.07], 0.2, 1, reach(u) + 0.2, 0.4, 1.6);
    }
    const outer = spots.filter(q => q[1] > 0.72 && q[2] < 0.88);
    for (let i = 0, n = Math.round((cfg.berries || 0) * Q); i < n && outer.length; i++) {
      const [pp, rho, , ready] = outer[Math.floor(R() * outer.length)];
      const deep = R() < 0.7 ? [0.72, 0.05, 0.06] : [0.85, 0.12, 0.07];
      for (let b = 0, nb = 3 + Math.floor(R() * 3); b < nb; b++) {
        const c0 = [pp[0] + (R() - 0.5) * 0.05, pp[1] - 0.01 - R() * 0.025, pp[2] + (R() - 0.5) * 0.05], br = 0.014 + R() * 0.008;
        for (let j = 0, m = this.small ? 16 : 26; j < m; j++) {
          const z = R() * 2 - 1, a = R() * TAU, w = Math.sqrt(1 - z * z), o = [w * Math.cos(a), z, w * Math.sin(a)];
          const lit = 0.55 + 0.75 * Math.max(0, -0.55 * o[0] + 0.65 * o[1] + 0.55 * o[2]);
          add([c0[0] + o[0] * br, c0[1] + o[1] * br, c0[2] + o[2] * br], 0, deep.map(v => v * lit), Math.min(1, rho + 0.15), 1, ready + 0.3 + R() * 0.6, 0.5, this.small ? 1.1 : 0.9);
        }
      }
    }
    const LS = (LIGHT_SETS[cfg.lights] || LIGHT_SETS.warm).c;
    if (LS.length) for (let i = 0, n = Math.round((cfg.nLights || 0) * Q); i < n && spots.length; i++) {
      const [pp, rho, u] = spots[Math.floor(R() * spots.length)], k = 0.86 + R() * 0.1;
      add([pp[0] * k, pp[1] - 0.02, pp[2] * k], 3, LS[Math.floor(R() * LS.length)], rho, 1, reach(u) + 1.6 + R() * 0.8, 1, 5 + R() * 5);
    }
    if (cfg.sparkle) for (let i = 0, n = Math.round(1100 * Q); i < n && spots.length; i++) {
      const [pp, rho] = spots[Math.floor(R() * spots.length)];
      add([pp[0] + (R() - 0.5) * 0.05, pp[1] + (R() - 0.5) * 0.05, pp[2] + (R() - 0.5) * 0.05], 4, R() < 0.7 ? [1, 0.82, 0.5] : [0.85, 0.95, 1], rho, 1, TL + TD + 0.8 + R(), 1, 1.6 + R() * 1.6);
    }
    for (let i = 0, n = Math.round(900 * Q); i < n; i++)
      add([(R() - 0.5) * 9, R() * 7 - 3.5, (R() - 0.5) * 7], 5, [0.9, 0.94, 1], 0.06 + R() * 0.16, 0, 0, 0, 1.4 + R() * 2.6);
    for (let i = 0, n = Math.round(500 * Q); i < n; i++)
      add([R() * 2 - 1, R() * 0.95 + 0.05, 0], 6, [0.8, 0.88, 1], 0, 0, 0, 0, 0.7 + Math.pow(R(), 3) * 2);
    if (cfg.top !== 'none') add([0, 0, 0], 7, [1, 0.86, 0.6], 0, 0, 0, 0, 1);
    for (let i = 0, n = Math.round(1400 * Q); i < n; i++) P.push(0, 0, 0, 10, 1, 0.84, 0.58, 0, 0, 0, 0, this.small ? 1.5 : 1.15, R(), R());
    P.push(0, 0, 0, 12, 1, 0.88, 0.65, 0, 0, 0, 0, 1, 0, 0);
    const tp = topperPoints(cfg.top, R, Math.round(5200 * Q));
    for (const q of tp) P.push(q[0], q[1], q[2], 9, q[3], q[4], q[5], 1, q[6], q[7], q[8], this.small ? 1.3 : 1.05, R(), R());
    for (let i = 0, n = this.small ? 16 : 24; i < n; i++) {
      const side = i % 2 ? 1 : -1, x = side * (1.2 + Math.pow(R(), 0.8) * 2.6), y = YB - 0.3 + R() * (H + 0.9), z = -1.2 - Math.pow(R(), 0.7) * 3.2;
      const k = R(), col = k < 0.55 ? [1, 0.72, 0.42] : k < 0.82 ? [1, 0.88, 0.7] : k < 0.92 ? [1, 0.42, 0.32] : [0.7, 0.86, 1];
      add([x, y, z], 8, col, 0.35 + 0.65 * Math.pow(R(), 1.5), 0, 0, 0, 0.45 + R() * 0.75);
    }
    this.bTree = this.buffer(new Float32Array(P), this.bTree); this.nTree = P.length / 14;
    this.c0 = [leanX, YB + H - 0.01, leanZ]; this.p0 = [0, YB - 0.3, 0];
  }

  // 挂件：每个都记着它挂在树的哪个高度 u、哪个方向 th
  decoFrame(d, k = 1.85) {
    const g = this.geo, y = g.YB + d.u * g.H, r = g.envAt(d.u, d.th) * 1.06 * (d.r || 1) + 0.02 * k * (d.s || 1), lean = d.u;
    const out = [Math.cos(d.th), 0, Math.sin(d.th)], tan = [-Math.sin(d.th), 0, Math.cos(d.th)];
    return { c: [out[0] * r + g.leanX * lean, y, out[2] * r + g.leanZ * lean], out, tan };
  }
  setDecos(list) { this.decos = list.map(d => ({ ...d })); this.buildDecos(); }
  buildDecos() {
    if (!this.geo) return;
    const P = [];
    this.decos.forEach((d, idx) => {
      const T = DECOS[d.t]; if (!T) return;
      let sd = (d.seed || idx + 1) * 104729 + 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const col = T.light ? (LIGHT_COLORS[d.c] || LIGHT_COLORS.warm) : (DECO_COLORS[d.c] || DECO_COLORS[T.defaultColor || 'red']);
      const pts = T.make(R, col, (d.s || 1) * 1.85, this.Q * 1.6), f = this.decoFrame(d, 1.85), { c, out, tan } = f;
      const tf = v => [tan[0] * v[0] + out[0] * v[2], v[1], tan[2] * v[0] + out[2] * v[2]];
      for (const q of pts) {
        const lp = tf(q), ln = tf([q[3], q[4], q[5]]);
        if (q[10] === 3) P.push(c[0] + lp[0], c[1] + lp[1], c[2] + lp[2], 3, q[6], q[7], q[8], 1, 1, -5, 0.1, q[11], R(), 0);
        else P.push(c[0] + lp[0], c[1] + lp[1], c[2] + lp[2], 13, q[6], q[7], q[8], q[9], ln[0], ln[1], ln[2], (this.small ? 1.25 : 1) * q[11], R(), d.born || 0);
      }
    });
    this.bDeco = this.buffer(new Float32Array(P.length ? P : [0, 0, 0, 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), this.bDeco); this.nDeco = Math.max(1, P.length / 14);
  }

  // ---------- 点选：屏幕上的一点 → 树表面上的 (u, th) ----------
  toNdc(px, py) { const r = this.cv.getBoundingClientRect(); return [((px - r.left) / r.width) * 2 - 1, 1 - ((py - r.top) / r.height) * 2]; }
  project(p) {   // 树坐标 → 屏幕 css 像素
    const c = Math.cos(this.rot), s = Math.sin(this.rot), x = p[0] * c - p[2] * s, z0 = p[0] * s + p[2] * c;
    const ct = Math.cos(this.TILT), st = Math.sin(this.TILT), y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct;
    const dep = this.D - z, asp = this.W / this.H, r = this.cv.getBoundingClientRect();
    const nx = x * this.F * this.K / dep / asp, ny = (y + this.yo) * this.F * this.K / dep;
    return [r.left + (nx + 1) / 2 * r.width, r.top + (1 - ny) / 2 * r.height, z];
  }
  pick(px, py) {
    if (!this.geo) return null;
    const [nx, ny] = this.toNdc(px, py), g = this.geo, asp = this.W / this.H, fk = this.F * this.K;
    const ct = Math.cos(this.TILT), st = Math.sin(this.TILT), c = Math.cos(-this.rot), s = Math.sin(-this.rot);
    for (let z = 2.2; z > -2.2; z -= 0.01) {
      const dep = this.D - z, x = nx * asp * dep / fk, y = ny * dep / fk - this.yo;
      const ty = y * ct + z * st, tz0 = -y * st + z * ct;       // 去掉俯仰
      const tx = x * c - tz0 * s, tz = x * s + tz0 * c;          // 去掉转动
      const u = (ty - g.YB) / g.H; if (u < 0.03 || u > 0.95) continue;
      const lx = tx - g.leanX * u, lz = tz - g.leanZ * u, th = Math.atan2(lz, lx);
      if (Math.hypot(lx, lz) <= g.envAt(u, th)) return { u, th };
    }
    return null;
  }
  hitDeco(px, py, radius = 22) {
    let best = -1, bd = radius;
    this.decos.forEach((d, i) => { const f = this.decoFrame(d), q = this.project(f.c);
      const facing = Math.cos(d.th + this.rot) * 0 + 1; if (q[2] < -0.3) return;
      const dd = Math.hypot(q[0] - px, q[1] - py); if (dd < bd && facing) { bd = dd; best = i; } });
    return best;
  }

  // ---------- 画一帧 ----------
  draw(o) {
    const gl = this.gl, pT = this.pT, W = this.W, H = this.H;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.T.s.f); gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pT);
    const set = (n, v) => gl.uniform1f(this.u(pT, n), v), set3 = (n, v) => gl.uniform3f(this.u(pT, n), v[0], v[1], v[2]);
    const metal = METALS[this.cfg.metal] || METALS.gold;
    set('u_t', o.t); set('u_now', o.now); set('u_e', o.e); set('u_es', o.es); set('u_rot', this.rot); set('u_tilt', this.TILT); set('u_k', this.K);
    set('u_asp', W / H); set('u_f', this.F); set('u_D', this.D); set('u_ig', clamp((o.es - (this.TL + this.TD) - 1.2) * 1.2, 0, 1) * (this.cfg.top === 'none' ? 0 : 1));
    set('u_sky', o.sky); set('u_tl', this.TL); set('u_td', this.TD); set('u_loop', o.loop || 0); set('u_tw', this.cfg.twinkle ? 1 : 0); set('u_yo', this.yo);
    set('u_topnat', this.cfg.metal === 'natural' ? 1 : 0);
    set3('u_c0', this.c0); set3('u_p0', this.p0); set3('u_topc', metal.c);
    gl.uniform2f(this.u(pT, 'u_res'), W, H);
    const lists = [[this.bTree, this.nTree], [this.bDeco, this.nDeco]];
    const passes = [[0, () => { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); }],
      [1, () => { gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }],
      [2, () => { gl.disable(gl.DEPTH_TEST); }]];
    for (const [pass, setup] of passes) { setup(); set('u_pass', pass);
      for (const [b, n] of lists) { if (!b) continue; this.attrs(pT, b, [['a_a', 4, 0], ['a_b', 4, 4], ['a_c', 4, 8], ['a_d', 2, 12]], 14); gl.drawArrays(gl.POINTS, 0, n); } }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this.off(pT, ['a_a', 'a_b', 'a_c', 'a_d']);
    this.quad(this.pD, [['u_tex', this.T.s]], this.T.a, () => gl.uniform2f(this.u(this.pD, 'u_px'), 1 / W, 1 / H));
    for (let i = 0; i < 2; i++) {
      this.quad(this.pB, [['u_tex', this.T.a]], this.T.b, () => gl.uniform2f(this.u(this.pB, 'u_dir'), (1 + i * 1.6) / this.T.a.w, 0));
      this.quad(this.pB, [['u_tex', this.T.b]], this.T.a, () => gl.uniform2f(this.u(this.pB, 'u_dir'), 0, (1 + i * 1.6) / this.T.a.h));
    }
    this.quad(this.pC, [['u_scene', this.T.s], ['u_b1', this.T.a]], null, () => {
      gl.uniform2f(this.u(this.pC, 'u_res'), W, H); gl.uniform1f(this.u(this.pC, 'u_t'), o.t); gl.uniform1f(this.u(this.pC, 'u_asp'), W / H); gl.uniform1f(this.u(this.pC, 'u_mode'), o.mode);
    });
  }
  attrs(p, b, list, stride) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [n, s, o] of list) { const l = gl.getAttribLocation(p, n); if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, stride * 4, o * 4); } }
  off(p, names) { const gl = this.gl; for (const n of names) { const l = gl.getAttribLocation(p, n); if (l >= 0) gl.disableVertexAttribArray(l); } }
  quad(p, src, dst, extra) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.W, dst ? dst.h : this.H);
    gl.useProgram(p); this.attrs(p, this.bQ, [['a_v', 2, 0]], 2);
    src.forEach(([name, tex], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.uniform1i(this.u(p, name), i); });
    extra && extra(); gl.drawArrays(gl.TRIANGLES, 0, 6); this.off(p, ['a_v']);
  }
  loop(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    if (!this.drag && this.auto) { this.vel += (0.09 - this.vel) * dt * 0.7; this.rot += this.vel * dt; }
    else if (!this.drag) { this.vel *= Math.exp(-dt * 4); this.rot += this.vel * dt; }
    if (this.cfg && !this.paused) {
      const fix = this.fixE;
      this.draw({ t: 50 + (now - this.t0) / 1000, now: now / 1000, e: fix != null ? fix : (now - this.e0) / 1000, es: fix != null ? fix : (now - this.es0) / 1000, sky: this.mode ? 0 : 1, mode: this.mode });
    }
    requestAnimationFrame(this.loop);
  }

  // ---------- 导出 ----------
  renderOffscreen(w, h, frames, mode = 1) {   // frames: [{t}]，返回每帧去预乘的 RGBA（上下已翻正）
    const gl = this.gl; this.paused = true;
    this.resize(w, h);
    const out = [];
    for (const f of frames) {
      this.draw({ t: f.t, now: 1e7, e: 1e4, es: 1e4, sky: 0, mode, loop: f.loop || 0 });
      const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const img = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) { const src = (h - 1 - y) * w * 4, dst = y * w * 4;
        for (let x = 0; x < w * 4; x += 4) { const a = px[src + x + 3]; img[dst + x + 3] = a;
          if (a) { const k = 255 / a; img[dst + x] = Math.min(255, px[src + x] * k); img[dst + x + 1] = Math.min(255, px[src + x + 1] * k); img[dst + x + 2] = Math.min(255, px[src + x + 2] * k); } } }
      out.push(img);
    }
    this.resize(); this.paused = false;
    return out;
  }
  exportSize(longSide) { const asp = 0.82; return [Math.round(longSide * asp / 2) * 2, longSide]; }
  static crop(frames, w, h, pad = 0.04) {
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (const f of frames) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f[(y * w + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return { frames, w, h };
    const p = Math.round(Math.max(x1 - x0, y1 - y0) * pad); x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w - 1, x1 + p); y1 = Math.min(h - 1, y1 + p);
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    return { w: cw, h: ch, frames: frames.map(f => { const o = new Uint8ClampedArray(cw * ch * 4); for (let y = 0; y < ch; y++) o.set(f.subarray(((y + y0) * w + x0) * 4, ((y + y0) * w + x0 + cw) * 4), y * cw * 4); return o; }) };
  }
}
