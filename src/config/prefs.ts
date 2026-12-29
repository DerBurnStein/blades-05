// The theme's own preferences, kept by ThemeHub in settings.frameData[theme.id].
import { getSettings, updateSettings } from 'themehub/native';
import { BLADE_ORDERS, LABEL_SETS } from './theme';

/** One switch per family of sounds; see src/audio/cues.ts for the files behind them. */
export const CUE_GROUPS = ['blade', 'move', 'select', 'back', 'guide', 'error'] as const;
export type CueGroup = (typeof CUE_GROUPS)[number];

export interface Prefs {
  /** Which sounds may play. Volume and mute are ThemeHub's own sfxVolume / sounds settings. */
  cues: Record<CueGroup, boolean>;
  /** What a missing or broken sound file does: a synthesised stand-in, or silence. */
  fallback: 'synth' | 'silent';
  /** Steam button opens the left Guide panel. */
  steamButton: boolean;
  /** The "..." button opens the right Quick Settings panel. */
  quickAccess: boolean;
  /** Both panels also open over a game and on Steam's own pages. */
  gamePanels: boolean;
  /** Steam's own menus, also in a game, get the theme's look. */
  steamMenus: boolean;
  /** Steam's Settings look like a page of the System blade. */
  steamPages: boolean;
  /** A themed screen covers Steam's game page while a game starts. */
  launchScreen: boolean;
  order: keyof typeof BLADE_ORDERS;
  labels: string;
  /** Moving waves and ripples behind the page. */
  ambient: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  cues: { blade: true, move: true, select: true, back: true, guide: true, error: true },
  fallback: 'synth', steamButton: true, quickAccess: true, gamePanels: true, steamMenus: true, steamPages: true, launchScreen: true, order: 'original', labels: 'xbox', ambient: true,
};

/** Saved data is only ever trusted field by field, so an old or damaged save cannot break the home. */
export function cleanPrefs(raw: unknown): Prefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const D = DEFAULT_PREFS;
  return {
    cues: Object.fromEntries(CUE_GROUPS.map(g => [g, bool(r.cues?.[g], D.cues[g])])) as Prefs['cues'],
    fallback: r.fallback === 'silent' ? 'silent' : 'synth',
    steamButton: bool(r.steamButton, D.steamButton),
    quickAccess: bool(r.quickAccess, D.quickAccess),
    gamePanels: bool(r.gamePanels, D.gamePanels),
    steamMenus: bool(r.steamMenus, D.steamMenus),
    steamPages: bool(r.steamPages, D.steamPages),
    launchScreen: bool(r.launchScreen, D.launchScreen),
    order: Object.hasOwn(BLADE_ORDERS, r.order) ? r.order : D.order,
    labels: Object.hasOwn(LABEL_SETS, r.labels) ? r.labels : D.labels,
    ambient: bool(r.ambient, D.ambient),
  };
}

export const readPrefs = (themeId: string): Prefs => cleanPrefs(getSettings().frameData?.[themeId]);

export function savePrefs(themeId: string, patch: Partial<Prefs>) {
  updateSettings(s => ({ frameData: { ...s.frameData, [themeId]: { ...cleanPrefs(s.frameData?.[themeId]), ...patch } } }));
}
