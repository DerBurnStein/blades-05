// Full-screen page: list on the left, preview on the right, optional tabs on LB / RB.
import * as React from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { App, InputSlot } from '../app';
import { clamp } from '../app';
import { Legend, type LegendItem } from '../components/Chrome';
import { useRested } from '../components/Art';
import { RecessedList, type Row } from '../components/RecessedList';
import { GEOMETRY } from '../config/theme';
import { PadButton } from '../icons/icons';

export interface ListPageProps {
  app: App; slot: InputSlot; back(): void;
  /** Remembers the selection under this name. */ id: string;
  title: string; rows: Row[]; empty?: string;
  /** Right-hand column. Without it the list runs the full width. */ preview?(i: number): React.ReactNode;
  /** A game's picture across the top. */ band?: React.ReactNode;
  /** A picture across the top. The rows are then twice as high and left / right change the tab. */ hero?: React.ReactNode;
  /** Buttons that do the same on every row, and without any. */ x?: { label: string; run(): void }; y?: { label: string; run(): void };
  onA?(i: number): void; aLabel?: string | ((i: number) => string);
  onX?(i: number): void; xLabel?: string;
  onY?(i: number): void; yLabel?: string;
  onAdjust?(i: number, dir: -1 | 1): boolean;
  onEnd?(): void;
  tabs?: { names: string[]; index: number; set(i: number): void };
}
export function ListPage(p: ListPageProps) {
  const { app, rows, tabs } = p, key = `${p.id}:${tabs?.index ?? ''}`;
  const [, redraw] = useState(0);
  const sel = clamp(app.memory.get(key) ?? 0, 0, Math.max(0, rows.length - 1));
  const select = (n: number) => { app.memory.set(key, n); redraw(x => x + 1); if (n >= rows.length - 3) p.onEnd?.(); };
  const rested = clamp(useRested(sel), 0, Math.max(0, rows.length - 1));
  const tab = (d: number) => {
    const n = clamp((tabs?.index ?? 0) + d, 0, (tabs?.names.length ?? 1) - 1);
    if (!tabs || n === tabs.index) return app.play('error');
    app.play('move'); tabs.set(n);
  };
  // The open tab always stands at the left end of the list; the others slide past it.
  const strip = useRef<HTMLDivElement>(null), open = tabs?.index, names = tabs?.names.join();
  useLayoutEffect(() => { const box = strip.current, el = box?.children[open ?? 0] as HTMLElement | undefined; if (box && el) box.style.transform = `translate3d(${179 - el.offsetLeft}px,0,0)`; }, [open, names]);
  p.slot.current = press => {
    const { btn, repeat } = press, d = btn === 'up' || btn === 'left' || btn === 'l1' ? -1 : 1;
    switch (btn) {
      case 'up': case 'down':
        if (rows[sel + d]) { select(sel + d); app.play('move'); } else if (!repeat) app.play('error');
        return true;
      case 'left': case 'right':
        if (rows[sel] && p.onAdjust?.(sel, d)) return app.play('move'), true;
        if (p.hero) return tab(d), true;
        // Without something to adjust, left / right leaf through long lists.
        if (rows.length > 12) { const n = clamp(sel + d * 8, 0, rows.length - 1); if (n !== sel) { select(n); app.play('move'); } }
        return true;
      case 'l1': case 'r1': if (tabs) tab(d); return true;
      case 'a': if (rows[sel] && p.onA && !repeat) p.onA(sel); return true;
      case 'x': if (!repeat) { if (p.x) p.x.run(); else if (rows[sel]) p.onX?.(sel); } return true;
      case 'y': case 'menu': if (!repeat) { if (p.y) p.y.run(); else if (rows[sel]) p.onY?.(sel); } return true;
      case 'b': if (!repeat) p.back(); return true;
      default: return false;
    }
  };
  const some = rows.length > 0;
  const legend: LegendItem[] = [
    ...(p.x || (some && p.onX) ? [{ btn: 'x' as const, label: p.x?.label ?? p.xLabel ?? 'Details' }] : []), ...(p.y || (some && p.onY) ? [{ btn: 'y' as const, label: p.y?.label ?? p.yLabel ?? 'Options' }] : []),
    { btn: 'b', label: 'Back' }, ...(some && p.onA ? [{ btn: 'a' as const, label: (typeof p.aLabel === 'function' ? p.aLabel(sel) : p.aLabel) ?? 'Select' }] : [])];
  const HEAD = Math.round(app.H * GEOMETRY.head), row = p.hero ? 74 : GEOMETRY.row, top = HEAD + (p.hero ? 161 : p.band ? 176 : tabs ? 66 : 19), height = Math.round(app.H * GEOMETRY.foot) - top - 26;
  const count = some && (p.hero || rows.length > 8) ? `${sel + 1} of ${rows.length}` : '', end = top + Math.min(rows.length, Math.floor((height - 3) / row)) * row;
  return <div className="b5-page" role="region" aria-label={p.title}>
    <h1 className="b5-title">{p.title}</h1>{tabs && !p.hero && <span className="b5-head-info"><PadButton btn="lb" size={32}/><PadButton btn="rb" size={32}/></span>}
    {p.hero && <div className="b5-hero-banner" style={{ top: HEAD + 14 }}>{p.hero}</div>}
    {p.band && <div className="b5-band" style={{ top: HEAD + 14 }}>{p.band}</div>}
    {tabs && <nav className="b5-tabs" style={{ top: HEAD + (p.hero ? 111 : 11) }}><div ref={strip}>{tabs.names.map((n, i) =>
      <span key={n} role="tab" aria-selected={i === tabs.index} onClick={() => i !== tabs.index && tab(i - tabs.index)}>{n}</span>)}</div></nav>}
    <div className="b5-page-list" data-tall={!!p.hero} data-plain={!p.preview || !some} style={{ top }}>
      <RecessedList key={key} rows={rows} sel={sel} rowHeight={row} height={height} plain={!p.preview} animate={app.animate} label={p.title} empty={p.empty}
        onPick={i => { if (i === sel) p.onA?.(i); else { select(i); app.play('move'); } }}/>
    </div>
    {count && <span className="b5-count" style={{ top: end + (p.hero ? 3 : 7) }}>{count}</span>}
    {some && p.preview && <div className="b5-page-preview" data-box={!!p.hero || !!p.band} style={{ top, height: p.hero ? end - top + 2 : p.band ? Math.floor((height - 3) / row) * row + 2 : height + 24 }}>{p.preview(rested)}</div>}
    <Legend items={legend} press={btn => p.slot.current?.({ btn, repeat: false })}/>
  </div>;
}
