// What every screen of the theme shares.
import type { Game, HomeApi, HostRequest, Press } from 'themehub/native';
import type { Cue } from './audio/engine';
import type { Card } from './components/Chrome';
import type { BladeDef } from './config/theme';
import type { Prefs } from './config/prefs';
import type { Side } from './input/steamMenus';
import { expectLaunch } from './native/launch';
import type { Running } from './native/windows';

export type PageRef =
  | { kind: 'library' | 'played' | 'achievements' | 'friends' | 'messages' | 'downloads' | 'pictures' | 'videos' }
  | { kind: 'game' | 'trophies'; appid: number; /** Needed for games outside the library. */ game?: Game }
  | { kind: 'shots'; title: string; urls: string[] }
  | { kind: 'store'; tab: string; title: string }
  | { kind: 'music'; album?: string }
  | { kind: 'settings'; section?: string }
  /** Nothing but the light: Steam's own settings are about to cover it. */ | { kind: 'steam' };

export interface App {
  /** The console's own names and logos are on. */ xbox: boolean;
  home: HomeApi; request: HostRequest; prefs: Prefs; blade: BladeDef; card: Card;
  /** The game that is running behind the dashboard. */ running: Running | null;
  /** Panels only, over a game or one of Steam's own pages. */ over?: boolean;
  /** Design height of the stage (800 on the Deck, 720 docked at 16:9). */ H: number;
  animate: boolean;
  setPrefs(p: Partial<Prefs>): void;
  play(cue: Cue, variation?: number): void;
  cueSource(cue: Cue): string;
  open(p: PageRef): void;
  /** Closes panels and pages: back to the blades. */ dashboard(): void;
  closePanel(): void;
  options(g: Game): void;
  /** Steam's own page for a game: plug-ins and controller layouts live there. */ steamPage(appid: number): void;
  /** A page of Steam's settings (dressed as one of ours, see native/pageSkin.ts). */ steamSettings(page?: string): void;
  /** Opens a panel page on the left. */ guide(root: string): void;
  /** Steam's own menu, on purpose. */ native(side: Side, tab?: number): void;
  /** Selections by page, so Back always lands where you left. */ memory: Map<string, number>;
}
/** Screens put their input handler here; the root forwards presses to the top-most one. */
export type InputSlot = { current: ((p: Press) => boolean) | null };

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Starts it, whatever A is set to do. */
export function start(home: HomeApi, g: Game) { expectLaunch(g); home.launch(g); }
export function launch(app: App, g: Game) {
  app.play('select');
  app.home.activate(g, () => start(app.home, g));
}
