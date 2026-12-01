// 粒子圣诞树的渲染引擎：按配置长出一棵树，挂上树顶和挂件，能点选、能导出透明图。
import { topperPoints, TOPPERS, DECOS, DECO_COLORS, LIGHT_COLORS, METALS } from './shapes.js';

const TAU = Math.PI * 2;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// 调色板：每组四个颜色——主色、副色、枝梢的亮色、偶尔的霜色
const lin = v => Math.pow(v / 255, 2.2);
function tone(mid, hi) {   // 用一个“中间色”（0-255）生成一组
  const m = mid.map(lin), h = (hi || mid.map(v => Math.min(255, v * 1.18 + (255 - v) * 0.3))).map(lin);
  const k = 1.25 / Math.max(0.35, Math.max(...m) * 2.2 + 0.2);
  return [m.map(v => v * k), [m[0] * 0.85 * k, m[1] * 0.95 * k, Math.min(1, m[2] * 1.15 * k + 0.01)], mix(m, h, 0.3).map(v => v * k * 1.1), h.map(v => v * 0.62)];
}
export const PALETTES = {
  pine: { name: '松绿', group: 'solid', c: [[0.04, 0.2, 0.11], [0.03, 0.16, 0.17], [0.26, 0.38, 0.1], [0.4, 0.55, 0.55]] },
  deep: { name: '墨绿', group: 'solid', c: [[0.018, 0.1, 0.055], [0.015, 0.085, 0.08], [0.1, 0.2, 0.07], [0.28, 0.42, 0.42]] },
  blue: { name: '蓝杉', group: 'solid', c: [[0.07, 0.16, 0.19], [0.08, 0.17, 0.23], [0.2, 0.32, 0.34], [0.5, 0.62, 0.68]] },
  frost: { name: '银霜', group: 'solid', c: [[0.36, 0.42, 0.46], [0.3, 0.36, 0.42], [0.55, 0.6, 0.62], [0.78, 0.82, 0.86]] },
  gold: { name: '金色', group: 'solid', c: [[0.3, 0.19, 0.05], [0.24, 0.15, 0.04], [0.48, 0.34, 0.1], [0.65, 0.55, 0.35]] },
  pink: { name: '樱粉', group: 'solid', c: [[0.4, 0.13, 0.2], [0.32, 0.1, 0.18], [0.58, 0.28, 0.34], [0.75, 0.6, 0.66]] },
  fir: { name: '杉青', group: 'solid', c: tone([18, 88, 84], [110, 210, 196]) },
  ice: { name: '冰蓝', group: 'solid', c: tone([40, 112, 172], [205, 236, 255]) },
  champ: { name: '香槟金', group: 'solid', c: tone([150, 112, 56], [250, 226, 172]) },
  wine: { name: '酒红', group: 'solid', c: tone([112, 20, 38], [236, 158, 160]) },
  mint: { name: '薄荷', group: 'solid', c: tone([70, 170, 140]) },
  lavender: { name: '雾紫', group: 'solid', c: tone([130, 104, 186]) },
  coral: { name: '珊瑚', group: 'solid', c: tone([214, 110, 84]) },
  navy: { name: '午夜蓝', group: 'solid', c: tone([36, 62, 150]) },
  graphite: { name: '银灰', group: 'solid', c: tone([150, 158, 172]) },
  // 撞色：两种颜色的枝条混在一起
  xmas: { name: '红绿', group: 'mix', mix: [tone([178, 30, 44]), tone([26, 112, 64])] },
  redcyan: { name: '红青', group: 'mix', mix: [tone([176, 34, 52]), tone([60, 176, 186])] },
  goldsilver: { name: '金银', group: 'mix', mix: [tone([190, 150, 80]), tone([176, 184, 196])] },
  bluewhite: { name: '蓝白', group: 'mix', mix: [tone([44, 86, 176]), tone([214, 224, 236])] },
  pinkgold: { name: '粉金', group: 'mix', mix: [tone([214, 108, 146]), tone([196, 160, 96])] },
  purplegold: { name: '紫金', group: 'mix', mix: [tone([124, 74, 196]), tone([196, 160, 96])] },
  blackgold: { name: '黑金', group: 'mix', mix: [tone([58, 58, 66]), tone([204, 166, 94])], r: 0.6 },
  greengold: { name: '绿金', group: 'mix', mix: [tone([26, 112, 64]), tone([204, 166, 94])] },
  redgold: { name: '红金', group: 'mix', mix: [tone([168, 26, 42]), tone([204, 166, 94])] },
  tealviolet: { name: '青紫', group: 'mix', mix: [tone([40, 150, 152]), tone([132, 92, 204])] },
  // 渐变：从树脚到树尖慢慢过渡
  cedar: { name: '雪松银', group: 'grad', grad: [tone([18, 80, 48], [110, 190, 140]), tone([60, 110, 92], [190, 222, 206]), tone([140, 162, 156], [244, 250, 247])] },
  dusk: { name: '暮金', group: 'grad', grad: [tone([20, 84, 52], [120, 196, 140]), tone([96, 100, 52], [214, 214, 160]), tone([172, 136, 70], [255, 236, 192])] },
  midnight: { name: '午夜金', group: 'grad', grad: [tone([26, 40, 100], [126, 146, 214]), tone([74, 70, 100], [196, 190, 210]), tone([176, 146, 82], [255, 238, 198])] },
  rosegold: { name: '玫瑰金', group: 'grad', grad: [tone([128, 60, 72], [236, 172, 176]), tone([170, 116, 104], [248, 210, 196]), tone([186, 158, 120], [255, 240, 216])] },
  redcyang: { name: '赤青', group: 'grad', grad: [tone([150, 26, 44]), tone([70, 186, 196])] },
  tealgold: { name: '青金', group: 'grad', grad: [tone([24, 104, 110]), tone([206, 170, 104])] },
  frostfor: { name: '冰林', group: 'grad', grad: [tone([22, 98, 58]), tone([222, 236, 240])] },
  winegold: { name: '酒金', group: 'grad', grad: [tone([118, 20, 40]), tone([214, 176, 108])] },
  deepsea: { name: '深海', group: 'grad', grad: [tone([24, 42, 118]), tone([86, 200, 200])] },
  lavsilver: { name: '紫银', group: 'grad', grad: [tone([108, 82, 170]), tone([216, 216, 228])] },
  sakuraw: { name: '樱雪', group: 'grad', grad: [tone([194, 86, 128]), tone([244, 232, 236])] },
  amber: { name: '琥珀', group: 'grad', grad: [tone([148, 66, 18]), tone([242, 202, 122])] },
  custom: { name: '自己调', group: 'custom' },
};
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
// 返回一个函数：给高度 u 和方向 th，告诉这里的针叶用哪组颜色
export function paletteOf(cfg) {
  let P = PALETTES[cfg.palette] || PALETTES.pine;
  if (P.group === 'custom') { const c = cfg.custom || { a: '#1f6b45', b: '#d8b46a', mode: 'grad' }, A = tone(hexRgb(c.a)), Bc = tone(hexRgb(c.b));
    P = c.mode === 'solid' ? { c: A } : c.mode === 'mix' ? { mix: [A, Bc], r: 0.56 } : { grad: [A, Bc] }; }
  if (P.c) return () => P.c;
  if (P.mix) { const r = P.r || 0.56; return (u, th) => { const f = th / TAU * 3 + u * 1.6, h = f - Math.floor(f); return P.mix[h < r ? 0 : 1]; }; }   // 螺旋形的色带
  const G = P.grad;
  return u => { const seg = clamp(u, 0, 1) * (G.length - 1), i0 = Math.min(G.length - 2, Math.floor(seg)), f = seg - i0, e = f * f * (3 - 2 * f);
    return [0, 1, 2, 3].map(k => mix(G[i0][k], G[i0 + 1][k], e)); };
}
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
export const BGS = {
  night: { name: '夜空', c0: [0.004, 0.006, 0.01], c1: [0.03, 0.045, 0.06] },
  blue: { name: '深蓝', c0: [0.003, 0.008, 0.028], c1: [0.025, 0.055, 0.13] },
  warm: { name: '暖夜', c0: [0.012, 0.006, 0.004], c1: [0.085, 0.048, 0.026] },
  forest: { name: '墨绿', c0: [0.002, 0.009, 0.007], c1: [0.018, 0.055, 0.042] },
  violet: { name: '紫夜', c0: [0.008, 0.004, 0.016], c1: [0.055, 0.032, 0.095] },
  black: { name: '纯黑', c0: [0, 0, 0], c1: [0.006, 0.006, 0.008] },
};
export const DEFAULT = {
  shape: { ...SHAPES.classic }, preset: 'classic', palette: 'pine', lights: 'warm', nLights: 200, twinkle: true,
  snow: 0.5, berries: 110, sparkle: true, top: 'star', metal: 'gold', seed: 5,
  bg: { base: 'night', snow: 0.4, wind: 0.15, stars: 0.5, bokeh: 0.6, glitter: 0, aurora: false, moon: false, meteor: false, ground: false },
};

