// Icons, pad buttons and the emblem. The icons are the console's own (glyphs.ts); everything is drawn in code
// on a 64-unit grid. Mount <IconDefs/> once: gradients live there.
import * as React from 'react';
import { EXTRA } from './extra';
import { GLYPHS, type Glyph, type IconName } from './glyphs';
import { G, T, ball, defList, draw, f, gloss, isSmall, l, m, url, type El } from './kit';
import { at, band, cir, ell, rr } from './shapes';

export type { IconName };
export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

const frame = (w: number, h: number, box: string, dim: boolean | undefined, art: El, style?: React.CSSProperties): El => (
  <svg width={w} height={h} viewBox={box} aria-hidden="true" focusable="false" style={{ display: 'block', flex: 'none', overflow: 'visible', opacity: dim ? 0.5 : undefined, ...style }}>{art}</svg>
);

/** Mount once, near the root. Zero-sized rather than hidden: gradients inside display:none do not resolve. */
export const IconDefs = React.memo(function IconDefs(): React.ReactElement {
  return <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}><defs>{defList()}</defs></svg>;
});

// ---------------------------------------------------------------- icons
/** Hard shadow to the lower left, measured on the pictures in screen pixels, so it is as wide on every size. */
const castOf = (size: number): [number, number] => { const unit = 64 / size; return [Math.min(1.45, size * 0.042) * unit, Math.min(2.3, size * 0.066) * unit]; };
const PALE = 'var(--pale,#e4ece4)', FACE = 'var(--face,#fbfefb)', CAST = 'var(--cast,#17220f)', n2 = (v: number) => Math.round(v * 100) / 100;
function art({ d, face, soft, dark, line, turn, low, paint }: Glyph, size: number): El {
  const [x, y] = castOf(size), at = (part: string, fill: string, o?: number, dx = 0, dy = 0) => {
    const path = <path d={part} fill={fill} fillRule="evenodd" opacity={o} transform={turn}/>;
    return dx ? <g transform={`translate(${n2(-dx)} ${n2(dy)})`}>{path}</g> : path;
  };
  const cast = (part: string) => <>{at(part, CAST, 0.4, x * 1.25, y * 1.25)}{at(part, CAST, 0.62, x * 0.7, y * 0.7)}</>;
  return <>
    {d && <>{cast(d)}{at(d, PALE)}{at(d, url(low ? 'dl' : 'dm'))}</>}
    {soft && at(soft, CAST, 0.24)}{dark && at(dark, CAST, 0.86)}{line && <path d={line} fill="none" stroke={CAST} strokeWidth={n2(castOf(size)[1] * 0.72)} opacity=".62"/>}
    {face && <>{cast(face)}{at(face, FACE)}</>}
    {paint?.map(([fill, part]) => <React.Fragment key={part}>{at(part, fill[0] === '@' ? url(fill.slice(1)) : fill)}</React.Fragment>)}
  </>;
}
const drawn = new Map<string, El>();
/** Colours come from --pale, --face and --cast where it stands. `extra` names only exist for the exported files. */
export function Icon(p: { name: IconName | keyof typeof EXTRA; size?: number; dim?: boolean; style?: React.CSSProperties }): React.ReactElement {
  const s = p.size || 32, key = `${p.name}:${s}`; let el = drawn.get(key);
  if (!el) drawn.set(key, el = art((GLYPHS as Record<string, Glyph>)[p.name] ?? EXTRA[p.name as keyof typeof EXTRA] ?? GLYPHS.news, s));
  return frame(s, s, '0 0 64 64', p.dim, el, p.style);
}

// ---------------------------------------------------------------- pad buttons
type Btn = 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'menu' | 'view' | 'dpad' | 'guide' | 'quick';
const DISC = cir(32, 32, 27.5), PILL = rr(4, 12, 88, 40, 20), BUMPER = 'M9 50V30C9 19 17 12 30 12H81C85 12 88 15 88 19V44C88 48 86 50 82 50Z';
const CROSS = 'M25 12H39V25H52V39H39V52H25V39H12V25H25Z';
const L = 'V42.5H45', B = 'M54 21.5V42.5H62C70 42.5 70 32 62 32H54M61.5 32C68.5 32 68.5 21.5 61.5 21.5H54';
/** Outline and glyph strokes; letters are drawn, never typeset. */
const PAD: Record<Btn, [shape: string, glyph: string]> = {
  a: [DISC, 'M20.5 45L32 18L43.5 45M25 37H39'],
  b: [DISC, 'M24 18.5V44.5H33.5C43.5 44.5 43.5 31 33.5 31H24M33 31C41.5 31 41.5 18.5 33 18.5H24'],
  x: [DISC, 'M22 18.5L42 44.5M42 18.5L22 44.5'],
  y: [DISC, 'M21 18.5L32 32.5L43 18.5M32 32.5V45'],
  lb: [BUMPER, 'M32 21.5' + L + B], rb: [BUMPER, 'M28 42.5V21.5H37C45 21.5 45 32.5 37 32.5H28M37 32.5L43 42.5' + B],
  menu: [DISC, 'M22 24H42M22 32H42M22 40H42'], view: [DISC, 'M28 21.5H42.5V34.5M21.5 28.5H35.5V41.5H21.5Z'],
  dpad: [DISC, ''], guide: [PILL, ''], quick: [PILL, 'M28 32H28.01M48 32H48.01M68 32H68.01'],
};
const FLIP = 'matrix(-1 0 0 1 96 0)';
const pill = (inner: El): El => G(m('s', PILL), f('@bi', rr(8, 16, 80, 32, 16), 0.55), f('@s', rr(9.5, 17.5, 77, 29, 14.5)), gloss(rr(14, 18.5, 68, 11, 5.5), 0.8), inner);

