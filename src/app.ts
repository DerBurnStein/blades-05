// What every screen of the theme shares.
import type { Game, HomeApi, HostRequest, Press } from 'themehub/native';
import type { Cue } from './audio/engine';
import type { BladeDef } from './config/theme';
import type { Prefs } from './config/prefs';
import type { Side } from './input/steamMenus';

export type PageRef =
  | { kind: 'library' | 'achievements' | 'friends' | 'messages' | 'downloads' | 'pictures' | 'videos' }
  | { kind: 'game'; appid: number }
  | { kind: 'store'; tab: string }
  | { kind: 'music'; album?: string }
  | { kind: 'settings'; section?: string };

export interface App {
  home: HomeApi; request: HostRequest; prefs: Prefs; blade: BladeDef; score: number; unlocked: number;
  /** Design height of the stage (800 on the Deck, 720 docked at 16:9). */ H: number;
  animate: boolean;
  setPrefs(p: Partial<Prefs>): void;
  play(cue: Cue, variation?: number): void;
  cueSource(cue: Cue): string;
  open(p: PageRef): void;
  /** Closes panels and pages: back to the blades. */ dashboard(): void;
  closePanel(): void;
  options(g: Game): void;
  /** Steam's own menu, on purpose. */ native(side: Side, tab?: number): void;
  /** Selections by page, so Back always lands where you left. */ memory: Map<string, number>;
}
/** Screens put their input handler here; the root forwards presses to the top-most one. */
export type InputSlot = { current: ((p: Press) => boolean) | null };

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function launch(app: App, g: Game) {
  app.play('select');
  app.home.activate(g, () => app.home.launch(g));
}
