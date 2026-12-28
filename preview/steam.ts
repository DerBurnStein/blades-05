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
}

const HOME = '/library/home';

export function installFakeSteam(record: Recorder, user = 'Casey'): FakeSteam {
  const w = window as any;
  const routeListeners = new Set<() => void>();
  let path = HOME;

  // ── the two native menus: flat blue on purpose, so they can't be mistaken for themed panels ──
  const panel = document.createElement('div');
  const paint = () => {
    const open = main().MenuStore.m_eOpenSideMenu as number;
    panel.hidden = !open;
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
    OpenSideMenu(menu: number) { record('steam:OpenSideMenu', { menu }); this.m_eOpenSideMenu = menu; paint(); }
    ToggleSideMenu(menu: number) { record('steam:ToggleSideMenu', { menu }); if (this.m_eOpenSideMenu === menu) this.CloseSideMenus(); else this.OpenSideMenu(menu); }
    CloseSideMenus() { record('steam:CloseSideMenus'); this.m_eOpenSideMenu = 0; paint(); }
  }
  const newWindow = () => ({ m_history: { location: { pathname: path } }, MenuStore: new MenuStore() });
  const WindowStore: any = { GamepadUIMainWindowInstance: newWindow() };
  const main = () => WindowStore.GamepadUIMainWindowInstance;
  const setRoute = (next: string) => { path = next; main().m_history.location = { pathname: next }; routeListeners.forEach(f => f()); };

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

  w.SteamClient = {
    System: {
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
    Apps: { TerminateApp: (gameid: string, force: boolean) => record('apps:TerminateApp', { gameid, force }) },
  };
  w.SteamUIStore = { WindowStore };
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
      if (e.key === 'Escape') main().MenuStore.CloseSideMenus();
    }
  }, true);
  const attach = () => document.body.append(panel);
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
  };
}
