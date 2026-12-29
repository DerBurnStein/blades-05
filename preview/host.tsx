// A small stand-in for ThemeHub: loads the built theme the way the real host does and gives it
// the contract in src/host.d.ts, with a made-up library and fake Steam globals.
//
// Keys: arrows, Enter = A, Escape = B, X, Y, M = menu, Q/E = L1/R1, Z/C = L2/R2 (taken by the host),
//       F1 = Steam button, F2 = "..." button, F9 = show recorded calls.
// URL:  ?games=N  ?slow=1|ms  ?fail=1|op,op  ?empty=1|op,op  ?still=1 (no animations)  ?sounds=0
//       ?decky=0 (no way to add components)  ?menus=apart (Steam's menus in windows of their own)
//       ?clock24=1  ?tv=1  ?avatar=1  ?saved={json} (the theme's saved data)  ?nogl=1 (no WebGL)  ?noworker=1
import * as React from 'react';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as ReactDOM from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Btn, Destination, Game, Hints, HomeApi, PageProps, Press, Settings, ThemeEntry } from 'themehub/native';
import { draw } from './art';
import { FIRST_ID, makeLibrary } from './library';
import { makeServices } from './services';
import { installFakeSteam } from './steam';

const config = (window as any).__previewConfig as { theme: ThemeEntry; assets: string };
const params = new URLSearchParams(location.search);
const listParam = (name: string): true | string[] => { const v = params.get(name); return v === '1' ? true : v ? v.split(',') : []; };

if (params.has('nogl') || params.has('noworker')) (window as any).Worker = undefined;
if (params.has('nogl')) {
  const real = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
  (HTMLCanvasElement.prototype as any).getContext = function (type: string, ...rest: unknown[]) { return /webgl/.test(type) ? null : real.call(this, type, ...rest); };
}

// ───────────── recorded calls ─────────────
const calls: { op: string; args?: unknown }[] = [];
const log = document.createElement('pre');
log.hidden = true;
log.style.cssText = 'position:fixed;left:0;bottom:0;margin:0;padding:8px;max-height:60%;overflow:hidden;background:#000c;color:#9f9;font:12px monospace;z-index:100001;pointer-events:none';
/** Games are recorded by id: the full objects are large. */
const slim = (v: any): any => (v && typeof v === 'object' && 'art' in v && 'appid' in v ? { appid: v.appid, name: v.name } : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && typeof x !== 'function').map(([k, x]) => [k, slim(x)])) : v);
function record(op: string, args?: unknown) {
  calls.push(args === undefined ? { op } : { op, args: slim(args) });
  if (calls.length > 5000) calls.shift();
  if (!log.hidden) paintLog();
}
const paintLog = () => { log.textContent = calls.slice(-24).map(c => `${c.op} ${c.args ? JSON.stringify(c.args) : ''}`.slice(0, 160)).join('\n'); };

// ───────────── state shared by host and tests ─────────────
type Overlay = { kind: string; label: string; busy: boolean };
let sample = makeLibrary(Math.max(0, Math.min(20000, Number(params.get('games') ?? 24) || 0)), `${location.origin}/missing`);
const state = {
  settings: {
    enabled: true, animations: !params.has('still'), clock24: params.has('clock24'), sounds: params.get('sounds') !== '0', sfxVolume: 80, musicVolume: 60, tvMode: params.has('tv'),
    theme: 'native', activeTheme: config.theme.id, aAction: 'theme', sort: 'recent', maxGames: 400,
    profilePictures: params.has('avatar') ? { preview: draw.portrait('Casey', { scene: 'toon', type: 'bubble', c: ['#2f6f8f', '#7fd1c7', '#c9f2b8', '#ffb84d'] }) } : {},
    frameData: params.has('saved') ? { [config.theme.id]: JSON.parse(params.get('saved')!) } : {},
  } as Settings,
  busy: false, destination: null as Destination | null, overlay: null as Overlay | null, mounted: true, visit: 0, problem: '',
};
const subscribers = new Set<() => void>();
const changed = () => subscribers.forEach(f => f());
const set = (patch: Partial<typeof state>) => { Object.assign(state, patch); changed(); };
function useShared<T>(read: () => T): T { return React.useSyncExternalStore(f => { subscribers.add(f); return () => void subscribers.delete(f); }, read); }

