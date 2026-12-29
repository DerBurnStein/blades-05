// Drawing kit for the pad buttons and the emblem: moulded parts and gloss. No filters; softness is all gradients.
import * as React from 'react';
import { cir, n } from './shapes';

export type El = React.ReactElement;
type Kid = El | null | false;
/** Materials: g green, s silver, w white, k black gloss, b blue, a amber, r red. */
export type Mat = 'g' | 's' | 'w' | 'k' | 'b' | 'a' | 'r';

export const PRE = 'b5i-';
export const url = (id: string) => `url(#${PRE}${id})`;

/** Dark rim of each material. */
const RIM: Record<Mat, string> = { g: '#1d3a06', s: '#3b454e', w: '#46515a', k: '#04070a', b: '#0b2c49', a: '#5b3200', r: '#4a0905' };

/** Rim unit in drawing units. Heavier on small sizes so the dark/light edge stays about 1px; set by `draw`. */
let E = 1;
export const isSmall = () => E > 1.6;
const cache: Record<string, El> = {};
/** Builds (once per size tier) and shares the element tree of a drawing. */
export function draw(key: string, size: number, fn: () => El): El {
  const k = key + (E = size <= 44 ? 1.8 : size <= 80 ? 1.3 : 0.9);
  return (cache[k] ??= fn());
}

export const G = (...kids: Kid[]): El => React.createElement(React.Fragment, null, ...kids);
export const T = (transform: string, ...kids: Kid[]): El => React.createElement('g', { transform }, ...kids);
/** Plain fill: `fill` is a colour, or '@id' for a shared gradient. */
export const f = (fill: string, d: string, o?: number): El => <path d={d} fill={fill[0] === '@' ? url(fill.slice(1)) : fill} opacity={o} />;
/** Plain line. */
export const l = (c: string, d: string, w: number, o?: number): El => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
/** Moulded part: 1 dark outer edge, 1 light bevel, then the body. Overlapping sub-paths fuse into one moulding. */
export const m = (mat: Mat, d: string, fill: string = mat): El => (
  <>
    <path d={d} fill="none" stroke={RIM[mat]} strokeWidth={n(E * 4)} strokeLinejoin="round" />
    <path d={d} fill={url(fill)} stroke={url('bv')} strokeWidth={n(E * 2)} strokeLinejoin="round" paintOrder="stroke" />
  </>
);
export const gloss = (d: string, o?: number): El => f('@gl', d, o);
/** Glass sphere: radial body, light pooled at the bottom, sharp highlight on top. */
export const ball = (mat: 'g' | 'k' | 'b' | 'a' | 'r', x: number, y: number, r: number, fill = mat + 'o'): El => (
  <>
    {m(mat, cir(x, y, r), fill)}
    <ellipse cx={x} cy={n(y + r * 0.62)} rx={n(r * 0.66)} ry={n(r * 0.36)} fill={url('ca')} />
    <ellipse cx={x} cy={n(y - r * 0.47)} rx={n(r * 0.68)} ry={n(r * 0.43)} fill={url('gl')} />
  </>
);

// ---------------------------------------------------------------- shared gradients
/** "offset colour [opacity]" stops; the leading numbers are the gradient vector. */
const LIN: Record<string, [string, string]> = {
  s: ['', '0 #ffffff,.42 #d3dade,.56 #a3adb5,.8 #c0c9cf,1 #f1f4f6'],
  k: ['', '0 #66727c,.4 #2a333a,.55 #10161a,1 #3c4851'],
  gl: ['', '0 #ffffff .95,.5 #ffffff .5,1 #ffffff .12'],
  bv: ['', '0 #ffffff .95,.5 #ffffff .6,1 #ffffff .22'],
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
  /** Silver sphere with a bright rim, and the light inside its cuts. */
  xs: ['.5 .5 .52 .37 .37', '0 #fcfefb,.24 #cdd7cc,.52 #9aa899,.76 #7e8c7d,.92 #bcc8bb,1 #edf3ec'],
  xg: ['.49 .4 .64 .485 .375', '0 #ffffee,.09 #f3fcb8,.24 #c9ee3c,.5 #72d82c,.8 #37b523,1 #258a1c'],
  ca: ['.5 .5 .5 .5 .5', '0 #ffffff .72,1 #ffffff 0'],
};
/** The light across the icons: plain below a wide arc, brighter above it. Same place on every icon. */
const DOME: Record<string, number> = { dm: 135.6, dl: 149 };
/** Media Center's orb and panes. */
const FLAG: Record<string, string> = { mc: '0 #f4ff9a,.35 #b9dc3e,.7 #6f9f27,1 #3f6a17', ml: '0 #f2f6e4 .85,1 #55703a .1', mr: '0 #ffcf3a,.55 #f4752a,1 #e2431c', mg: '0 #f6ffb0,.6 #b4dc36,1 #8fc321', mb: '0 #d4f3ff,.5 #4bb0ea,1 #1470c0', my: '0 #ffffc0,.5 #ffe72e,1 #f7a414' };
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
  ...Object.keys(DOME).map((k) => <radialGradient key={k} id={PRE + k} gradientUnits="userSpaceOnUse" cx="62" cy={DOME[k]} r="118">{stops('0 #ffffff 0,.984 #ffffff 0,1 #ffffff .44')}</radialGradient>),
  ...Object.keys(FLAG).map((k) => k === 'ml' ? <linearGradient key={k} id={PRE + k} x1="0" y1="0" x2="0" y2="1">{stops(FLAG[k])}</linearGradient>
    : <radialGradient key={k} id={PRE + k} cx={k === 'mc' ? '.5' : '.8'} cy={k === 'mc' ? '.9' : '.4'} r={k === 'mc' ? '.95' : '.8'}>{stops(FLAG[k])}</radialGradient>),
];
