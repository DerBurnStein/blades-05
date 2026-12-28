// The console's list: rows ruled straight onto the page and one strip of light that glides
// between them. Beside the strip a raised edge curves away above and below, so the selected
// row reads as joined to the text on its right. The list itself scrolls on a spring that keeps
// its speed while the d-pad is held. Only rows near the viewport are mounted, so a library of
// thousands costs the same as ten.
import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon, type IconName } from '../icons/icons';

export interface Row {
  id: string;
  label: string;
  icon?: IconName;
  /** Small picture instead of an icon (cover art, avatar). */
  thumb?: React.ReactNode;
  /** Right-aligned text. */
  value?: string;
  /** 0..1 shows a glossy bar under the label (downloads, sliders). */
  bar?: number | null;
  /** Switch at the right. */
  on?: boolean;
  dim?: boolean;
}

/** `moved` hears about every scroll position in the frame it happens. */
function useSpringScroll(ref: React.RefObject<HTMLDivElement | null>, target: number, animate: boolean, moved: (top: number) => void) {
  const spring = useRef({ v: 0, raf: 0, to: target });
  useLayoutEffect(() => {
    const el = ref.current, view = el?.ownerDocument.defaultView;
    if (!el || !view) return;
    const s = spring.current, go = (y: number) => { el.scrollTop = y; moved(el.scrollTop); }; s.to = target;
    if (!animate) { view.cancelAnimationFrame(s.raf); s.raf = 0; s.v = 0; go(target); return; }
    if (s.raf) return; // already moving: it just heads for the new target
    let pos = el.scrollTop, last = view.performance.now();
    if (Math.abs(pos - target) < 0.4) return;
    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
      // Slightly under critical damping: a hint of glide, no visible bounce.
      s.v += (240 * (s.to - pos) - 28 * s.v) * dt; pos += s.v * dt;
      if (Math.abs(s.to - pos) < 0.4 && Math.abs(s.v) < 6) { go(s.to); s.v = 0; s.raf = 0; return; }
      go(pos); s.raf = view.requestAnimationFrame(step);
    };
    s.raf = view.requestAnimationFrame(step);
  }, [target, animate]);
  useEffect(() => () => { const s = spring.current; ref.current?.ownerDocument.defaultView?.cancelAnimationFrame(s.raf); s.raf = 0; }, []);
  /** A finger or wheel takes over. */
  return () => { const s = spring.current; ref.current?.ownerDocument.defaultView?.cancelAnimationFrame(s.raf); s.raf = 0; s.v = 0; };
}

export interface ListProps {
  rows: Row[]; sel: number; focused?: boolean; height: number; rowHeight: number; animate: boolean;
  onPick(i: number): void; label: string; empty?: string;
  /** No raised edge: the list has nothing beside it. */ plain?: boolean;
  /** Full-colour icons (side panels). */ tone?: 'full' | 'pale';
}
export function RecessedList({ rows, sel, focused = true, height, rowHeight, animate, onPick, label, empty, plain, tone = 'pale' }: ListProps) {
  const box = useRef<HTMLDivElement>(null), shift = useRef<HTMLDivElement>(null), edge = useRef<HTMLDivElement>(null);
  const visible = Math.max(1, Math.floor((height - 3) / rowHeight)), shown = Math.min(rows.length, visible), view = shown * rowHeight;
  const total = rows.length * rowHeight, room = Math.max(0, total - view);
  // Keep one row of context above and below the selection.
  const top = useRef(0), y = sel * rowHeight, pad = visible > 3 ? rowHeight : 0;
  if (y - pad < top.current) top.current = y - pad;
  else if (y + rowHeight + pad > top.current + view) top.current = y + rowHeight + pad - view;
  top.current = Math.max(0, Math.min(room, top.current));
  const follow = (at: number) => { const t = `translate3d(0,${-at}px,0)`; if (shift.current) shift.current.style.transform = t; if (edge.current) edge.current.style.transform = t; };
  const release = useSpringScroll(box, top.current, animate, follow);
  const [first, setFirst] = useState(() => Math.floor(top.current / rowHeight));
  const from = Math.max(0, Math.min(first, rows.length - visible) - 6), to = Math.min(rows.length, Math.max(first, 0) + visible + 7);
  if (!rows.length) return <div className="b5-list-empty" style={{ height }}>{empty ?? 'Nothing here yet.'}</div>;
  const glide = { transform: `translate3d(0,${y}px,0)` };
  return <div className="b5-list" style={{ height: view + 2, '--row': `${rowHeight}px` } as React.CSSProperties} data-focused={focused} data-plain={plain} data-first={sel === 0} data-last={sel === rows.length - 1}>
    <div className="b5-lane"><div ref={shift}><div className="b5-strip" style={glide}/></div></div>
    {!plain && <div className="b5-ledge"><div ref={edge}><div className="b5-ledge-at" style={glide}><i data-end="up"/><i data-end="down"/></div></div></div>}
    <div ref={box} className="b5-list-scroll" role="listbox" aria-label={label} onScroll={e => { const at = e.currentTarget.scrollTop; follow(at); setFirst(Math.floor(at / rowHeight)); }}
      onWheel={release} onTouchStart={release}>
      <div className="b5-rows" style={{ height: total }}>
        {rows.slice(from, to).map((r, k) => {
          const i = from + k;
          return <div key={r.id} className="b5-row" role="option" aria-selected={i === sel} data-over={i === sel - 1} data-dim={r.dim} onClick={() => onPick(i)} style={{ top: i * rowHeight }}>
            {r.thumb ?? (r.icon && <span className="b5-row-icon"><Icon name={r.icon} size={Math.round(rowHeight * 0.68)} dim={r.dim} tone={tone}/></span>)}
            <span className="b5-row-main"><span className="b5-row-label">{r.label}</span>
              {typeof r.bar === 'number' && <Bar value={r.bar}/>}</span>
            {r.value && <span className="b5-row-value">{r.value}</span>}
            {r.on !== undefined && <span className="b5-switch" data-on={r.on}><i/></span>}
          </div>;
        })}
      </div>
    </div>
    {first > 0 && <More up/>}
    {(first + visible) * rowHeight < total - 2 && <More/>}
  </div>;
}

const More = ({ up }: { up?: boolean }) => <svg className="b5-more" data-end={up ? 'top' : 'bottom'} width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
  <path d={up ? 'M13 2L23.5 13H2.5Z' : 'M13 14L23.5 3H2.5Z'}/></svg>;

export const Bar = ({ value, wide }: { value: number; wide?: boolean }) =>
  <span className="b5-bar" data-wide={wide}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }}/></span>;