const getSettings = () => state.settings;
function updateSettings(patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) {
  const next = { ...state.settings, ...(typeof patch === 'function' ? patch(state.settings) : patch) };
  // ThemeHub drops saved theme data over these limits. Say so instead of losing it quietly.
  for (const [k, v] of Object.entries(next.frameData)) if (k.length > 64 || JSON.stringify(v ?? null).length > 65536) { console.error(`frameData.${k} is too large: ThemeHub would drop it`); delete next.frameData[k]; }
  record('updateSettings', typeof patch === 'function' ? { keys: Object.keys(next).filter(k => next[k] !== state.settings[k]) } : { keys: Object.keys(patch) });
  set({ settings: { ...next, frameData: JSON.parse(JSON.stringify(next.frameData)) } });
}
const useSettings = () => useShared(getSettings);

const steam = installFakeSteam(record);
const achieved = (window as any).appAchievementProgressCache.m_achievementProgress.mapCache as Map<number, unknown>;
function fillAchievements() {
  achieved.clear();
  sample.library.games.forEach(g => {
    const i = (g.appid - FIRST_ID) / 10;
    if (g.shortcut || i % 6 === 5) return; // some games have none, or are not cached yet
    const total = 10 + ((i * 13) % 50); achieved.set(g.appid, { unlocked: g.playtime ? (i === 1 ? total : Math.min(total, 1 + ((i * 7) % total))) : 0, total });
  });
}
fillAchievements();

const place = (destination: Destination) => set({ destination });
function openDestination(d: Destination): boolean { record('openDestination', d); place(d); return true; }
const cover = (kind: string, label: string, busy = true) => set({ overlay: { kind, label, busy } });
function launch(g: Game) {
  record('launch', { appid: g.appid }); cover('launch', `Launching ${g.name}`);
  const mine = state.overlay; setTimeout(() => { if (state.overlay === mine) set({ overlay: null }); }, 1200);
}

// ───────────── what Decky offers every plug-in ─────────────
const added = new Map<string, React.ComponentType>(); let addedOnes: React.ReactElement[] = [];
if (params.get('decky') !== '0') Object.assign(window, { SP_REACTDOM: ReactDOM, DeckyPluginLoader: { routerHook: {
  addGlobalComponent: (name: string, c: React.ComponentType) => { record('decky:addGlobalComponent', { name }); added.set(name, c); changed(); },
  removeGlobalComponent: (name: string) => { record('decky:removeGlobalComponent', { name }); added.delete(name); changed(); },
} } });
/** Like Decky's own, this only looks again when the number of components has changed. */
function Added() { const n = useShared(() => added.size); if (addedOnes.length !== n) addedOnes = [...added.values()].map((C, i) => <C key={i}/>); return <>{addedOnes}</>; }

// ───────────── what the theme gets ─────────────
const HomeCtx = createContext<HomeApi | null>(null);
function useHome(): HomeApi { const h = useContext(HomeCtx); if (!h) throw Error('useHome outside the host'); return h; }

type Root = { fire(p: Press): boolean | void; hints(): Hints | undefined };
const roots: Root[] = [];
function ThemeRoot({ onInput, hints, children, style }: { onInput(p: Press): boolean | void; hints?: Hints; children: React.ReactNode; style?: React.CSSProperties }) {
  const latest = useRef({ onInput, hints }); latest.current = { onInput, hints };
  useEffect(() => {
    const me: Root = { fire: p => latest.current.onInput(p), hints: () => latest.current.hints };
    roots.push(me); return () => void roots.splice(roots.indexOf(me), 1);
  }, []);
  return <div data-host-root="" style={{ position: 'absolute', inset: 0, overflow: 'hidden', outline: 'none', ...style }}>{children}</div>;
}

