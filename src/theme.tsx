// Blades '05: entry point. Exports what ThemeHub's Native API v1 expects.
import * as React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { asset, Stage, ThemeRoot, type Game, type HomeProps, type PageProps, type Press } from 'themehub/native';
import type { App, InputSlot, PageRef } from './app';
import { clamp, launch } from './app';
import { createSfx, type Sfx } from './audio/engine';
import { RightRail, Spine, SpineDefs } from './chrome/Spine';
import { Wash, type WaveSlot } from './chrome/Wash';
import { endWaves } from './chrome/waves';
import { useRested } from './components/Art';
import { GamerCard, Legend, Toast, type LegendItem } from './components/Chrome';
import { Emblem, Ripples, TwoLine } from './components/Emblem';
import { BladeInfo, GamePreview } from './components/Preview';
import { RecessedList } from './components/RecessedList';
import { cleanPrefs, savePrefs } from './config/prefs';
import { alpha, BLADES, BLADE_ORDERS, GEOMETRY, LABEL_SETS, mix, TIMING, type BladeDef, type BladeId } from './config/theme';
import { entriesFor, welcome } from './data/blades';
import { achievements, lastPlayed, scoreOf, useRequest } from './data/steam';
import { Brand, IconDefs } from './icons/icons';
import { useSteamMenus, type Side } from './input/steamMenus';
import { PageView } from './pages/pages';
import { SidePanel } from './panels/SidePanel';
import { byPresence, items, usePanels, type Friend, type Notice } from './panels/guide';
import { styles } from './styles';

const { railLeft, railRight, tab, tabRight, row: ROW } = GEOMETRY;

let sfx: Sfx | null = null;
const sound = () => (sfx ??= createSfx(path => asset(path)));

/** Where you were, kept while ThemeHub remounts the home (after a game, for instance). */
interface Session { blade: BladeId; sel: Partial<Record<BladeId, number>>; memory: Map<string, number>; greeted?: boolean }
const SESSION = Symbol.for('blades-05.session');
const session = (): Session => ((globalThis as any)[SESSION] ??= { blade: 'live', sel: {}, memory: new Map() });

const named = (id: BladeId, set: string): BladeDef => {
  const label = LABEL_SETS[set]?.labels[id];
  return label ? { ...BLADES[id], title: label, spine: label } : BLADES[id];
};
/** Colours the stylesheet needs, for everything inside one blade or page. */
const paint = ({ color: c }: BladeDef) => ({
  '--ink': c.ink, '--rule': alpha(mix(c.ink, c.dark, 0.35), 0.5), '--shade': alpha(c.ink, 0.5), '--deep': alpha(c.ink, 0.82), '--glyph': c.glyph, '--reflect': mix(c.page[2], '#ffffff', 0.74),
}) as React.CSSProperties;

/** Everything the home and the host-opened pages have in common. */
function useBase({ home, theme }: HomeProps) {
  const root = useRef<HTMLDivElement>(null), [H, setH] = useState(800), [calm, setCalm] = useState(false);
  const raw = home.settings.frameData?.[theme.id], prefs = useMemo(() => cleanPrefs(raw), [raw]);
  const [score, unlocked] = useMemo(() => [scoreOf(home.library.games), home.library.games.reduce((n, g) => n + (achievements(g.appid)?.unlocked ?? 0), 0)], [home.library]);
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
  const css = useMemo(() => styles(f => asset(`assets/fonts/${f}`)), []);
  return { root, H, prefs, score, unlocked, css, animate: home.settings.animations && !calm };
}

const Shell = ({ base, deep, warm, blade, children }: { base: ReturnType<typeof useBase>; deep?: boolean; warm?: boolean; blade: BladeDef; children: React.ReactNode }) =>
  <Stage background="#d9d9da"><div ref={base.root} className="b5" data-animate={base.animate} data-deep={deep} data-warm={warm} style={paint(blade)}>
    <style>{base.css}</style><IconDefs/><SpineDefs/><Brand.Provider value={LABEL_SETS[base.prefs.labels].brand}>{children}</Brand.Provider></div></Stage>;

