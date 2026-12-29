// What the dashboard, the pages ThemeHub opens and the panels over a game have in common.
import * as React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { asset, Stage, type HomeProps } from 'themehub/native';
import { clamp, type PageRef } from './app';
import { createSfx, type Sfx, type SfxConfig } from './audio/engine';
import { SpineDefs } from './chrome/Spine';
import { cleanPrefs } from './config/prefs';
import { alpha, BLADES, LABEL_SETS, mix, type BladeDef, type BladeId } from './config/theme';
import { repOf, scoreOf, zoneOf } from './data/steam';
import { Brand, IconDefs } from './icons/icons';
import { useRunning } from './native/windows';
import { styles } from './styles';

let sfx: Sfx | null = null, room: Window | null = null, level: SfxConfig | null = null;
/** The sounds. Made again where they were left when something still needs them after `quiet`. */
export const sound = () => {
  if (!sfx) { sfx = createSfx(path => asset(path)); if (room) sfx.attach(room); if (level) sfx.configure(level); }
  return sfx;
};
export const quiet = () => { sfx?.dispose(); sfx = null; };

/** Where you were, kept while ThemeHub remounts the home (after a game, for instance). */
export interface Session {
  blade: BladeId; sel: Partial<Record<BladeId, number>>; memory: Map<string, number>; greeted?: boolean;
  /** A page chosen in a panel over a game: the dashboard opens it as soon as it is back. */ next?: PageRef;
  /** The dashboard is there and can open a page at once. */ visit?(page: PageRef | null): void;
}
const SESSION = Symbol.for('blades-05.session');
export const session = (): Session => ((globalThis as any)[SESSION] ??= { blade: 'live', sel: {}, memory: new Map() });

/** Blades under their chosen names. Always the same object for the same name, so nothing redraws for it. */
const names = new Map<string, BladeDef>();
export const named = (id: BladeId, set: string): BladeDef => {
  const label = LABEL_SETS[set]?.labels[id];
  if (!label) return BLADES[id];
  const key = `${id}:${label}`, known = names.get(key) ?? { ...BLADES[id], title: label, spine: label };
  names.set(key, known); return known;
};
/** Colours the stylesheet needs, for everything inside one blade or page. */
export const paint = ({ id, color: c }: BladeDef) => (paints[id] ??= {
  '--ink': c.ink, '--rule': alpha(mix(c.ink, c.dark, 0.35), 0.5), '--shade': alpha(c.ink, 0.5), '--deep': alpha(c.ink, 0.82), '--pale': c.icon[0], '--cast': c.icon[1],
} as React.CSSProperties);
const paints: Partial<Record<BladeId, React.CSSProperties>> = {};

export function useBase({ home, theme }: Pick<HomeProps, 'home' | 'theme'>) {
  const root = useRef<HTMLDivElement>(null), [H, setH] = useState(800), [calm, setCalm] = useState(false);
  const raw = home.settings.frameData?.[theme.id], prefs = useMemo(() => cleanPrefs(raw), [raw]);
  const card = useMemo(() => { const { games } = home.library; return { score: scoreOf(games), rep: repOf(games), zone: zoneOf(games) }; }, [home.library]);
  const running = useRunning();
  useLayoutEffect(() => {
    const el = root.current, view = el?.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!el || !view) return;
    const measure = () => { if (el.clientHeight > 300) setH(el.clientHeight); };
    const still = view.matchMedia('(prefers-reduced-motion: reduce)'), motion = () => setCalm(still.matches);
    const watch = new view.ResizeObserver(measure); watch.observe(el); measure(); motion();
    still.addEventListener('change', motion);
    sound().attach(room = view);
    return () => { watch.disconnect(); still.removeEventListener('change', motion); };
  }, []);
  const { sounds, sfxVolume } = home.settings;
  useEffect(() => { sound().configure(level = { enabled: sounds, volume: clamp(sfxVolume, 0, 100) / 100, groups: prefs.cues, fallback: prefs.fallback }); }, [sounds, sfxVolume, prefs]);
  useEffect(() => { void sound().preload(); }, []);
  const css = useMemo(() => styles(f => asset(`assets/${f}`)), []);
  return { root, H, prefs, card, running, xbox: LABEL_SETS[prefs.labels].brand === 'xbox', css, animate: home.settings.animations && !calm };
}

interface ShellProps {
  base: ReturnType<typeof useBase>; deep?: boolean; /** A page is making way for the blades again. */ paging?: boolean; hold?: boolean;
  /** Only panels: whatever is behind them stays visible. */ over?: boolean; children: React.ReactNode;
}
/** The root's own colours never change: a change up here would restyle every element below it. */
export const Shell = ({ base, deep, paging, hold, over, children }: ShellProps) =>
  <Stage background={over ? 'transparent' : '#d9d9da'}><div ref={base.root} className="b5" data-h={base.H < 780 ? '720' : '800'} data-animate={base.animate} data-deep={deep} data-paging={paging} data-hold={hold} data-over={over}>
    <style>{base.css}</style><IconDefs/><SpineDefs/><Brand.Provider value={LABEL_SETS[base.prefs.labels].brand}>{children}</Brand.Provider></div></Stage>;
