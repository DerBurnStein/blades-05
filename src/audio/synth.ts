// Procedural stand-ins for sound files that are missing. Each one follows the shape, pitch
// and peak level of the recording it replaces, so the gains in cues.ts suit both.
import { TIMING } from '../config/theme';
import type { Cue } from './cues';

type Sample = (t: number) => number;
interface Recipe { ms: number; peak: number; make(sampleRate: number, variation: number): Sample }

/** White noise from a seed, so a stand-in is identical every time (mulberry32). */
function noise(seed: number) {
  let a = seed * 0x9e3779b9 | 0;
  return () => {
    a = a + 0x6d2b79f5 | 0;
    let r = Math.imul(a ^ a >>> 15, 1 | a);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    return ((r ^ r >>> 14) >>> 0) / 2 ** 31 - 1;
  };
}

/** State-variable band-pass; the centre frequency may move on every sample. */
function bandpass(sampleRate: number, q: number) {
  let s1 = 0, s2 = 0;
  return (x: number, hz: number) => {
    const g = Math.tan(Math.PI * Math.min(hz / sampleRate, 0.45));
    const band = (s1 + g * (x - s2)) / (1 + g * (g + 1 / q));
    const low = s2 + g * band;
    s1 = 2 * band - s1;
    s2 = 2 * low - s2;
    return band / q;
  };
}

function osc(sampleRate: number) {
  let phase = 0;
  return (hz: number) => Math.sin(phase += 2 * Math.PI * hz / sampleRate);
}

/** Smooth rise and fall around `at`. */
const hump = (t: number, at: number, width: number) => Math.exp(-(((t - at) / width) ** 2));
/** Fast attack at `at`, exponential decay. */
const pluck = (t: number, at: number, decay: number) => t < at ? 0 : Math.min(1, (t - at) / 0.0015) * Math.exp((at - t) / decay);

const select: Recipe = {
  ms: 240, peak: 0.39,
  make(sr) {
    const a = osc(sr), b = osc(sr);
    return t => a(330) * pluck(t, 0, 0.045) + 0.3 * b(990) * pluck(t, 0, 0.018);
  },
};

const guide = (peak: number, at: number, from: number, to: number): Recipe => ({
  ms: 200, peak,
  make(sr) {
    const n = noise(7), band = bandpass(sr, 2.5), tone = osc(sr);
    return t => {
      const hz = from + (to - from) * Math.min(1, t / 0.15);
      return (band(n(), hz) + 0.12 * tone(hz)) * hump(t, at, 0.045) * Math.min(1, t / 0.008);
    };
  },
});

const RECIPES: Record<Cue, Recipe> = {
  select,
  toggle: select,
  move: {
    ms: 120, peak: 0.64,
    make(sr) {
      const n = noise(3), click = bandpass(sr, 0.8), body = osc(sr);
      return t => body(380) * pluck(t, 0, 0.024) + 0.7 * click(n(), 2600) * pluck(t, 0, 0.0025);
    },
  },
  back: {
    ms: 260, peak: 0.39,
    make(sr) {
      const a = osc(sr), b = osc(sr);
      return t => {
        const hz = 220 + 95 * Math.exp(-t / 0.05);
        return a(hz) * pluck(t, 0, 0.05) + 0.2 * b(hz * 2) * pluck(t, 0, 0.02);
      };
    },
  },
  enter: {
    ms: 420, peak: 0.3,
    make(sr) {
      const n = noise(5), band = bandpass(sr, 1.6), tone = osc(sr);
      return t => {
        const swell = hump(t, 0.075, 0.05) + 0.16 * hump(t, 0.24, 0.1);
        return (band(n(), 1000 + 2200 * t) + 0.18 * tone(660 + 700 * t)) * swell * Math.min(1, t / 0.005);
      };
    },
  },
  guideOpen: guide(0.11, 0.069, 640, 960),
  guideClose: guide(0.14, 0.058, 940, 600),
  blade: {
    ms: TIMING.blade + 110, peak: 0.285,
    make(sr, variation) {
      const n = noise(11 + variation), snap = bandpass(sr, 0.9);
      // Two in series: a single band-pass leaves too much hiss above the band.
      const sweep = bandpass(sr, 1.2), sweep2 = bandpass(sr, 1.2);
      const ring = osc(sr), thump = osc(sr), latch = TIMING.blade / 1000;
      return t => {
        const x = n(), along = t / latch;
        // The metal slides past, then a bright snap leads straight into the latch.
        const hz = 850 + 900 * hump(along, 0.36, 0.22) + 60 * variation;
        const slide = sweep2(sweep(x, hz), hz) * hump(along, 0.39, 0.22);
        const tick = snap(x, 7500) * pluck(t, latch - 0.014, 0.007);
        const clunk = t < latch ? 0 : ring(1450) * pluck(t, latch, 0.007) + 0.7 * thump(110) * pluck(t, latch, 0.022);
        return 3 * slide + 1.6 * tick + 1.5 * clunk;
      };
    },
  },
  error: {
    ms: 260, peak: 0.45,
    make(sr) {
      const a = osc(sr), b = osc(sr);
      return t => {
        const env = pluck(t, 0, 0.035) + 0.75 * pluck(t, 0.105, 0.045);
        const hz = t < 0.105 ? 150 : 125;
        // The octave above carries it on speakers too small for the fundamental.
        return (a(hz) + 0.45 * b(hz * 2)) * env;
      };
    },
  },
};

export function renderCue(cue: Cue, sampleRate: number, variation = 0): Float32Array {
  const { ms, peak, make } = RECIPES[cue];
  const sample = make(sampleRate, variation), out = new Float32Array(Math.round(sampleRate * ms / 1000));
  let max = 0;
  for (let i = 0; i < out.length; i++) max = Math.max(max, Math.abs(out[i] = sample(i / sampleRate)));
  const tail = sampleRate * 0.01;
  for (let i = 0; i < out.length; i++) out[i] *= peak / max * Math.min(1, (out.length - 1 - i) / tail);
  return out;
}

export function synthesize(ctx: BaseAudioContext, cue: Cue, variation = 0): AudioBuffer {
  const data = renderCue(cue, ctx.sampleRate, variation);
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buffer.getChannelData(0).set(data);
  return buffer;
}
