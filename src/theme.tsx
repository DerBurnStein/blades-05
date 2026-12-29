// Blades '05: entry point. Exports what ThemeHub's Native API v1 expects.
import * as React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { asset, Stage, ThemeRoot, type Destination, type Game, type HomeProps, type PageProps, type Press } from 'themehub/native';
import type { App, InputSlot, PageRef } from './app';
import { clamp, launch } from './app';
import { createSfx, type Sfx } from './audio/engine';
import { LeftRail, RightRail, Spine, SpineDefs } from './chrome/Spine';
import { Wash, type WaveSlot } from './chrome/Wash';
import { endWaves, holdWaves } from './chrome/waves';
import { dropCovers, useRested } from './components/Art';
import { Advert, Originals, Strip, Tile } from './components/Adverts';
import { GamerCard, Legend, Toast, type LegendItem } from './components/Chrome';
import { Emblem, Ripples, TwoLine } from './components/Emblem';
import { BladeInfo, GamePreview } from './components/Preview';
import { RecessedList } from './components/RecessedList';
import { cleanPrefs, savePrefs } from './config/prefs';
import { alpha, BLADES, BLADE_ORDERS, GEOMETRY, LABEL_SETS, mix, TIMING, type BladeDef, type BladeId } from './config/theme';
import { entriesFor, welcome } from './data/blades';
import { navigate, openWeb, repOf, scoreOf, useRequest, zoneOf } from './data/steam';
import { adsOf, asGame, useAds, type StoreItem } from './data/store';
import { Brand, IconDefs } from './icons/icons';
import { useSteamMenus, type Side } from './input/steamMenus';
import { checkNative, setGames, startNative } from './native';
import { launching, leaveLaunch } from './native/launch';
import { showGame, useRunning, type Running } from './native/windows';
import { PageView } from './pages/pages';
import { SidePanel } from './panels/SidePanel';
import { items, usePanels, type Notice } from './panels/guide';
import { styles } from './styles';

const { railLeft, railRight, tab, tabRight, row: ROW } = GEOMETRY;
/** Where the edges run to when a page takes the whole screen: every stack bunches up on its way to one point. */
const GONE = { left: -125, right: 1310 };

let sfx: Sfx | null = null;
const sound = () => (sfx ??= createSfx(path => asset(path)));

/** Where you were, kept while ThemeHub remounts the home (after a game, for instance). */
interface Session { blade: BladeId; sel: Partial<Record<BladeId, number>>; memory: Map<string, number>; greeted?: boolean }
const SESSION = Symbol.for('blades-05.session');
const session = (): Session => ((globalThis as any)[SESSION] ??= { blade: 'live', sel: {}, memory: new Map() });

/** Blades under their chosen names. Always the same object for the same name, so nothing redraws for it. */
const names = new Map<string, BladeDef>();
const named = (id: BladeId, set: string): BladeDef => {
  const label = LABEL_SETS[set]?.labels[id];
  if (!label) return BLADES[id];
  const key = `${id}:${label}`, known = names.get(key) ?? { ...BLADES[id], title: label, spine: label };
  names.set(key, known); return known;
};
/** Tells one open page from another, without the pictures some carry along. */
const pageKey = (p: PageRef) => JSON.stringify(p, (k, v) => (k === 'game' || k === 'urls' ? undefined : v));
/** Colours the stylesheet needs, for everything inside one blade or page. */
const paint = ({ id, color: c }: BladeDef) => (paints[id] ??= {
  '--ink': c.ink, '--rule': alpha(mix(c.ink, c.dark, 0.35), 0.5), '--shade': alpha(c.ink, 0.5), '--deep': alpha(c.ink, 0.82), '--pale': c.icon[0], '--cast': c.icon[1],
} as React.CSSProperties);
const paints: Partial<Record<BladeId, React.CSSProperties>> = {};

