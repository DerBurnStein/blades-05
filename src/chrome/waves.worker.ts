// The worker's side of waves.ts. Built into the theme as text (tools/build.mjs).
import { sizeFor, Surface, type Look, type Painted } from './surface';

export type Order =
  | { do: 'add'; id: number; look: Look; w: number; h: number; time: number; /** Continue where this one is. */ like?: number }
  | { do: 'move'; id: number; on: boolean } | { do: 'ripple'; id: number; x: number; y: number } | { do: 'remove'; id: number } | { do: 'hold'; on: boolean }
  /** The page has put a picture on the screen; its memory comes back. */ | { do: 'next'; spare: ArrayBuffer };
export type Answer = { ready: boolean } | { id: number; w: number; h: number; pixels: ArrayBuffer };

const answer = (a: Answer, give: Transferable[] = []) => (self as unknown as { postMessage(a: Answer, give: Transferable[]): void }).postMessage(a, give);
// The next picture is painted when the page has shown the ones before it, never on a timer alone: they would pile up as
// soon as the graphics chip is too busy, until the whole screen hangs. A worker has frame callbacks of its own, but in
// Steam's windows they cannot be relied on; the page is what is really on screen. It gets plain pixels: a picture that
// is still in the graphics chip's memory would make the page wait for the chip.
let out = 0, spare: ArrayBuffer | undefined, ready: (() => void) | null = null;
const clock = {
  now: () => performance.now(),
  frame: (ms: number, f: () => void) => { const t = setTimeout(() => { if (out) ready = f; else f(); }, Math.max(1, ms - 1)); return () => { clearTimeout(t); ready = null; }; },
};
const all = new Map<number, Painted>();
let surface: Surface | null = null;
try { surface = new Surface(clock, new OffscreenCanvas(1, 1), true); if (!surface.build()) surface = null; } catch { surface = null; }

self.onmessage = (e: MessageEvent<Order>) => {
  const o = e.data;
  if (o.do === 'next') { spare = o.spare; out = Math.max(0, out - 1); if (!out && ready) { const f = ready; ready = null; f(); } return; }
  if (o.do === 'hold') return surface?.hold(o.on);
  if (o.do !== 'add') { const t = all.get(o.id); if (o.do === 'move') t?.move(o.on); else if (o.do === 'ripple') t?.ripple(o.x, o.y); else { t?.remove(); all.delete(o.id); } return; }
  if (!surface) return;
  const { id } = o, [w, h] = sizeFor(o.w, o.h), show = () => { const pixels = surface!.pixels(spare); spare = undefined; out++; answer({ id, w, h, pixels }, [pixels]); };
  all.set(id, surface.add(show, o.look, o.w, o.h, all.get(o.like ?? -1)?.time() ?? o.time));
};
answer({ ready: !!surface });
