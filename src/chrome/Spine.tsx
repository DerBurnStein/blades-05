// The white metal edge of a blade, drawn on a 110x800 grid and stretched to the stage height.
// `side` is the stack it rests in: blades on the left bow ")" and on the right "(", so a blade
// flips its curve while it travels. Paths are CSS `d` values, which lets the browser glide them
// from one shape to the next with the blade's own timing; only what changes is ever redrawn.
import * as React from 'react';
import { alpha, BLADES, GEOMETRY, mix, type BladeDef, type BladeId } from '../config/theme';

export type SpineSide = 'l' | 'r';
const { bow: BOW, face: FACE, page: PAGE } = GEOMETRY;
const WIDTH = 110, n = (v: number) => +v.toFixed(1);

/** x of a line `x` px into the spine at height `y`. */
const at = (x: number, y: number, s: SpineSide) => { const t = y / 800, k = 4 * t * (1 - t) * BOW; return n(x + (s === 'l' ? k : BOW - k)); };
/** Follows the bow from y0 to y1 as one quadratic, starting where the pen is. */
function along(x: number, s: SpineSide, y0: number, y1: number) {
  const mid = (y0 + y1) / 2, c = 2 * at(x, mid, s) - (at(x, y0, s) + at(x, y1, s)) / 2;
  return `Q${n(c)} ${n(mid)} ${at(x, y1, s)} ${n(y1)}`;
}
const line = (x: number, s: SpineSide) => `M${at(x, 0, s)} 0${along(x, s, 0, 800)}`;
const strip = (x0: number, x1: number, s: SpineSide) => `${line(x0, s)}L${at(x1, 800, s)} 800${along(x1, s, 800, 0)}Z`;

/** The step in the metal that makes the label tab. `drop` lowers its shoulder. */
function step(s: SpineSide, drop: number, closed: boolean) {
  const flip = (x: number) => (s === 'l' ? x : FACE - x), I = flip(FACE + (closed && s === 'l' ? 16 : 1)), J = flip(FACE - 3), O = flip(5), dir = s === 'l' ? 1 : -1;
  const top = 128 + drop, low = 498 + drop * 0.35, end = low + 100, X = (x: number, y: number) => `${at(x, y, s)} ${n(y)}`;
  const run = `${X(J, 0)}${along(J, s, 0, top - 15)}Q${X(J, top)} ${X(J - 15 * dir, top)}L${X(O + 10 * dir, top + 1)}Q${X(O, top + 1)} ${X(O, top + 11)}`
    + `${along(O, s, top + 11, low)}C${X(O, low + 38)} ${X(J, end - 46)} ${X(J, end)}${along(J, s, end, 800)}`;
  return closed ? `M${X(I, 0)}L${run}L${X(I, 800)}${along(I, s, 800, 0)}Z` : `M${run}`;
}
/** How far the tab's shoulder sits below the active one, by distance from it. */
const drop = (s: SpineSide, d: number) => (d === 0 ? 0 : (s === 'l' ? 26 : 37) + 11.5 * (d - 1));

// Soft shadows that follow the curve: a bow this shallow is an arc of a very large circle, so
// one radial gradient around its centre shades the whole edge.
const REACH = 26, EASED = [[0, 0], [0.3, 0.05], [0.55, 0.17], [0.76, 0.38], [0.9, 0.62], [1, 0.8]];
function Shadow({ id, x, bow, bulge, out, color }: { id: string; /** The edge at top and bottom. */ x: number; bow: number; bulge: 'l' | 'r'; /** Falls away to this side. */ out: 'l' | 'r'; color?: string }) {
  const R = (400 * 400 + bow * bow) / (2 * bow), far = bulge !== out, edge = bulge === 'r' ? x + bow : x - bow, cx = bulge === 'r' ? edge - R : edge + R;
  const r = far ? R : R + REACH, stop = (t: number) => (far ? R - REACH * (1 - t) : R + REACH * (1 - t)) / r;
  return <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy="400" r={r}>
    {(far ? EASED : [...EASED].reverse()).map(([t, o]) => <stop key={t} offset={stop(t)} stopColor={color} stopOpacity={o}/>)}</radialGradient>;
}
const SHINE = (() => { const X = (x: number, y: number) => `${at(x, y, 'l')} ${y}`;
  return [`M${X(8, 236)}L${X(8, 146)}Q${X(9, 137)} ${X(18, 136)}L${X(40, 134)}C${X(40, 180)} ${X(26, 220)} ${X(8, 236)}Z`, `M${X(7, 500)}C${X(7, 540)} ${X(43, 556)} ${X(43, 612)}C${X(46, 556)} ${X(34, 504)} ${X(7, 500)}Z`]; })();