/** Everything the home and the host-opened pages have in common. */
function useBase({ home, theme }: HomeProps) {
  const root = useRef<HTMLDivElement>(null), [H, setH] = useState(800), [calm, setCalm] = useState(false);
  const raw = home.settings.frameData?.[theme.id], prefs = useMemo(() => cleanPrefs(raw), [raw]);
  const card = useMemo(() => { const { games } = home.library; return { score: scoreOf(games), rep: repOf(games), zone: zoneOf(games) }; }, [home.library]);
  const running = useRunning();
  useLayoutEffect(() => {
    const el = root.current, view = el?.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!el || !view) return;
    const measure = () => { if (el.clientHeight > 300) setH(el.clientHeight); };
    const quiet = view.matchMedia('(prefers-reduced-motion: reduce)'), motion = () => setCalm(quiet.matches);
    const watch = new view.ResizeObserver(measure); watch.observe(el); measure(); motion();
    quiet.addEventListener('change', motion);
    sound().attach(view);
    return () => { watch.disconnect(); quiet.removeEventListener('change', motion); };
  }, []);
  const { sounds, sfxVolume } = home.settings;
  useEffect(() => { sound().configure({ enabled: sounds, volume: clamp(sfxVolume, 0, 100) / 100, groups: prefs.cues, fallback: prefs.fallback }); }, [sounds, sfxVolume, prefs]);
  useEffect(() => { void sound().preload(); }, []);
  const css = useMemo(() => styles(f => asset(`assets/${f}`)), []);
  return { root, H, prefs, card, running, xbox: LABEL_SETS[prefs.labels].brand === 'xbox', css, animate: home.settings.animations && !calm };
}

/** The root's own colours never change: a change up here would restyle every element below it. */
const Shell = ({ base, deep, paging, hold, children }: { base: ReturnType<typeof useBase>; deep?: boolean; /** A page is making way for the blades again. */ paging?: boolean; hold?: boolean; children: React.ReactNode }) =>
  <Stage background="#d9d9da"><div ref={base.root} className="b5" data-h={base.H < 780 ? '720' : '800'} data-animate={base.animate} data-deep={deep} data-paging={paging} data-hold={hold}>
    <style>{base.css}</style><IconDefs/><SpineDefs/><Brand.Provider value={LABEL_SETS[base.prefs.labels].brand}>{children}</Brand.Provider></div></Stage>;

/** What can be focused on a blade, top to bottom. */
type Stop = { kind: 'card' | 'banner' | 'ad' | 'tray' } | { kind: 'row'; /** In the blade's list of entries, tiles included. */ row: number };
/** The game in the tray: the one that is running, or the one played last. */
interface Disc { name: string; game: Game | null; running: Running | null }
const HAS_CARD: BladeId[] = ['live', 'games', 'media'], AFTER: Partial<Record<BladeId, Stop[]>> = { live: [{ kind: 'banner' }, { kind: 'ad' }], games: [{ kind: 'banner' }], store: [{ kind: 'ad' }, { kind: 'banner' }] };
const stopsFor = (id: BladeId, rows: number, disc: Disc | null): Stop[] => [
  ...(HAS_CARD.includes(id) ? [{ kind: 'card' as const }] : []), ...Array.from({ length: rows }, (_, row) => ({ kind: 'row' as const, row })),
  ...(AFTER[id] ?? []), ...(disc && HAS_CARD.includes(id) ? [{ kind: 'tray' as const }] : []),
];
/** What a blade lists, what is selected on it and what the buttons do there. */
function view(id: BladeId, app: App, disc: Disc | null, wish: number) {
  const list = entriesFor(id, app), stops = stopsFor(id, list.length, disc), sel = clamp(wish, 0, stops.length - 1), stop = stops[sel];
  const tray = stop.kind === 'tray' ? disc : null, game = tray && !tray.running ? tray.game : null, aLabel = tray ? (tray.running ? 'Resume' : 'Play') : 'Select', yLabel = tray ? (tray.running ? 'Switch Windows' : 'Options') : '';
  const legend: LegendItem[] = [...(yLabel ? [{ btn: 'y' as const, label: yLabel }] : []), { btn: 'x', label: game ? 'Details' : 'Sign Out' }, { btn: 'a', label: aLabel }];
  return { list, stops, sel, stop, tray, game, aLabel, yLabel, legend };
}