/** What can be focused on a blade, top to bottom. */
type Stop = { kind: 'card' | 'banner' | 'tray' } | { kind: 'row'; row: number };
const HAS_CARD: BladeId[] = ['live', 'games', 'media'];
const stopsFor = (id: BladeId, rows: number, last: Game | null): Stop[] => [
  ...(HAS_CARD.includes(id) ? [{ kind: 'card' as const }] : []), ...Array.from({ length: rows }, (_, row) => ({ kind: 'row' as const, row })),
  ...(id === 'live' ? [{ kind: 'banner' as const }] : []), ...(last && HAS_CARD.includes(id) ? [{ kind: 'tray' as const }] : []),
];

function Home(props: HomeProps) {
  const { home, theme, request } = props, base = useBase(props), { prefs, H, animate, score, unlocked } = base, mine = session();
  const order = BLADE_ORDERS[prefs.order], [blade, setBlade] = useState<BladeId>(mine.blade), index = Math.max(0, order.indexOf(blade));
  const [leaving, setLeaving] = useState<BladeId | null>(null), [, redraw] = useState(0);
  const [pages, setPages] = useState<PageRef[]>([]), [closing, setClosing] = useState<PageRef | null>(null);
  const [panel, setPanel] = useState<{ side: Side; root: string } | null>(null), [subject, setSubject] = useState<Game | null>(null), rightRoot = useRef('quick');
  const [warm, setWarm] = useState(false), [hello, setHello] = useState(false), waves = useRef({} as Record<BladeId | 'deep', WaveSlot>).current;
  if (panel?.side === 'right') rightRoot.current = panel.root;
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
    home, request, prefs, score, unlocked, H, animate, blade: def, memory: mine.memory, native, closePanel,
    setPrefs: p => savePrefs(theme.id, p),
    play: (cue, v) => sound().play(cue, v),
    cueSource: cue => sound().status().cues[cue],
    open: p => { sound().play('enter'); setClosing(null); setPages(s => [...s, p]); },
    dashboard: () => { closePanel(); leavePages(); },
    options: g => { setSubject(g); showPanel('right', 'options'); },
  };
  const back = () => { app.play('back'); if (pages.length > 1) setPages(s => s.slice(0, -1)); else leavePages(); };
  const panels = usePanels(app, { left: panel?.side === 'left', right: panel?.side === 'right' }, subject);

  useEffect(() => { if (!leaving) return; const t = setTimeout(() => setLeaving(null), TIMING.blade + 60); return () => clearTimeout(t); }, [leaving, blade]);
  useEffect(() => { if (!closing) return; const t = setTimeout(() => setClosing(null), TIMING.page + 60); return () => clearTimeout(t); }, [closing]);
  useEffect(() => { if (home.busy) setPanel(null); }, [home.busy]);
  // Once the first blade is up and still, draw what one press can reach: both panels and the
  // neighbouring blades. Without this the first Guide opening stalls for about a quarter of a second.
  useEffect(() => { const t = setTimeout(() => setWarm(true), 1200); return () => clearTimeout(t); }, []);
  // The blade lands with a ripple.
  const came = useRef(60);
  useEffect(() => { const t = setTimeout(() => wave(blade).current?.ripple(came.current, H * 0.5), TIMING.blade * 0.85); return () => clearTimeout(t); }, [blade]);
  useEffect(() => { if (!deep) return; const t = setTimeout(() => wave('deep').current?.ripple(640, H * 0.46), 140); return () => clearTimeout(t); }, [pages.length]);
  useEffect(() => {
    if (mine.greeted) return;
    const a = setTimeout(() => { mine.greeted = true; setHello(true); }, 700), b = setTimeout(() => setHello(false), 4300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const recent = useMemo(() => home.lib.games.slice(0, 40), [home.lib]);
  const last = useMemo(() => home.library.games.reduce<Game | null>((a, g) => (g.installed && g.lastPlayed > (a?.lastPlayed ?? 0) ? g : a), null), [home.library]);
  const list = entriesFor(blade, app, recent), stops = stopsFor(blade, list.length, last), at = (id: BladeId, n: number) => clamp(mine.sel[id] ?? 0, 0, n - 1);
  const sel = at(blade, stops.length), stop = stops[sel], entry = stop.kind === 'row' ? list[stop.row] : undefined;
  const pick = (n: number) => { mine.sel[blade] = n; redraw(x => x + 1); };
  const game = stop.kind === 'tray' ? last : entry?.game;
  const aLabel = stop.kind === 'tray' ? 'Play' : entry?.aLabel ?? 'Select';
  const turnTo = (n: number) => {
    if (n < 0 || n >= order.length) return app.play('error');
    if (n === index) return;
    came.current = n > index ? 60 : 930;
    app.play('blade', n); setLeaving(blade); mine.blade = order[n]; setBlade(order[n]);
  };
  const run = (s: Stop) => {
    wave(blade).current?.ripple(s.kind === 'row' ? 330 : 490, s.kind === 'tray' ? H * 0.76 : H * 0.36);
    if (s.kind === 'card') showPanel('left', 'guide');
    else if (s.kind === 'tray') launch(app, last!);
    else if (s.kind === 'banner') { app.memory.delete('store-tab'); app.open({ kind: 'store', tab: 'specials' }); }
    else if (s.kind === 'row') list[s.row].run();
  };

  const onInput = (p: Press): boolean => {
    if (home.busy) return false;
    if (panel) return panelSlot.current?.(p) ?? true;
    if (deep) return pageSlot.current?.(p) ?? true;
    const step = p.btn === 'left' || p.btn === 'l1' || p.btn === 'up' ? -1 : 1;
    switch (p.btn) {
      case 'left': case 'right': case 'l1': case 'r1': turnTo(index + step); return true;
      case 'up': case 'down':
        if (stops[sel + step]) { pick(sel + step); app.play('move'); } else if (!p.repeat) app.play('error');
        return true;
      case 'a': if (!p.repeat) run(stop); return true;
      case 'x': if (!p.repeat) app.open(game ? { kind: 'game', appid: game.appid } : { kind: 'settings' }); return true;
      case 'y': case 'menu': if (game && !p.repeat) app.options(game); return true;
      default: return false; // B on the dashboard, L2 / R2: ThemeHub's and Steam's own behaviour
    }
  };
  const legend: LegendItem[] = [...(game ? [{ btn: 'y' as const, label: 'Options' }] : []), { btn: 'x', label: game ? 'Details' : 'Dashboard Settings' }, { btn: 'a', label: aLabel }];
  const press = (btn: Press['btn']) => { onInput({ btn, repeat: false }); };
  const moving = animate && prefs.ambient && !home.busy, page = pages[pages.length - 1] ?? closing;
  const place = (i: number) => (i <= index ? railLeft + i * tab - (deep ? 420 : 0) : railRight - (order.length - i) * tabRight + (deep ? 420 : 0));
  const touch = (n: number) => { const s = stops[n], quick = s.kind !== 'tray' && !(s.kind === 'row' && list[s.row].game); if (n === sel || quick) { pick(n); run(s); } else { pick(n); app.play('move'); } };

  return <ThemeRoot onInput={onInput} hints={{ a: aLabel, x: legend.find(l => l.btn === 'x')?.label, ...(game ? { y: 'Options' } : {}), ...(panel || deep ? { b: 'Back' } : {}) }}>
    <Shell base={base} deep={deep} warm={warm} blade={def}>
      <div className="b5-rail" data-side="l"/>
      {order.map((id, i) => {
        const on = id === blade, b = named(id, prefs.labels), side = i <= index ? 'l' : 'r', distance = Math.abs(i - index);
        const drop = distance ? (side === 'l' ? 26 : 37) + 11.5 * (distance - 1) : 0;
        return <section key={id} className="b5-blade" data-blade={id} data-active={on} aria-hidden={!on} aria-label={b.title}
          style={{ ...paint(b), zIndex: 2 * i + 2, transform: `translate3d(${on && deep ? railLeft + i * tab : place(i)}px,0,0)` }}>
          <div className="b5-blade-page">
            <Wash blade={b} moving={moving && (on || id === leaving) && !(deep && !closing)} H={H} width={970} shape="blade" wave={wave(id)}/>
            {(on || id === leaving || (warm && distance === 1)) && <BladeBody app={app} def={b} last={last} current={on} at={at} recent={recent} moving={moving && !deep && (on || id === leaving)} touch={touch}
              legend={<Legend items={on ? legend : []} press={press}/>}/>}
          </div>
          <div className="b5-edge" data-side={side} data-active={on} style={on && deep ? { transform: 'translateX(-420px)' } : undefined}>
            <Spine side={side} distance={distance} blade={b}/>
            <span style={{ transform: `translate(${side === 'l' ? 26 : 14}px,${(drop * H) / 800}px) rotate(${side === 'l' ? -2.4 : 2.4}deg)`, color: on ? alpha(b.color.ink, 0.62) : undefined }}>{b.spine.toLowerCase()}</span>
            <b role="button" aria-label={b.title} onClick={() => turnTo(i)}/></div>
        </section>;
      })}
      <div className="b5-rail" data-side="r"><RightRail near={index === order.length - 1}/></div>
      <div className="b5-deep" data-open={deep} style={{ zIndex: 2 * index + 3, '--cut-l': `${railLeft + index * tab + 78}px`, '--cut-r': `${1280 - railRight + (order.length - 1 - index) * tabRight}px` } as React.CSSProperties}>
        {page && <><Wash blade={def} moving={moving && deep} H={H} width={1280} shape="page" wave={wave('deep')}/><PageView key={`${pages.length || 1}:${JSON.stringify(page)}`} page={page} app={app} slot={pageSlot} back={back}/></>}
      </div>
      <Toast open={hello} title={home.user} text="signed in"/>
      <div className="b5-dim" data-open={!!panel} onClick={closePanel}/>
      <SidePanel app={app} side="left" root="guide" open={panel?.side === 'left'} source={panels.source} header={panels.guideHeader} label={home.user} slot={panelSlot} close={closePanel}/>
      <SidePanel app={app} side="right" root={rightRoot.current} open={panel?.side === 'right'} source={panels.source} header={panels.quickHeader} label="Quick Settings" slot={panelSlot} close={closePanel}/>
    </Shell>
  </ThemeRoot>;
}

interface BodyProps { app: App; def: BladeDef; last: Game | null; current: boolean; at(id: BladeId, n: number): number; recent: Game[]; moving: boolean; touch(stop: number): void; legend: React.ReactNode }
/** Blades waiting beside the open one keep their picture until something they show changes. */
const waiting = (a: BodyProps, b: BodyProps) => !a.current && !b.current && a.moving === b.moving && a.last === b.last && a.recent === b.recent && a.def.title === b.def.title && a.app.H === b.app.H && a.app.prefs === b.app.prefs && a.app.animate === b.app.animate;
const BladeBody = React.memo(function BladeBody({ app, def, last, at, recent, touch, legend, current, moving }: BodyProps) {
  const { id } = def, { H } = app, live = id === 'live', list = entriesFor(id, app, recent), stops = stopsFor(id, list.length, last), sel = at(id, stops.length), stop = stops[sel];
  const friends = useRequest<Friend[]>(app.request, 'friends', {}, [], r => items(r).sort(byPresence), { on: live && current, every: 30000 });
  const notices = useRequest<Notice[]>(app.request, 'notifications', {}, [], items, { on: live && current, every: 30000 });
  const online = friends.data.filter(f => f.online).length, unread = notices.data.filter(n => n.unread).length;
  if (live) { if (unread) list[0].row.value = `${unread} new`; if (online) list[1].row.value = `${online} online`; }
  const card = stops[0].kind === 'card', first = card ? 1 : 0, tray = stops[stops.length - 1].kind === 'tray', row = stop.kind === 'row' ? stop.row : stop.kind === 'card' ? 0 : list.length - 1;
  const HEAD = Math.round(H * GEOMETRY.head), FOOT = Math.round(H * GEOMETRY.foot), top = HEAD + (card ? 160 : 19);
  const trayTop = FOOT - 94, banner = Math.min(101, trayTop - top - 3 * ROW - 22), floor = tray ? trayTop - 4 : FOOT - 26, bannerTop = Math.min(top + Math.min(3, list.length) * ROW + 13, floor - banner);
  const rested = useRested(sel), shown = stops[rested] ?? stop, { brand } = LABEL_SETS[app.prefs.labels], hi = welcome(id, brand), words = def.title === 'Marketspace' ? 'Market Space' : def.title;
  const emblem = live ? <TwoLine words={words} inside={def.color.page[1]}/> : <Emblem inside={mix(def.color.page[0], def.color.page[1], 0.6)}/>;
  return <div className="b5-blade-body">
    <h1 className="b5-title" style={{ left: 108, width: 620 }}>{def.title}</h1>
    {card && <div style={{ position: 'absolute', left: 101, width: 391, top: HEAD + 9 }}><GamerCard home={app.home} score={app.score} unlocked={app.unlocked} focused={stop.kind === 'card'} onPick={() => touch(0)}/></div>}
    <div style={{ position: 'absolute', left: 110, width: 389, top }}>
      <RecessedList rows={list.map(e => e.row)} sel={row} focused={stop.kind === 'row'} rowHeight={ROW} height={(live ? bannerTop : floor) - top - 4} animate={app.animate} label={def.title} onPick={i => touch(first + i)}/></div>
    {live && <div className="b5-banner" data-on={stop.kind === 'banner'} role="button" aria-label="Specials" onClick={() => touch(first + list.length)} style={{ top: bannerTop, height: banner }}>
      <div><Ripples moving={moving} size={260} color="#9be03a"/><TwoLine words={words} inside="#66696c" width={Math.min(168, banner * 1.75)}/></div></div>}
    <div style={{ position: 'absolute', left: 514, width: 372, top: HEAD + 9, height: (tray ? trayTop : FOOT) - HEAD - 14, overflow: 'hidden', padding: '0 4px', margin: '0 -4px' }}>
      {shown.kind === 'tray' && last ? <GamePreview game={last}/> : shown.kind === 'row' && list[shown.row]?.game ? <GamePreview game={list[shown.row].game!}/>
        : id === 'store' ? <><div className="b5-ad"><Ripples moving={moving} size={430} period={11} color="#d8f03c"/><TwoLine words={words} inside={mix(def.color.page[1], '#ffffff', 0.2)} width={150}/></div><div className="b5-copy">{shown.kind === 'row' ? list[shown.row]?.text : ''}</div></>
        : id === 'system' ? <div className="b5-copy" style={{ paddingTop: 10 }}>{shown.kind === 'row' ? list[shown.row]?.text : ''}</div>
        : shown.kind === 'row' ? <BladeInfo emblem={emblem}>{list[shown.row]?.text}</BladeInfo>
        : <BladeInfo emblem={emblem} title={shown.kind === 'banner' ? 'Specials' : hi.title}>{shown.kind === 'banner' ? 'See what is on sale right now.' : hi.text}</BladeInfo>}
    </div>
    {tray && <div className="b5-tray" data-on={stop.kind === 'tray'} role="button" aria-label={`Play ${last!.name}`} onClick={() => touch(stops.length - 1)} style={{ top: trayTop }}>
      <i><svg width="26" height="26" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="M6 3.5L19 13L6 22.5ZM20 4H23.5V22H20Z"/></svg></i><span>Play {last!.name}</span><small>{lastPlayed(last!.lastPlayed)}</small></div>}
    {legend}
  </div>;
}, waiting);

/** Pages ThemeHub opens itself (its own menus, notifications) get the same look. */
const hostPage = (first: PageRef, blade: BladeId) => function BladesPage(props: PageProps) {
  const { home, theme, request, onClose } = props, base = useBase(props), slot: InputSlot = useRef(null), [pages, setPages] = useState<PageRef[]>([first]);
  const def = named(blade, base.prefs.labels), page = pages[pages.length - 1];
  const app: App = {
    home, request, prefs: base.prefs, score: base.score, unlocked: base.unlocked, H: base.H, animate: base.animate, blade: def, memory: session().memory,
    setPrefs: p => savePrefs(theme.id, p), play: (c, v) => sound().play(c, v), cueSource: c => sound().status().cues[c],
    open: p => { sound().play('enter'); setPages(s => [...s, p]); }, dashboard: onClose, closePanel: () => {}, options: g => home.nativeMenu(g), native: () => {},
  };
  const back = () => { app.play('back'); if (pages.length > 1) setPages(s => s.slice(0, -1)); else onClose(); };
  return <ThemeRoot onInput={p => slot.current?.(p) ?? false} hints={{ b: 'Back' }}><Shell base={base} blade={def}>
    <div className="b5-deep" data-open="true"><Wash blade={def} moving={base.animate && base.prefs.ambient} H={base.H} width={1280} shape="page"/><PageView key={pages.length} page={page} app={app} slot={slot} back={back}/></div>
  </Shell></ThemeRoot>;
};

export default {
  Home,
  pages: {
    library: hostPage({ kind: 'library' }, 'games'), friends: hostPage({ kind: 'friends' }, 'live'),
    notifications: hostPage({ kind: 'messages' }, 'live'), downloads: hostPage({ kind: 'downloads' }, 'system'),
  },
  dispose() { sfx?.dispose(); sfx = null; endWaves(); },
};
