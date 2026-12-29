// The worker's side of waves.ts. Built into the theme as text (tools/build.mjs).
import { Surface, type Look, type Painted } from './surface';

export type Order =
  | { do: 'add'; id: number; canvas: OffscreenCanvas; look: Look; w: number; h: number; time: number; /** Continue where this one is. */ like?: number }
  | { do: 'move'; id: number; on: boolean } | { do: 'ripple'; id: number; x: number; y: number } | { do: 'remove'; id: number } | { do: 'hold'; on: boolean };
export type Answer = { ready: boolean } | { painted: number };

const answer = (a: Answer) => (self as unknown as { postMessage(a: Answer): void }).postMessage(a);
const clock = {
  now: () => performance.now(),
  // The browser calls back only when it has shown the pictures before this one. On a timer alone they pile up as soon as
  // the graphics chip is too busy, until the whole screen hangs. The second timer is for windows that are never called.
  frame: (ms: number, f: () => void) => {
    let raf = 0, t = 0;
    const end = () => { clearTimeout(t); if (raf) cancelAnimationFrame(raf); }, go = () => { end(); f(); };
    t = setTimeout(() => { t = setTimeout(go, 250); if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(go); }, Math.max(1, ms - 4));
    return end;
  },
};
const all = new Map<number, Painted>();
let surface: Surface | null = null;
try { surface = new Surface(clock, new OffscreenCanvas(1, 1)); if (!surface.build()) surface = null; } catch { surface = null; }

self.onmessage = (e: MessageEvent<Order>) => {
  const o = e.data;
  if (o.do === 'hold') return surface?.hold(o.on);
  if (o.do !== 'add') { const t = all.get(o.id); if (o.do === 'move') t?.move(o.on); else if (o.do === 'ripple') t?.ripple(o.x, o.y); else { t?.remove(); all.delete(o.id); } return; }
  const pen = o.canvas.getContext('2d', { alpha: false });
  if (!pen || !surface) return;
  all.set(o.id, surface.add(pen, o.look, o.w, o.h, all.get(o.like ?? -1)?.time() ?? o.time));
  answer({ painted: o.id });
};
answer({ ready: !!surface });
