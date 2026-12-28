// Drawing kit for the Blades '05 icons: materials, moulded parts, gloss. No filters; softness is all gradients.
import * as React from 'react';

export type El = React.ReactElement;
type Kid = El | null | false;
/** Materials: g green, s silver, w white plastic, k black gloss, d grey plastic, b blue, a amber, r red, p purple, c lit screen. */
export type Mat = 'g' | 's' | 'w' | 'k' | 'd' | 'b' | 'a' | 'r' | 'p' | 'c';

export const PRE = 'b5i-';
export const url = (id: string) => `url(#${PRE}${id})`;

/** Dark rim and extrusion side for each material. */
const RIM: Record<Mat, string> = { g: '#1d3a06', s: '#3b454e', w: '#46515a', k: '#04070a', d: '#1c2328', b: '#0b2c49', a: '#5b3200', r: '#4a0905', p: '#2b1d47', c: '#071c29' };
const SIDE: Record<Mat, string> = { g: '#3a6d0c', s: '#76818b', w: '#8b979f', k: '#10161a', d: '#2f383f', b: '#175482', a: '#a9660a', r: '#7d120a', p: '#46306f', c: '#0d3346' };

/** Pale tone: how strongly the page colour shades each material (0 = white). */
const DEPTH: Record<Mat, number> = { w: 0.12, s: 0.2, a: 0.22, g: 0.27, b: 0.27, r: 0.27, p: 0.27, c: 0.55, d: 0.6, k: 0.8 };

/** Rim unit in drawing units. Heavier on small icons so the dark/light edge stays about 1px; set by `draw`. */
let E = 1;
/** Building the pale list-row tone: white mouldings shaded with the caller's `currentColor`. Set by `draw`. */
let P = false;
export const isSmall = () => E > 1.6;
export const isPale = () => P;
/** Full colour sets accents apart by hue; the pale tone has to do it by depth, so it may want another material. */
export const alt = <A, B>(full: A, pale: B): A | B => (P ? pale : full);
const cache: Record<string, El> = {};
/** Builds (once per tone and size tier) and shares the element tree of an icon. */
export function draw(key: string, size: number, fn: () => El, pale = false): El {
  const tier = size <= 44 ? 1.8 : size <= 80 ? 1.3 : 0.9;
  const k = key + tier + pale;
  if (!cache[k]) { E = tier; P = pale; cache[k] = fn(); P = false; }
  return cache[k];
}