// ---------- 着色器 ----------
const VS = `attribute vec4 a_a,a_b,a_c;attribute vec2 a_d;
uniform float u_t,u_now,u_e,u_es,u_rot,u_tilt,u_k,u_asp,u_f,u_D,u_pass,u_ig,u_sky,u_tl,u_td,u_loop,u_tw,u_yo,u_topnat,u_tmode,u_snowA,u_wind,u_starA,u_bokA,u_glit;
uniform vec2 u_res;uniform vec3 u_c0,u_p0,u_topc;
varying vec4 v_c;varying float v_k;
vec3 roty(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
vec3 tl(vec3 p){float c=cos(u_tilt),s=sin(u_tilt);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
float back(float x){float c=1.4,y=x-1.;return 1.+(c+1.)*y*y*y+c*y*y;}
float qf(float w){return u_loop>0.?max(1.,floor(w*u_loop/6.2832+.5))*6.2832/u_loop:w;}
vec4 proj(vec3 v){float dep=u_D-v.z;return vec4(v.x*u_f*u_k/dep/u_asp,(v.y+u_yo)*u_f*u_k/dep,(dep-3.)/8.,1.);}
float psz(float s,vec3 v){return s*u_res.y/700.*u_D/(u_D-v.z)*sqrt(u_k);}
float beat(){float ph=fract(u_t);return exp(-pow((ph-.08)/.045,2.))+.6*exp(-pow((ph-.3)/.055,2.));}   // 咚、咚：一秒跳一下
void main(){
  vec3 p=a_a.xyz;float kind=a_b.w,rho=a_a.w,along=a_c.x,delay=a_c.y,dur=a_c.z,sz=a_c.w,sd=a_d.x;
  vec3 col=a_b.rgb;float al=1.;v_k=kind;v_c=vec4(0.);
  bool opaque=kind<2.5||(kind>8.5&&kind<9.5)||(kind>12.5&&kind<13.5);
  bool halo=(kind>2.5&&kind<3.5)||(kind>7.5&&kind<8.5)||kind>14.5;
  bool sky=(kind>4.5&&kind<6.5)||(kind>7.5&&kind<8.5)||kind>18.5;
  gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;
  if(sky&&u_sky<.5)return;
  if(u_pass>1.5){if(!halo)return;}else if((u_pass<.5)!=opaque||(kind>7.5&&kind<8.5)||kind>14.5)return;
  float TB=u_tl+u_td;vec3 C0=roty(u_c0,u_rot);
  if(kind>18.5){if(sd>u_glit)return;                // 金色飘屑：慢慢落下、一闪一闪
    float y=mod(p.y-u_t*rho*.6+3.5,7.)-3.5;vec3 q=vec3(mod(p.x+sin(u_t*.3+sd*20.)*.3+u_wind*u_t*.25*(.5+rho*3.)+4.5,9.)-4.5,y,p.z);
    vec3 v=tl(roty(q,u_rot*.2));gl_Position=proj(v);float tw=pow(max(0.,sin(u_t*(2.+sd*3.)+sd*50.)),6.);
    gl_PointSize=min(psz(sz*(1.+tw),v),20.);v_c=vec4(col,(.12+1.4*tw)*smoothstep(3.5,2.5,abs(y))*smoothstep(1.,3.,u_e));v_k=4.;return;}
  vec3 gcol=u_topnat>.5?vec3(1.,.3,.38):max(u_topc,vec3(.08))/max(.001,max(u_topc.r,max(u_topc.g,u_topc.b)));   // 树顶发的光跟着它的颜色
  if(kind>15.5){                                   // 从树顶往外散的光点
    float tt=u_es-TB,on=smoothstep(1.,2.,tt);if(on<.01)return;vec3 q;float a;
    if(u_tmode<1.5){float ph=fract(u_t/1.5+sd);float th=sd*6.2832*7.,zz=a_d.y*2.-1.,ww=sqrt(1.-zz*zz);vec3 dir=vec3(ww*cos(th),zz,ww*sin(th));
      dir.y*=1.25;q=C0+dir*(.06+ph*.62)+vec3(0.,-ph*ph*.06,0.);float tw=.55+.45*sin(u_t*qf(9.)+sd*70.);a=pow(1.-ph,1.7)*smoothstep(0.,.08,ph)*tw*1.4;}
    else{float ph=fract(u_t)-.06;if(ph<0.)return;q=C0+roty(p,sin(u_t*qf(.45))*.55)*(1.09+ph*1.1);a=exp(-ph*3.6)*smoothstep(0.,.04,ph)*.55;}
    vec3 v=tl(q);gl_Position=proj(v);gl_PointSize=min(psz(sz,v),30.);v_c=vec4(u_tmode>1.5?gcol:mix(col,gcol,.45),a*on);v_k=4.;return;}
  if(kind>14.5){if(u_tmode<.5||u_tmode>1.5)return;   // 北极星的十字光芒
    float tt=u_es-TB;gl_Position=proj(tl(C0));gl_PointSize=min(u_res.y*.62*sqrt(u_k),1024.);
    v_c=vec4(mix(col,gcol,.45),smoothstep(.8,1.8,tt)*(.78+.22*sin(u_t*qf(2.6))*sin(u_t*qf(1.1)+1.)));v_k=15.;return;}
  if(kind>12.5){                                   // 挂件：有光泽的实体
    float pop=clamp((u_now-a_d.y)/.35,0.,1.);pop=pop<1.?back(pop):1.;if(pop<.01)return;
    vec3 v=tl(roty(p,u_rot));vec3 n=tl(roty(a_c.xyz,u_rot));
    vec3 L=normalize(vec3(-.55,.65,.55)),Hh=normalize(L+vec3(0.,0.,1.));
    float dif=max(dot(n,L),0.),sp=pow(max(dot(n,Hh),0.),30.+90.*rho)*rho*1.1;
    vec3 tn=tl(roty(normalize(vec3(p.x,.45*length(p.xz)+.12,p.z)),u_rot));float shade=.4+.8*pow(max(dot(tn,L),0.),1.2);   // 跟着整棵树的受光：背光那边的装饰也暗
    float rim=pow(1.-max(n.z,0.),3.);
    vec3 c=col*(vec3(.05,.085,.08)+vec3(1.,.88,.7)*dif*1.1)*shade+vec3(1.,.9,.75)*sp*shade+vec3(.1,.16,.24)*rim*.35+col*vec3(.5,.3,.12)*(.25+.35*max(0.,-n.z));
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
    float bt=u_tmode>1.5?beat():0.;
    vec3 q=roty(roty(p,sw),sa)*m*(1.+.085*bt)+C0;vec3 v=tl(q);
    vec3 n=tl(roty(col,sa));
    if(tt<0.||n.z<.02&&m>.9)return;
    gl_Position=proj(v);
    float df=max(0.,dot(n,normalize(vec3(-.4,.55,.75))));
    vec3 alb=mix(u_topc,min(a_c.xyz*1.6,vec3(1.)),u_topnat);
    vec3 base=alb*(.2+.95*pow(df,1.6))*1.1+mix(vec3(1.,.95,.85),alb,.4)*(.3*pow(df,14.)+.35*pow(df,48.))*mix(1.,.35,u_topnat);
    vec3 hot=vec3(1.6,1.15,.7);
    v_c=vec4(mix(hot,base,smoothstep(.3,1.,m))+vec3(.45,.3,.12)*exp(-max(tt-1.2,0.)*2.5)*m+alb*bt*.6*m,1.);v_k=9.;
    gl_PointSize=psz(a_c.w,v);return;}
  if(kind>7.5){if(sd>u_bokA)return;vec3 v=p+vec3(sin(u_t*.05+sd*9.),cos(u_t*.04+sd*7.),0.)*.06;v=tl(v);float dep=u_D-v.z;
    gl_Position=vec4(v.x*u_f*u_k/dep/u_asp,(v.y+u_yo)*u_f*u_k/dep,0.,1.);
    gl_PointSize=min((dep-u_D)*26.*sz*u_res.y/900.*sqrt(u_k),300.);
    v_c=vec4(col,.07*rho*smoothstep(3.,6.,u_e)*(.75+.25*sin(u_t*(.2+sd*.3)+sd*20.))/(1.+.15*(dep-u_D-1.)));v_k=8.;return;}
  if(kind>5.5&&kind<6.5){if(sd>u_starA)return;gl_Position=vec4(p.xy,.9999,1.);gl_PointSize=sz*u_res.y/900.*1.3;
    v_c=vec4(col,(.25+.4*sin(u_t*(.5+sd*2.)+sd*60.))*smoothstep(0.,2.,u_e)*.5);return;}
  float grow=1.;
  if(kind<4.5){
    float g=clamp((u_e-delay)/dur,0.,1.);g=g<1.?back(g):1.;
    grow=g>0.?smoothstep(along-.08,along+.02,g):0.;
    float lag=clamp(1.-g,0.,1.);p.xz*=mix(1.,.55+.45*along,lag);p.y+=lag*.05;
  }
  if(kind>4.5&&kind<5.5){if(sd>u_snowA)return;float y=mod(p.y-u_t*rho+3.5,7.)-3.5;p=vec3(mod(p.x+sin(u_t*.35+sd*20.)*.25+u_wind*u_t*.3*(.5+rho*4.)+4.5,9.)-4.5,y,p.z);p=roty(p,u_rot*.2);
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
    if(u_tmode>1.5){float bt=beat();v_c=vec4(mix(col,gcol,.9),u_ig*(.75+.9*bt));return;}
    v_c=vec4(mix(col,gcol,.5),u_ig*(.88+.12*sin(u_t*qf(2.1))));return;}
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
  if(v_k<2.5||v_k>8.5&&v_k<9.5||v_k>12.5&&v_k<13.5){if(d>1.)discard;gl_FragColor=vec4(v_c.rgb*(1.-.35*d),1.);return;}
  float a;
  if(v_k>6.5&&v_k<7.5){float l=sqrt(d);a=exp(-d*14.)*.16+exp(-l*5.)*.07;}
  else if(v_k>14.5){float l=sqrt(d);float ra=sin(u_t*.3)*.06;float c=cos(ra),s=sin(ra);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c);
    vec2 g=vec2(r.x+r.y,r.x-r.y)*.7071;
    float ray=exp(-abs(r.x)*130.)*pow(max(0.,1.-abs(r.y)),4.)*1.1+exp(-abs(r.y)*130.)*pow(max(0.,1.-abs(r.x)*1.5),4.)*.7
      +(exp(-abs(g.x)*150.)*pow(max(0.,1.-abs(g.y)*2.6),4.)+exp(-abs(g.y)*150.)*pow(max(0.,1.-abs(g.x)*2.6),4.))*.45;
    a=(ray*.75+exp(-d*900.)*.5+exp(-l*16.)*.06)*smoothstep(0.,.04,l);}   // 光芒从星心放出去，但不盖住星星本身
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
const COMP = `precision mediump float;varying vec2 v_uv;uniform sampler2D u_scene,u_b1;uniform vec2 u_res;uniform float u_t,u_asp,u_mode,u_aur,u_moon,u_met;uniform vec3 u_bg0,u_bg1;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float h1(float x){return fract(sin(x*91.17)*43758.5453);}
vec3 sky(vec2 uv){vec3 c=vec3(0.);vec2 q=uv*vec2(u_asp,1.);
  if(u_aur>.5)for(int i=0;i<3;i++){float fi=float(i),x=q.x*1.2+fi*1.9;   // 极光：几条缓慢飘动的光帘
    float yc=.72+.05*fi+.05*sin(x*1.6+u_t*.06+fi*2.)+.025*sin(x*4.3-u_t*.1+fi);float d=uv.y-yc;
    float cur=(smoothstep(-.015,.01,d)*exp(-max(d,0.)*(6.-fi))*(.55+.45*sin(x*23.+u_t*.25+fi*5.)*sin(x*7.-u_t*.13)))+exp(-d*d*900.)*.6;
    vec3 col=mix(vec3(.08,.85,.5),vec3(.45,.25,.95),clamp(d*4.+fi*.3,0.,1.));c+=col*cur*.11*(.7+.3*sin(u_t*.2+fi));}
  if(u_moon>.5){vec2 mc=vec2(u_asp*.84,.84);float r=.045,l=length(q-mc);   // 一弯月亮
    float disc=smoothstep(r,r-.003,l)*smoothstep(r*.78,r*.98,length(q-mc-vec2(.022,.012)));c+=vec3(1.,.93,.78)*disc*.95+vec3(1.,.9,.7)*exp(-l*13.)*.09;}
  if(u_met>.5){for(int i=0;i<2;i++){float fi=float(i),P=6.+fi*3.7,id=floor((u_t+fi*2.3)/P),f=fract((u_t+fi*2.3)/P);   // 偶尔划过的流星
    if(f<.12){vec2 st=vec2((.25+h1(id+fi*7.)*.7)*u_asp,.62+h1(id*1.7+fi)*.33),dir=normalize(vec2(-1.,-.42));float pr=f/.12;vec2 hd=st+dir*pr*.55;
      float t=clamp(dot(hd-q,dir),0.,.2);float pe=length(q-(hd-dir*t));c+=vec3(1.,.95,.85)*exp(-pe*pe*2.5e5)*(1.-t/.2)*sin(pr*3.1416)*.9;}}}
  return c;}
