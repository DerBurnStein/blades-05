// Stand-ins for the parts of Steam's own window a theme may touch: the two side menus,
// navigation, power, brightness, volume, battery and the achievement cache.
// Plain DOM (no React) so tests/realhost.test.mjs can load it into ThemeHub's own preview too.

export type Recorder = (op: string, args?: unknown) => void;
export interface FakeSteam {
  /** 0 none, 1 Steam menu, 2 Quick Access. */ openMenu(): number;
  route(): string; setRoute(path: string): void;
  /** A new window object with a new MenuStore, as when Steam recreates its window. */ replaceMenuStore(): void;
  /** MenuStore methods something has replaced on the current instance. */ patchedMenuMethods(): string[];
  setBattery(patch: Record<string, unknown>): void; setBrightness(v: number): void; setVolume(v: number): void;
  setRunning(app: { appid: number; display_name: string } | null): void;
  /** Live registrations, to catch listeners a theme leaves behind. */ listeners(): Record<string, number>;
  onRoute(f: () => void): void;
  /** What Steam does when a game starts: its own page first, the events after. Returns the action's number. */ startGame(app: FakeApp): number;
  /** An event of that launch, e.g. ('TaskChange', 'Failed'). */ launchEvent(kind: string, ...args: unknown[]): void;
  /** The game runs, with these windows (id, title, program); the first one, or `front`, is in front. */ setWindows(app: FakeApp | null, windows?: FakeWindow[], front?: number): void;
  /** The window list in Steam's order, and the one chosen (0: none). */ windowList(appid: number): { ids: number[]; chosen: number };
}
export interface FakeApp { appid: number; gameid: string; display_name: string; /** Steam's own state: 1 while it is still starting, 4 or nothing when it runs. */ display_status?: number }
export interface FakeWindow { id: number; title: string; exe: string }

const HOME = '/library/home';
/** Keys and the controller buttons they stand for (@decky/ui GamepadButton). */
const PAD: Record<string, number> = { Enter: 1, Escape: 2, x: 3, y: 4, q: 5, e: 6, z: 7, c: 8, ArrowUp: 9, ArrowDown: 10, ArrowLeft: 11, ArrowRight: 12, m: 14 };

