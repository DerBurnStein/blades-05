// Plays the theme's sounds through Web Audio, in the window the UI is drawn in.
// This module itself runs in Decky's hidden window, so everything goes through `view`.
import type { CueGroup } from '../config/prefs';
import { CUES, SOUND_DIR, type Cue } from './cues';
import { synthesize } from './synth';

export type { Cue };

export interface SfxConfig {
  enabled: boolean;
  /** 0..1 */
  volume: number;
  groups: Record<CueGroup, boolean>;
  fallback: 'synth' | 'silent';
}

export interface Sfx {
  attach(view: Window): void;
  configure(c: SfxConfig): void;
  preload(): Promise<void>;
  play(cue: Cue, variation?: number): void;
  status(): { context: string; cues: Record<Cue, 'file' | 'synth' | 'silent' | 'pending'> };
  dispose(): void;
}

/** A sound that cannot start this soon after its press (ms) is dropped: late feedback is worse than none. */
const LATE = 150;
/** No single sound peaks above this, so an unusually loud replacement file stays in balance. */
const MAX_PEAK = 0.55;
/** Seconds kept in front of the first audible sample of a trimmed file. */
const PRE_ROLL = 0.003;
const FETCH_TIMEOUT = 5000;

interface Clip { buffer: AudioBuffer; peak: number; onset: number }
interface Slot { clip?: Clip; failed?: boolean; /** Last URL that answered with something unusable. */ badUrl?: string; job?: Promise<void> }
interface Voice { src: AudioBufferSourceNode; gain: GainNode }
/** Everything that belongs to one window; replaced as a whole, so late async work can tell it is stale. */
interface Session {
  view: Window & typeof globalThis; ctx: AudioContext; out: AudioNode;
  slots: Map<string, Slot>; synths: Map<string, Clip>; voices: Set<Voice>; latest: Partial<Record<Cue, Voice>>;
}

const ALL = Object.keys(CUES) as Cue[];

function measure(buffer: AudioBuffer): Clip {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  let peak = 0;
  for (const d of channels) for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  // Relative to the file's own peak: the guide recordings are very quiet.
  const first = Math.min(...channels.map(d => d.findIndex(v => Math.abs(v) > peak * 0.05)).filter(i => i >= 0), buffer.length);
  return { buffer, peak, onset: peak ? Math.max(0, first / buffer.sampleRate - PRE_ROLL) : 0 };
}

/**
 * Exactly linear up to 0.8, then bends to stay below 1. Normal play never reaches the bend.
 * Used instead of a compressor, which would add about 6 ms of look-ahead and its own make-up gain.
 */
function safety(ctx: AudioContext): AudioNode {
  const range = 4, knee = 0.8, size = 4097;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1) * 2 - 1) * range, a = Math.abs(x);
    curve[i] = a <= knee ? x : Math.sign(x) * (knee + 0.18 * Math.tanh((a - knee) / 0.18));
  }
  const input = ctx.createGain(), shaper = ctx.createWaveShaper();
  input.gain.value = 1 / range;
  shaper.curve = curve;
  input.connect(shaper).connect(ctx.destination);
  return input;
}