function padArt(btn: Btn): El {
  const [shape, glyph] = PAD[btn], w = isSmall() ? 7 : 6;
  const mark = { a: 'g', b: 'r', x: 'b', y: 'a' }[btn as 'a'] as 'g' | undefined;
  if (mark) return G(ball(mark, 32, 32, 27.5, btn === 'a' ? 'gv' : undefined), T('translate(0 1.3)', l('#fff', glyph, w, 0.4)), l('#0b1210', glyph, w, 0.92));
  if (btn === 'lb' || btn === 'rb') {
    const body = G(m('s', shape), gloss('M12 29C13 20 20 14 30 14H81C84 14 86 16 86 19V26C60 31 34 31 12 29Z', 0.9));
    return G(btn === 'rb' ? T(FLIP, body) : body, T('translate(0 1.2)', l('#fff', glyph, 6, 0.9)), l('#29323a', glyph, w - 0.4));
  }
  if (btn === 'guide') return pill(T('translate(27.5 11) scale(.64)', sphereArt()));
  if (btn === 'quick') return pill(G(ball('g', 28, 32, 6), ball('g', 48, 32, 6), ball('g', 68, 32, 6)));
  if (btn === 'dpad') return G(m('s', DISC, 'br'), f('@bi', cir(32, 32, 24.5)), m('k', CROSS), gloss('M26.5 13.5H37.5V25H26.5ZM13.5 26.5H50.5V30H13.5Z', 0.55),
    f('#dfe6ea', 'M32 15L35.5 20H28.5ZM32 49L35.5 44H28.5ZM15 32L20 28.5V35.5ZM49 32L44 28.5V35.5Z'));
  return G(m('s', DISC), f('@bi', cir(32, 32, 23.5), 0.7), ball('k', 32, 32, 21.5), l('#fff', glyph, w - 2));
}
/** Inactive: a flat, colourless, see-through disc with a grey letter. */
function padDim(btn: Btn): El {
  const [shape, glyph] = PAD[btn], c = '#50595c';
  const disc = G(f('#f3f6f5', shape, 0.56), l('#fff', shape, 1.6, 0.35));
  return G(btn === 'rb' ? T(FLIP, disc) : disc,
    btn === 'dpad' ? f(c, CROSS, 0.8) : btn === 'guide' ? T('translate(48 32) scale(.6)', f(c, cir(0, 0, 27), 0.3), blades(c)) : l(c, glyph, btn === 'quick' ? 11 : btn === 'menu' || btn === 'view' ? 4.6 : isSmall() ? 6.4 : 5.6, 0.85));
}

export function PadButton(p: { btn: Btn; size?: number; dim?: boolean }): React.ReactElement {
  const s = p.size || 26, wide = PAD[p.btn][0] === PILL || PAD[p.btn][0] === BUMPER;
  const art = draw(`pad-${p.btn}${p.dim ? '-dim' : ''}`, s, () => (p.dim ? padDim(p.btn) : padArt(p.btn)));
  // Bumpers and pills use a 96x64 box so their height sits level with the round buttons.
  return wide ? frame(Math.round(s * 1.5), s, '0 0 96 64', false, art) : frame(s, s, '0 0 64 64', false, art);
}

