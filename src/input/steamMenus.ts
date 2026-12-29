// Steam button and "..." button -> themed panels.
//
// Steam reacts to both buttons by calling methods on its window's MenuStore. While our
// home is what the user is looking at, those calls open our panels instead. Everywhere
// else Steam opens its own menu and native/panels.tsx may show ours in its place. With the
// feature switched off, under a ThemeHub overlay, or after anything unexpected, Steam's
// own code runs untouched.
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

/** 0 none, 1 the Steam menu, 2 Quick Access. */
export function openMenu(store: Store | undefined): number {
  try { return Number(store?.GetOpenSideMenu?.() ?? store?.m_eOpenSideMenu ?? 0) || 0; } catch { return 0; }
}
export const sideOf = (menu: number): Side | null => (menu === MAIN ? 'left' : menu === QUICK_ACCESS ? 'right' : null);
/** Steam's own menu. Without a tab Quick Access opens where it was left. */
function openNative(store: Store, side: Side, tab?: number) {
  if (side === 'left') store.OpenMainMenu ? store.OpenMainMenu() : store.OpenSideMenu(MAIN);
  else if (tab === undefined && store.OpenSideMenu) store.OpenSideMenu(QUICK_ACCESS); else store.OpenQuickAccessMenu(tab);
}
type Next = (args: unknown[]) => unknown;
/** Gets a call of one of Steam's methods; `next` passes it on. */
type Layer = (method: string, args: unknown[], next: Next) => unknown;
interface Hook { patched: unknown; layers: Layer[]; restore(): void }
/** One replacement for each method, whatever comes and goes: the dashboard is loaded anew after every game. */
const hooks: WeakMap<Store, Map<string, Hook>> = (g[Symbol.for('blades-05.menu-hooks')] ??= new WeakMap());

/** Listens in on methods of Steam's. Returns the function that stops it. */
function wrap(store: Store, methods: readonly string[], layer: Layer): () => void {
  const mine = hooks.get(store) ?? new Map<string, Hook>(), used: [string, Hook][] = []; hooks.set(store, mine);
  for (const method of methods) {
    const original = store[method]; let hook = mine.get(method);
    if (typeof original !== 'function') continue;
    if (!hook || original !== hook.patched) {
      const layers: Layer[] = [], own = Object.getOwnPropertyDescriptor(store, method);
      const patched = function (this: Store, ...all: unknown[]) { return layers.reduce<Next>((next, one) => args => one(method, args, next), args => original.apply(this ?? store, args))(all); };
      try { store[method] = patched; } catch { continue; }
      if (store[method] !== patched) continue;
      mine.set(method, hook = { patched, layers, restore() {
        // If something wrapped us meanwhile, leave its wrapper; ours does nothing any more.
        if (store[method] !== patched) return;
        if (own) Object.defineProperty(store, method, own); else delete store[method];
        mine.delete(method);
      } });
    }
    hook.layers.push(layer); used.push([method, hook]);
  }
  return () => { for (const [, hook] of used.splice(0)) try { hook.layers.splice(hook.layers.indexOf(layer), 1); if (!hook.layers.length) hook.restore(); } catch { /* window already gone */ } };
}

export interface Binding { native(side: Side, tab?: number): void; dispose(): void }

/** `take` returns true when it handled the press; false lets Steam handle it. */
export function bindMenuStore(store: Store, take: (side: Side) => boolean): Binding {
  let bypass = 0;
  const free = wrap(store, METHODS, (method, args, next) => {
    if (!bypass) {
      const side = sideFor(method, args);
      // A native menu that is already open keeps its own button, so it can be closed.
      try { if (side && !openMenu(store) && take(side)) return undefined; } catch { /* fall through to Steam */ }
    }
    // OpenMainMenu may call OpenSideMenu itself; that inner call belongs to Steam too.
    bypass++;
    try { return next(args); } finally { bypass--; }
  });
  return {
    native(side, tab) { bypass++; try { openNative(store, side, tab); } finally { bypass--; } },
    dispose: free,
  };
}

export interface Follower {
  /** Steam is about to open or close a menu. Returns what to do when it has. */ before(): () => void;
  /** Another menu is open now, or none. `button`: the Steam or "..." button did it, not Steam itself or another plug-in. */ changed(menu: number, button: boolean): void;
}
/** Lets Steam open and close its menus as always, and hears of it at once: before the next picture is drawn. */
export function followMenuStore(store: Store, follow: Follower): Binding {
  let inner = 0, own = false;
  const free = wrap(store, [...METHODS, 'CloseSideMenus', 'OnMenuDeactivated'], (method, args, next) => {
    if (inner) return next(args);
    const was = openMenu(store); let after = () => {};
    try { after = follow.before(); } catch { /* it just opens as always */ }
    inner++;
    try { return next(args); } finally {
      inner--; const now = openMenu(store);
      try { after(); if (now !== was) follow.changed(now, !own && (method === 'ToggleSideMenu' || method === 'OpenMainMenu')); } catch { /* Steam's menu is open then */ }
    }
  });
  return {
    native(side, tab) { own = true; try { openNative(store, side, tab); } finally { own = false; } },
    dispose: free,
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
