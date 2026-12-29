// A game started from outside Steam often comes with a launcher or a mod manager, each in a window of its
// own. Steam lists them under "Switch windows"; this puts the game first in that list and gives the theme's
// Guide the same list.
import { useEffect, useState } from 'react';
const g = globalThis as any;
/** Steam itself. */
export const STEAM_APP = 769;

export interface GameWindow { id: number; title: string; front: boolean; canClose: boolean }
interface Seen { pid: number; exe: string; title: string; canClose: boolean }

const store = () => g.SteamUIStore?.WindowStore;
const seen = new Map<number, Seen>();
let front = 0;

const HELPER = /\b(launcher|mod ?organi[sz]er|vortex|nexus|updater?|install(er)?|setup|config(uration|urator)?|settings|crash|report(er)?|error|console|log|debug|explorer|desktop|cmd|terminal|steam(webhelper)?|heroic|lutris|bottles|epic games|gog galaxy|ubisoft connect|uplay|ea app|battle\.?net|rockstar games|\w*edit|loot|bodyslide|script extender)\b/i;
const words = (s: string) => s.toLowerCase().normalize('NFKD').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && w !== 'the' && w !== 'and');

/** How much a window looks like the game itself rather than a tool around it. */
export function likeness(w: { title: string; exe: string }, game: string): number {
  const name = words(game), title = words(w.title), shared = name.filter(x => title.includes(x)).length;
  const helper = (s: string) => HELPER.test(s) && !HELPER.test(game);
  return (name.length ? (3 * shared) / name.length : 0) - (helper(w.title) ? 4 : 0) - (helper(w.exe.replace(/^.*[\\/]|\.exe$/gi, '')) ? 2 : 0) - (w.title.trim() ? 0 : 6);
}
/**
 * The game first, the rest in Steam's order. Until someone has chosen a window Steam marks the first one
 * as the one in front, so then the one that really is in front has to stay there.
 */
export function gameFirst(ids: number[], info: (id: number) => { title: string; exe: string }, game: string, chosen: number, inFront: number): number[] {
  const out = ids.map((id, i) => ({ id, i, score: likeness(info(id), game) })).sort((a, b) => b.score - a.score || a.i - b.i).map(x => x.id);
  return !chosen && out.includes(inFront) ? [inFront, ...out.filter(id => id !== inFront)] : out;
}

export interface Running { appid: number; gameid: string; name: string; /** Steam is still starting it. */ starting?: boolean }
/** Steam's own state of a game: 4 is running, 1 is "starting". */
const RUNS = 4;
export function runningGame(): Running | null {
  try {
    const app = g.SteamUIStore?.MainRunningApp ?? g.DFL?.Router?.MainRunningApp, appid = Number(app?.appid ?? 0);
    return appid && appid !== STEAM_APP ? { appid, gameid: String(app.GetGameID?.() ?? app.gameid ?? appid), name: String(app.display_name ?? ''), starting: typeof app.display_status === 'number' && app.display_status !== RUNS } : null;
  } catch { return null; }
}
const idsOf = (appid: number): number[] => { try { return Array.from(store()?.GetAppWindowIDs?.(appid) ?? [], Number); } catch { return []; } };
async function readTitles(appid: number, ids: number[]) {
  try {
    for (const w of (await g.SteamClient?.System?.UI?.GetGameWindowsInfo?.(appid, ids)) ?? [])
      seen.set(w.windowid, { pid: 0, exe: '', ...seen.get(w.windowid), title: String(w.strTitle ?? ''), canClose: w.bCanClose === true });
  } catch { /* the list then shows what is known */ }
}
const info = (id: number) => seen.get(id) ?? { title: '', exe: '' };

