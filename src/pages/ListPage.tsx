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
  /** Small text at the right of the header. */ info?: string;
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
  // Many collections: keep the open tab in view.
  const strip = useRef<HTMLDivElement>(null), open = tabs?.index;
  useLayoutEffect(() => { const box = strip.current, el = box?.children[open ?? 0] as HTMLElement | undefined; if (box && el) box.scrollLeft = el.offsetLeft - box.offsetLeft - (box.clientWidth - el.offsetWidth) / 2; }, [open]);
  p.slot.current = press => {
    const { btn, repeat } = press, d = btn === 'up' || btn === 'left' || btn === 'l1' ? -1 : 1;
    switch (btn) {
      case 'up': case 'down':
        if (rows[sel + d]) { select(sel + d); app.play('move'); } else if (!repeat) app.play('error');
        return true;
      case 'left': case 'right':
        if (rows[sel] && p.onAdjust?.(sel, d)) return app.play('move'), true;
        // Without something to adjust, left / right leaf through long lists.
        if (rows.length > 12) { const n = clamp(sel + d * 8, 0, rows.length - 1); if (n !== sel) { select(n); app.play('move'); } }
        return true;
      case 'l1': case 'r1': if (tabs) tab(d); return true;
      case 'a': if (rows[sel] && p.onA && !repeat) p.onA(sel); return true;
      case 'x': if (rows[sel] && p.onX && !repeat) p.onX(sel); return true;
      case 'y': case 'menu': if (rows[sel] && p.onY && !repeat) p.onY(sel); return true;
      case 'b': if (!repeat) p.back(); return true;
      default: return false;
    }
  };
  const some = rows.length > 0;
  const legend: LegendItem[] = [
    ...(some && p.onX ? [{ btn: 'x' as const, label: p.xLabel ?? 'Details' }] : []), ...(some && p.onY ? [{ btn: 'y' as const, label: p.yLabel ?? 'Options' }] : []),
    { btn: 'b', label: 'Back' }, ...(some && p.onA ? [{ btn: 'a' as const, label: (typeof p.aLabel === 'function' ? p.aLabel(sel) : p.aLabel) ?? 'Select' }] : [])];
  const top = Math.round(app.H * GEOMETRY.head) + (tabs ? 66 : 19), height = Math.round(app.H * GEOMETRY.foot) - top - 26;
  const info = p.info ?? (rows.length > 12 ? `${sel + 1} of ${rows.length}` : '');
  return <div className="b5-page" role="region" aria-label={p.title}>
    <h1 className="b5-title">{p.title}</h1>{info && <span className="b5-head-info">{info}</span>}
    {tabs && <nav className="b5-tabs"><PadButton btn="lb" size={32}/><div ref={strip}>{tabs.names.map((n, i) =>
      <span key={n} role="tab" aria-selected={i === tabs.index} onClick={() => i !== tabs.index && tab(i - tabs.index)}>{n}</span>)}</div><PadButton btn="rb" size={32}/></nav>}
    <div className="b5-page-list" data-plain={!p.preview || !some} style={{ top }}>
      <RecessedList key={key} rows={rows} sel={sel} rowHeight={GEOMETRY.row} height={height} plain={!p.preview} animate={app.animate} label={p.title} empty={p.empty}
        onPick={i => { if (i === sel) p.onA?.(i); else { select(i); app.play('move'); } }}/>
    </div>
    {some && p.preview && <div className="b5-page-preview" style={{ top, height: height + 24 }}>{p.preview(rested)}</div>}
    <Legend items={legend} press={btn => p.slot.current?.({ btn, repeat: false })}/>
  </div>;
}
