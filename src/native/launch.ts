// The moment a game starts, Steam opens that game's own page behind everything, and for games added from
// outside Steam ThemeHub's launch screen is gone by then. This screen stays in front until the game's window
// is there. It must never hide something that needs an answer, so it leaves for every dialog, menu or error,
// when B is pressed, and after a while in any case.
import type { Game } from 'themehub/native';
import { homeOnScreen, steamWindow } from '../input/steamMenus';
import { runningGame, STEAM_APP } from './windows';

const g = globalThis as any;
const LONGEST = 45000, AFTER_START = 15000, FADE = 200;
/** @decky/ui GamepadButton: everything up to START, but not the Steam and "..." buttons. */
const CANCEL = 2, LAST_PAD_BUTTON = 14;

interface Starting { appid: number; gameid: string; name: string }
export interface LaunchHost { on(): boolean; moving(): boolean; document(): Document | null; /** Puts the stylesheet in place now. */ dress(): void; find(gameid: string): Starting | null; goHome(): void; returnHome(): boolean }

let host: LaunchHost | null = null;
let shown: { game: Starting; doc: Document; box: HTMLElement; since: number; ran: number; ended: number; action: number; timer: ReturnType<typeof setInterval>; free(): void } | null = null;
let homeSeen = 0;

const path = () => String(steamWindow()?.m_history?.location?.pathname ?? '');
const menuOpen = () => { try { return Number(steamWindow()?.MenuStore?.GetOpenSideMenu?.() ?? 0) > 0; } catch { return false; } };
export const launching = () => !!shown;

export function lift() {
  const s = shown; if (!s) return;
  shown = null; clearInterval(s.timer); s.free(); s.box.dataset.off = 'true';
  setTimeout(() => s.box.remove(), FADE);
}
/** B: back to the dashboard. The game keeps starting. */
export function leaveLaunch() { const from = path(); lift(); if (from.startsWith('/library/app/')) host?.goHome(); }

function raise(game: Starting, action = 0) {
  if (shown?.game.appid === game.appid) { if (action) shown.action = action; return; }
  lift();
  const doc = host?.document(); if (!doc?.body || !host) return;
  host.dress();
  const box = doc.createElement('div'), panel = doc.createElement('div'), title = doc.createElement('h1'), loader = doc.createElement('div'), text = doc.createElement('p'), button = doc.createElement('button');
  box.className = 'b5-launch'; box.dataset.motion = String(host.moving()); box.style.zIndex = '2147482990'; box.setAttribute('role', 'status');
  panel.className = 'dht-launch-panel'; loader.className = 'dht-launch-loader'; for (let i = 0; i < 4; i++) loader.append(doc.createElement('i'));
  title.textContent = game.name; text.textContent = 'Loading…'; button.textContent = 'B · Return home'; button.onclick = leaveLaunch;
  panel.append(title, loader, text, button); box.append(panel); doc.body.append(box);
  // Steam's page below still has the controller's attention: A on it could cancel the launch.
  const view = doc.defaultView, hold = (e: Event) => {
    const n = Number((e as CustomEvent).detail?.button); if (!(n >= 1 && n <= LAST_PAD_BUTTON)) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (n === CANCEL && e.type === 'vgp_onbuttondown' && !(e as CustomEvent).detail?.is_repeat) leaveLaunch();
  };
  const events = ['vgp_onbuttondown', 'vgp_onbuttonup']; for (const e of events) view?.addEventListener(e, hold, true);
  shown = { game, doc, box, since: Date.now(), ran: 0, ended: 0, action, timer: setInterval(check, 200), free: () => { for (const e of events) view?.removeEventListener(e, hold, true); } };
}

function check() {
  const s = shown; if (!s) return;
  const now = Date.now(), at = path(), running = runningGame()?.appid === s.game.appid || at === '/apprunning';
  if (running) s.ran ||= now; else if (s.ran && now - s.ran > 1500) return lift();
  const asks = !!s.doc.querySelector('.ModalPosition,.ModalOverlayContent.active'), elsewhere = !!at && at !== '/apprunning' && !homeOnScreen() && !at.startsWith(`/library/app/${s.game.appid}`);
  const late = now - s.since > (s.action ? LONGEST : 5000) || (s.ran && now - s.ran > AFTER_START) || (s.ended && !s.ran && now - s.ended > 8000);
  if (asks || elsewhere || late || menuOpen() || !host?.on()) lift();
}