/** The windows of a running game, for the theme's own Guide. */
export async function gameWindows(appid: number, name: string): Promise<GameWindow[]> {
  const ids = idsOf(appid); if (!ids.length) return [];
  await readTitles(appid, ids);
  const chosen = Number(store()?.GetAppFocusedWindowID?.(appid) ?? 0), current = chosen || (ids.includes(front) ? front : ids[0]);
  return gameFirst(ids, info, name, 1, 0).filter(id => info(id).title.trim()).map(id => ({ id, title: info(id).title, front: id === current, canClose: !!seen.get(id)?.canClose }));
}
const alike = (a: GameWindow[], b: GameWindow[]) => a.length === b.length && a.every((w, i) => w.id === b[i].id && w.title === b[i].title && w.front === b[i].front);
/** The game that is running now. */
export function useRunning(): Running | null {
  const [r, set] = useState(runningGame);
  useEffect(() => {
    const look = () => set(old => { const now = runningGame(); return old?.appid === now?.appid && old?.name === now?.name ? old : now; });
    look(); const t = setInterval(look, 1500); return () => clearInterval(t);
  }, []);
  return r;
}
/** Its windows, the game first, while `on`. */
export function useWindows(game: Running | null, on: boolean): GameWindow[] {
  const [list, set] = useState<GameWindow[]>([]);
  useEffect(() => {
    if (!game || !on) return;
    let live = true; const look = () => void gameWindows(game.appid, game.name).then(w => { if (live) set(old => (alike(old, w) ? old : w)); });
    look(); const t = setInterval(look, 2000); return () => { live = false; clearInterval(t); };
  }, [game, on]);
  return game ? list : [];
}
export function showGame(appid: number, window?: number) {
  try { if (window) store()?.SetFocusedAppWindowID?.(appid, window); } catch { /* Steam then shows the one it prefers */ }
  try { g.DFL?.Navigation?.CloseSideMenus?.(); } catch { /* none open */ }
  try { if (g.SteamUIStore?.NavigateToRunningApp) return void g.SteamUIStore.NavigateToRunningApp(); g.DFL?.Navigation?.Navigate?.('/apprunning'); } catch { /* no longer running */ }
}
export function closeGame(gameid: string) { try { g.SteamClient?.Apps?.TerminateApp?.(gameid, false); } catch { /* already gone */ } }

async function sortSteamsList(appid: number) {
  const s = store(), ids = idsOf(appid);
  if (ids.length < 2 || typeof s?.SetRunningAppWindowIDs !== 'function') return;
  await readTitles(appid, ids);
  const app = runningGame(), now = idsOf(appid), want = gameFirst(now, info, app?.appid === appid ? app.name : '', Number(s.GetAppFocusedWindowID?.(appid) ?? 0), front);
  if (now.length > 1 && want.some((id, i) => id !== now[i])) try { s.SetRunningAppWindowIDs(appid, want); } catch { /* Steam's order stays */ }
}

/** Follows which windows are open. Returns the function that stops it. */
export function watchWindows(changed: (focused: { appid: number; windowid: number }) => void): () => void {
  let live = true, reg: any;
  const onFocus = (e: any) => {
    if (!live) return;
    const list: any[] = e?.rgFocusable ?? [], now = e?.focusedApp, open = new Set(list.map(w => w.windowid));
    for (const id of seen.keys()) if (!open.has(id)) seen.delete(id);
    for (const w of list) seen.set(w.windowid, { title: '', canClose: false, ...seen.get(w.windowid), pid: Number(w.pid) || 0, exe: String(w.strExeName ?? '') });
    if (now?.appid && now.appid !== STEAM_APP && now.windowid) front = now.windowid;
    // Steam stores its own order while it handles this same event.
    const apps = new Set<number>(list.map(w => Number(w.appid)).filter(id => id && id !== STEAM_APP));
    setTimeout(() => { if (live) for (const id of apps) void sortSteamsList(id); }, 0);
    changed({ appid: Number(now?.appid ?? 0), windowid: Number(now?.windowid ?? 0) });
  };
  try { reg = g.SteamClient?.System?.UI?.RegisterForFocusChangeEvents?.(onFocus); } catch { /* not in this client */ }
  return () => { live = false; try { reg?.unregister?.(); } catch { /* already gone */ } };
}