export function createSfx(resolveUrl: (path: string) => string | null): Sfx {
  // Silent until the host's settings arrive, so a muted user never hears a stray sound.
  let config: SfxConfig = { enabled: false, volume: 0, groups: {} as SfxConfig['groups'], fallback: 'synth' };
  let view: Session['view'] | null = null;
  let session: Session | null = null;
  let wanted = false;
  /** When each cue was last accepted; also tells a waiting sound that a newer one replaced it. */
  const last: Partial<Record<Cue, number>> = {};

  const audible = () => config.enabled && config.volume > 0;

  function end() {
    const s = session;
    session = null;
    try {
      if (s && s.ctx.state !== 'closed') s.ctx.close().catch(() => {});
    } catch { /* its window is already gone */ }
  }

  /** Created on first use, so a muted theme never opens the audio device. */
  function open(): Session | null {
    if (session?.ctx.state === 'closed') end();
    if (session || !view || view.closed) return session;
    try {
      const ctx = new view.AudioContext({ latencyHint: 'interactive' });
      session = { view, ctx, out: safety(ctx), slots: new Map(), synths: new Map(), voices: new Set(), latest: {} };
    } catch { /* no audio device: try again next time */ }
    return session;
  }

  function slotOf(s: Session, file: string): Slot {
    let slot = s.slots.get(file);
    if (!slot) s.slots.set(file, slot = {});
    return slot;
  }

  /** null: the server answered, but not with audio. Throws if there was no answer. */
  async function fetchClip(s: Session, url: string): Promise<Clip | null> {
    const r = await s.view.fetch(url, { signal: s.view.AbortSignal.timeout(FETCH_TIMEOUT) });
    if (!r.ok) return null;
    const bytes = await r.arrayBuffer();
    return s.ctx.decodeAudioData(bytes).then(measure, () => null);
  }

  /** Starts loading a file if that could help. A URL that gave no audio is only asked again by preload(). */
  function load(s: Session, file: string, again = false): Promise<void> | undefined {
    const slot = slotOf(s, file);
    if (slot.job || slot.clip) return slot.job;
    let url: string | null = null;
    try { url = resolveUrl(SOUND_DIR + file); } catch { /* same as not ready */ }
    if (!url || (url === slot.badUrl && !again)) return;
    const tried = url;
    return slot.job = fetchClip(s, tried)
      .then(clip => { if (clip) slot.clip = clip; else slot.badUrl = tried; }, () => { slot.badUrl = undefined; })
      .then(() => { slot.failed = !slot.clip; slot.job = undefined; });
  }

  function clipFor(s: Session, cue: Cue, index: number): Clip | null {
    const clip = slotOf(s, CUES[cue].files[index]).clip;
    if (clip || config.fallback === 'silent') return clip ?? null;
    const key = `${cue}${index}`;
    let synth = s.synths.get(key);
    if (!synth) s.synths.set(key, synth = measure(synthesize(s.ctx, cue, index)));
    return synth;
  }

  function fade(s: Session, { src, gain }: Voice, ms: number) {
    const now = s.ctx.currentTime, end = now + ms / 1000;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, end);
    src.stop(end);
  }

  function start(s: Session, cue: Cue, index: number) {
    const def = CUES[cue], clip = clipFor(s, cue, index);
    if (!clip) return;
    const voice: Voice = { src: s.ctx.createBufferSource(), gain: s.ctx.createGain() };
    voice.src.buffer = clip.buffer;
    voice.gain.gain.value = Math.min(def.gain, MAX_PEAK / clip.peak) * config.volume;
    voice.src.connect(voice.gain).connect(s.out);
    voice.src.onended = () => {
      voice.src.disconnect();
      voice.gain.disconnect();
      s.voices.delete(voice);
      if (s.latest[cue] === voice) delete s.latest[cue];
    };
    const previous = s.latest[cue];
    if (def.cutPrevious && previous) fade(s, previous, def.cutPrevious);
    s.voices.add(voice);
    s.latest[cue] = voice;
    voice.src.start(0, def.trim ? clip.onset : 0);
  }

  function request(cue: Cue, variation: number) {
    const def = CUES[cue];
    if (!audible() || !config.groups[def.group]) return;
    const now = performance.now();
    if (now - (last[cue] ?? -Infinity) < def.minGap) return;
    const s = open();
    if (!s) return;
    last[cue] = now;
    const n = def.files.length, index = ((Math.trunc(variation) || 0) % n + n) % n;
    const slot = slotOf(s, def.files[index]), job = load(s, def.files[index]);
    // Only a first load is worth waiting for; once a file has failed, its stand-in plays at once.
    const wait = slot.failed ? undefined : job;
    if (s.ctx.state === 'running' && !wait) return start(s, cue, index);
    Promise.all([wait, s.ctx.state === 'running' ? undefined : s.ctx.resume()]).then(() => {
      const current = s === session && last[cue] === now && audible() && config.groups[def.group];
      if (current && performance.now() - now <= LATE) start(s, cue, index);
    }).catch(() => {});
  }

  const sfx: Sfx = {
    attach(next) {
      if (next === view) return;
      end();
      view = next as Session['view'];
      if (wanted) void sfx.preload();
    },

    configure(c) {
      const was = audible();
      const volume = Number.isFinite(c.volume) ? Math.min(1, Math.max(0, c.volume)) : 0;
      config = { ...c, volume, groups: { ...c.groups } };
      if (session && !audible()) for (const v of session.voices) fade(session, v, 20);
      if (!was && wanted) void sfx.preload();
    },

    async preload() {
      wanted = true;
      try {
        const s = audible() ? open() : null;
        if (!s) return;
        await Promise.all(ALL.flatMap(cue => CUES[cue].files.map(f => load(s, f, true))));
        if (s === session) for (const cue of ALL) CUES[cue].files.forEach((_, i) => clipFor(s, cue, i));
      } catch { /* sounds are optional */ }
    },

    play(cue, variation = 0) {
      try { request(cue, variation); } catch { /* sound must never break navigation */ }
    },

    status() {
      const of = (cue: Cue) => {
        const slots = CUES[cue].files.map(f => session?.slots.get(f));
        if (slots.every(s => s?.clip)) return 'file';
        return slots.every(s => s?.clip || s?.failed) ? config.fallback : 'pending';
      };
      return { context: session?.ctx.state ?? 'none', cues: Object.fromEntries(ALL.map(c => [c, of(c)])) as ReturnType<Sfx['status']>['cues'] };
    },

    dispose() {
      end();
      view = null;
      wanted = false;
    },
  };
  return sfx;
}