// ---------------------------------------------------------------- emblem
/** Groove between two blades, drawn around 0,0: leaves the hub on a tangent and sweeps a third of a turn. */
const GROOVE = `M${at(8.2, 0)}A17.5 17.5 0 0 1 ${at(28.4, 98)}A24 24 0 0 0 ${at(8.2, 30)}Z`;
const each = (fn: () => El): El => G(...[0, 90, 180, 270].map((a) => T(`rotate(${a})`, fn())));
/** Flat pinwheel mark. */
function blades(c: string): El { return each(() => f(c, GROOVE)); }
/** Silver sphere cut into four curved blades around a hub, with green light coming out of the cuts. */
function orbArt(): El {
  return G(
    m('s', cir(32, 32, 29), 'so'), f('@br', cir(32, 32, 28), 0.45), f('@ca', ell(32, 50, 17, 7)),
    <g transform="translate(32 32)"><g>
      {f('#8fe21a', cir(0, 0, 14), 0.28)}
      {each(() => T('rotate(-13)', f('#4a565f', GROOVE, 0.3)))}{each(() => T('rotate(-6)', f('#4a565f', GROOVE, 0.3)))}
      {each(() => l('#7ddc10', GROOVE, 5, 0.3))}<g transform="translate(.7 1)">{each(() => l('#fff', GROOVE, 1.8, 0.9))}</g>{each(() => l('#1f3d08', GROOVE, 1.7))}
      {f('#1f3d08', cir(0, 0, 10))}{f('#a6ee2e', cir(0, 0, 9))}
      {each(() => G(f('#8ee01c', GROOVE), l('#f3ffc4', `M${at(9, 15)}A20 20 0 0 1 ${at(24, 85)}`, 1.4, 0.95)))}
      {f('#1f3d08', cir(0, 0, 7))}
    </g></g>,
    f('@so', cir(32, 32, 6)), f('#fff', ell(31, 29.6, 2.8, 1.7), 0.9),
    gloss('M8 28C9.5 14.5 19.5 6 32 6S54.5 14.5 56 28C47 20 17 20 8 28Z', 0.6),
  );
}
/** The X sphere: four curved cuts that let the green light out. */
const CUTS = 'M12.6 9.8C19.4 8.1 26.2 10.3 31.3 14.3C36.4 10.3 43.3 8.1 50.1 9.8C45.8 12.4 41.6 16.2 38 20.5C45.8 28.6 52.2 39.7 54.2 50.8C48.4 40.5 40.7 32 31.3 25.4C22.8 32 15.1 40.5 9.6 50.8C11.3 39.7 16.8 28.6 25 20.5C21.1 16.2 16.8 12.4 12.6 9.8Z';
function sphereArt(): El {
  return G(
    f('#0c1a0a', cir(32, 32, 31), 0.34), f('#33452f', cir(32, 32, 29.6)), f('@xs', cir(32, 32, 28.8)), f('@ca', ell(25, 23, 12, 11), 0.9), f('@ca', ell(35, 55, 17, 5), 0.8),
    l('#1d5512', CUTS, 2.6, 0.75), f('@xg', CUTS), l('#fbffd8', 'M29 27.6C22.4 33 16.4 39.4 12 46.4M33.8 27.6C41 33 47 39.6 51.6 46.6', 1.3, 0.62), f('@ca', ell(31.4, 23, 6.5, 5.5)),
    gloss('M9 25C11.5 13.5 20.5 6.6 32 6.6S52.5 13.5 55 25C46 17.5 18 17.5 9 25Z', 0.3),
  );
}
/** Which emblem the orb shows. */
export const Brand = React.createContext<'xbox' | 'plain'>('xbox');
const emblem = (brand: 'xbox' | 'plain') => (brand === 'xbox' ? sphereArt() : orbArt());
export function Orb(p: { size?: number }): React.ReactElement {
  const s = p.size || 48, brand = React.useContext(Brand);
  return frame(s, s, '0 0 64 64', false, draw(`orb-${brand}`, s, () => emblem(brand)));
}

// ---------------------------------------------------------------- ring light
/** Arc start angles by quadrant: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. */
const QUAD = [180, 270, 90, 0];
/** `level` fills clockwise from the top. */
const CLOCK = [1, 3, 2, 0];
/** Dark ring of four segments split by a cross-shaped gap, our emblem in the middle. */
export function RingLight(p: { size?: number; quadrant?: 0 | 1 | 2 | 3; level?: number }): React.ReactElement {
  const brand = React.useContext(Brand), s = p.size || 64, gap = 9, span = 90 - gap * 2;
  const lit = (q: number) => (p.level === undefined ? (p.quadrant === q ? 1 : 0) : Math.max(0, Math.min(1, p.level * 4 - CLOCK.indexOf(q))));
  return frame(s, s, '0 0 64 64', false, G(
    draw('ring-base', s, () => G(
      f('#0b0e0c', cir(32, 32, 31.5)), l('#fff', cir(32, 32, 30.8), 0.9, 0.22),
      ...QUAD.map((a) => G(f('#5f6764', band(32, 32, 22, 29.4, a + gap, a + 90 - gap)), f('#8e9693', band(32, 32, 27, 28.8, a + gap + 1, a + 89 - gap), 0.75))),
    )),
    ...QUAD.map((a, q) => {
      const v = lit(q), b = a + gap + span * v;
      if (v <= 0) return null;
      return G(l('#46f03c', band(32, 32, 23, 28.4, a + gap + 1.5, b), 4.5, 0.35), f('#2fce2c', band(32, 32, 22, 29.4, a + gap, b)), f('#6dfa58', band(32, 32, 23.6, 28.4, a + gap, b)), f('#e2ffd2', band(32, 32, 26, 27.6, a + gap, b), 0.85));
    }),
    draw(`ring-cap-${brand}`, s, () => T('translate(12.8 12.8) scale(.6)', emblem(brand))),
  ));
}
