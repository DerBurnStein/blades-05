// Which sound each action makes. To use your own recording, drop it into
// package/sounds/blades/ and name it here; anything Chromium decodes works (wav, ogg, mp3).
// A file that is missing or broken is replaced by the stand-in in synth.ts.
import type { CueGroup } from '../config/prefs';

export type Cue = 'move' | 'select' | 'back' | 'blade' | 'guideOpen' | 'guideClose' | 'enter' | 'toggle' | 'error';

export interface CueDef {
  /** The on/off switch in Dashboard Settings that controls this cue. */
  group: CueGroup;
  /** One file, or several to choose between by `variation` (for blades: the destination index). */
  files: string[];
  /** 1 = as recorded. Loud files are held to MAX_PEAK in engine.ts, whatever is written here. */
  gain: number;
  /** Skip silence at the start of the file, so the sound answers the press at once. */
  trim: boolean;
  /** Ignore repeats that come sooner than this after the last one, in ms. */
  minGap: number;
  /** Fade out this cue's previous sound over this many ms instead of stacking the two. */
  cutPrevious?: number;
}

export const SOUND_DIR = 'sounds/blades/';

// The recordings differ by 17 dB, so gains even out their K-weighted loudness (loudest 50 ms, noted in LUFS).
export const CUES: Record<Cue, CueDef> = {
  move:       { group: 'move',   files: ['cursor.wav'],      gain: 0.25, trim: true, minGap: 45 },  // -22, heard most
  toggle:     { group: 'select', files: ['select.wav'],      gain: 0.42, trim: true, minGap: 0 },   // -21
  select:     { group: 'select', files: ['select.wav'],      gain: 0.65, trim: true, minGap: 0 },   // -17
  back:       { group: 'back',   files: ['back.wav'],        gain: 0.6,  trim: true, minGap: 0 },   // -18
  enter:      { group: 'select', files: ['tier2_enter.wav'], gain: 1.4,  trim: true, minGap: 0 },   // -17
  guideOpen:  { group: 'guide',  files: ['guide_open.wav'],  gain: 3.2,  trim: true, minGap: 0 },   // -17
  guideClose: { group: 'guide',  files: ['guide_close.wav'], gain: 3.2,  trim: true, minGap: 0 },   // -17
  // Never trimmed: TIMING.blade lands the animation on the clunk near the end of these files.
  blade: {
    group: 'blade', files: ['bladeslide_1.wav', 'bladeslide_2.wav', 'bladeslide_3.wav', 'bladeslide_4.wav'],
    gain: 1.8, trim: false, minGap: 0, cutPrevious: 40,                                              // -15
  },
  // No recording ships for this one: it is synthesised unless you add error.wav. The gap keeps a held d-pad from drumming.
  error:      { group: 'error',  files: ['error.wav'],       gain: 0.6,  trim: true, minGap: 180 },
};