/** Made-up achievements with small drawn pictures. */
const NAMES = ['First Light', 'Long Way Round', 'No Stone Unturned', 'Night Shift', 'Perfect Landing', 'Old Friends', 'Against the Tide', 'Paper Trail', 'Second Wind', 'Home Before Dinner'];
function trophies(p?: { unlocked: number; total: number }) {
  return Array.from({ length: p?.total ?? 0 }, (_, i) => { const hue = (i * 47) % 360, done = i < p!.unlocked;
    return { strID: `a${i}`, strName: `${NAMES[i % NAMES.length]}${i >= NAMES.length ? ` ${Math.floor(i / NAMES.length) + 1}` : ''}`, strDescription: 'Reach the lighthouse without stopping to rest.', bAchieved: done, bHidden: i % 7 === 6, rtUnlocked: done ? 1160000000 - i * 260000 : 0, flAchieved: Math.max(0.4, 78 - i * 3.3),
      strImage: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="hsl(${hue} 45% ${done ? 42 : 30}%)"/><circle cx="32" cy="27" r="14" fill="hsl(${hue} 70% 74%)"/><path d="M12 64Q32 34 52 64Z" fill="hsl(${hue} 60% 62%)"/></svg>`) }; });
}

export function installFakeSteam(record: Recorder, user = 'Casey'): FakeSteam {
  const w = window as any;
  const routeListeners = new Set<() => void>();
  let path = HOME;

  // ── the two native menus: flat blue on purpose, so they can't be mistaken for themed panels ──
  // They lie where Steam has them, before the page: the shade, the Steam menu, Quick Access.
  const rest = document.createElement('div'), [shade, left, right, pageArea, footer] = Array.from({ length: 5 }, () => document.createElement('div'));
  rest.id = 'MainNavMenu-Rest'; pageArea.id = 'Header.Main.Footer'; pageArea.innerHTML = '<div id="header"></div>'; footer.id = 'Footer'; rest.append(shade, left, right, pageArea, footer);
  const panel = document.createElement('div');
  const paint = () => {
    const open = main().MenuStore.m_eOpenSideMenu as number;
    panel.hidden = !open; if (rest.isConnected) (open === 1 ? left : right).append(panel);
    if (!open) { panel.removeAttribute('data-native-menu'); panel.style.display = 'none'; return; } // the inline display would beat `hidden`
    panel.dataset.nativeMenu = open === 1 ? 'main' : open === 2 ? 'qam' : String(open);
    panel.style.cssText = `position:fixed;top:0;bottom:0;${open === 1 ? 'left' : 'right'}:0;width:40%;z-index:100000;background:#1a5fff;color:#fff;font:700 28px/1.3 monospace;display:flex;align-items:center;justify-content:center;text-align:center;white-space:pre-line`;
    panel.textContent = open === 1 ? 'NATIVE STEAM MENU' : `NATIVE QUICK ACCESS${main().MenuStore.m_eQuickAccessTab === undefined ? '' : `\ntab ${main().MenuStore.m_eQuickAccessTab}`}`;
  };

  class MenuStore {
    m_eOpenSideMenu = 0;
    m_eQuickAccessTab: number | undefined = undefined;
    OpenMainMenu() { record('steam:OpenMainMenu'); this.OpenSideMenu(1); }
    OpenQuickAccessMenu(tab?: number) { record('steam:OpenQuickAccessMenu', { tab }); this.m_eQuickAccessTab = tab; this.OpenSideMenu(2); }
    OpenSideMenu(menu: number) { record('steam:OpenSideMenu', { menu }); this.m_eOpenSideMenu = menu; w.SteamUIStore.GamepadUIAudio.PlayNavSound('OpenSideMenu'); paint(); }
    ToggleSideMenu(menu: number) { record('steam:ToggleSideMenu', { menu }); if (this.m_eOpenSideMenu === menu) this.CloseSideMenus(); else this.OpenSideMenu(menu); }
    CloseSideMenus() { record('steam:CloseSideMenus'); if (!this.m_eOpenSideMenu) return; this.m_eOpenSideMenu = 0; w.SteamUIStore.GamepadUIAudio.PlayNavSound('CloseSideMenu'); paint(); }
    GetOpenSideMenu() { return this.m_eOpenSideMenu; }
  }
  const historyListeners = new Set<() => void>();
  const newWindow = () => ({ m_history: { location: { pathname: path }, listen: (f: () => void) => { historyListeners.add(f); return () => void historyListeners.delete(f); } }, MenuStore: new MenuStore(), BrowserWindow: window });
  const lists = new Map<number, { ids: number[]; chosen: number }>(); let open: FakeWindow[] = [];
  const WindowStore: any = {
    GamepadUIMainWindowInstance: newWindow(), get SteamUIWindows() { return [this.GamepadUIMainWindowInstance]; },
    GetAppWindowIDs: (id: number) => lists.get(id)?.ids ?? [], GetAppFocusedWindowID: (id: number) => lists.get(id)?.chosen ?? 0,
    SetFocusedAppWindowID: (id: number, w: number) => { record('steam:SetFocusedAppWindowID', { appid: id, window: w }); const l = lists.get(id); if (l) l.chosen = w; },
    SetRunningAppWindowIDs: (id: number, ids: number[]) => { const l = lists.get(id); lists.set(id, { ids, chosen: l && ids.includes(l.chosen) ? l.chosen : 0 }); },
  };
  const main = () => WindowStore.GamepadUIMainWindowInstance;
  const setRoute = (next: string) => { path = next; main().m_history.location = { pathname: next }; [...routeListeners, ...historyListeners].forEach(f => f()); };

  // ── registrations ──
  const live: Record<string, Set<(...a: any[]) => void>> = {};
  const register = (kind: string, cb: (...a: any[]) => void, first?: () => unknown[]) => {
    (live[kind] ??= new Set()).add(cb);
    if (first) setTimeout(() => { if (live[kind].has(cb)) cb(...first()); }, 20);
    return { unregister: () => void live[kind].delete(cb) };
  };
  const fire = (kind: string, ...args: unknown[]) => live[kind]?.forEach(f => f(...args));

  const devices = [
    { id: 11, sName: 'Speakers', bHasOutput: true, bHasInput: false, bIsDefaultOutputDevice: true, bIsDefaultInputDevice: false, flOutputVolume: 0.62, flInputVolume: 0 },
    { id: 12, sName: 'Microphone', bHasOutput: false, bHasInput: true, bIsDefaultOutputDevice: false, bIsDefaultInputDevice: true, flOutputVolume: 0, flInputVolume: 0.8 },
    { id: 13, sName: 'Headset', bHasOutput: true, bHasInput: true, bIsDefaultOutputDevice: false, bIsDefaultInputDevice: false, flOutputVolume: 0.35, flInputVolume: 0.5 },
  ];
  let brightness = 0.55;
  let battery: Record<string, unknown> = { bHasBattery: true, eACState: 1, eBatteryState: 1, flLevel: 0.72, nSecondsRemaining: 9240 };
  const note = (op: string) => () => record(op);

  const on = (kind: string) => (cb: any) => register(kind, cb);
  let action = 40;
  w.SteamClient = {
    GameSessions: { RegisterForAppLifetimeNotifications: on('lifetime') },
    System: {
      UI: { RegisterForFocusChangeEvents: on('focus'), GetGameWindowsInfo: async (_: number, ids: number[]) => open.filter(x => ids.includes(x.id)).map(x => ({ windowid: x.id, strTitle: x.title, bCanClose: true })) },
      Display: {
        RegisterForBrightnessChanges: (cb: any) => register('brightness', cb, () => [{ flBrightness: brightness }]),
        SetBrightness: (v: number) => { record('system:SetBrightness', { value: v }); brightness = v; fire('brightness', { flBrightness: v }); },
      },
      Audio: {
        GetDevices: async () => ({ activeOutputDeviceId: 11, activeInputDeviceId: 12, overrideOutputDeviceId: -1, overrideInputDeviceId: -1, vecDevices: devices.map(d => ({ ...d })) }),
        SetDeviceVolume: (id: number, type: number, vol: number) => {
          record('system:SetDeviceVolume', { id, type, value: vol });
          const d = devices.find(x => x.id === id); if (!d) return;
          if (type === 1) d.flOutputVolume = vol; else d.flInputVolume = vol;
          fire('volume', id, type, vol);
        },
        RegisterForDeviceVolumeChanged: (cb: any) => register('volume', cb),
      },
      RegisterForBatteryStateChanges: (cb: any) => register('battery', cb, () => [{ ...battery }]),
      SuspendPC: note('system:SuspendPC'), RestartPC: note('system:RestartPC'), ShutdownPC: note('system:ShutdownPC'), SwitchToDesktop: note('system:SwitchToDesktop'),
    },
    Apps: { ContinueGameAction: (id: number, what: string) => record('apps:ContinueGameAction', { id, what }), ...Object.fromEntries(['Start', 'End', 'TaskChange', 'UserRequest', 'ShowError', 'ShowUI'].map(k => [`RegisterForGameAction${k}`, on(`action${k}`)])), GetGameActionDetails: (_: number, cb: any) => cb({ bWaitingForUI: w.__waitingForUI === true }), TerminateApp: (gameid: string, force: boolean) => record('apps:TerminateApp', { gameid, force }),
      SetAppHidden: async (appid: number, hidden: boolean) => { record('apps:SetAppHidden', { appid, hidden }); return true; },
      GetMyAchievementsForApp: async (gameid: string) => { record('apps:GetMyAchievementsForApp', { gameid }); return { result: 1, data: { rgAchievements: trophies(w.appAchievementProgressCache.m_achievementProgress.mapCache.get(Number(gameid))) } }; } },
  };
  w.SteamClient.User = { RestartToUserChooser: note('user:RestartToUserChooser') };
  w.SteamUIStore = { GamepadUIAudio: { PlayNavSound: (kind: string) => record('steam:PlayNavSound', { kind }) }, WindowStore, get MainRunningApp() { return Router.MainRunningApp; }, NavigateToRunningApp: () => { record('steam:NavigateToRunningApp'); setRoute('/apprunning'); } };
  w.App = { m_CurrentUser: { strPersonaName: user } };
  w.appAchievementProgressCache ??= { m_achievementProgress: { mapCache: new Map() } };

  const Navigation = {
    Navigate: (p: string) => { record('nav:Navigate', { path: p }); setRoute(p); },
    NavigateBack: () => { record('nav:NavigateBack'); setRoute(HOME); },
    NavigateToSteamWeb: (url: string) => { record('nav:NavigateToSteamWeb', { url }); setRoute('/steamweb'); },
    NavigateToExternalWeb: (url: string) => { record('nav:NavigateToExternalWeb', { url }); setRoute('/externalweb'); },
    NavigateToLibraryTab: () => { record('nav:NavigateToLibraryTab'); setRoute('/library'); },
    NavigateToChat: () => { record('nav:NavigateToChat'); setRoute('/chat'); },
    OpenMainMenu: () => { record('nav:OpenMainMenu'); main().MenuStore.OpenMainMenu(); },
    OpenQuickAccessMenu: (tab?: number) => { record('nav:OpenQuickAccessMenu', { tab }); main().MenuStore.OpenQuickAccessMenu(tab); },
    OpenPowerMenu: () => record('nav:OpenPowerMenu'),
    CloseSideMenus: () => { record('nav:CloseSideMenus'); if (main().MenuStore.m_eOpenSideMenu) main().MenuStore.CloseSideMenus(); },
  };
  const Router: any = { WindowStore, MainRunningApp: undefined };
  w.DFL = { Router, Navigation };

  // F1 = Steam button, F2 = "..." button. While a native menu is open Steam's focus is in it,
  // so nothing else reaches the page; Escape closes it.
  window.addEventListener('keydown', e => {
    if (e.key === 'F1' || e.key === 'F2') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) main().MenuStore.ToggleSideMenu(e.key === 'F1' ? 1 : 2);
    } else if (main().MenuStore.m_eOpenSideMenu) {
      e.preventDefault(); e.stopImmediatePropagation();
      // What the controller sends to whatever has Steam's focus.
      const button = PAD[e.key]; if (!button) return;
      const press = new CustomEvent('vgp_onbuttondown', { bubbles: true, cancelable: true, detail: { button, is_repeat: e.repeat } });
      if (panel.dispatchEvent(press) && e.key === 'Escape') main().MenuStore.CloseSideMenus();
    }
  }, true);
  // `menus=apart`: a Steam that draws its menus in windows of their own.
  const attach = () => document.body.append(new URLSearchParams(location.search).get('menus') === 'apart' ? panel : rest);
  panel.hidden = true;
  if (document.body) attach(); else document.addEventListener('DOMContentLoaded', attach, { once: true });

  return {
    openMenu: () => main().MenuStore.m_eOpenSideMenu,
    route: () => path, setRoute,
    replaceMenuStore: () => { WindowStore.GamepadUIMainWindowInstance = newWindow(); paint(); },
    patchedMenuMethods: () => ['OpenMainMenu', 'OpenQuickAccessMenu', 'OpenSideMenu', 'ToggleSideMenu', 'CloseSideMenus'].filter(m => main().MenuStore[m] !== (MenuStore.prototype as any)[m]),
    setBattery: patch => { battery = { ...battery, ...patch }; fire('battery', { ...battery }); },
    setBrightness: v => { brightness = v; fire('brightness', { flBrightness: v }); },
    setVolume: v => { devices[0].flOutputVolume = v; fire('volume', 11, 1, v); },
    setRunning: app => { Router.MainRunningApp = app ?? undefined; },
    listeners: () => Object.fromEntries(['brightness', 'volume', 'battery'].map(k => [k, live[k]?.size ?? 0])),
    onRoute: f => void routeListeners.add(f),
    startGame: app => { action++; setRoute(`/library/app/${app.appid}`); fire('actionStart', action, app.gameid, 'LaunchApp', 100); return action; },
    launchEvent: (kind, ...args) => fire(`action${kind}`, ...args),
    setWindows: (app, windows = [], front) => {
      const was = Router.MainRunningApp as FakeApp | undefined; open = windows; Router.MainRunningApp = app ? { ...app } : undefined;
      if (!app) { if (was) lists.delete(was.appid); fire('focus', { focusedApp: { appid: 769, pid: 1, windowid: 1, strExeName: 'steamwebhelper' }, rgFocusable: [] }); if (was) { setRoute(`/library/app/${was.appid}`); fire('lifetime', { unAppID: 0, nInstanceID: 1, bRunning: false }); } return; }
      const runs = (a?: FakeApp) => !!a && a.display_status !== 1;
      if (!runs(was) && runs(app)) setRoute('/apprunning');
      const row = (x: FakeWindow) => ({ appid: app.appid, pid: 1000 + x.id, windowid: x.id, strExeName: x.exe }), at = windows.find(x => x.id === front) ?? windows[0];
      if (windows.length) { WindowStore.SetRunningAppWindowIDs(app.appid, windows.map(x => x.id)); fire('focus', { focusedApp: row(at), rgFocusable: windows.map(row) }); }
      else fire('focus', { focusedApp: { appid: 769, pid: 1, windowid: 1, strExeName: 'steamwebhelper' }, rgFocusable: [] });
    },
    windowList: id => ({ ids: [...(lists.get(id)?.ids ?? [])], chosen: lists.get(id)?.chosen ?? 0 }),
  };
}
