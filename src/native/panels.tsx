// The Guide and Quick Settings where the dashboard is not on screen: over a game and on Steam's own pages.
//
// Steam opens its own menu as always, so the game pauses, the controller belongs to Steam and the same
// buttons close it again. That menu is only made invisible, and ours is drawn in its place, by React,
// inside the interface Steam already runs: Decky lets plug-ins add a component to it. Whenever one of these
// steps is not possible, or something goes wrong, Steam's own menu is simply what is seen.
import * as React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSettings, type Btn, type HomeProps } from 'themehub/native';
import type { App, InputSlot, PageRef } from '../app';
import { named, quiet, session, Shell, sound, useBase } from '../base';
import { savePrefs, type Prefs } from '../config/prefs';
import { navigate } from '../data/steam';
import { followMenuStore, homeOnScreen, openMenu, sideOf, steamWindow, type Binding, type Side } from '../input/steamMenus';
import { SidePanel } from '../panels/SidePanel';
import { usePanels } from '../panels/guide';

const g = globalThis as any, NAME = 'Blades05Panels', SLOT = Symbol.for('blades-05.panels');
/** Steam keeps drawing its menu for half a second after it was closed. */
const LINGER = 650;
const BUTTONS: Record<number, Btn> = { 1: 'a', 2: 'b', 3: 'x', 4: 'y', 5: 'l1', 6: 'r1', 7: 'l2', 8: 'r2', 9: 'up', 10: 'down', 11: 'left', 12: 'right', 14: 'menu' };
/** @decky/ui GamepadButton: everything up to START, but not the Steam and "..." buttons. */
const LAST_PAD_BUTTON = 14;

/** What the component in Steam's interface shows. Shared by all copies of the theme, because Decky keeps the component itself. */
interface Slot { view: { Body: React.ComponentType; failed(): void } | null; draw: Set<() => void>; hook?: any }
const slot = (): Slot => (g[SLOT] ??= { view: null, draw: new Set() });
const redraw = () => slot().draw.forEach(f => f());
/** A fault of ours must never reach Steam's interface. */
class Guard extends React.Component<{ failed(): void; children: React.ReactNode }, { off: boolean }> {
  state = { off: false };
  static getDerivedStateFromError() { return { off: true }; }
  componentDidCatch() { this.props.failed(); }
  render() { return this.state.off ? null : this.props.children; }
}
const ids = new WeakMap<object, number>(); let last = 0;
const idOf = (o: object) => ids.get(o) ?? (ids.set(o, ++last), last);
function InSteam() {
  const [, draw] = useState(0);
  useEffect(() => { const f = () => draw(n => n + 1); slot().draw.add(f); f(); return () => void slot().draw.delete(f); }, []);
  const { view } = slot(); return view && <Guard key={idOf(view)} failed={view.failed}><view.Body/></Guard>;
}
const router = () => { try { return g.DeckyPluginLoader?.routerHook; } catch { return undefined; } };
const portal = (): ((what: React.ReactNode, where: Element) => React.ReactPortal) | undefined => g.SP_REACTDOM?.createPortal;

/** The dashboard as it was last seen: its library and services go on working while it is away. */
let kept: HomeProps | null = null;
export const keepHome = (home: HomeProps) => { kept = home; };

export interface PanelHost { /** Read again and again. */ prefs(): Prefs; active(): boolean; document(): Document | null }
export interface Panels { check(): void; stop(): void }

/** Steam's two menus and the shade behind them, as long as they are part of the main window. */
function menusOf(doc: Document): Element[] | null {
  const all = Array.from(doc.getElementById('MainNavMenu-Rest')?.children ?? []);
  return all.findIndex(e => e.id) === 3 ? all.slice(0, 3) : null;
}

