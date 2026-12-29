// The console's list: rows ruled straight onto the page and one strip of light that glides
// between them. Beside the strip a raised edge curves away above and below, so the selected
// row reads as joined to the text on its right. The list itself scrolls on a spring that keeps
// its speed while the d-pad is held. The spring is worked out in full when a key goes down and
// handed to the compositor, so nothing has to run per frame. Only rows near the viewport are
// mounted, so a library of thousands costs the same as ten.
import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../icons/icons';

export interface Row {
  id: string;
  label: string;
  icon?: IconName;
  /** Small picture instead of an icon (cover art, avatar). */
  thumb?: React.ReactNode;
  /** Second line, for tall rows. */
  sub?: string;
  /** Right-aligned text. */
  value?: string;
  /** Small picture in front of it. */
  badge?: IconName;
  /** 0..1 shows a glossy bar under the label (downloads, sliders). */
  bar?: number | null;
  /** Switch at the right. */
  on?: boolean;
  dim?: boolean;
}

// Slightly under critical damping (stiffness 240, damping 28): a hint of glide, no visible bounce.
const PULL = 14, SWING = Math.sqrt(240 - PULL * PULL);
/** Distance from the target and speed, `t` seconds after leaving `d` away at speed `v`. */
const spring = (d: number, v: number, t: number): [number, number] => {
  const e = Math.exp(-PULL * t), c = Math.cos(SWING * t), s = Math.sin(SWING * t);
  return [e * (d * c + ((v + PULL * d) / SWING) * s), e * (v * c - ((PULL * v + 240 * d) / SWING) * s)];
};
const FRAME = 1 / 60, offset = (y: number) => `translate3d(0,${y}px,0)`;

interface Glide { to: number; d: number; v: number; runs: Animation[] }
/**
 * Scrolls `box` to `target`. The scroll position itself jumps there at once; the rows (and the
 * strip and edge, which live outside the scroller) then travel the difference as animations.
 */
function useGlide(target: number, animate: boolean) {
  const box = useRef<HTMLDivElement>(null), rows = useRef<HTMLDivElement>(null), shift = useRef<HTMLDivElement>(null), edge = useRef<HTMLDivElement>(null);
  const glide = useRef<Glide>({ to: target, d: 0, v: 0, runs: [] });
  /** Where the list appears to be right now, and how fast it moves. */
  const now = (): [number, number] => {
    const g = glide.current, run = g.runs[0];
    if (!run || run.playState === 'finished') return [g.to, 0];
    const [d, v] = spring(g.d, g.v, Number(run.currentTime ?? 0) / 1000);
    return [g.to + d, v];
  };
  const place = (y: number) => { for (const el of [shift.current, edge.current]) if (el) el.style.transform = offset(-y); };
  const settle = (y: number) => { const g = glide.current; g.runs.forEach(a => a.cancel()); g.runs = []; g.to = y; g.d = g.v = 0; if (box.current) box.current.scrollTop = y; place(y); };
  useLayoutEffect(() => {
    const el = box.current, g = glide.current;
    if (!el) return;
    if (!g.runs.length && g.to === target && Math.abs(el.scrollTop - target) < 1) return place(target);
    const [pos, v] = g.runs.length ? now() : [g.to, 0];
    settle(target);
    if (!animate || !el.animate || (Math.abs(pos - target) < 0.4 && Math.abs(v) < 6)) return;
    const path: number[] = [];
    for (let t = 0; t < 1.2; t += FRAME) { const [d, speed] = spring(pos - target, v, t); if (Math.abs(d) < 0.4 && Math.abs(speed) < 6) break; path.push(d); }
    path.push(0);
    const go = (on: HTMLElement | null, f: (d: number) => number) => on?.animate(path.map(d => ({ transform: offset(f(d)) })), { duration: (path.length - 1) * FRAME * 1000, easing: 'linear' });
    g.d = pos - target; g.v = v;
    g.runs = [go(rows.current, d => -d), go(shift.current, d => -(target + d)), go(edge.current, d => -(target + d))].filter((a): a is Animation => !!a);
  }, [target, animate]);
  useEffect(() => () => { glide.current.runs.forEach(a => a.cancel()); glide.current.runs = []; }, []);
  return { box, rows, shift, edge, now, place, /** A finger or wheel takes over where the list is. */ release: () => { if (glide.current.runs.length) settle(now()[0]); } };
}