const CAST = { l: strip(-REACH - 2, 0.6, 'l'), r: strip(-REACH - 2, 0.6, 'r') }, FOLD = strip(0, REACH + 2, 'r'), SEAM = strip(PAGE, PAGE + REACH + 2, 'l');

const path = (d: string) => ({ d: `path("${d}")` }) as React.CSSProperties;
/** The step of the side an edge is not on waits in the shape next to the open blade. */
const waiting = { l: drop('l', 1), r: drop('r', 1) };

/** One blade's edge. `index` is the blade that is open: its light falls on the metal. */
export const Spine = React.memo(function Spine({ i, index, order, blade, H }: { i: number; index: number; order: BladeId[]; blade: BladeDef; H: number }) {
  const side: SpineSide = i <= index ? 'l' : 'r', distance = Math.abs(i - index), active = distance === 0, low = drop(side, distance), open = order[index], id = `b5-tab-${blade.id}`, body = path(strip(0, 60, side));
  return <><svg className="b5-spine" data-active={active} data-side={side} data-near={side === 'r' && distance === 1} viewBox={`0 0 ${WIDTH} 800`} preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={blade.color.head[1]}/><stop offset=".2" stopColor={blade.color.tab}/><stop offset=".62" stopColor={blade.color.tab}/><stop offset="1" stopColor={blade.color.foot[0]}/></linearGradient></defs>
    <path className="sp-cast-l" d={CAST.l} fill="url(#b5-cast-l)"/><path className="sp-cast-r" d={CAST.r} fill={`url(#b5-cast-r-${open})`}/>
    <path className="sp-floor" style={{ ...body, fill: reflection(open) }}/><path fill="url(#b5-metal)" style={body}/>
    {(['l', 'r'] as const).map(s => { const own = s === side ? low : waiting[s], tab = path(step(s, own, true)), rim = path(step(s, own, false));
      return <g key={s} className="sp-step" data-on={s === side}>
        <path className="sp-tab" style={tab}/>
        {s === 'l' && <><path className="sp-tint" fill={`url(#${id})`} style={tab}/><path className="sp-shine" d={SHINE[0]} fill="url(#b5-shine)"/><path className="sp-shine" d={SHINE[1]} fill="url(#b5-shine-low)"/></>}
        <path className="sp-lip" style={rim} transform={`translate(${s === 'l' ? -1.6 : 1.6} -1.2)`}/>
        <path className="sp-line" style={active && s === 'l' ? { ...rim, stroke: blade.color.tab } : rim}/>
      </g>; })}
    <path className="sp-fold" d={FOLD}/><path className="sp-seam" d={SEAM} fill={`url(#b5-seam-${open})`}/>
    <path className="sp-edge" style={path(line(PAGE, side))}/><path className="sp-rim" style={path(line(0.6, side))}/>
  </svg>
  <span style={{ transform: `translate(${side === 'l' ? 26 : 14}px,${(low * H) / 800}px) rotate(${side === 'l' ? -2.4 : 2.4}deg)`, color: active ? alpha(blade.color.ink, 0.62) : undefined }}>{blade.spine.toLowerCase()}</span></>;
});
/** Shows one of its children and cross-fades when that changes. */
const Fades = ({ index, children }: { index: number; children: React.ReactElement[] }) => <>{children.map((c, j) => <div key={c.key} className="b5-shape" data-on={j === index}>{c}</div>)}</>;

/** The last sheet on the right. Next to an open page it shows its rounded edge. */
export const RightRail = React.memo(function RightRail({ index, order }: { index: number; order: BladeId[] }) {
  const shapes = React.useMemo(() => order.map((open, j) => { const near = j === order.length - 1;
    return <svg key={open} className="b5-spine" data-side="r" viewBox="0 0 150 800" preserveAspectRatio="none" aria-hidden="true" style={{ width: 150 }}>
      {near && <path d={CAST.r} fill={`url(#b5-cast-r-${open})`}/>}<path d={strip(0, 150, 'r')} fill={`url(#b5-rail-${open})`}/>{!near && <path className="sp-fold" d={FOLD}/>}
      {near && <g fill="#24262a"><path d={strip(0, 5, 'r')} opacity=".5"/><path d={strip(9, 15, 'r')} opacity=".34"/><path d={strip(12, 15, 'r')} opacity=".5"/></g>}
      <path className="sp-rim" d={line(0.6, 'r')}/>
    </svg>; }), [order]);
  return <Fades index={index}>{shapes}</Fades>;
});
/** The sliver of floor left of the first blade. */
export const LeftRail = React.memo(function LeftRail({ index, order }: { index: number; order: BladeId[] }) {
  return <Fades index={index}>{order.map(open => <i key={open} style={{ background: `linear-gradient(180deg,#fff0 58%,${reflection(open)})` }}/>)}</Fades>;
});
/** How a page's lower light tints the metal around it. */
const reflection = (id: BladeId) => mix(BLADES[id].color.page[2], '#ffffff', 0.74);

