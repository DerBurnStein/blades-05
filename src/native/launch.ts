// The moment a game starts, Steam opens that game's own page behind everything ("Starting launch..."), and
// ThemeHub's launch screen steps aside whenever Steam checks something, or goes early for games added from
// outside Steam. This screen stays in front for the whole start, until the game's window is there to stay.
// It must never hide something that needs an answer, so it makes way for every dialog, menu or error, comes
// back once that is settled, and leaves when B is pressed.
import type { Game } from 'themehub/native';
import { homeOnScreen, steamWindow } from '../input/steamMenus';
import { runningGame, STEAM_APP } from './windows';

const g = globalThis as any;
const FADE = 200, /** Nothing has started. */ NO_ACTION = 5000, /** One step of the start; Steam names each one. */ STEP = 150000, LONG_STEP = 900000,
  /** The game runs, but no window was reported. */ RAN = 40000, /** Steam is done, but nothing runs. */ ENDED = 15000, /** A window is there to stay, not just a splash. */ STAYS = 1500;
/** @decky/ui GamepadButton: everything up to START, but not the Steam and "..." buttons. */
const OK = 1, CANCEL = 2, LAST_PAD_BUTTON = 14;
/** Steps that can take a while say so; all others are over in a moment. */
const STEPS: Record<string, string> = {
  DownloadingDepots: 'Downloading an update…', DownloadingWorkshop: 'Downloading workshop items…', SynchronizingCloud: 'Synchronizing saved games…',
  ProcessingShaderCache: 'Preparing graphics…', RunningInstallScript: 'Installing components…', UpdatingDRM: 'Updating the game…', VerifyingFiles: 'Checking the game…',
};
const SLOW = /^(Downloading|Processing|RunningInstall)/;

interface Starting { appid: number; gameid: string; name: string }
export interface LaunchHost { on(): boolean; moving(): boolean; document(): Document | null; /** Puts the stylesheet in place now. */ dress(): void; find(gameid: string): Starting | null; goHome(): void; returnHome(): boolean }
interface Shown {
  game: Starting; doc: Document; box: HTMLElement; text: HTMLElement; skip: HTMLElement; action: number; task: string;
  since: number; /** When the current step began. */ step: number; ran: number; ended: number; /** Since when a window of the game is in front. */ front: number;
  timer: ReturnType<typeof setInterval>; free(): void;
}

let host: LaunchHost | null = null, shown: Shown | null = null;
/** Made way for a question; comes back when the start goes on. */
let paused: { game: Starting; action: number } | null = null;
let homeSeen = 0;

const path = () => String(steamWindow()?.m_history?.location?.pathname ?? '');
const menuOpen = () => { try { return Number(steamWindow()?.MenuStore?.GetOpenSideMenu?.() ?? 0) > 0; } catch { return false; } };
const isShortcut = (gameid: string) => { try { return BigInt.asUintN(64, BigInt(gameid)) >> 32n !== 0n; } catch { return false; } };
/** Something of Steam's waits for an answer. */
const asking = (doc: Document) => Array.from(doc.querySelectorAll<HTMLElement>('.ModalPosition,.ModalOverlayContent.active')).some(e => e.childElementCount > 0 && e.getClientRects().length > 0);
export const launching = () => !!shown;

export function lift() {
  const s = shown; if (!s) return;
  shown = null; clearInterval(s.timer); s.free(); s.box.dataset.off = 'true'; s.doc.documentElement.removeAttribute('data-b5-launch');
  setTimeout(() => s.box.remove(), FADE);
}
/** Steam needs an answer: its page has to be visible until then. */
function pause() { if (shown) paused = { game: shown.game, action: shown.action }; lift(); }
/** B: back to the dashboard. The game keeps starting. */
export function leaveLaunch() { const from = path(); paused = null; lift(); if (from.startsWith('/library/app/')) host?.goHome(); }
/** Steam offers this for one step only. */
function skip() { const s = shown; if (s?.task !== 'ProcessingShaderCache') return; try { g.SteamClient.Apps.ContinueGameAction(s.action, 'SkipShaders'); } catch { /* it carries on */ } }

function raise(game: Starting, action = 0) {
  paused = null;
  if (shown?.game.appid === game.appid) { if (action) { shown.action = action; shown.step = Date.now(); } return; }
  lift();
  const doc = host?.document(); if (!doc?.body || !host) return;
  host.dress();
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', words = '') => { const e = doc.createElement(tag); if (name) e.className = name; e.textContent = words; return e; };
  const box = make('div', 'b5-launch'), panel = make('div', 'dht-launch-panel'), loader = make('div', 'dht-launch-loader'), text = make('p', '', 'Loading…'), keys = make('div', 'b5-launch-keys'), a = make('button', '', 'A · Skip'), b = make('button', '', 'B · Return home');
  box.dataset.motion = String(host.moving()); box.style.zIndex = '2147482990'; box.setAttribute('role', 'status');
  for (let i = 0; i < 4; i++) loader.append(doc.createElement('i'));
  a.onclick = skip; a.hidden = true; b.onclick = leaveLaunch; keys.append(a, b);
  panel.append(make('h1', '', game.name), loader, text, keys); box.append(panel); doc.body.append(box);
  // ThemeHub's own screen looks the same but comes and goes; one of the two is enough.
  doc.documentElement.setAttribute('data-b5-launch', '');
  // Steam's page below still has the controller's attention: A on it could cancel the launch.
  const view = doc.defaultView, hold = (e: Event) => {
    const n = Number((e as CustomEvent).detail?.button); if (!(n >= 1 && n <= LAST_PAD_BUTTON)) return;
    const first = e.type === 'vgp_onbuttondown' && !(e as CustomEvent).detail?.is_repeat;
    // ThemeHub's screen has to hear B as well, or it would be left standing.
    if (!(n === CANCEL && doc.querySelector('.dht-launch'))) { e.stopImmediatePropagation(); e.preventDefault(); }
    if (first && n === CANCEL) leaveLaunch(); else if (first && n === OK) skip();
  };
  const events = ['vgp_onbuttondown', 'vgp_onbuttonup']; for (const e of events) view?.addEventListener(e, hold, true);
  const now = Date.now();
  shown = { game, doc, box, text, skip: a, action, task: '', since: now, step: now, ran: 0, ended: 0, front: 0, timer: setInterval(check, 200), free: () => { for (const e of events) view?.removeEventListener(e, hold, true); } };
}

