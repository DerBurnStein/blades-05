// The part of ThemeHub's Native API v1 this theme uses (docs/NATIVE-THEMES.md).
// `themehub/native` is not an npm package: tools/build.mjs maps it to the host.
declare module 'themehub/native' {
  import type * as ReactNS from 'react';

  export type Btn = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'x' | 'y' | 'menu' | 'l1' | 'r1' | 'l2' | 'r2';
  export interface Press { btn: Btn; repeat: boolean }
  export interface Hints { a?: string; b?: string; x?: string; y?: string; menu?: string }

  export interface Game {
    appid: number; gameid: string; name: string;
    lastPlayed: number; // unix seconds
    playtime: number;   // minutes
    installed: boolean; shortcut: boolean; hidden?: boolean; kind: 'game' | 'app';
    /** Ordered candidates, best first: custom (SteamGridDB) artwork, then Steam's own. */
    art: { portrait: string[]; landscape: string[]; hero: string[]; logo: string[] };
  }
  export interface Collection { id: string; name: string; games: Game[] }
  export interface Library {
    error?: string; games: Game[]; apps: Game[]; all: Game[];
    byId: Map<number, Game>; collections: Collection[];
  }
  export interface Settings {
    enabled: boolean; animations: boolean; clock24: boolean;
    sounds: boolean; sfxVolume: number; musicVolume: number;
    profilePictures?: Record<string, string>;
    frameData: Record<string, unknown>;
    [key: string]: unknown;
  }
  export interface HomeApi {
    lib: Library; library: Library; settings: Settings; user: string;
    /** True while a host overlay (store, gallery, player, launch) covers the home. */
    busy: boolean;
    activate(g: Game, themeDefault: () => void): void;
    launch(g: Game): void;
    details(g: Game): void;
    nativeMenu(g: Game, anchor?: EventTarget): void;
    showSteamHome(): void;
    openSettings(): void;
    openMedia(appid?: number, index?: number): void;
    playTrailer(g: Game): void;
  }
  export interface ThemeEntry { id: string; name: string }
  export interface Destination { place: string; game?: Game; url?: string }
  export type HostRequest = (operation: string, args?: unknown) => Promise<any>;
  export interface HomeProps { home: HomeApi; theme: ThemeEntry; request: HostRequest }
  export interface PageProps extends HomeProps { destination: Destination; onClose(): void }

  export const api: 1;
  export const ThemeRoot: ReactNS.ComponentType<{
    onInput(p: Press): boolean | void; hints?: Hints; children: ReactNS.ReactNode; style?: ReactNS.CSSProperties;
  }>;
  export const Stage: ReactNS.ComponentType<{ children: ReactNS.ReactNode; background?: string }>;
  export function useHome(): HomeApi;
  export function useSettings(): Settings;
  export function getSettings(): Settings;
  export function updateSettings(patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)): void;
  export function openDestination(d: Destination): boolean;
  export function playSound(kind: string, variation?: number): void;
  /** URL of a file inside the installed theme folder, or null while the server is starting. */
  export function asset(path: string): string | null;
}

/** A worker, built on its own and carried along as text (tools/build.mjs). */
declare module '*?bundled' { const source: string; export default source }
