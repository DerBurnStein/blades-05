// The Guide-style panel: a silver-edged sheet that slides in from either side of the screen.
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { App, InputSlot } from '../app';
import { clamp } from '../app';
import { PanelFrame } from '../chrome/Spine';
import { Legend, type LegendItem } from '../components/Chrome';
import { RecessedList, type Row } from '../components/RecessedList';
import { GEOMETRY } from '../config/theme';
import { RingLight } from '../icons/icons';
import type { Side } from '../input/steamMenus';

export interface PanelRow extends Row {
  run?(): void;
  /** Opens another page inside this panel; '..' goes back. */ to?: string;
  /** Left / right on this row (sliders). Also makes A do nothing. */ adjust?(dir: -1 | 1): void;
}
export interface PanelPage { title: string; rows: PanelRow[]; empty?: string }
export type PageSource = (id: string) => PanelPage | null;

interface Props { app: App; side: Side; root: string; open: boolean; source: PageSource; header: { clock: string; body: React.ReactNode }; /** On the handle. */ label: string; slot: InputSlot; close(): void }
export function SidePanel({ app, side, root, open, source, header, label, slot, close }: Props) {
  const [stack, setStack] = useState([{ id: root, sel: 0 }]);
  const was = useRef(false);
  // A fresh open always starts at the top, before the first painted frame.
  let levels = stack;
  if (open && (!was.current || stack[0].id !== root)) levels = [{ id: root, sel: 0 }];
  useEffect(() => { if (levels !== stack) setStack(levels); was.current = open; });

  const depth = levels.length - 1, top = levels[depth], page = source(top.id) ?? { title: '', rows: [] };
  const sel = clamp(top.sel, 0, Math.max(0, page.rows.length - 1)), row = page.rows[sel];
  const select = (n: number) => setStack([...levels.slice(0, -1), { ...top, sel: n }]);
  const run = (i: number) => {
    const r = page.rows[i];
    if (!r || r.dim || r.adjust) return void (r?.dim && app.play('error'));
    if (r.to === '..') return back();
    if (r.to) { app.play('select'); setStack([...levels.slice(0, -1), { ...top, sel: i }, { id: r.to, sel: 0 }]); return; }
    app.play(r.on !== undefined ? 'toggle' : 'select');
    r.run?.();
  };
  const back = () => { if (depth) { app.play('back'); setStack(levels.slice(0, -1)); } else close(); };
  if (open) slot.current = p => {
    const n = sel + (p.btn === 'up' ? -1 : 1);
    switch (p.btn) {
      case 'up': case 'down':
        if (page.rows[n]) { select(n); app.play('move'); } else if (!p.repeat) app.play('error');
        return true;
      case 'left': case 'right':
        if (row?.adjust && !row.dim) { row.adjust(p.btn === 'left' ? -1 : 1); app.play('move'); }
        return true;
      case 'a': if (!p.repeat) run(sel); return true;
      case 'b': case 'menu': back(); return true;
      default: return true;
    }
  };
  const { H } = app, listTop = Math.round(H * 0.132) + (depth || !header.body ? 16 : 146), W = GEOMETRY.panelRow;
  const legend: LegendItem[] = [{ btn: 'b', label: depth ? 'Back' : 'Close' }, ...(row?.adjust || !row ? [] : [{ btn: 'a' as const, label: row.on !== undefined ? 'Change' : 'Select' }])];
  return <aside className="b5-panel" data-side={side} data-open={open} aria-hidden={!open} aria-label={page.title}>
    <div className="b5-sheet"><div/><PanelFrame/></div>
    <div className="b5-handle"><RingLight size={32} quadrant={side === 'left' ? 0 : 1}/><span>{label}</span></div>
    <div className="b5-panel-content">
      <div className="b5-panel-title">{page.title}</div><div className="b5-panel-clock">{header.clock}</div>
      {!depth && <div style={{ position: 'absolute', left: 0, right: 0, top: Math.round(H * 0.132) + 12 }}>{header.body}</div>}
      <div key={top.id} className="b5-panel-page" data-deeper={depth > 0} style={{ top: listTop }}>
        <RecessedList rows={page.rows} sel={sel} rowHeight={W} height={Math.round(H * 0.791) - listTop - 24} plain tone="full" animate={app.animate} label={page.title} empty={page.empty}
          onPick={i => { select(i); run(i); }}/>
      </div>
      <Legend press={b => slot.current?.({ btn: b, repeat: false })} items={legend}/>
    </div>
  </aside>;
}