function check() {
  const s = shown; if (!s) return;
  if (asking(s.doc)) return pause();
  const now = Date.now(), at = path(), app = runningGame(), mine = app?.appid === s.game.appid, runs = (mine && !app.starting) || at === '/apprunning';
  if (runs) { s.ran ||= now; s.ended = 0; } else if (s.ran && !mine && now - s.ran > 1500) return lift();
  const elsewhere = !!at && at !== '/apprunning' && !homeOnScreen() && !at.startsWith(`/library/app/${s.game.appid}`);
  const there = s.front && now - s.front > (s.ran ? STAYS : STAYS * 5);
  const late = (!s.action && !s.ran && now - s.since > NO_ACTION) || (!s.ran && now - s.step > (SLOW.test(s.task) ? LONG_STEP : STEP)) || (s.ran && now - s.ran > RAN) || (s.ended && !s.ran && now - s.ended > ENDED);
  if (there || elsewhere || late || menuOpen() || !host?.on()) lift();
}

/** The theme is about to start this game. */
export function expectLaunch(game: Game) {
  if (host?.on() && (game.shortcut || game.installed) && runningGame()?.appid !== game.appid) raise({ appid: game.appid, gameid: game.gameid, name: game.name });
}
/** Some window has come to the front. A launcher or a splash screen may go again, and then Steam's page would show. */
export function focusMoved(w: { appid: number; windowid: number }) {
  const s = shown; if (!s) return;
  const game = w.windowid && w.appid !== STEAM_APP && (w.appid || isShortcut(s.game.gameid));
  if (game) s.front ||= Date.now(); else s.front = 0;
}

export function watchLaunches(own: LaunchHost): () => void {
  host = own;
  const apps = g.SteamClient?.Apps, stops: (() => void)[] = [];
  const listen = (from: any, name: string, f: (...a: any[]) => void) => { try { const r = from?.[name]?.(f); if (r) stops.push(() => r.unregister?.()); } catch { /* not in this client */ } };
  const same = (game: Starting | undefined, gameid: unknown) => !!game && (String(gameid) === game.gameid || String(gameid) === String(game.appid));
  const ours = (gameid: unknown) => same(shown?.game, gameid);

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
    raise(game, action);
  });
  listen(apps, 'RegisterForGameActionTaskChange', (action: number, gameid: string, _: string, task: string) => {
    if (/^(Failed|Cancelled)$/.test(task)) { if (ours(gameid)) lift(); if (same(paused?.game, gameid)) paused = null; return; }
    if (ours(gameid) && shown) { const s = shown; s.task = task; s.step = Date.now(); s.text.textContent = STEPS[task] ?? 'Loading…'; s.skip.hidden = task !== 'ProcessingShaderCache'; return; }
    // The question has been answered and the start goes on.
    const p = paused; if (!p || !same(p.game, gameid) || /^Show/.test(task)) return;
    setTimeout(() => { const doc = own.document(); if (paused === p && doc && !asking(doc) && own.on() && path().startsWith(`/library/app/${p.game.appid}`)) raise(p.game, action); }, 300);
  });
  listen(apps, 'RegisterForGameActionShowError', (_: number, gameid: string) => { if (same(paused?.game, gameid)) paused = null; if (ours(gameid)) lift(); });
  // Steam asks its own page for something. Most of these answer themselves; make way only if one is still waiting.
  const asked = (task?: unknown) => {
    const s = shown; if (!s?.action) return;
    const ask = () => { try { if (shown === s) apps.GetGameActionDetails(s.action, (d: any) => { if (shown === s && d?.bWaitingForUI) pause(); }); } catch { /* the dialog itself is noticed by check() */ } };
    setTimeout(ask, task === 'ShowInterstitials' ? 2000 : 800);
  };
  listen(apps, 'RegisterForGameActionUserRequest', (_: number, gameid: string, __: string, task: string) => { if (ours(gameid)) asked(task); });
  listen(apps, 'RegisterForGameActionShowUI', () => asked());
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
  return () => { paused = null; lift(); if (host === own) host = null; stops.forEach(f => { try { f(); } catch { /* already gone */ } }); };
}