export const SpineDefs = React.memo(function SpineDefs() {
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    <Shadow id="b5-cast-l" x={0} bow={BOW} bulge="r" out="l"/><Shadow id="b5-fold" x={BOW} bow={BOW} bulge="l" out="r"/>
    <Shadow id="b5-well" x={48} bow={31} bulge="l" out="l"/><Shadow id="b5-well-r" x={48} bow={31} bulge="l" out="r"/>
    {(Object.keys(BLADES) as BladeId[]).map(id => { const { ink } = BLADES[id].color, floor = reflection(id); return <React.Fragment key={id}>
      <Shadow id={`b5-cast-r-${id}`} x={BOW} bow={BOW} bulge="l" out="l" color={ink}/><Shadow id={`b5-seam-${id}`} x={PAGE} bow={BOW} bulge="r" out="r" color={ink}/>
      <linearGradient id={`b5-rail-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff"/><stop offset=".45" stopColor="#fefefe"/><stop offset=".7" stopColor="#e9e9ea"/><stop offset="1" stopColor={floor}/></linearGradient></React.Fragment>; })}
    <linearGradient id="b5-metal" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
    <linearGradient id="b5-tab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9dbdc"/><stop offset=".22" stopColor="#c6cacc"/><stop offset=".45" stopColor="#dfe0e2"/><stop offset=".7" stopColor="#d9dbdd"/><stop offset="1" stopColor="#c3c8c6"/></linearGradient>
    <linearGradient id="b5-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".6"/><stop offset="1" stopColor="#fff" stopOpacity=".04"/></linearGradient>
    <linearGradient id="b5-shine-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".4"/><stop offset=".5" stopColor="#fff" stopOpacity=".62"/><stop offset="1" stopColor="#fff" stopOpacity="0"/></linearGradient>
  </defs></svg>;
});

// ─── side panel frame ───
// Brushed metal that ends in a curved black seam, a tube and a wider handle around the ring light.
const seam = (y: number) => { const t = y / 800; return 48 - 31 * 4 * t * (1 - t); };
const by = (x: number, y: number) => `${n(seam(y) + x)} ${n(y)}`;
const curve = (x: number, y0: number, y1: number) => { const mid = (y0 + y1) / 2; return `Q${n(2 * (seam(mid) + x) - (seam(y0) + seam(y1) + 2 * x) / 2)} ${n(mid)} ${by(x, y1)}`; };
const ribbon = (a: number, b: number) => `M${by(a, 0)}${curve(a, 0, 800)}L${by(b, 800)}${curve(b, 800, 0)}Z`;
const HANDLE = `M${by(13, 0)}${curve(13, 0, 80)}Q${by(13, 97)} ${by(29, 97)}L${by(39, 97)}Q${by(49, 97)} ${by(49, 109)}${curve(51, 109, 530)}C${by(50, 566)} ${by(20, 570)} ${by(17, 618)}${curve(13, 618, 800)}`;
export const PanelFrame = React.memo(() => <svg className="b5-frame-edge" viewBox="0 0 120 800" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="b5-tube" x1="0" x2="1"><stop offset="0" stopColor="#6d716c"/><stop offset=".4" stopColor="#f1f2f0"/><stop offset="1" stopColor="#7c807b"/></linearGradient>
    <linearGradient id="b5-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dcddda"/><stop offset=".5" stopColor="#cfd0cd"/><stop offset="1" stopColor="#c0c3bd"/></linearGradient>
  </defs>
  <path d={ribbon(12, 31)} fill="#b9bcb7"/><path d={ribbon(17, 23)} fill="#8a8e88"/><path d={ribbon(23, 29)} fill="#e6e7e4"/><path d={ribbon(29.6, 31)} fill="#5e625c"/>
  <path d={`${HANDLE}L${by(0, 800)}${curve(0, 800, 0)}Z`} fill="url(#b5-steel)"/>
  <path d={HANDLE} fill="none" stroke="#f2f3f0" strokeWidth="6.5"/><path d={HANDLE} fill="none" stroke="#7e827c" strokeWidth="3.6"/><path d={HANDLE} fill="none" stroke="#b4b7b1" strokeWidth="1.2"/>
  <path d={ribbon(-28, 0)} fill="url(#b5-well)" opacity=".8"/><path d={ribbon(0, 28)} fill="url(#b5-well-r)" opacity=".34"/><path d={ribbon(-1.6, 1.4)} fill="#0d0f0c"/>
</svg>);