function Home(props: HomeProps) {
  const { home, theme, request } = props, base = useBase(props), { prefs, H, animate, card, running, xbox } = base, mine = session();
  const order = BLADE_ORDERS[prefs.order], [blade, setBlade] = useState<BladeId>(mine.blade), index = Math.max(0, order.indexOf(blade));
  // While a blade slides only the slide happens: everything else waits until the blade has landed.
  const [landed, setLanded] = useState(blade), sliding = landed !== blade, [, redraw] = useState(0);
  const [pages, setPages] = useState<PageRef[]>([]), [closing, setClosing] = useState<PageRef | null>(null);
  const [panel, setPanel] = useState<{ side: Side; root: string } | null>(null), [subject, setSubject] = useState<Game | null>(null), roots = useRef({ left: 'guide', right: 'quick' });
  const [drawn, setDrawn] = useState<(BladeId | Side)[]>([blade]), [hello, setHello] = useState(false), waves = useRef({} as Record<BladeId | 'deep', WaveSlot>).current;
  if (panel) roots.current[panel.side] = panel.root;
  const pageSlot: InputSlot = useRef(null), panelSlot: InputSlot = useRef(null);
  const def = named(blade, prefs.labels), deep = pages.length > 0;

  const showPanel = (side: Side, root: string) => { if (panel?.side !== side || panel.root !== root) { sound().play('guideOpen'); setPanel({ side, root }); } };
  const closePanel = () => { if (panel) { sound().play('guideClose'); setPanel(null); } };
  const leavePages = () => { if (pages.length) { setClosing(pages[pages.length - 1]); setPages([]); } };
  const native = useSteamMenus(side => {
    if (home.busy || !(side === 'left' ? prefs.steamButton : prefs.quickAccess)) return false;
    if (panel?.side === side) closePanel(); else showPanel(side, side === 'left' ? 'guide' : 'quick');
    return true;
  });
  const wave = (id: BladeId | 'deep'): WaveSlot => (waves[id] ??= { current: null });
  const app: App = {
    home, request, prefs, card, running, xbox, H, animate, blade: def, memory: mine.memory, native, closePanel,
    setPrefs: p => savePrefs(theme.id, p),
    play: (cue, v) => sound().play(cue, v),
    cueSource: cue => sound().status().cues[cue],
    open: p => { sound().play('enter'); setClosing(null); setPages(s => [...s, p]); },
    dashboard: () => { closePanel(); leavePages(); },
    options: g => { setSubject(g); showPanel('right', 'options'); },
    guide: root => showPanel('left', root), steamPage: id => navigate(`/library/app/${id}`),
  };
  const back = () => { app.play('back'); if (pages.length > 1) setPages(s => s.slice(0, -1)); else leavePages(); };
  const panels = usePanels(app, { left: panel?.side === 'left', right: panel?.side === 'right' }, subject);

  useEffect(() => { if (!sliding) return; const t = setTimeout(() => setLanded(blade), animate ? TIMING.blade + 20 : 0); return () => clearTimeout(t); }, [blade, sliding]);
  // The light stands still while something slides over it, and behind an open panel.
  const still = sliding || !!panel, covered = useRef(false);
  useLayoutEffect(() => {
    if (still) { covered.current = !!panel; holdWaves(true); return; }
    const t = setTimeout(() => holdWaves(false), covered.current ? TIMING.panelOut + 20 : 0);
    return () => clearTimeout(t);
  }, [still]);
  useEffect(() => () => holdWaves(false), []);
  useEffect(() => { if (!closing) return; const t = setTimeout(() => setClosing(null), TIMING.page + 120); return () => clearTimeout(t); }, [closing]);
  // The blades leave first; the page itself is drawn while they are on their way out.
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!deep && !closing) return setReady(false); if (!deep) return; const t = setTimeout(() => setReady(true), animate ? TIMING.page * 0.55 : 0); return () => clearTimeout(t); }, [deep, closing]);
  useEffect(() => { if (home.busy) setPanel(null); }, [home.busy]);
  // Steam's own menus and the launch screen. Not undone here: they are needed while a game runs.
  useEffect(() => { setGames(home.library.byId); }, [home.library]);
  useEffect(() => { startNative(theme.id); }, [theme.id, prefs]);
  // Once the first blade is up and still, draw what one press can reach, one thing at a time:
  // the other blades, nearest first, then both panels. Whatever is drawn stays drawn.
  const reach = (id: BladeId) => Math.abs(order.indexOf(id) - index);
  const next = [...order].sort((a, b) => reach(a) - reach(b)).find(id => !drawn.includes(id)) ?? (['left', 'right'] as const).find(side => !drawn.includes(side));
  useEffect(() => {
    if (!next || sliding || panel || deep) return;
    const t = setTimeout(() => setDrawn(d => (d.includes(next) ? d : [...d, next])), drawn.length > 1 ? 140 : 900);
    return () => clearTimeout(t);
  }, [next, sliding, panel, deep]);
  // The blade lands with a ripple.
  const came = useRef(60);
  useEffect(() => { const t = setTimeout(() => wave(landed).current?.ripple(came.current, H * 0.5), drawn.length > 1 ? 0 : TIMING.blade); return () => clearTimeout(t); }, [landed]);
  useEffect(() => {
    if (mine.greeted) return;
    const a = setTimeout(() => { mine.greeted = true; setHello(true); }, 700), b = setTimeout(() => setHello(false), 4300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const disc = useMemo<Disc | null>(() => {
    if (running) { const game = home.library.byId.get(running.appid) ?? null; return { name: game?.name ?? running.name, game, running }; }
    const last = home.library.games.reduce<Game | null>((a, g) => (g.installed && g.lastPlayed > (a?.lastPlayed ?? 0) ? g : a), null);
    return last && { name: last.name, game: last, running: null };
  }, [home.library, running]);
  const { list, stops, sel, stop, tray, game, aLabel, yLabel, legend } = view(blade, app, disc, mine.sel[blade] ?? 0);
  const pick = (n: number) => { mine.sel[blade] = n; setLanded(blade); redraw(x => x + 1); };
  const turnTo = (n: number) => {
    if (n < 0 || n >= order.length) return app.play('error');
    if (n === index) return;
    came.current = n > index ? 60 : 930;
    app.play('blade', n); mine.blade = order[n]; setBlade(order[n]);
  };
  /** A game's own page in the store, or the page of the list it would have come from. */
  const visit = (item: StoreItem | null, tab: string, title: string) => {
    if (item) app.open({ kind: 'game', appid: item.id, game: asGame(item) });
    else { app.memory.delete('store-tab'); app.open({ kind: 'store', tab, title }); }
  };
  const run = (s: Stop) => {
    if (s.kind === 'card') showPanel('left', 'guide');
    else if (s.kind === 'tray') { if (disc?.running) { app.play('select'); showGame(disc.running.appid); } else if (disc?.game) launch(app, disc.game); }
    else if (s.kind === 'ad') visit(adsOf(blade).ad, 'featured', 'Spotlight');
    else if (s.kind === 'banner' && blade === 'games') { app.play('select'); openWeb(xbox ? 'https://store.steampowered.com/publisher/XboxGameStudios' : 'https://store.steampowered.com/tags/en/Classic/'); }
    else if (s.kind === 'banner') visit(adsOf(blade).strip, 'specials', 'Specials');
    else if (s.kind === 'row') list[s.row].run();
  };
  const more = () => { if (tray?.running) showPanel('right', 'playing'); else if (game) app.options(game); };

  const onInput = (p: Press): boolean => {
    if (home.busy) return false;
    if (launching()) { if (p.btn === 'b' && !p.repeat) leaveLaunch(); return true; }
    if (panel) return panelSlot.current?.(p) ?? true;
    if (deep) { if (ready) return pageSlot.current?.(p) ?? true; if (p.btn === 'b' && !p.repeat) back(); return true; }
    const step = p.btn === 'left' || p.btn === 'l1' || p.btn === 'up' ? -1 : 1;
    switch (p.btn) {
      case 'left': case 'right': case 'l1': case 'r1': turnTo(index + step); return true;
      case 'up': case 'down':
        if (stops[sel + step]) { pick(sel + step); app.play('move'); } else if (!p.repeat) app.play('error');
        return true;
      case 'a': if (!p.repeat) run(stop); return true;
      case 'x': if (!p.repeat) { if (game) app.open({ kind: 'game', appid: game.appid }); else showPanel('left', 'signout'); } return true;
      case 'y': case 'menu': if (!p.repeat) more(); return true;
      default: return false; // B on the dashboard, L2 / R2: ThemeHub's and Steam's own behaviour
    }
  };
  const moving = animate && prefs.ambient && !home.busy, page = pages[pages.length - 1] ?? closing;
  const place = (i: number) => (i <= index ? railLeft + i * tab : railRight - (order.length - i) * tabRight);
  const touch = (n: number) => { if (sliding) return; const s = stops[n]; if (n === sel || s.kind !== 'tray') { pick(n); run(s); } else { pick(n); app.play('move'); } };

  // Blades keep these for as long as they like and still reach the current ones.
  const latest = useRef({ touch, onInput }); latest.current = { touch, onInput };
  const hands = useRef<Hands>({ touch: n => latest.current.touch(n), press: btn => { latest.current.onInput({ btn, repeat: false }); } }).current;

  return <ThemeRoot onInput={onInput} hints={{ a: aLabel, x: legend.find(l => l.btn === 'x')?.label, ...(yLabel ? { y: yLabel } : {}), ...(panel || deep ? { b: 'Back' } : {}) }}>
    <Shell base={base} deep={deep} paging={!!closing} hold={still}>
      {order.map((id, i) => {
        const on = id === blade, here = id === landed, b = named(id, prefs.labels);
        return <section key={id} className="b5-blade" data-blade={id} data-active={on} aria-hidden={!on} aria-label={b.title} style={{ ...paint(b), zIndex: i + 1, transform: `translate3d(${place(i)}px,0,0)` }}>
          <Wash blade={b} moving={moving && here && !(deep && !closing)} H={H} width={970} shape="blade" wave={wave(id)}/>
          {(on || drawn.includes(id)) && <BladeBody app={app} def={b} disc={disc} current={here} sliding={sliding} wish={mine.sel[id] ?? 0} moving={moving && !deep} hands={hands}/>}
        </section>;
      })}
      <div className="b5-deep" data-open={deep} style={paint(def)}>
        {page && <><Wash blade={def} moving={moving && deep} H={H} width={1280} shape="page" wave={wave('deep')} like={wave(blade)}/>
          {ready && <PageView key={`${pages.length || 1}:${pageKey(page)}`} page={page} app={app} slot={pageSlot} back={back}/>}</>}
      </div>
      <div className="b5-rail" data-side="l"><LeftRail index={index} order={order}/></div>
      {order.map((id, i) => { const b = named(id, prefs.labels);
        return <div key={id} className="b5-edge" style={{ zIndex: 30 + i, transform: `translate3d(${deep ? (i <= index ? GONE.left : GONE.right) : place(i)}px,0,0)` }}>
          <Spine i={i} index={index} order={order} blade={b} H={H}/><b role="button" aria-label={b.title} onClick={() => turnTo(i)}/></div>; })}
      <div className="b5-rail" data-side="r"><RightRail index={index} order={order}/></div>
      <Toast open={hello} title={home.user} text="signed in"/>
      <div className="b5-dim" data-open={!!panel} onClick={closePanel}/>
      <SidePanel app={app} side="left" root={roots.current.left} open={panel?.side === 'left'} source={panels.source} header={panels.guideHeader} label={home.user} slot={panelSlot} close={closePanel} warm={drawn.includes('left')}/>
      <SidePanel app={app} side="right" root={roots.current.right} open={panel?.side === 'right'} source={panels.source} header={panels.quickHeader} label="Quick Settings" slot={panelSlot} close={closePanel} warm={drawn.includes('right')}/>
    </Shell>
  </ThemeRoot>;
}

interface Hands { touch(stop: number): void; press(btn: Press['btn']): void }
interface BodyProps { app: App; def: BladeDef; disc: Disc | null; current: boolean; sliding: boolean; /** Remembered selection. */ wish: number; moving: boolean; hands: Hands }
/** Nothing on any blade is redrawn while they slide. After that, covered blades keep their picture until something they show changes. */
const keeps = (a: BodyProps, b: BodyProps) => b.sliding || (!a.current && !b.current && a.wish === b.wish && a.disc === b.disc && a.app.card === b.app.card && a.def === b.def && a.app.H === b.app.H && a.app.prefs === b.app.prefs && a.app.animate === b.app.animate);
const BladeBody = React.memo(function BladeBody({ app, def, disc, wish, hands: { touch, press }, current, moving }: BodyProps) {
  const { id } = def, { H } = app, live = id === 'live', store = id === 'store', { list, stops, sel, stop, legend } = view(id, app, disc, wish), ads = useAds(app.request, id, current);
  const notices = useRequest<Notice[]>(app.request, 'notifications', {}, [], items, { on: live && current, every: 30000 });
  if (live) Object.assign(list[1].row, { badge: 'messages', value: String(notices.data.filter(n => n.unread).length) });
  const at = (kind: Stop['kind']) => stops.findIndex(s => s.kind === kind), card = at('card') === 0, first = card ? 1 : 0, tray = at('tray') > 0;
  const tiles = list.filter(e => e.tile), rows = list.slice(tiles.length), row = stop.kind === 'row' ? stop.row - tiles.length : stop.kind === 'card' ? 0 : rows.length - 1;
  const HEAD = Math.round(H * GEOMETRY.head), FOOT = Math.round(H * GEOMETRY.foot), TOP = HEAD + 13;
  // Four tiles share what the list leaves free.
  const pitch = Math.min(92, Math.floor((FOOT - TOP - rows.length * ROW - 24) / 4)), top = tiles.length ? TOP + 4 * pitch + 2 : HEAD + (card ? 160 : 19);
  const trayTop = FOOT - 94, floor = tray ? trayTop - 4 : FOOT - 26, picture = live || id === 'games';
  const banner = Math.min(101, floor - 18 - top - 3 * ROW), bannerTop = Math.min(top + 3 * ROW + 13, floor - banner);
  const rested = useRested(sel), shown = stops[rested] ?? stop, { brand } = LABEL_SETS[app.prefs.labels], hi = welcome(id, brand), words = def.title === 'Marketspace' ? 'Market Space' : def.title;
  const text = shown.kind === 'row' ? list[shown.row]?.text : '';
  const plate = (size: number, width: number) => <>{current && <Ripples moving={moving} size={size} color={store ? '#d8f03c' : '#9be03a'}/>}<TwoLine words={words} inside={store ? mix(def.color.page[1], '#ffffff', 0.2) : '#66696c'} width={width}/></>;
  return <div className="b5-blade-body" data-kind={id}>
    <h1 className="b5-title" style={{ left: 108, width: 620 }}>{def.title}</h1>
    {card && <div style={{ position: 'absolute', left: 101, width: 391, top: HEAD + 9 }}><GamerCard home={app.home} card={app.card} focused={stop.kind === 'card'} onPick={() => touch(0)}/></div>}
    {tiles.map((e, i) => <Tile key={e.row.id} icon={e.row.icon!} label={e.row.label} on={stop.kind === 'row' && stop.row === i} top={TOP + i * pitch} height={pitch - 6} onPick={() => touch(i)}/>)}
    <div style={{ position: 'absolute', left: 110, width: 389, top }}>
      <RecessedList rows={rows.map(e => e.row)} sel={Math.max(0, row)} focused={stop.kind === 'row' && row >= 0} rowHeight={ROW} height={store ? rows.length * ROW + 4 : (picture ? bannerTop : floor) - top - 4} animate={app.animate} label={def.title} onPick={i => touch(first + tiles.length + i)}/></div>
    {live && <><div className="b5-emblem-box" style={{ position: 'absolute', left: 514, width: 372, top: HEAD + 9 }}><TwoLine words={words} inside={def.color.page[1]}/></div>
      <Strip item={ads.strip} on={stop.kind === 'banner'} label="Specials" onPick={() => touch(at('banner'))} style={{ left: 101, width: 396, top: bannerTop, height: banner }}>{plate(260, Math.min(168, banner * 1.75))}</Strip>
      <Advert item={ads.ad} on={stop.kind === 'ad'} label="Spotlight" onPick={() => touch(at('ad'))} style={{ left: 509, width: 392, top: HEAD + 157, height: bannerTop + banner - HEAD - 157 }}>{plate(430, 150)}</Advert></>}
    {id === 'games' && <Strip item={null} on={stop.kind === 'banner'} label={app.xbox ? 'Experience Xbox Originals' : 'Discover the Classics'} onPick={() => touch(at('banner'))} style={{ left: 101, width: 396, top: bannerTop, height: banner }}>
      <Originals text={app.xbox ? 'Experience Xbox Originals' : 'Discover the Classics'}/></Strip>}
    {store && <><Advert item={ads.ad} on={stop.kind === 'ad'} label="Spotlight" onPick={() => touch(at('ad'))} style={{ left: 509, width: 392, top: TOP, height: 4 * pitch - 6 }}>{plate(430, 150)}</Advert>
      <Strip item={ads.strip} on={stop.kind === 'banner'} label="Specials" onPick={() => touch(at('banner'))} style={{ left: 509, width: 392, top: TOP + 4 * pitch, height: 101 }}>{plate(260, 150)}</Strip></>}
    {!live && !store && <div style={{ position: 'absolute', left: 514, width: 372, top: HEAD + 9, height: (tray ? trayTop : FOOT) - HEAD - 14, overflow: 'hidden', padding: '0 4px', margin: '0 -4px' }}>
      {shown.kind === 'tray' && disc?.game ? <GamePreview game={disc.game}/>
        : id === 'system' ? <div className="b5-copy" style={{ paddingTop: 10 }}>{text}</div>
        : <BladeInfo emblem={<Emblem inside={mix(def.color.page[0], def.color.page[1], 0.6)}/>} title={shown.kind === 'row' ? undefined : shown.kind === 'tray' ? disc?.name : hi.title}>{shown.kind === 'row' ? text : shown.kind === 'tray' ? 'Now playing.' : hi.text}</BladeInfo>}
    </div>}
    {tray && <div className="b5-tray" data-on={stop.kind === 'tray'} data-playing={!!disc!.running} role="button" aria-label={`${disc!.running ? 'Resume' : 'Play'} ${disc!.name}`} onClick={() => touch(stops.length - 1)} style={{ top: trayTop }}>
      <i><svg width="26" height="26" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d={disc!.running ? 'M6 3.5L22 13L6 22.5Z' : 'M13.5 3.5V22.5L3.5 13ZM17 3.5H21V22.5H17Z'}/></svg></i><span>{disc!.running ? 'Now Playing' : 'Open Tray'}</span><small>{disc!.name}</small></div>}
    <Legend items={legend} press={press}/>
  </div>;
}, keeps);

/** Pages ThemeHub opens itself (its own menus, notifications) get the same look. */
const hostPage = (from: PageRef | ((d: Destination) => PageRef), blade: BladeId) => function BladesPage(props: PageProps) {
  const { home, theme, request, onClose } = props, base = useBase(props), slot: InputSlot = useRef(null), [pages, setPages] = useState<PageRef[]>(() => [typeof from === 'function' ? from(props.destination) : from]);
  const def = named(blade, base.prefs.labels), page = pages[pages.length - 1];
  const app: App = {
    home, request, prefs: base.prefs, card: base.card, running: base.running, xbox: base.xbox, H: base.H, animate: base.animate, blade: def, memory: session().memory,
    setPrefs: p => savePrefs(theme.id, p), play: (c, v) => sound().play(c, v), cueSource: c => sound().status().cues[c],
    open: p => { sound().play('enter'); setPages(s => [...s, p]); }, dashboard: onClose, closePanel: () => {}, options: g => home.nativeMenu(g), guide: () => {}, native: () => {}, steamPage: id => { navigate(`/library/app/${id}`); onClose(); },
  };
  const back = () => { app.play('back'); if (pages.length > 1) setPages(s => s.slice(0, -1)); else onClose(); };
  return <ThemeRoot onInput={p => slot.current?.(p) ?? false} hints={{ b: 'Back' }}><Shell base={base}>
    <div className="b5-deep" data-open="true" style={paint(def)}><Wash blade={def} moving={base.animate && base.prefs.ambient} H={base.H} width={1280} shape="page"/><PageView key={pages.length} page={page} app={app} slot={slot} back={back}/></div>
  </Shell></ThemeRoot>;
};

export default {
  Home,
  pages: {
    library: hostPage({ kind: 'library' }, 'games'), friends: hostPage({ kind: 'friends' }, 'live'),
    notifications: hostPage({ kind: 'messages' }, 'live'), downloads: hostPage({ kind: 'downloads' }, 'system'),
    game: hostPage(d => (d.game ? { kind: 'game', appid: d.game.appid, game: d.game } : { kind: 'library' }), 'games'),
    achievements: hostPage(d => (d.game ? { kind: 'trophies', appid: d.game.appid, game: d.game } : { kind: 'achievements' }), 'games'),
    store: hostPage({ kind: 'store', tab: 'featured', title: 'Spotlight' }, 'store'),
  },
  dispose() { sfx?.dispose(); sfx = null; endWaves(); dropCovers(); checkNative(); },
};