/** The theme is about to start this game. Steam games have ThemeHub's own screen, which stays until their window opens. */
export function expectLaunch(game: Game) {
  if (host?.on() && game.shortcut) raise({ appid: game.appid, gameid: game.gameid, name: game.name });
}
/** Some window has come to the front. */
export function focusMoved(w: { appid: number; windowid: number }) { if (w.appid && w.appid !== STEAM_APP && w.windowid) lift(); }

export function watchLaunches(own: LaunchHost): () => void {
  host = own;
  const apps = g.SteamClient?.Apps, stops: (() => void)[] = [];
  const listen = (from: any, name: string, f: (...a: any[]) => void) => { try { const r = from?.[name]?.(f); if (r) stops.push(() => r.unregister?.()); } catch { /* not in this client */ } };
  const ours = (gameid: unknown) => !!shown && (String(gameid) === shown.game.gameid || String(gameid) === String(shown.game.appid));

  // Steam leaves the home page while it handles the start, before we hear of it.
  let home = homeOnScreen(), history: any;
  const moved = () => { const now = homeOnScreen(); if (home || now) homeSeen = Date.now(); home = now; };
  const follow = () => { const h = steamWindow()?.m_history; if (h === history) return; history = h; try { const off = h?.listen?.(moved); if (off) stops.push(off); } catch { /* then only the check below */ } moved(); };
  follow(); const timer = setInterval(() => { follow(); if (homeOnScreen()) homeSeen = Date.now(); }, 1000); stops.push(() => clearInterval(timer));

  let last: Starting | null = null;
  listen(apps, 'RegisterForGameActionStart', (action: number, gameid: string, kind: string) => {
    if (kind !== 'LaunchApp' || !own.on() || !(homeOnScreen() || Date.now() - homeSeen < 1500)) return;
    const game = own.find(String(gameid)); if (!game) return;
    last = game;
    // ThemeHub covers Steam games itself; step in only where it does not.
    if (shown || BigInt.asUintN(64, BigInt(gameid)) >> 32n) return raise(game, action);
    setTimeout(() => { if (!own.document()?.querySelector('.dht-launch') && !runningGame()) raise(game, action); }, 300);
  });
  listen(apps, 'RegisterForGameActionTaskChange', (_: number, gameid: string, __: string, task: string) => { if (ours(gameid) && /^(Failed|Cancelled)$/.test(task)) lift(); });
  listen(apps, 'RegisterForGameActionShowError', (_: number, gameid: string) => { if (ours(gameid)) lift(); });
  // Steam asks its own page for something. Most of these answer themselves; leave only if one is still waiting.
  const asked = () => { const s = shown; if (s?.action) setTimeout(() => { try { if (shown === s) apps.GetGameActionDetails(s.action, (d: any) => { if (shown === s && d?.bWaitingForUI) lift(); }); } catch { /* the dialog itself is noticed by check() */ } }, 350); };
  listen(apps, 'RegisterForGameActionUserRequest', (_: number, gameid: string) => { if (ours(gameid)) asked(); });
  listen(apps, 'RegisterForGameActionShowUI', asked);
  listen(apps, 'RegisterForGameActionEnd', (action: number) => { if (shown && shown.action === action) shown.ended = Date.now(); });
  // After the game Steam goes back to its page. ThemeHub returns home for Steam games only.
  listen(g.SteamClient?.GameSessions, 'RegisterForAppLifetimeNotifications', (e: any) => {
    const game = last; if (!game || e?.bRunning !== false || (e.unAppID && Number(e.unAppID) !== game.appid)) return;
    let tries = 0; const wait = setInterval(() => {
      if (++tries > 12) return clearInterval(wait);
      if (runningGame() || !path().startsWith(`/library/app/${game.appid}`)) return;
      clearInterval(wait); last = null; if (own.returnHome()) own.goHome();
    }, 120);
  });
  return () => { lift(); if (host === own) host = null; stops.forEach(f => { try { f(); } catch { /* already gone */ } }); };
}
