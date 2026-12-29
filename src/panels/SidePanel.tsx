// The Guide-style panel: a silver-edged sheet that slides in from either side of the screen.
import * as React from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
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
/** What a button at the bottom does on this page: something at once, or another page. */
export interface PanelKey { label: string; run?(): void; to?: string }
export interface PanelPage {
  title: string; rows: PanelRow[]; empty?: string; x?: PanelKey; y?: PanelKey;
  /** Buttons beside and below each other in place of the list, and how they are drawn. */
  grid?: PanelRow[][]; /** Which of them is selected at first. */ start?: string; draw?(focus: string, pick: (id: string) => void): React.ReactNode;
}
/** The button next to number `at` in a grid; dimmed ones are passed over. -1: nothing there. */
export function beside(grid: PanelRow[][], at: number, dir: 'up' | 'down' | 'left' | 'right'): number {
  let line = 0, col = at; while (col >= grid[line].length) col -= grid[line++].length;
  const start = (l: number) => grid.slice(0, l).reduce((n, r) => n + r.length, 0);
  if (dir === 'left' || dir === 'right') { const d = dir === 'left' ? -1 : 1; for (let c = col + d; grid[line][c]; c += d) if (!grid[line][c].dim) return start(line) + c; return -1; }
  for (let l = line + (dir === 'up' ? -1 : 1); grid[l]; l += dir === 'up' ? -1 : 1) {
    const want = (col / Math.max(1, grid[line].length - 1)) * (grid[l].length - 1), free = grid[l].map((r, c) => ({ c, off: r.dim ? 99 : Math.abs(c - want) })).sort((a, b) => a.off - b.off)[0];
    if (free.off < 99) return start(l) + free.c;
  }
  return -1;
}
/** An open page and where one is on it. Rows can come and go meanwhile, so the row counts, not its number. */
interface Level { id: string; sel: number; row?: string }
export type PageSource = (id: string) => PanelPage | null;

interface Props { app: App; side: Side; root: string; open: boolean; source: PageSource; header: { clock: string; body: React.ReactNode }; /** On the handle. */ label: string; slot: InputSlot; close(): void;
  /** Drawn off screen before its first opening. */ warm: boolean }
/** A closed panel keeps its picture; opening it brings it up to date. */
const shut = (a: Props, b: Props) => !a.open && !b.open && a.warm === b.warm && a.app.H === b.app.H && a.app.prefs === b.app.prefs && a.app.animate === b.app.animate && a.root === b.root;
export const SidePanel = React.memo(function SidePanel({ app, side, root, open, source, header, label, slot, close, warm }: Props) {
  const [stack, setStack] = useState<Level[]>([{ id: root, sel: 0 }]);
  const was = useRef(false);
  // A fresh open always starts at the top, before the first painted frame.
  let levels = stack;
  if (open && (!was.current || stack[0].id !== root)) { const p = source(root); levels = [{ id: root, sel: Math.max(0, p?.grid?.flat().findIndex(r => r.id === p.start) ?? 0) }]; }
  // Kept at once: a button pressed right after opening must find the selection that is shown.
  useLayoutEffect(() => { if (levels !== stack) setStack(levels); was.current = open; });

  const depth = levels.length - 1, top = levels[depth], page: PanelPage = source(top.id) ?? { title: '', rows: [] }, { grid } = page, rows = grid ? grid.flat() : page.rows;
  const held = top.row === undefined ? -1 : rows.findIndex(r => r.id === top.row), sel = held < 0 ? clamp(top.sel, 0, Math.max(0, rows.length - 1)) : held, row = rows[sel];
  const here = (n: number): Level => ({ id: top.id, sel: n, row: rows[n]?.id }), select = (n: number) => setStack([...levels.slice(0, -1), here(n)]);
  const press = (k?: PanelKey) => { if (!k) return; app.play('select'); if (k.to) setStack([...levels, { id: k.to, sel: 0 }]); else k.run?.(); };
  const run = (i: number) => {
    const r = rows[i];
    if (!r || r.dim || r.adjust) return void (r?.dim && app.play('error'));
    if (r.to === '..') return back();
    if (r.to) { app.play('select'); setStack([...levels.slice(0, -1), here(i), { id: r.to, sel: 0 }]); return; }
    app.play(r.on !== undefined ? 'toggle' : 'select');
    r.run?.();
  };
  const back = () => { if (depth) { app.play('back'); setStack(levels.slice(0, -1)); } else close(); };
  if (open) slot.current = p => {
    const n = grid && (p.btn === 'up' || p.btn === 'down' || p.btn === 'left' || p.btn === 'right') ? beside(grid, sel, p.btn) : sel + (p.btn === 'up' ? -1 : 1);
    switch (p.btn) {
      case 'up': case 'down':
        if (rows[n]) { select(n); app.play('move'); } else if (!p.repeat) app.play('error');
        return true;
      case 'left': case 'right':
        if (grid) { if (rows[n]) { select(n); app.play('move'); } return true; }
        if (row?.adjust && !row.dim) { row.adjust(p.btn === 'left' ? -1 : 1); app.play('move'); }
        return true;
      case 'a': if (!p.repeat) run(sel); return true;
      case 'b': case 'menu': back(); return true;
      case 'x': if (!p.repeat) press(page.x); return true;
      case 'y': if (!p.repeat) press(page.y); return true;
      default: return true;
    }
  };
  const { H } = app, HEAD = Math.round(H * 0.132), FOOT = Math.round(H * 0.791), listTop = HEAD + (depth ? 16 : side === 'left' ? 110 : 146), W = GEOMETRY.panelRow;
  const legend: LegendItem[] = [...(['y', 'x'] as const).flatMap(btn => (page[btn] ? [{ btn, label: page[btn]!.label }] : [])), { btn: 'b', label: depth || grid ? 'Back' : 'Close' }, ...(row?.adjust || !row ? [] : [{ btn: 'a' as const, label: row.on !== undefined ? 'Change' : 'Select' }])];
  return <aside className="b5-panel" data-side={side} data-open={open} data-warm={warm} aria-hidden={!open} aria-label={page.title}>
    <div className="b5-sheet"><div/><PanelFrame/></div>
    <div className="b5-handle"><RingLight size={32} quadrant={side === 'left' ? 0 : 1}/><span>{label}</span></div>
    <div className="b5-panel-content">
      {!grid && <div className="b5-panel-title">{page.title}</div>}<div className="b5-panel-clock">{header.clock}</div>
      {!depth && !grid && <div style={{ position: 'absolute', left: 0, right: 0, top: HEAD + 12 }}>{header.body}</div>}
      {grid ? <div className="b5-panel-page b5-guide" style={{ top: HEAD + 13, height: FOOT - HEAD - 26, '--u': `${(FOOT - HEAD - 26) / 448}px` } as React.CSSProperties}>{page.draw?.(row?.id ?? '', id => { const i = rows.findIndex(r => r.id === id); select(i); run(i); })}</div>
      : <div key={top.id} className="b5-panel-page" data-deeper={depth > 0} style={{ top: listTop }}>
        <RecessedList rows={page.rows} sel={sel} rowHeight={W} height={FOOT - listTop - 24} plain animate={app.animate} label={page.title} empty={page.empty}
          onPick={i => { select(i); run(i); }}/>
      </div>}
      <Legend press={b => slot.current?.({ btn: b, repeat: false })} items={legend}/>
    </div>
  </aside>;
}, shut);