const StageCtx = createContext({ H: 800, scale: 1 });
/** Measures the home area: 1280 design units across, as many down as the shape of the window gives. */
function StageHost({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ H: 800, scale: 1 });
  useLayoutEffect(() => {
    const el = box.current!, read = () => { const scale = el.clientWidth / 1280 || 1, H = Math.round(el.clientHeight / scale); setSize(o => (o.scale === scale && o.H === H ? o : { H, scale })); };
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);
  return <div ref={box} style={{ position: 'absolute', inset: 0 }}><StageCtx.Provider value={size}>{children}</StageCtx.Provider></div>;
}
function Stage({ children, background = '#000' }: { children: React.ReactNode; background?: string }) {
  const { H, scale } = useContext(StageCtx);
  return <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background }}>
    <div data-host-stage="" style={{ position: 'absolute', left: 0, top: 0, width: 1280, height: H, overflow: 'hidden', transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children}</div>
  </div>;
}

const ASSET_PATH = /^[\w .()&'+,-]+(\/[\w .()&'+,-]+)*$/;
const host = Object.freeze({
  api: 1, React, ThemeRoot, Stage, useHome, useSettings, getSettings, updateSettings, openDestination,
  playSound: (kind: string, variation?: number) => record('playSound', { kind, variation }),
  asset: (path: string) => {
    if (typeof path !== 'string' || !ASSET_PATH.test(path) || path.split('/').some(x => x === '.' || x === '..')) throw Error('Asset path must stay inside the theme');
    return `${config.assets}/${encodeURIComponent(config.theme.id)}/${path.split('/').map(encodeURIComponent).join('/')}`;
  },
});

// ───────────── loading and showing the theme ─────────────
type Module = { Home: React.ComponentType<any>; pages?: Record<string, React.ComponentType<any>>; dispose?(): void };
let shared: Promise<Module> | null = null;
/** Home and pages share one evaluated module until the home is left. */
const load = () => (shared ??= evaluate().catch(e => { shared = null; throw e; }));
async function evaluate(): Promise<Module> {
  const r = await fetch('/native.js', { cache: 'no-store' }), code = await r.text();
  if (!r.ok) throw Error(code);
  const m = new Function('host', '"use strict";\n' + code)(host) as Module;
  if (!m || typeof m.Home !== 'function' || (m.dispose !== undefined && typeof m.dispose !== 'function')) throw Error('The theme must return { Home, pages?, dispose? }');
  return m;
}

class Boundary extends React.Component<{ children: React.ReactNode }, { error: string }> {
  state = { error: '' };
  static getDerivedStateFromError(e: unknown) { return { error: String(e) }; }
  render() { return this.state.error ? <Problem text={this.state.error} /> : this.props.children; }
}
const Problem = ({ text }: { text: string }) => <div role="alert" data-host-error="" style={{ position: 'absolute', inset: 0, padding: 40, background: '#401020', color: '#fff', font: '16px monospace', whiteSpace: 'pre-wrap', zIndex: 10 }}>{text}</div>;

const services = makeServices(() => sample, { slow: params.get('slow') === '1' ? 6000 : Number(params.get('slow')) || 0, fail: listParam('fail'), empty: listParam('empty') }, record,
  () => api(sample.library), getSettings, updateSettings, url => (window as any).DFL.Navigation.NavigateToSteamWeb(url));

const covered = () => state.busy || !!state.destination || !!state.overlay?.busy;
function api(lib: HomeApi['lib']): HomeApi & { playVideo(v: unknown): void } {
  return {
    lib, library: sample.library, settings: state.settings, user: 'Casey', busy: covered(),
    activate: (g, themeDefault) => { record('activate', { appid: g.appid }); const a = getSettings().aAction; if (a === 'launch') launch(g); else if (a === 'details') place({ place: 'game', game: g }); else themeDefault(); },
    launch,
    details: g => { record('details', { appid: g.appid }); place({ place: 'game', game: g }); },
    nativeMenu: g => { record('nativeMenu', { appid: g.appid }); place({ place: 'game', game: g }); },
    showSteamHome: () => { record('showSteamHome'); cover('steam-home', "Steam's own home"); },
    openSettings: () => { record('openSettings'); cover('settings', 'ThemeHub theme settings', false); },
    openMedia: (appid, index) => { record('openMedia', { appid, index }); cover('media', 'ThemeHub gallery'); },
    playTrailer: g => { record('playTrailer', { appid: g.appid }); cover('trailer', `Trailer: ${g.name}`); },
    playVideo: v => { record('playVideo', v); cover('video', 'ThemeHub video player'); },
  };
}