void main(){vec4 S=texture2D(u_scene,v_uv);vec3 s=S.rgb;vec3 b=texture2D(u_b1,v_uv).rgb;
  if(u_mode>1.5){vec3 c=1.-exp(-(s+b*1.15)*1.25);float a=step(.98,S.a);gl_FragColor=vec4(c*a,a);return;}
  if(u_mode>.5){vec3 c=1.-exp(-(s+b*1.15)*1.25);float a=clamp(max(S.a,max(c.r,max(c.g,c.b))*1.15),0.,1.);gl_FragColor=vec4(min(c,vec3(a)),a);return;}
  vec2 g=(v_uv-vec2(.5,.42))*vec2(u_asp,1.);
  vec3 bg=mix(u_bg0,u_bg1,exp(-dot(g,g)*2.2))+sky(v_uv);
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
    this.Q = this.small ? 0.5 : 1;
    this.F = 2.45; this.D = 6.2; this.TILT = 0.1; this.TL = 0.4; this.TD = 2.6;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    this.pT = prog(VS, FS); this.pD = prog(QVS, DOWN); this.pB = prog(QVS, BLUR); this.pC = prog(QVS, COMP);
    this.uc = new Map();
    this.bQ = this.buffer(new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]));
    this.tree = { dyn: gl.createBuffer(), stat: gl.createBuffer(), n: 0 }; this.deco = { dyn: gl.createBuffer(), stat: gl.createBuffer(), n: 0 };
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
    const tz = (TOPPERS[this.cfg.top] || {}).size, top = g.YB + g.H + (tz ? tz * 2 + 0.06 : 0.14), bot = g.YB - (this.cfg.bg && this.cfg.bg.ground ? 0.5 : 0.18), yc = (top + bot) / 2, hh = (top - bot) / 2;
    const halfW = g.w * 1.08 + 0.12;
    this.yo = -yc;
    const Dn = this.D - halfW * 0.75;   // 前面的枝离镜头更近，看起来更大，按近处算
    this.K = Math.min(1.2, 0.92 * Dn / (hh * this.F), 0.92 * Dn * asp / (halfW * this.F));
  }

  // ---------- 树的形状 ----------
  // 形状参数（高矮、胖瘦、分层……）只决定每个点“摆在哪儿”，不重新长一棵树：拖滑块时每一帧把点挪过去，所以是连续变化的
  geometry(cfg) {
    const s = cfg.shape, H = s.h, YB = -H / 2 - 0.05;
    let sd = (cfg.seed || 5) * 7919 + 13; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const wildK = s.wild * 2, nT = 9;
    const leanX = (R() - 0.5) * 0.14 * s.wild, leanZ = (R() - 0.5) * 0.14 * s.wild;
    const ph = R();
    const prof = f => f < 0.8 ? f : 0.8 * Math.pow(1 - (f - 0.8) / 0.2, 2);   // 每一层往上收，到层底再平滑地放开，不留硬边
    const tierCut = u => { if (s.tiers <= 0) return 1; const f = (u * nT + ph) % 1; return 1 - s.tiers * 0.24 * prof(f); };
    const env = u => s.w * Math.pow(Math.max(0, 1 - u), s.curve) * tierCut(u);
    const wob = th => (0.09 * Math.sin(th * 3 + 1.3) + 0.06 * Math.sin(th * 5 + 4.1)) * wildK;
    const envAt = (u, th) => env(u) * (0.9 + wob(th) * (1 - u));
    return { H, YB, R, env, envAt, wob, leanX, leanZ, wildK, nT, ph, w: s.w };
  }

  setConfig(cfg, { regrow = false } = {}) {
    const old = this.cfg;
    this.cfg = JSON.parse(JSON.stringify(cfg));
    this.geo = this.geometry(this.cfg);
    const c = this.cfg, J = JSON.stringify;
    if (!old || old.seed !== c.seed || old.top !== c.top || old.topImg !== c.topImg || !this.S) this.buildTree();
    else {
      const lay = J(old.shape) !== J(c.shape) || old.snow !== c.snow || old.berries !== c.berries || old.nLights !== c.nLights || old.sparkle !== c.sparkle || J(old.bg && old.bg.ground) !== J(c.bg && c.bg.ground) || J(old.shape) !== J(c.shape) || (old.lights === 'none') !== (c.lights === 'none');
      const col = old.palette !== c.palette || J(old.custom) !== J(c.custom) || old.lights !== c.lights;
      if (lay) this.layout(); if (col) this.colorize();
      if (lay || col) this.upload(col ? ['dyn', 'stat'] : ['dyn']);
    }
    this.buildDecos();
    this.fit();
    const now = performance.now();
    if (regrow) { this.e0 = this.es0 = now; }
    else if (old && old.top !== this.cfg.top) { this.e0 = Math.min(this.e0, now - 20000); this.es0 = now - (this.TL + this.TD - 0.05) * 1000; }
  }
  replay() { this.e0 = this.es0 = performance.now(); }

  // 一次性长出所有的点和它们的“基因”（随机数），之后只按形状参数重新摆放
  buildTree() {
    const cfg = this.cfg, g = this.geo, Q = this.Q, small = this.small;
    let sd = (cfg.seed || 5) * 7919 + 101; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const P = [], A = [], PS = 16, B = [];
    const pt = (type, kind, size, along, delay, dur, par, col = [0, 0, 0], pos = [0, 0, 0], rho = 0) => {
      P.push(pos[0], pos[1], pos[2], kind, col[0], col[1], col[2], rho, along, delay, dur, size, R(), 0);
      const a = new Array(PS).fill(0); a[0] = type; for (const k in par) a[k] = par[k]; A.push(...a); return P.length / 14 - 1;
    };
    const { H, env, wob } = g, TL = this.TL, TD = this.TD, s = cfg.shape;
    const reach = u => TL + TD * (1 - Math.pow(1 - clamp((u * H + 0.3) / (H + 0.35), 0, 1), 1 / 2.2));
    const spots = [], FULLMAX = 1.25;
    const NBR = Math.round((small ? 520 : 820) * FULLMAX);
    for (let i = 0; i < NBR; i++) {
      const u0 = 0.02 + 0.93 * Math.pow((i + R()) / NBR, 0.92), th = i * 2.39996 + R() * 0.5;
      const b = { u0, th, rL: R(), rLong: R(), dR: R(), cR: R(), rank: R(), bc: R() };
      B.push(b);
      const L = Math.max(0.15, env(u0) * (0.82 + 0.26 * b.rL * g.wildK + wob(th) * (1 - u0)));
      const delay = reach(u0) - 0.05 + R() * 0.35 + (R() < 0.1 ? R() * 0.5 : 0), dur = 0.6 + Math.pow(R(), 1.5) * 1.6, bi = B.length - 1;
      const needle = (type, par, t, up, along) => {
        const id = pt(type, 0, 0.75 + R() * 0.75, along, delay, dur, { 1: bi, ...par, 12: R(), 13: R(), 14: R() < 0.035 ? 1 : 0, 15: t });
        if (R() < 0.02) spots.push({ id, t, u: u0, ready: delay + dur });
        if (t > 0.45 && up && along < 1 && R() < (0.02 + u0 * 0.025) * 2) {   // 积雪：一小团压在枝头朝上的一面
          const w = 0.025 + R() * 0.03, cr = R();
          for (let m = 0, mm = 6 + Math.floor(R() * 8); m < mm; m++) { const a = R() * TAU, r = Math.sqrt(R()) * w;
            pt(5, 1, 0.9 + R() * 0.6, along, delay, dur, { 1: id, 2: Math.cos(a) * r, 3: 0.008 + (1 - r / w) * 0.012 * R(), 4: Math.sin(a) * r, 5: cr }, [0.86, 0.9, 0.95]); }
        }
      };
      const nMain = Math.round((L * 62 + 2) * Q * 1.075);
      for (let j = 0; j < nMain; j++) { const t = Math.pow(R(), 0.8), sp = 0.018 + 0.045 * t, oy = (R() - 0.5) * sp;
        needle(0, { 2: t, 6: (R() - 0.5) * sp, 7: oy, 8: (R() - 0.5) * sp }, t, oy > 0, t); }
      const nt = Math.round(L * 6) + 2;
      for (let k = 0; k < nt; k++) {
        const t0 = 0.12 + 0.86 * (k + R() * 0.6) / nt, side = k % 2 ? 1 : -1, ang = side * (0.55 + 0.4 * R()), lr = 0.16 + 0.24 * R();
        const n = Math.round(((lr * L * (1 - 0.5 * t0) + 0.04) * 105 + 2) * Q * 1.075);
        for (let j = 0; j < n; j++) { const ss = Math.pow(R(), 0.75), sp = 0.016 + 0.05 * ss, oy = (R() - 0.5) * sp * 0.8;
          needle(1, { 2: t0, 3: ang, 4: lr, 5: ss, 6: (R() - 0.5) * sp, 7: oy, 8: (R() - 0.5) * sp, 9: Math.cos(th + ang), 10: Math.sin(th + ang) }, Math.min(1, t0 * 0.7 + ss * 0.4), oy > 0, Math.min(1, t0 + ss * 0.12)); }
      }
    }
    for (let i = 0, n = Math.round(9000 * Q * FULLMAX * 1.1); i < n; i++) {   // 贴着外轮廓的细针叶，把缝补上
      const u = 0.02 + 0.98 * (1 - Math.sqrt(R())), th = R() * TAU, k = Math.pow(R(), 0.45);
      pt(2, 0, 0.75 + R() * 0.75, 1, reach(u) + 0.3 + R() * 0.6, 0.8, { 1: u, 2: th, 3: k, 4: (R() - 0.5) * 0.12, 5: (R() - 0.5) * 0.05, 6: Math.cos(th), 7: Math.sin(th), 8: wob(th) / Math.max(1e-6, g.wildK), 9: R(), 12: R(), 13: R(), 14: R() < 0.035 ? 1 : 0, 15: k });
    }
    for (let j = 0, n = Math.round(260 * Q); j < n; j++) { const t = R();
      pt(4, 0, 0.75 + R() * 0.75, 1, reach(0.97 + 0.03 * t), 0.5, { 1: t, 2: R() - 0.5, 3: R() - 0.5, 12: R(), 13: 0.5, 14: 0, 15: 0.6 }); }
    for (let i = 0, n = Math.round(1800 * Q); i < n; i++) { const u = Math.pow(R(), 1.3) * 0.92;
      pt(3, 2, 1.6, 1, reach(u) + 0.2, 0.4, { 1: u, 2: R() * TAU, 3: 0.7 + 0.3 * R() }, [0.2, 0.12, 0.07]); }
    const outer = spots.filter(q => q.t > 0.6 && q.u < 0.88);
    for (let i = 0, n = Math.round(260 * Q); i < n && outer.length; i++) {   // 红果：按序号决定显示多少簇
      const q = outer[Math.floor(R() * outer.length)];
      const deep = R() < 0.7 ? [0.72, 0.05, 0.06] : [0.85, 0.12, 0.07];
      for (let b = 0, nb = 3 + Math.floor(R() * 3); b < nb; b++) {
        const c0 = [(R() - 0.5) * 0.05, -0.01 - R() * 0.025, (R() - 0.5) * 0.05], br = 0.014 + R() * 0.008;
        for (let j = 0, m = small ? 16 : 26; j < m; j++) {
          const z = R() * 2 - 1, a = R() * TAU, w = Math.sqrt(1 - z * z), o = [w * Math.cos(a), z, w * Math.sin(a)];
          const lit = 0.55 + 0.75 * Math.max(0, -0.55 * o[0] + 0.65 * o[1] + 0.55 * o[2]);
          pt(6, 0, small ? 1.1 : 0.9, 1, q.ready + 0.3 + R() * 0.6, 0.5, { 1: q.id, 2: c0[0] + o[0] * br, 3: c0[1] + o[1] * br, 4: c0[2] + o[2] * br, 5: i / Q }, deep.map(v => v * lit));
        }
      }
    }
    for (let i = 0, n = Math.round(420 * Q); i < n && spots.length; i++) {
      const q = spots[Math.floor(R() * spots.length)];
      pt(7, 3, 5 + R() * 5, 1, reach(q.u) + 1.6 + R() * 0.8, 1, { 1: q.id, 2: 0.86 + R() * 0.1, 5: i / Q, 6: R() });
    }
    for (let i = 0, n = Math.round(1100 * Q); i < n && spots.length; i++) {
      const q = spots[Math.floor(R() * spots.length)];
      pt(8, 4, 1.6 + R() * 1.6, 1, TL + TD + 0.8 + R(), 1, { 1: q.id, 2: (R() - 0.5) * 0.05, 3: (R() - 0.5) * 0.05, 4: (R() - 0.5) * 0.05 }, R() < 0.7 ? [1, 0.82, 0.5] : [0.85, 0.95, 1]);
    }
    for (let i = 0, n = Math.round(7000 * Q); i < n; i++) pt(10, 1, 0.9 + R() * 0.9, 1, 0, 0.1, { 1: Math.pow(R(), 0.62), 2: R() * TAU, 3: R() }, R() < 0.08 ? [1, 0.97, 0.9] : [0.82, 0.87, 0.93]);
    const st = (kind, pos, col, rho, size, extra) => { const id = pt(9, kind, size, 0, 0, 0, {}, col, pos, rho); if (extra != null) P[id * 14 + 13] = extra; return id; };
    for (let i = 0, n = Math.round(2200 * Q); i < n; i++) st(5, [(R() - 0.5) * 9, R() * 7 - 3.5, (R() - 0.5) * 7], [0.9, 0.94, 1], 0.06 + R() * 0.16, 1.4 + R() * 2.6);
    for (let i = 0, n = Math.round(900 * Q); i < n; i++) st(19, [(R() - 0.5) * 9, R() * 7 - 3.5, (R() - 0.5) * 6], R() < 0.75 ? [1, 0.8, 0.45] : [1, 0.92, 0.75], 0.05 + R() * 0.1, 1.1 + R() * 1.4);
    for (let i = 0, n = Math.round(1000 * Q); i < n; i++) st(6, [R() * 2 - 1, R() * 0.95 + 0.05, 0], [0.8, 0.88, 1], 0, 0.7 + Math.pow(R(), 3) * 2);
    if (cfg.top !== 'none') st(7, [0, 0, 0], [1, 0.86, 0.6], 0, 1);
    for (let i = 0, n = Math.round(1400 * Q); i < n; i++) st(10, [0, 0, 0], [1, 0.84, 0.58], 0, small ? 1.5 : 1.15, R());
    st(12, [0, 0, 0], [1, 0.88, 0.65], 0, 1);
    if (cfg.top === 'north') {
      st(15, [0, 0, 0], [1, 0.9, 0.72], 0, 1);
      for (let i = 0, n = Math.round(380 * Q); i < n; i++) st(16, [0, 0, 0], R() < 0.7 ? [1, 0.86, 0.55] : [0.85, 0.92, 1], 0, (small ? 1.6 : 1.3) * (0.7 + R() * 0.8), R());
    }
    if (cfg.top === 'heart') for (const q of topperPoints('heart', R, Math.round(1400 * Q))) st(16, [q[0], q[1], q[2]], [1, 0.3, 0.38], 0, small ? 1.4 : 1.15, R());
    const TP = topperPoints(cfg.top, R, Math.round(5200 * Q)); this.topLift = TP.lift || 0;
    for (const q of TP) {   // 树顶：法线放在颜色位置，原色放在 a_c
      const id = pt(9, 9, 0, 1, 0, 0, {}, [q[3], q[4], q[5]], [q[0], q[1], q[2]], 1);
      P[id * 14 + 8] = q[6]; P[id * 14 + 9] = q[7]; P[id * 14 + 10] = q[8]; P[id * 14 + 11] = small ? 1.3 : 1.05; P[id * 14 + 13] = R();
    }
    for (let i = 0, n = small ? 28 : 40; i < n; i++) {
      const side = i % 2 ? 1 : -1, x = side * (1.2 + Math.pow(R(), 0.8) * 2.6), y = -2 + R() * 4.3, z = -1.2 - Math.pow(R(), 0.7) * 3.2;
      const k = R(), col = k < 0.55 ? [1, 0.72, 0.42] : k < 0.82 ? [1, 0.88, 0.7] : k < 0.92 ? [1, 0.42, 0.32] : [0.7, 0.86, 1];
      st(8, [x, y, z], col, 0.35 + 0.65 * Math.pow(R(), 1.5), 0.45 + R() * 0.75);
    }
    this.S = { data: new Float32Array(P), par: new Float32Array(A), PS, B, N: P.length / 14 };
    this.layout(); this.colorize(); this.upload();
  }

  // 按现在的形状参数把每个点摆到位；藏起来的点挪到很远的地方
  layout() {
    const S = this.S; if (!S) return;
    const cfg = this.cfg, g = this.geo, s = cfg.shape, { H, YB, env, wob, leanX, leanZ } = g, D = S.data, A = S.par, PS = S.PS, B = S.B;
    const FULLMAX = 1.25, showB = s.full / FULLMAX, showN = (0.7 + 0.3 * s.full) / 1.075, Q = this.Q;
    const nb = B.length, bE = new Float32Array(nb), bu = new Float32Array(nb), bL = new Float32Array(nb), bY = new Float32Array(nb), bR = new Float32Array(nb), bD = new Float32Array(nb), bC = new Float32Array(nb), bX = new Float32Array(nb), bZ = new Float32Array(nb), bV = new Uint8Array(nb);
    const dS = s.droop * 2;
    for (let i = 0; i < nb; i++) {
      const b = B[i]; let u = b.u0;
      if (s.tiers > 0) { const f = (u * g.nT + g.ph) % 1; u = Math.max(0.02, u - (f / g.nT) * s.tiers * 0.28); }
      bu[i] = u; bV[i] = b.rank < showB ? 1 : 0; bE[i] = Math.max(env(u) * 1.1, 0.06);
      bL[i] = env(u) * (0.82 + 0.26 * b.rL * g.wildK + wob(b.th) * (1 - u)) * (b.rLong < 0.07 * g.wildK ? 1.22 : 1);
      bY[i] = YB + u * H; bR[i] = (0.12 - u * 0.06) * (1.5 - s.droop); bD[i] = (0.18 + 0.12 * b.dR) * dS; bC[i] = (0.1 + 0.1 * b.cR) * (0.5 + s.droop);
      bX[i] = Math.cos(b.th); bZ[i] = Math.sin(b.th);
    }
    const snowA = cfg.snow || 0, nBer = (cfg.berries || 0), nLit = (LIGHT_SETS[cfg.lights] || LIGHT_SETS.warm).c.length ? (cfg.nLights || 0) : 0, spark = !!cfg.sparkle;
    const FAR = 1e5;
    const vis = new Uint8Array(S.N);
    for (let i = 0; i < S.N; i++) {
      const o = i * PS, d = i * 14, type = A[o];
      let x = 0, y = 0, z = 0, rho = 0, show = 1, lean = true;
      if (type === 0 || type === 1) {
        const b = A[o + 1], L = bL[b], rise = bR[b], dr = bD[b], cu = bC[b];
        const t = A[o + 2];
        let px, py, pz;
        { const r = L * t; px = bX[b] * r; py = bY[b] + L * (rise * t - dr * t * t + cu * t * t * t * t * t); pz = bZ[b] * r; }
        if (type === 0) { x = px + A[o + 6]; y = py + A[o + 7]; z = pz + A[o + 8]; }
        else { const l = A[o + 4] * L * (1 - 0.5 * t) + 0.04, ss = A[o + 5];
          x = px + A[o + 9] * l * ss + A[o + 6]; y = py - 0.06 * ss * ss * l * (2 + dr * 3) + A[o + 7]; z = pz + A[o + 10] * l * ss + A[o + 8]; }
        show = bV[b] && A[o + 12] < showN; if (!show) { vis[i] = 0; D[d + 1] = FAR; continue; }
        rho = Math.min(1, Math.sqrt(x * x + z * z) / bE[b]);
      } else if (type === 2) {
        show = A[o + 9] < showB; if (show) { const u = A[o + 1], k = A[o + 3], e = env(u), r = e * (0.88 + A[o + 8] * g.wildK * (1 - u) + A[o + 4]) * k;
        x = A[o + 6] * r; z = A[o + 7] * r; y = YB + u * H - 0.05 * k + A[o + 5]; rho = Math.min(1, r / Math.max(e * 1.1, 0.06)); }
      } else if (type === 4) {
        const t = A[o + 1], sp = 0.03 + 0.07 * Math.pow(1 - t, 1.3); x = A[o + 2] * sp; z = A[o + 3] * sp; y = YB + H * (0.91 + 0.08 * t); rho = 0.5;
      } else if (type === 3) {
        const u = A[o + 1], a = A[o + 2], r = (0.075 - 0.065 * u) * A[o + 3];
        x = Math.cos(a) * r + leanX * u; y = YB - 0.2 + u * (H + 0.2); z = Math.sin(a) * r + leanZ * u; lean = false; rho = 0.2;
      } else if (type >= 5 && type <= 8) {
        const an = A[o + 1], ad = an * 14; lean = false;
        if (!vis[an]) show = 0;
        if (type === 7) { const k = A[o + 2]; x = D[ad] * k; y = D[ad + 1] - 0.02; z = D[ad + 2] * k; }
        else { x = D[ad] + A[o + 2]; y = D[ad + 1] + A[o + 3]; z = D[ad + 2] + A[o + 4]; }
        rho = Math.min(1, D[ad + 7] + (type === 6 ? 0.15 : 0));
        if (type === 5 && A[o + 5] >= snowA) show = 0;
        if (type === 6 && A[o + 5] >= nBer) show = 0;
        if (type === 7 && A[o + 5] >= nLit) show = 0;
        if (type === 8 && !spark) show = 0;
      } else if (type === 10) {
        const rr = A[o + 1], a = A[o + 2], W = s.w * 1.3 + 0.25;
        const rw = rr * (1 + 0.12 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7)); x = Math.cos(a) * rw * W; z = Math.sin(a) * rw * W * 0.92; y = YB - 0.24 + 0.1 * (1 - rr * rr) + A[o + 3] * 0.015 * (1 - rr); rho = 0.85 - 0.5 * rr; lean = false;
        if (!(cfg.bg && cfg.bg.ground)) show = 0;
      } else continue;   // 不随形状变化的点
      if (lean) { const k = (y - YB) / H; x += leanX * k; z += leanZ * k; }
      vis[i] = show;
      if (!show) { D[d] = 0; D[d + 1] = FAR; D[d + 2] = 0; continue; }
      D[d] = x; D[d + 1] = y; D[d + 2] = z; D[d + 7] = rho;
    }
    this.c0 = [leanX, YB + H - 0.01 + (this.topLift || 0), leanZ]; this.p0 = [0, YB - 0.3, 0];
  }

  // 上色：针叶按调色板（纯色 / 撞色 / 渐变 / 自定义），彩灯按灯色
  colorize() {
    const S = this.S; if (!S) return;
    const D = S.data, A = S.par, PS = S.PS, B = S.B, cfg = this.cfg;
    const pal = paletteOf(cfg), LS = (LIGHT_SETS[cfg.lights] || LIGHT_SETS.warm).c;
    for (let i = 0; i < S.N; i++) {
      const o = i * PS, d = i * 14, type = A[o];
      if (type === 0 || type === 1 || type === 2 || type === 4) {
        const u = type === 2 ? A[o + 1] : type === 4 ? 0.97 : B[A[o + 1]].u0, th = type === 2 ? A[o + 2] : type === 4 ? 0 : B[A[o + 1]].th;
        const [C1, C2, TIP, FROST] = pal(u, th);
        const pick = type === 2 ? A[o + 13] * 0.6 / 0.6 : type === 4 ? 0 : B[A[o + 1]].bc;
        let base = type === 2 ? (A[o + 13] < 0.6 ? C1 : C2) : pick < 0.5 ? C1 : pick < 0.75 ? C2 : mix(C1, TIP, 0.5);
        const t = A[o + 15]; let c = mix(base, TIP, t * t * 0.6 * A[o + 12]);
        if (A[o + 14]) c = mix(c, FROST, 0.6);
        D[d + 4] = c[0]; D[d + 5] = c[1]; D[d + 6] = c[2];
      } else if (type === 7 && LS.length) { const c = LS[Math.floor(A[o + 6] * LS.length) % LS.length]; D[d + 4] = c[0]; D[d + 5] = c[1]; D[d + 6] = c[2]; }
    }
  }
  // 只把会变的部分（位置）每帧传给显卡；颜色这些只在换颜色时传
  pack(D, N, which) {
    const out = new Float32Array(N * (which === 'dyn' ? 4 : 10));
    if (which === 'dyn') for (let i = 0, o = 0, d = 0; i < N; i++, o += 4, d += 14) { out[o] = D[d]; out[o + 1] = D[d + 1]; out[o + 2] = D[d + 2]; out[o + 3] = D[d + 7]; }
    else for (let i = 0, o = 0, d = 0; i < N; i++, o += 10, d += 14) { out[o] = D[d + 4]; out[o + 1] = D[d + 5]; out[o + 2] = D[d + 6]; out[o + 3] = D[d + 3];
      out[o + 4] = D[d + 8]; out[o + 5] = D[d + 9]; out[o + 6] = D[d + 10]; out[o + 7] = D[d + 11]; out[o + 8] = D[d + 12]; out[o + 9] = D[d + 13]; }
    return out;
  }
  send(mesh, D, N, parts) {
    const gl = this.gl, grow = mesh.n !== N;
    for (const w of parts) { const arr = this.pack(D, N, w); gl.bindBuffer(gl.ARRAY_BUFFER, mesh[w]);
      if (grow || !mesh['has' + w]) { gl.bufferData(gl.ARRAY_BUFFER, arr, w === 'dyn' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); mesh['has' + w] = true; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); }
    if (grow) { mesh.n = N; if (parts.length < 2) this.send(mesh, D, N, ['dyn', 'stat']); }
  }
  upload(parts = ['dyn', 'stat']) { this.send(this.tree, this.S.data, this.S.N, parts); }

  // 挂件：每个都记着它挂在树的哪个高度 u、哪个方向 th
  decoFrame(d, k = 1.35) {
    const g = this.geo, y = g.YB + d.u * g.H, r = g.envAt(d.u, d.th) * 1.0 * (d.r || 1) + 0.012 * k * (d.s || 1), lean = d.u;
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
      const K = 1.35, sc = (d.s || 1) * K, pts = T.make(R, col, sc, this.Q * 1.6), f = this.decoFrame(d, K), { c, out, tan } = f;
      if (!pts.length) return;
      if (T.hang) { const top = Math.max(...pts.map(q => q[1])), len = (0.06 + 0.03 * R()) * sc;   // 一根细线把它吊在枝上
        for (let j = 0, n = Math.round(40 * sc * this.Q); j < n; j++) { const t = R(); pts.push([(R() - 0.5) * 0.002, top + t * len, -0.01 * t * sc, 0, 0, 1, 0.75, 0.6, 0.3, 0.6, 13, 0.55]); } }
      const tf = v => [tan[0] * v[0] + out[0] * v[2], v[1], tan[2] * v[0] + out[2] * v[2]];
      for (const q of pts) {
        const lp = tf(q), ln = tf([q[3], q[4], q[5]]);
        if (q[10] === 3) P.push(c[0] + lp[0], c[1] + lp[1], c[2] + lp[2], 3, q[6], q[7], q[8], 1, 1, -5, 0.1, q[11], R(), 0);
        else P.push(c[0] + lp[0], c[1] + lp[1], c[2] + lp[2], 13, q[6], q[7], q[8], q[9], ln[0], ln[1], ln[2], (this.small ? 1.25 : 1) * q[11], R(), d.born || 0);
      }
    });
    const DD = new Float32Array(P.length ? P : [0, 1e5, 0, 99, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); this.deco.n = -1; this.send(this.deco, DD, DD.length / 14, ['dyn', 'stat']);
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
    const bg = { ...DEFAULT.bg, ...(this.cfg.bg || {}) };
    set('u_snowA', bg.snow); set('u_wind', bg.wind); set('u_starA', bg.stars); set('u_bokA', bg.bokeh); set('u_glit', bg.glitter);
    set('u_topnat', this.cfg.metal === 'natural' ? 1 : 0); set('u_tmode', this.cfg.top === 'north' ? 1 : this.cfg.top === 'heart' ? 2 : 0);
    set3('u_c0', this.c0); set3('u_p0', this.p0); set3('u_topc', metal.c);
    gl.uniform2f(this.u(pT, 'u_res'), W, H);
    const lists = [this.tree, this.deco];
    const passes = [[0, () => { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); }],
      [1, () => { gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }],
      [2, () => { gl.disable(gl.DEPTH_TEST); }]];
    for (const [pass, setup] of passes) { setup(); set('u_pass', pass);
      for (const m of lists) { if (!m.n) continue; this.attrs(pT, m.dyn, [['a_a', 4, 0]], 4); this.attrs(pT, m.stat, [['a_b', 4, 0], ['a_c', 4, 4], ['a_d', 2, 8]], 10); gl.drawArrays(gl.POINTS, 0, m.n); } }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this.off(pT, ['a_a', 'a_b', 'a_c', 'a_d']);
    this.quad(this.pD, [['u_tex', this.T.s]], this.T.a, () => gl.uniform2f(this.u(this.pD, 'u_px'), 1 / W, 1 / H));
    for (let i = 0; i < 2; i++) {
      this.quad(this.pB, [['u_tex', this.T.a]], this.T.b, () => gl.uniform2f(this.u(this.pB, 'u_dir'), (1 + i * 1.6) / this.T.a.w, 0));
      this.quad(this.pB, [['u_tex', this.T.b]], this.T.a, () => gl.uniform2f(this.u(this.pB, 'u_dir'), 0, (1 + i * 1.6) / this.T.a.h));
    }
    this.quad(this.pC, [['u_scene', this.T.s], ['u_b1', this.T.a]], null, () => {
      gl.uniform2f(this.u(this.pC, 'u_res'), W, H); gl.uniform1f(this.u(this.pC, 'u_t'), o.t); gl.uniform1f(this.u(this.pC, 'u_asp'), W / H); gl.uniform1f(this.u(this.pC, 'u_mode'), o.mode);
      const bg = { ...DEFAULT.bg, ...(this.cfg.bg || {}) }, B = BGS[bg.base] || BGS.night;
      gl.uniform3f(this.u(this.pC, 'u_bg0'), ...B.c0); gl.uniform3f(this.u(this.pC, 'u_bg1'), ...B.c1);
      gl.uniform1f(this.u(this.pC, 'u_aur'), bg.aurora ? 1 : 0); gl.uniform1f(this.u(this.pC, 'u_moon'), bg.moon ? 1 : 0); gl.uniform1f(this.u(this.pC, 'u_met'), bg.meteor ? 1 : 0);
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
