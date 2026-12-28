// Steam button and "..." button -> themed panels.
//
// Steam reacts to both buttons by calling methods on its window's MenuStore. While our
// home is what the user is looking at, those calls open our panels instead. Everything
// else (in a game, on another page, under a ThemeHub overlay, feature switched off, or
// anything unexpected) goes to Steam's own code untouched.
import { useEffect, useRef } from 'react';

export type Side = 'left' | 'right';
type Store = Record<string, any>;
const g = globalThis as any;

const MAIN = 1, QUICK_ACCESS = 2; // @decky/ui SideMenu
const METHODS = ['OpenMainMenu', 'OpenQuickAccessMenu', 'OpenSideMenu', 'ToggleSideMenu'] as const;

export const steamWindow = (): Store | undefined => {
  try {
    return (g.SteamUIStore?.WindowStore ?? g.DFL?.Router?.WindowStore)?.GamepadUIMainWindowInstance ?? undefined;
  } catch { return undefined; }
};

/** Steam keeps our home mounted behind other pages; only these two routes actually show it. */
export function homeOnScreen(): boolean {
  try {
    const path = steamWindow()?.m_history?.location?.pathname;
    return typeof path !== 'string' || path === '/library/home' || path === '/deck-home-themes';
  } catch { return false; }
}

function sideFor(method: string, args: unknown[]): Side | null {
  if (method === 'OpenMainMenu') return 'left';
  if (method === 'OpenQuickAccessMenu') return 'right';
  return args[0] === MAIN ? 'left' : args[0] === QUICK_ACCESS ? 'right' : null;
}

function nativeMenuOpen(store: Store): boolean {
  try {
    return Number(store.GetOpenSideMenu?.() ?? store.m_eOpenSideMenu ?? 0) > 0;
  } catch { return false; }
}

export interface Binding { native(side: Side, tab?: number): void; dispose(): void }

/** `take` returns true when it handled the press; false lets Steam handle it. */
export function bindMenuStore(store: Store, take: (side: Side) => boolean): Binding {
  let live = true, bypass = 0;
  const undo: (() => void)[] = [];
  for (const method of METHODS) {
    const original = store[method];
    if (typeof original !== 'function') continue;
    const own = Object.getOwnPropertyDescriptor(store, method);
    const patched = function (this: Store, ...args: unknown[]) {
      const self = this ?? store;
      if (live && !bypass) {
        const side = sideFor(method, args);
        // A native menu that is already open keeps its own button, so it can be closed.
        try { if (side && !nativeMenuOpen(store) && take(side)) return undefined; } catch { /* fall through to Steam */ }
      }
      // OpenMainMenu may call OpenSideMenu itself; that inner call belongs to Steam too.
      bypass++;
      try { return original.apply(self, args); } finally { bypass--; }
    };
    try { store[method] = patched; } catch { continue; }
    if (store[method] !== patched) continue;
    undo.push(() => {
      // If another plugin wrapped us meanwhile, leave its wrapper; ours is inert once !live.
      if (store[method] !== patched) return;
      if (own) Object.defineProperty(store, method, own); else delete store[method];
    });
  }
  return {
    native(side, tab) {
      bypass++;
      try {
        if (side === 'left') store.OpenMainMenu ? store.OpenMainMenu() : store.OpenSideMenu(MAIN);
        else if (store.OpenQuickAccessMenu) tab === undefined ? store.OpenQuickAccessMenu() : store.OpenQuickAccessMenu(tab);
        else store.OpenSideMenu(QUICK_ACCESS);
      } finally { bypass--; }
    },
    dispose() { live = false; undo.reverse().forEach(f => { try { f(); } catch { /* window already gone */ } }); undo.length = 0; },
  };
}

/**
 * Keeps the hook on whichever MenuStore Steam currently uses (it makes a new one when its
 * window is recreated). Returns a function that opens Steam's own menu.
 */
export function useSteamMenus(take: (side: Side) => boolean): (side: Side, tab?: number) => void {
  const latest = useRef(take); latest.current = take;
  const bound = useRef<{ store: Store; binding: Binding } | null>(null);
  useEffect(() => {
    const sync = () => {
      const store = steamWindow()?.MenuStore as Store | undefined;
      if (store === bound.current?.store) return;
      bound.current?.binding.dispose();
      bound.current = store ? { store, binding: bindMenuStore(store, side => homeOnScreen() && latest.current(side)) } : null;
    };
    sync();
    const timer = setInterval(sync, 2000);
    return () => { clearInterval(timer); bound.current?.binding.dispose(); bound.current = null; };
  }, []);
  return (side, tab) => {
    if (bound.current) return bound.current.binding.native(side, tab);
    const nav = g.DFL?.Navigation;
    side === 'left' ? nav?.OpenMainMenu?.() : nav?.OpenQuickAccessMenu?.(tab);
  };
}