/** Like the real host this hands down a new `request` on every render, and renders once a second while something downloads. */
function View({ module, destination }: { module: Module; destination?: Destination }) {
  const home = useHome(), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => { if (services.downloading()) tick(n => n + 1); }, 1000); return () => clearInterval(t); }, []);
  const props = { home, theme: config.theme, request: (op: string, args: unknown = {}) => services.request(op, args) };
  const Page = destination && module.pages?.[destination.place];
  if (destination) return Page ? <Page {...(props as Omit<PageProps, 'destination' | 'onClose'>)} destination={destination} onClose={() => { record('closeDestination'); set({ destination: null }); }} /> : <Cover kind={destination.place} label={`ThemeHub page: ${destination.place}${destination.game ? ` (${destination.game.name})` : ''}`} />;
  return <module.Home {...props} />;
}
const Cover = ({ kind, label }: { kind: string; label: string }) => <div data-host-overlay={kind} style={{ position: 'absolute', inset: 0, zIndex: 50, background: '#1c2a3aee', color: '#dfe9f5', font: '600 26px sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{label}</div>;

function NativeTheme() {
  const [module, setModule] = useState<Module | null>(null), [error, setError] = useState('');
  useEffect(() => { let alive = true; load().then(m => { if (alive) setModule(m); }, e => { console.error(e); if (alive) setError(String(e)); }); return () => { alive = false; }; }, []);
  // The real host calls dispose() from its own effect, which runs before the theme's effects are cleaned up.
  useEffect(() => { if (!module) return; record('themeMounted'); return () => { record('dispose'); shared = null; module.dispose?.(); }; }, [module]);
  if (error) return <Problem text={error} />;
  return module && <Boundary><View module={module} /></Boundary>;
}

function DestinationLayer({ d }: { d: Destination }) {
  const [module, setModule] = useState<Module | null>(null);
  useEffect(() => { void load().then(setModule); }, []);
  return module && <div style={{ position: 'absolute', inset: 0, zIndex: 40 }}><Boundary key={d.place}><View module={module} destination={d} /></Boundary></div>;
}

function App() {
  const settings = useSettings(), busy = useShared(covered), destination = useShared(() => state.destination), overlay = useShared(() => state.overlay), mounted = useShared(() => state.mounted), problem = useShared(() => state.problem), data = useShared(() => sample), route = useShared(steam.route);
  const home = useMemo(() => api(data.lib), [data, settings, busy]), page = useMemo(() => api(data.library), [data, settings, busy]);
  return <>
    <style>{`html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:"Motiva Sans",Arial,sans-serif}
      .host [data-active=false] *{animation-play-state:paused!important}
      .host[data-motion=false] *{animation:none!important;transition:none!important}
      @media(prefers-reduced-motion:reduce){.host *{animation:none!important;transition:none!important}}`}</style>
    <div className="host" data-motion={settings.animations} style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden', userSelect: 'none', visibility: route === '/library/home' ? undefined : 'hidden', pointerEvents: route === '/library/home' ? undefined : 'none' }}>
      <div style={{ position: 'absolute', inset: settings.tvMode ? '3%' : 0 }}>
        {problem ? <Problem text={problem} /> : mounted && route !== '/apprunning' ? <HomeCtx.Provider value={home}><div data-active={!busy} style={{ display: 'contents' }}><StageHost><NativeTheme key={state.visit} /></StageHost></div></HomeCtx.Provider>
          : !mounted && <div data-host-other-theme="" style={{ position: 'absolute', inset: 0, background: '#243', color: '#cfe', font: '600 26px sans-serif', display: 'grid', placeItems: 'center' }}>Another theme</div>}
        {mounted && destination && <HomeCtx.Provider value={page}><StageHost><DestinationLayer d={destination} /></StageHost></HomeCtx.Provider>}
        {overlay && <Cover {...overlay} />}
      </div>
    </div>
    <Added/>
    {route !== '/library/home' && <div data-steam-page={route} style={{ position: 'fixed', inset: 0, background: route === '/apprunning' ? 'radial-gradient(circle at 72% 30%,#ffd98a,#e08a4a 24%,#7b4a6a 55%,#232845)' : '#1b2838', color: '#c7d5e0', font: '600 26px sans-serif', display: 'grid', placeItems: 'center' }}>STEAM PAGE {route}</div>}
  </>;
}

// ───────────── input ─────────────
const KEYS: Record<string, Btn> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'a', Escape: 'b', x: 'x', y: 'y', m: 'menu', q: 'l1', e: 'r1', z: 'l2', c: 'r2' };
function press(p: Press) {
  if (steam.route() !== '/library/home') { if (p.btn === 'b') steam.setRoute('/library/home'); return; }
  if (state.overlay) { if (p.btn === 'b') set({ overlay: null }); return; }
  if (state.destination && !roots.length) return;
  if (p.btn === 'l2' || p.btn === 'r2') { if (!p.repeat) record('host:themeSwitcher', { btn: p.btn }); return; }
  if (document.querySelector('[data-host-overlay]')) { if (p.btn === 'b') set({ destination: null }); return; }
  const top = roots[roots.length - 1];
  if (!top) return;
  try { if (!top.fire(p) && p.btn === 'b') record('steam:back'); }
  catch (e) { console.error(e); set({ problem: `The theme's input handler threw: ${e}` }); }
}
window.addEventListener('keydown', e => {
  if (e.key === 'F9') { e.preventDefault(); log.hidden = !log.hidden; paintLog(); return; }
  if (e.ctrlKey || e.altKey || e.metaKey || ((e.target as Element)?.closest?.('input,textarea,select,[contenteditable=true]') && e.key !== 'Escape')) return;
  const btn = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!btn) return;
  e.preventDefault(); press({ btn, repeat: e.repeat });
});
steam.onRoute(changed);