export interface ListProps {
  rows: Row[]; sel: number; focused?: boolean; height: number; rowHeight: number; animate: boolean;
  onPick(i: number): void; label: string; empty?: string;
  /** No raised edge: the list has nothing beside it. */ plain?: boolean;
}
export function RecessedList({ rows, sel, focused = true, height, rowHeight, animate, onPick, label, empty, plain }: ListProps) {
  const visible = Math.max(1, Math.floor((height - 3) / rowHeight)), shown = Math.min(rows.length, visible), view = shown * rowHeight;
  const total = rows.length * rowHeight, room = Math.max(0, total - view);
  // Keep one row of context above and below the selection. Only a new selection moves the list,
  // so a finger can scroll it anywhere.
  const top = useRef(0), seen = useRef(''), key = `${sel}:${view}`, y = sel * rowHeight, pad = visible > 3 ? rowHeight : 0, [, redraw] = useState(0);
  if (seen.current !== key || top.current > room) {
    if (y - pad < top.current) top.current = y - pad;
    else if (y + rowHeight + pad > top.current + view) top.current = y + rowHeight + pad - view;
    top.current = Math.max(0, Math.min(room, top.current)); seen.current = key;
  }
  const { box, rows: sheet, shift, edge, now, place, release } = useGlide(top.current, animate);
  const pick = useRef(onPick); pick.current = onPick;
  /** Touch and wheel; the scrolling done here for a key is already where `top` says. */
  const scrolled = (at: number) => { if (Math.abs(at - top.current) < 1) return; const before = Math.floor(top.current / rowHeight); top.current = at; place(at); if (Math.floor(at / rowHeight) !== before) redraw(n => n + 1); };
  // Mounted: everything between where the list still appears to be and where it is going.
  const first = Math.floor(top.current / rowHeight), away = Math.max(first - 16, Math.min(first + 16, Math.floor(now()[0] / rowHeight)));
  const from = Math.max(0, Math.min(first, away) - 4), to = Math.min(rows.length, Math.max(first, away) + visible + 5);
  if (!rows.length) return <div className="b5-list-empty" style={{ height }}>{empty ?? 'Nothing here yet.'}</div>;
  const glide = { transform: offset(y) };
  return <div className="b5-list" style={{ height: view + 2, '--row': `${rowHeight}px` } as React.CSSProperties} data-focused={focused} data-plain={plain} data-first={sel === 0} data-last={sel === rows.length - 1}>
    <div className="b5-lane"><div ref={shift}><div className="b5-strip" style={glide}/></div></div>
    {!plain && <div className="b5-ledge"><div ref={edge}><div className="b5-ledge-at" style={glide}><i data-end="up"/><i data-end="down"/></div></div></div>}
    <div ref={box} className="b5-list-scroll" role="listbox" aria-label={label} onScroll={e => scrolled(e.currentTarget.scrollTop)}
      onWheel={release} onTouchStart={release}>
      <div ref={sheet} className="b5-rows" style={{ height: total }}>
        {rows.slice(from, to).map((r, k) => <Line key={r.id} row={r} i={from + k} at={from + k === sel ? 'on' : from + k === sel - 1 ? 'over' : ''} rowHeight={rowHeight} pick={pick}/>)}
      </div>
    </div>
    {first > 0 && <More up/>}
    {(first + visible) * rowHeight < total - 2 && <More/>}
  </div>;
}

type Element = React.ReactElement<Record<string, unknown>>;
const sameThumb = (a: React.ReactNode, b: React.ReactNode) => a === b || (React.isValidElement(a) && React.isValidElement(b) && a.type === b.type && Object.entries((b as Element).props).every(([k, v]) => (a as Element).props[k] === v));
const sameRow = (a: Row, b: Row) => a === b || (a.id === b.id && a.label === b.label && a.icon === b.icon && a.value === b.value && a.sub === b.sub && a.badge === b.badge && a.bar === b.bar && a.on === b.on && a.dim === b.dim && sameThumb(a.thumb, b.thumb));
interface LineProps { row: Row; i: number; /** The selected row, or the one above it. */ at: 'on' | 'over' | ''; rowHeight: number; pick: { current: (i: number) => void } }
/** One row. Moving the highlight only draws the rows it leaves and reaches. */
const Line = React.memo(function Line({ row: r, i, at, rowHeight, pick }: LineProps) {
  return <div className="b5-row" role="option" aria-selected={at === 'on'} data-over={at === 'over'} data-dim={r.dim} onClick={() => pick.current(i)} style={{ top: i * rowHeight }}>
    {r.thumb ?? (r.icon && <span className="b5-row-icon"><Icon name={r.icon} size={Math.round(rowHeight * 0.76)} dim={r.dim}/></span>)}
    <span className="b5-row-main"><span className="b5-row-label">{r.label}</span>{r.sub && <small>{r.sub}</small>}
      {typeof r.bar === 'number' && <Bar value={r.bar}/>}</span>
    {r.badge && <span className="b5-row-badge"><Icon name={r.badge} size={Math.round(rowHeight * 0.76)}/></span>}
    {r.value && <span className="b5-row-value">{r.value}</span>}
    {r.on !== undefined && <span className="b5-switch" data-on={r.on}><i/></span>}
  </div>;
}, (a, b) => a.i === b.i && a.at === b.at && a.rowHeight === b.rowHeight && sameRow(a.row, b.row));

const More = ({ up }: { up?: boolean }) => <svg className="b5-more" data-end={up ? 'top' : 'bottom'} width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
  <path d={up ? 'M13 2L23.5 13H2.5Z' : 'M13 14L23.5 3H2.5Z'}/></svg>;

export const Bar = ({ value, wide }: { value: number; wide?: boolean }) =>
  <span className="b5-bar" data-wide={wide}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }}/></span>;