// ---------------------------------------------------------------- path helpers
const n = (v: number) => Math.round(v * 100) / 100;
export const cir = (x: number, y: number, r: number, hole?: boolean) => ell(x, y, r, r, hole);
export const ell = (x: number, y: number, a: number, b: number, hole?: boolean) => {
  const s = hole ? 0 : 1;
  return `M${n(x - a)} ${y}A${n(a)} ${n(b)} 0 0 ${s} ${n(x + a)} ${y}A${n(a)} ${n(b)} 0 0 ${s} ${n(x - a)} ${y}Z`;
};
export const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z`;
const pt = (x: number, y: number, r: number, a: number) => `${n(x + r * Math.cos((a * Math.PI) / 180))} ${n(y + r * Math.sin((a * Math.PI) / 180))}`;
/** Polar point around 0,0. */
export const at = (r: number, a: number) => pt(0, 0, r, a);
/** Annular sector from angle a to b (degrees, clockwise from 3 o'clock). */
export const band = (x: number, y: number, r0: number, r1: number, a: number, b: number) => {
  const big = b - a > 180 ? 1 : 0;
  return `M${pt(x, y, r1, a)}A${r1} ${r1} 0 ${big} 1 ${pt(x, y, r1, b)}L${pt(x, y, r0, b)}A${r0} ${r0} 0 ${big} 0 ${pt(x, y, r0, a)}Z`;
};
export const arc = (x: number, y: number, r: number, a: number, b: number) => `M${pt(x, y, r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(x, y, r, b)}`;
export const poly = (x: number, y: number, rs: number[], turn = -90) =>
  'M' + rs.map((r, i) => pt(x, y, r, turn + (360 / rs.length) * i)).join('L') + 'Z';
export const gear = (x: number, y: number, r0: number, r1: number, teeth: number) => {
  const s = 360 / teeth; let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * s - 90;
    d += `${i ? 'L' : 'M'}${pt(x, y, r0, a - s * 0.3)}L${pt(x, y, r1, a - s * 0.19)}A${r1} ${r1} 0 0 1 ${pt(x, y, r1, a + s * 0.19)}L${pt(x, y, r0, a + s * 0.3)}A${r0} ${r0} 0 0 1 ${pt(x, y, r0, a + s * 0.7)}`;
  }
  return d + 'Z';
};

// ---------------------------------------------------------------- parts
export const G = (...kids: Kid[]): El => React.createElement(React.Fragment, null, ...kids);
export const T = (transform: string, ...kids: Kid[]): El => React.createElement('g', { transform }, ...kids);
/** currentColor strength that stands in for a hex colour in the pale tone; 0 for light colours. */
const ink = (c: string) => {
  const h = c.length < 7 ? c.replace(/\w/g, '$&$&') : c;
  const lum = (parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11) / 255;
  return lum > 0.8 ? 0 : n(0.85 - lum * 0.75);
};
/** Pale body: opaque white, a currentColor tint, then white fading out towards the bottom. */
const paleBody = (d: string, depth: number, edge = true): El => (
  <>
    <path d={d} fill="#fff" stroke={edge ? 'currentColor' : undefined} strokeOpacity={0.5} strokeWidth={edge ? n(E * 2.6) : undefined} strokeLinejoin="round" paintOrder="stroke" />
    <path d={d} fill="currentColor" opacity={depth} />
    <path d={d} fill={url(depth > 0.45 ? 'pd' : 'pl')} />
  </>
);
/** Plain fill: `fill` is a colour, or '@id' for a shared gradient. */
export const f = (fill: string, d: string, o?: number): El => {
  const id = fill[0] === '@' ? fill.slice(1) : '';
  if (P) {
    if (id === 'ad') return <path d={d} fill="currentColor" opacity={n(0.22 * (o || 1))} />;
    if (id === 'bi') return <path d={d} fill="currentColor" opacity={0.3} />;
    if (id === 'hs') return <path d={d} fill={url('ph')} opacity={o} />;
    if (id && id !== 'gl' && id !== 'ca') return paleBody(d, DEPTH[id[0] as Mat], false);
    const k = id ? 0 : ink(fill);
    if (k) return <path d={d} fill="currentColor" opacity={n(k * (o || 1))} />;
    if (!id) return <path d={d} fill="#fff" opacity={o} />;
  }
  return <path d={d} fill={id ? url(id) : fill} opacity={o} />;
};
/** Plain line. */
export const l = (c: string, d: string, w: number, o?: number): El => {
  const k = P ? ink(c) : 0;
  return <path d={d} fill="none" stroke={k ? 'currentColor' : c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={k ? n(k * (o || 1)) : o} />;
};
/** Moulded part: 1 dark outer edge, 1 light bevel, then the body. Overlapping sub-paths fuse into one moulding. */
export const m = (mat: Mat, d: string, fill: string = mat): El => P ? paleBody(d, DEPTH[fill === 'w' ? 'w' : mat]) : (
  <>
    <path d={d} fill="none" stroke={RIM[mat]} strokeWidth={n(E * 4)} strokeLinejoin="round" />
    <path d={d} fill={url(fill)} stroke={url('bv')} strokeWidth={n(E * 2)} strokeLinejoin="round" paintOrder="stroke" />
  </>
);
/** Like `m`, with a visible thickness below the face. */
export const slab = (mat: Mat, d: string, h = 3, fill?: string): El => P ? (
  <>
    <path d={d} transform={`translate(0 ${h})`} fill="#fff" stroke="currentColor" strokeOpacity={0.5} strokeWidth={n(E * 2.6)} strokeLinejoin="round" paintOrder="stroke" />
    <path d={d} transform={`translate(0 ${h})`} fill="currentColor" opacity={0.6} />
    {paleBody(d, DEPTH[mat])}
  </>
) : (
  <>
    <path d={d} transform={`translate(0 ${h})`} fill={SIDE[mat]} stroke={RIM[mat]} strokeWidth={n(E * 4)} strokeLinejoin="round" />
    <path d={d} fill="none" stroke={RIM[mat]} strokeWidth={n(E * 4)} strokeLinejoin="round" />
    <path d={d} transform={`translate(0 ${h})`} fill={SIDE[mat]} stroke={SIDE[mat]} strokeWidth={n(E * 2)} strokeLinejoin="round" />
    <path d={d} fill={url(fill || mat)} stroke={url('bv')} strokeWidth={n(E * 2)} strokeLinejoin="round" paintOrder="stroke" />
  </>
);
/** Bent rod of width w. */
export const tube = (mat: Mat, d: string, w: number, cap: 'round' | 'butt' = 'round'): El => P ? (
  <g fill="none" strokeLinecap={cap} strokeLinejoin="round">
    <path d={d} stroke="currentColor" strokeWidth={n(w + E * 2.6)} opacity={0.5} />
    <path d={d} stroke="#fff" strokeWidth={w} />
    <path d={d} stroke="currentColor" strokeWidth={w} opacity={n(DEPTH[mat] * 0.8)} />
    <path d={d} stroke="#fff" strokeWidth={n(w * 0.55)} opacity={0.85} transform={`translate(${n(-w * 0.1)} ${n(-w * 0.12)})`} />
  </g>
) : (
  <g fill="none" strokeLinecap={cap} strokeLinejoin="round">
    <path d={d} stroke={RIM[mat]} strokeWidth={n(w + E * 4)} />
    <path d={d} stroke={url('bv')} strokeWidth={n(w + E * 2)} />
    <path d={d} stroke={url(mat)} strokeWidth={w} />
    <path d={d} stroke="#fff" strokeWidth={n(w * 0.26)} opacity={0.55} transform={`translate(${n(-w * 0.12)} ${n(-w * 0.16)})`} />
  </g>
);
export const gloss = (d: string, o?: number): El => f('@gl', d, o);
/** Contact shadow. */
export const shadow = (rx = 25, y = 59, x = 32): El | null => P ? null : <ellipse cx={x} cy={y} rx={rx} ry={n(rx * 0.15)} fill={url('sh')} />;
/** 'd' only exists in the pale tone. */
type Ball = 'g' | 's' | 'k' | 'b' | 'a' | 'r' | 'p' | 'd';
/** Glass sphere: radial body, light pooled at the bottom, sharp highlight on top. */
export const ball = (mat: Ball, x: number, y: number, r: number, fill = mat + 'o'): El => (
  <>
    {m(mat, cir(x, y, r), fill)}
    {P ? null : <ellipse cx={x} cy={n(y + r * 0.62)} rx={n(r * 0.66)} ry={n(r * 0.36)} fill={url('ca')} />}
    <ellipse cx={x} cy={n(y - r * 0.47)} rx={n(r * 0.68)} ry={n(r * 0.43)} fill={url('gl')} />
  </>
);

// ---------------------------------------------------------------- shared gradients
/** "offset colour [opacity]" stops; the leading numbers are the gradient vector. */
const LIN: Record<string, [string, string]> = {
  g: ['', '0 #c3ea6d,.45 #7cc026,.72 #4d900f,1 #93d43f'],
  s: ['', '0 #ffffff,.42 #d3dade,.56 #a3adb5,.8 #c0c9cf,1 #f1f4f6'],
  w: ['', '0 #ffffff,.55 #eef2f4,1 #bdc8cf'],
  k: ['', '0 #66727c,.4 #2a333a,.55 #10161a,1 #3c4851'],
  d: ['', '0 #a3aeb7,.5 #66727b,.75 #47525a,1 #74818a'],
  b: ['', '0 #b4e2fa,.45 #459cd6,.72 #1e6cab,1 #6cc0ee'],
  a: ['', '0 #ffefb0,.45 #fbbd33,.72 #da8708,1 #ffd566'],
  r: ['', '0 #ffab98,.45 #e03a28,.72 #ab170d,1 #f5765a'],
  p: ['', '0 #dccbf4,.45 #8b6dc0,.72 #5f4292,1 #ac91da'],
  c: ['', '0 #124a72,.5 #2f94c9,1 #b9eef8'],
  gl: ['', '0 #ffffff .95,.5 #ffffff .5,1 #ffffff .12'],
  bv: ['', '0 #ffffff .95,.5 #ffffff .6,1 #ffffff .22'],
  ad: ['', '0 #000000 0,1 #000000 .38'],
  /** Side-to-side sheen that makes a flat bar read as round. */
  hs: ['0 0 1 0', '0 #ffffff .1,.2 #ffffff .75,.42 #ffffff .12,.6 #000000 0,1 #000000 .34'],
  /** Pale tone: white body over a tint, the same for dark parts, and the round-bar sheen. */
  pl: ['', '0 #ffffff,.4 #ffffff .78,1 #ffffff .05'],
  pd: ['', '0 #ffffff .42,.45 #ffffff .06,1 #ffffff .3'],
  ph: ['0 0 1 0', '0 #ffffff .2,.3 #ffffff .75,.6 #ffffff .1,1 #ffffff 0'],
  /** Brushed metal. */
  br: ['0 0 1 1', '0 #ffffff,.18 #b9c2c9,.34 #f8fafb,.5 #8f9aa3,.66 #eef1f3,.82 #a1abb3,1 #f4f6f7'],
  bi: ['0 0 1 1', '0 #5e6973,.3 #c4ccd2,.5 #737e88,.75 #f2f5f6,1 #ffffff'],
};
const RAD: Record<string, [string, string]> = {
  /** Pad button green: more vivid than the plastic green. */
  gv: ['.5 .5 .56 .46 .62', '0 #c4ff9e,.4 #5fd840,.8 #219a1c,1 #0c5a0d'],
  go: ['.5 .5 .56 .42 .3', '0 #d3f27c,.45 #86ca2b,.8 #4a8b0d,1 #2c5f06'],
  so: ['.5 .5 .56 .42 .3', '0 #ffffff,.5 #d9dfe3,.82 #98a3ab,1 #6c7780'],
  ko: ['.5 .5 .56 .42 .3', '0 #6d7983,.5 #323c44,.82 #12181c,1 #05080a'],
  bo: ['.5 .5 .56 .42 .3', '0 #b5e5fb,.45 #4aa3dc,.8 #1b659f,1 #0d4371'],
  ao: ['.5 .5 .56 .42 .3', '0 #fff0ae,.45 #fdc13a,.8 #d98508,1 #a55a00'],
  ro: ['.5 .5 .56 .42 .3', '0 #ffb3a0,.45 #e64632,.8 #a8170c,1 #730b05'],
  po: ['.5 .5 .56 .42 .3', '0 #e1d2f8,.45 #9477c8,.8 #573b8a,1 #3a2563'],
  /** Silver sphere with a bright rim, and the light inside its cuts. */
  xs: ['.5 .5 .52 .37 .37', '0 #fcfefb,.24 #cdd7cc,.52 #9aa899,.76 #7e8c7d,.92 #bcc8bb,1 #edf3ec'],
  xg: ['.49 .4 .64 .485 .375', '0 #ffffee,.09 #f3fcb8,.24 #c9ee3c,.5 #72d82c,.8 #37b523,1 #258a1c'],
  ca: ['.5 .5 .5 .5 .5', '0 #ffffff .72,1 #ffffff 0'],
  sh: ['.5 .5 .5 .5 .5', '0 #000000 .5,.55 #000000 .24,1 #000000 0'],
};
const stops = (s: string) => s.split(',').map((x, i) => {
  const [o, c, a] = x.split(' ');
  return <stop key={i} offset={o} stopColor={c} stopOpacity={a} />;
});
export const defList = (): El[] => [
  ...Object.keys(LIN).map((k) => {
    const [x1, y1, x2, y2] = (LIN[k][0] || '0 0 0 1').split(' ');
    return <linearGradient key={k} id={PRE + k} x1={x1} y1={y1} x2={x2} y2={y2}>{stops(LIN[k][1])}</linearGradient>;
  }),
  ...Object.keys(RAD).map((k) => {
    const [cx, cy, r, fx, fy] = RAD[k][0].split(' ');
    return <radialGradient key={k} id={PRE + k} cx={cx} cy={cy} r={r} fx={fx} fy={fy}>{stops(RAD[k][1])}</radialGradient>;
  }),
];