export function watchPanels(host: PanelHost): Panels {
  let live = true, broken = false, ready = false, side: Side | null = null, store: any = null, binding: Binding | null = null, box: HTMLElement | null = null;
  let was = '', freeKeys = () => {}, poll: ReturnType<typeof setInterval> | undefined, linger: ReturnType<typeof setTimeout> | undefined, hidden: Element[] = [];
  const input: InputSlot = { current: null };

  const allowed = () => { const p = host.prefs(); return live && !broken && p.gamePanels && host.active(); };
  const wants = (s: Side) => allowed() && ready && !!box?.isConnected && !homeOnScreen() && host.prefs()[s === 'left' ? 'steamButton' : 'quickAccess'] && !!menusOf(box.ownerDocument);

  const veil = () => {
    if (!box) return; clearTimeout(linger);
    const doc = box.ownerDocument, game = steamWindow()?.m_history?.location?.pathname === '/apprunning';
    hidden = menusOf(doc) ?? []; hidden.forEach(e => e.setAttribute('data-b5-away', ''));
    // In a game Steam also brings its bars above and below; on its own pages they belong to the page.
    doc.documentElement.setAttribute('data-b5-panels', game ? 'game' : 'page');
  };
  const unveil = () => { clearTimeout(linger); hidden.forEach(e => e.removeAttribute('data-b5-away')); hidden = []; box?.ownerDocument.documentElement.removeAttribute('data-b5-panels'); };

  const keys = (doc: Document) => {
    const view = doc.defaultView;
    const hear = (e: Event) => {
      const d = (e as CustomEvent).detail, n = Number(d?.button); if (!side || !(n >= 1 && n <= LAST_PAD_BUTTON)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      const btn = BUTTONS[n]; if (btn && e.type === 'vgp_onbuttondown') input.current?.({ btn, repeat: !!d.is_repeat });
    };
    const events = ['vgp_onbuttondown', 'vgp_onbuttonup']; for (const e of events) view?.addEventListener(e, hear, true);
    return () => { for (const e of events) view?.removeEventListener(e, hear, true); };
  };
  const show = (next: Side) => {
    if (!box) return;
    veil(); sound().play('guideOpen'); freeKeys(); freeKeys = keys(box.ownerDocument); side = next;
    clearInterval(poll); poll = setInterval(() => { if (sideOf(openMenu(store)) !== side) hide(); }, 200);
    redraw();
  };
  /** `now`: Steam's own menu is to be seen, so nothing may be left of ours. */
  const hide = (now = false) => {
    const open = side; side = null; clearInterval(poll); freeKeys(); freeKeys = () => {};
    if (now) unveil(); else if (open) { sound().play('guideClose'); clearTimeout(linger); linger = setTimeout(unveil, LINGER); }
    if (open) redraw();
  };
  const close = () => { try { store?.CloseSideMenus?.(); } catch { /* the check notices */ } if (side && !openMenu(store)) hide(); };

  const bind = () => {
    const now = steamWindow()?.MenuStore; if (now === store) return;
    binding?.dispose(); binding = null; store = now; if (side) hide(true);
    if (store) binding = followMenuStore(store, {
      // Steam makes a sound of its own for its menu; ours is enough.
      before() {
        if (!side && !wants('left') && !wants('right')) return () => {};
        const audio = g.SteamUIStore?.GamepadUIAudio, own = audio && Object.getOwnPropertyDescriptor(audio, 'PlayNavSound');
        try { if (audio) audio.PlayNavSound = () => {}; } catch { return () => {}; }
        return () => { if (audio) own ? Object.defineProperty(audio, 'PlayNavSound', own) : delete audio.PlayNavSound; };
      },
      changed(menu, button) { const s = sideOf(menu); if (s && button && wants(s)) show(s); else hide(!!s); },
    });
  };

  function View() {
    const [on, setOn] = useState(false), home = kept, draw = portal();
    // Drawn while nobody waits for it, and only where it can be needed.
    const away = !!home && allowed() && !homeOnScreen();
    useEffect(() => { if (!away) { setOn(false); return; } const t = setTimeout(() => setOn(true), 1200); return () => clearTimeout(t); }, [away]);
    useEffect(() => { ready = away && on; return () => { ready = false; }; });
    if (!away || !on || !box || !draw || !home) return null;
    return draw(<Over kept={home} side={side} input={input} close={close}
      native={(s, tab) => { try { binding?.native(s, tab); } catch { /* it stays closed */ } }}/>, box);
  }
  const view: Slot['view'] = { Body: View, failed: () => { broken = true; hide(true); } };

  const check = () => {
    if (!live) return; bind();
    const doc = host.document(), hook = router(), want = allowed() && !!kept && !!doc?.body && !!hook?.addGlobalComponent && !!portal(), s = slot();
    if (!want) { if (side) hide(true); if (s.view === view) { s.view = null; redraw(); } box?.remove(); box = null; was = ''; return; }
    if (!box || box.ownerDocument !== doc || !box.isConnected) {
      if (side) hide(true); box?.remove(); box = doc!.createElement('div'); box.id = 'blades05-panels'; doc!.body.append(box); was = '';
    }
    if (s.hook !== hook) try { hook.addGlobalComponent(NAME, InSteam); s.hook = hook; } catch { broken = true; }
    const now = [homeOnScreen(), s.view === view].join(); s.view = view;
    if (now !== was) { was = now; redraw(); }
  };
  return {
    check,
    stop() {
      if (!live) return; hide(true); live = false; binding?.dispose(); store = null;
      const s = slot(); if (s.view === view) { s.view = null; redraw(); }
      try { s.hook?.removeGlobalComponent?.(NAME); } catch { /* Decky is gone */ } s.hook = undefined;
      box?.remove(); box = null; if (!session().visit) quiet();
    },
  };
}

interface OverProps { kept: HomeProps; side: Side | null; input: InputSlot; close(): void; native(side: Side, tab?: number): void }
function Over({ kept, side, input, close, native }: OverProps) {
  const settings = useSettings(), { theme, request } = kept, playing = useRef(false);
  /** Back to the dashboard, and to one of its pages. */
  const visit = (page: PageRef | null) => { const s = session(); close(); s.next = page ?? undefined; navigate('/library/home'); if (s.visit) { s.next = undefined; s.visit(page); } };
  // While a game runs, another one is not started from here: its page on the dashboard is opened instead.
  const home = useMemo<HomeProps['home']>(() => ({ ...kept.home, settings, activate: (game, go) => { if (playing.current) visit({ kind: 'game', appid: game.appid, game }); else kept.home.activate(game, go); } }), [kept, settings]);
  const base = useBase({ home, theme }), { prefs, card, running, xbox, H, animate } = base, [warm, setWarm] = useState(0), roots = useRef({ left: 'guide', right: 'quick' }).current;
  playing.current = !!running;
  // One panel at a time, before its first opening.
  useEffect(() => { if (warm > 1) return; const t = setTimeout(() => setWarm(warm + 1), 500); return () => clearTimeout(t); }, [warm]);
  const app: App = {
    home, request, prefs, card, running, xbox, H, animate, over: true, blade: named(session().blade, prefs.labels), memory: session().memory,
    setPrefs: p => savePrefs(theme.id, p), play: (cue, v) => sound().play(cue, v), cueSource: cue => sound().status().cues[cue],
    open: visit, dashboard: () => visit(null), closePanel: close, options: () => {}, guide: () => {}, native,
    steamPage: id => { close(); navigate(`/library/app/${id}`); }, steamSettings: to => { close(); navigate(`/settings${to ? `/${to}` : ''}`); },
  };
  const panels = usePanels(app, { left: side === 'left', right: side === 'right' }, null);
  return <div style={{ position: 'fixed', inset: 0, zIndex: 2147482980, pointerEvents: side ? 'auto' : 'none' }}
    // A click must not take the focus away from Steam's menu, or Steam would close it.
    onMouseDown={e => { e.preventDefault(); e.stopPropagation(); }} onClick={e => e.stopPropagation()}><Shell base={base} over>
    <div className="b5-dim" data-open={!!side} onClick={close}/>
    <SidePanel app={app} side="left" root={roots.left} open={side === 'left'} source={panels.source} header={panels.guideHeader} label={home.user} slot={input} close={close} warm={warm > 0}/>
    <SidePanel app={app} side="right" root={roots.right} open={side === 'right'} source={panels.source} header={panels.quickHeader} label="Quick Settings" slot={input} close={close} warm={warm > 1}/>
  </Shell></div>;
}