// ───────────── for tests ─────────────
const settled = (f: () => boolean) => new Promise<void>(done => { const look = () => (f() ? done() : void setTimeout(look, 15)); look(); });
const unmount = () => { set({ mounted: false, destination: null, overlay: null }); return settled(() => !roots.length); };
(window as any).__host = {
  calls, clear: () => void (calls.length = 0), themeId: config.theme.id,
  settings: getSettings, setSettings: (p: Partial<Settings>) => updateSettings(p), saved: () => state.settings.frameData[config.theme.id],
  setBusy: (busy: boolean) => set({ busy }), busy: covered, closeOverlay: () => set({ overlay: null, destination: null }),
  /** ThemeHub opening one of its own screens. */ openPage: (place: Destination['place'], appid?: number) => openDestination({ place, game: appid === undefined ? undefined : sample.library.byId.get(appid) } as Destination),
  request: (op: string, args?: unknown) => services.request(op, args), setRoute: steam.setRoute, replaceMenuStore: steam.replaceMenuStore, openMenu: steam.openMenu, patchedMenuMethods: steam.patchedMenuMethods,
  startGame: steam.startGame, launchEvent: steam.launchEvent, setWindows: steam.setWindows, windowList: steam.windowList,
  setBattery: steam.setBattery, setBrightness: steam.setBrightness, setVolume: steam.setVolume, setRunning: steam.setRunning, listeners: steam.listeners,
  hints: () => roots[roots.length - 1]?.hints(), roots: () => roots.length,
  games: () => sample.lib.games.map(({ appid, name, installed, shortcut, lastPlayed, playtime }) => ({ appid, name, installed, shortcut, lastPlayed, playtime })),
  library: () => sample.library.games,
  /** New objects with the same content, as after Steam updates its library. */
  setGames: (n = sample.library.games.length) => { sample = makeLibrary(n, `${location.origin}/missing`); fillAchievements(); changed(); },
  unmount, switchTheme: unmount,
  remount: async () => { if (state.mounted) await unmount(); set({ mounted: true, visit: state.visit + 1 }); await settled(() => roots.length > 0 || !!document.querySelector('[data-host-error]')); },
};
document.body.append(log);
document.title = `${config.theme.name} - preview`;
createRoot(document.getElementById('root')!).render(<App />);
