// The living background: slow swells, sweeping beams of light and rings that spread like
// ripples on water. One tiny WebGL surface per window paints every page at a quarter of the
// stage size (the blur is free that way) and copies the result into the page's own canvas.
// It works in a thread of its own, so the light costs the dashboard nothing; if this Steam
// build does not allow that, the page paints it itself, and without WebGL it stays plain.
// Everything stands still while a blade slides or a side panel is open. Each page keeps its
// own clock: held or covered, it picks up where it was.
import type { Palette } from '../config/theme';
import { sizeFor, Surface, type Clock, type Look, type Painted } from './surface';
import source from './waves.worker?bundled';
import type { Answer, Order } from './waves.worker';

export interface Wave {
  /** Keeps it moving, or freezes it on the current frame. */ move(on: boolean): void;
  /** Lets a ripple go from a point on the page (design units). */ ripple(x: number, y: number): void;
  remove(): void;
}
type View = Window & typeof globalThis;
interface Entry { id: number; canvas: HTMLCanvasElement; look: Look; w: number; h: number; on: boolean; like?: Entry; painted?: Painted; report(on: boolean): void }

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Paints for one window. Until it is known who does the work, pages wait. */
class Studio {
  private worker: Worker | null = null; private surface: Surface | null = null;
  private entries = new Map<number, Entry>(); private open = false; private url = '';
  constructor(private view: View) {
    try {
      this.url = view.URL.createObjectURL(new view.Blob([source], { type: 'text/javascript' }));
      const w = (this.worker = new view.Worker(this.url));
      w.onmessage = (e: MessageEvent<Answer>) => { if ('painted' in e.data) this.entries.get(e.data.painted)?.report(true); else if (e.data.ready) this.begin(); else this.alone(); };
      w.onerror = () => this.alone();
    } catch { this.alone(); }
  }
  private begin() { if (this.open) return; this.open = true; this.hold(held); this.entries.forEach(e => this.start(e)); }
  /** No worker possible: the page paints. Never because the worker is slow: then the graphics chip is busy, and a page
   *  that asks it for WebGL stands still until it answers. The background simply starts to move later. */
  private alone() {
    if (this.open) return;
    this.dismiss();
    const { view } = this, clock: Clock = {
      now: () => view.performance.now(),
      // Wakes a little early, then waits for the screen.
      frame: (ms, f) => { let raf = 0; const t = view.setTimeout(() => { raf = view.requestAnimationFrame(f); }, Math.max(1, ms - 12)); return () => { view.clearTimeout(t); view.cancelAnimationFrame(raf); }; },
    };
    try { this.surface = new Surface(clock, view.document.createElement('canvas')); if (!this.surface.build()) this.surface = null; } catch { this.surface = null; }
    this.begin();
  }
  private dismiss() { this.worker?.terminate(); this.worker = null; if (this.url) this.view.URL.revokeObjectURL(this.url); this.url = ''; }
  private tell(o: Order, give: Transferable[] = []) { this.worker?.postMessage(o, give); }
  private start(e: Entry) {
    const { id, canvas, look, w, h, like } = e, time = 8 + (this.view.performance.now() / 1000) % 600;
    if (this.worker) { const paper = canvas.transferControlToOffscreen(); this.tell({ do: 'add', id, canvas: paper, look, w, h, time, like: like?.id }, [paper]); if (e.on) this.tell({ do: 'move', id, on: true }); return; }
    const pen = this.surface && canvas.getContext('2d', { alpha: false });
    if (!pen) return e.report(false);
    e.painted = this.surface!.add(pen, look, w, h, like?.painted?.time() ?? time); e.painted.move(e.on); e.report(true);
  }
  add(e: Entry): Wave {
    this.entries.set(e.id, e); if (this.open) this.start(e);
    const { id } = e;
    return Object.assign({
      move: (on: boolean) => { if (on !== e.on) { e.on = on; e.painted?.move(on); if (this.open) this.tell({ do: 'move', id, on }); } },
      ripple: (x: number, y: number) => { e.painted?.ripple(x, y); if (this.open) this.tell({ do: 'ripple', id, x, y }); },
      remove: () => { this.entries.delete(id); e.painted?.remove(); if (this.open) this.tell({ do: 'remove', id }); },
    }, { entry: e });
  }
  hold(on: boolean) { this.surface?.hold(on); if (this.open) this.tell({ do: 'hold', on }); }
  end() { this.open = true; this.dismiss(); this.surface?.end(); this.surface = null; this.entries.clear(); }
}

let studios = new Map<Window, Studio>(), held = false, count = 0;
/** Starts painting into `canvas`, a fresh one each time. `report` hears whether this window can do it. */
export function addWave(canvas: HTMLCanvasElement, look: Palette, w: number, h: number, like: Wave | null | undefined, report: (on: boolean) => void): Wave | null {
  const view = canvas.ownerDocument.defaultView as View | null;
  if (!view) return null;
  let studio = studios.get(view);
  if (!studio) studios.set(view, (studio = new Studio(view)));
  [canvas.width, canvas.height] = sizeFor(w, h);
  return studio.add({ id: ++count, canvas, w, h, look: { page: look.page.flatMap(rgb), hot: rgb(look.hot), dark: rgb(look.dark) }, on: false, like: (like as { entry?: Entry } | null | undefined)?.entry, report });
}
/** Freezes every page's light where it is, or lets it go on. */
export function holdWaves(on: boolean) { if (on !== held) { held = on; studios.forEach(s => s.hold(on)); } }
export function endWaves() { studios.forEach(s => s.end()); studios = new Map(); held = false; }
