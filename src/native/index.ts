// What the theme does outside its own pages: its panels over a game, Steam's menus and Settings in its look, the
// launch screen, and the list of open windows. It outlives the dashboard, because a game is running then, and ends on its own as soon as
// another theme is chosen, ThemeHub is switched off or the plugin is gone.
import { asset, getSettings, type Game } from 'themehub/native';
import { LABEL_SETS } from '../config/theme';
import { cleanPrefs } from '../config/prefs';
import { navigate } from '../data/steam';
import { steamWindow } from '../input/steamMenus';
import { classesIn } from './classes';
import { steamDocuments } from './documents';
import { focusMoved, watchLaunches } from './launch';
import { PAGE } from './pageSkin';
import { watchPanels } from './panels';
import { skin } from './skin';
import { watchWindows } from './windows';

const g = globalThis as any, ID = 'blades05-steam', EVERY = 2000;
interface Running { theme: string; stop(): void; check(): void }
let running: Running | null = null, games: Map<number, Game> | null = null;
/** Parts of Steam this client names differently; they keep Steam's look. */
export let untouched: string[] = [];

export const setGames = (byId: Map<number, Game>) => { games = byId; };
export const checkNative = () => running?.check();

const pluginListed = () => { try { const all = g.DeckyPluginLoader?.plugins; return Array.isArray(all) && all.some((p: any) => p?.name === 'ThemeHub'); } catch { return false; } };

export function startNative(theme: string) {
  if (running?.theme === theme) return running.check();
  running?.stop();
  // A copy left by an earlier version of the theme.
  try { g[ID]?.stop(); } catch { /* it is gone */ }

  const dressed = new Set<Document>(), listed = pluginListed();
  let known: Set<string> | null = null, looked = false, css = '', version = '', live = true, history: any = null, unfollow: (() => void) | undefined;
  const settings = () => { const s = getSettings(); return { s, prefs: cleanPrefs(s.frameData?.[theme]) }; };
  const active = () => { const { s } = settings(); return s.enabled !== false && s.theme === 'native' && s.activeTheme === theme && (!listed || pluginListed()); };

  const dress = () => {
    const { prefs } = settings(), brand = LABEL_SETS[prefs.labels].brand, menus = prefs.steamMenus && looked, pages = prefs.steamPages && looked;
    const key = [menus, pages, prefs.gamePanels, prefs.launchScreen, brand, asset('assets/brushed.png')].join();
    if (key !== version) { const made = skin({ menus, pages, panels: prefs.gamePanels, launch: prefs.launchScreen, brand }, f => asset(`assets/${f}`), known); css = made.css; untouched = made.missing; version = key; }
    for (const doc of new Set([...steamDocuments(), ...dressed])) try {
      if (!doc.defaultView || doc.defaultView.closed) { dressed.delete(doc); continue; }
      let el = doc.getElementById(ID);
      if (!css) { el?.remove(); continue; }
      if (!el) { el = doc.createElement('style'); el.id = ID; doc.head.append(el); dressed.add(doc); }
      if (el.dataset.version !== version) { el.textContent = css; el.dataset.version = version; }
    } catch { dressed.delete(doc); }
    follow();
  };
  /** Says on <html> that Steam's Settings are open. Told by Steam's own router before the page is drawn, so its old look never shows. */
  const mark = (path: string = String(steamWindow()?.m_history?.location?.pathname ?? '')) => {
    const root = uiDocument()?.documentElement; if (!root) return;
    const { s, prefs } = settings(), on = live && prefs.steamPages && /^\/settings(\/|$)/.test(path);
    if (on !== (root.getAttribute(PAGE) === 'settings')) on ? root.setAttribute(PAGE, 'settings') : root.removeAttribute(PAGE);
    root.toggleAttribute('data-b5-still', on && (s.animations === false || !prefs.ambient));
  };
  const follow = () => {
    const h = steamWindow()?.m_history;
    if (h !== history) { try { unfollow?.(); } catch { /* it is gone */ } history = h; unfollow = undefined; try { unfollow = h?.listen?.((e: any) => { if (live) { mark(e?.location?.pathname ?? e?.pathname); setTimeout(() => panels.check(), 0); } }); } catch { /* the check every two seconds is left */ } }
    mark();
  };
  const uiDocument = () => { const d = steamWindow()?.BrowserWindow?.document as Document | undefined; return d?.body ? d : (steamDocuments().values().next().value ?? null); };
  const goHome = () => navigate('/library/home');
  const find = (gameid: string) => {
    for (const x of games?.values() ?? []) if (x.gameid === gameid || String(x.appid) === gameid) return { appid: x.appid, gameid: x.gameid, name: x.name };
    try { const o = g.appStore?.GetAppOverviewByGameID?.(gameid); return o ? { appid: Number(o.appid), gameid, name: String(o.display_name ?? '') } : null; } catch { return null; }
  };

  const panels = watchPanels({ prefs: () => settings().prefs, active, document: uiDocument });
  const off = [
    () => panels.stop(),
    watchLaunches({ on: () => live && active() && settings().prefs.launchScreen, moving: () => getSettings().animations !== false, document: uiDocument, dress, find, goHome, returnHome: () => active() && getSettings().returnToThemeAfterGame !== false }),
    watchWindows(w => { focusMoved(w); if (live) check(); }),
  ];
  const check = () => { if (!live) return; if (active()) { dress(); panels.check(); } else stop(); };
  const timer = setInterval(check, EVERY);
  const stop = () => {
    if (!live) return;
    live = false; mark(''); try { unfollow?.(); } catch { /* it is gone */ } clearInterval(timer); clearTimeout(first); off.forEach(f => f());
    for (const doc of dressed) try { doc.getElementById(ID)?.remove(); } catch { /* closed */ }
    dressed.clear(); if (running === self) running = null; if (g[ID] === self) delete g[ID];
  };
  const self: Running = { theme, stop, check };
  running = g[ID] = self;
  // The dashboard comes first. Reading Steam's class names takes a moment.
  const first = setTimeout(async () => { try { known = await classesIn(document); } catch { known = null; } looked = true; check(); }, 2500);
}
