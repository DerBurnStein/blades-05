// Small, defensive readers for Steam's own state. Every one of these can be missing on
// some Steam build: they then return null/empty and the UI hides that control.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Game, HomeApi, HostRequest } from 'themehub/native';

const g = globalThis as any;
const system = () => { try { return g.SteamClient?.System; } catch { return undefined; } };
const stop = (r: any) => { try { r?.unregister?.(); } catch { /* already gone */ } };
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export function navigate(path: string) {
  try { g.DFL?.Navigation?.CloseSideMenus?.(); g.DFL?.Navigation?.Navigate?.(path); } catch { /* route unavailable */ }
}
export function openWeb(url: string) {
  try { g.DFL?.Navigation?.NavigateToSteamWeb?.(url); } catch { /* browser unavailable */ }
}

export type PowerAction = 'SuspendPC' | 'RestartPC' | 'ShutdownPC' | 'SwitchToDesktop';
export function power(action: PowerAction) { try { system()?.[action]?.(); } catch { /* not offered here */ } }

export interface Level { value: number | null; set(v: number): void }

/** Screen brightness, 0..1. */
export function useBrightness(on: boolean): Level {
  const [value, setValue] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    let reg: any;
    try { reg = system()?.Display?.RegisterForBrightnessChanges?.((s: any) => { if (typeof s?.flBrightness === 'number') setValue(clamp01(s.flBrightness)); }); } catch { /* hidden */ }
    return () => stop(reg);
  }, [on]);
  const set = useCallback((v: number) => {
    const n = clamp01(v); setValue(n);
    try { system()?.Display?.SetBrightness?.(n); } catch { /* ignored */ }
  }, []);
  return { value, set };
}

interface Output { id: number; out: number; mic: number }
async function readOutput(): Promise<Output | null> {
  const info = await system()?.Audio?.GetDevices?.();
  const outs = (info?.vecDevices ?? []).filter((d: any) => d?.bHasOutput);
  const d = outs.find((x: any) => x.id === info.activeOutputDeviceId) ?? outs.find((x: any) => x.bIsDefaultOutputDevice) ?? outs[0];
  return d && typeof d.flOutputVolume === 'number' ? { id: d.id, out: clamp01(d.flOutputVolume), mic: Number(d.flInputVolume) } : null;
}
// Steam does not document which audioType number means "output", and the wrong one would
// change the microphone. The first change finds out and puts the microphone back.
let outputType: number | null = null;
async function writeOutput(v: number) {
  const audio = system()?.Audio, before = await readOutput();
  if (!before) return;
  if (outputType !== null) return void (await audio.SetDeviceVolume(before.id, outputType, v));
  if (Math.abs(before.out - v) < 0.005) return; // nothing would change, so nothing can be learned
  for (const type of [1, 2]) {
    await audio.SetDeviceVolume(before.id, type, v);
    const after = await readOutput();
    if (after && Math.abs(after.out - v) < 0.02) { outputType = type; return; }
    if (Number.isFinite(before.mic)) await audio.SetDeviceVolume(before.id, type, before.mic);
  }
}

/** Volume of the current output device, 0..1. */
export function useVolume(on: boolean): Level {
  const [value, setValue] = useState<number | null>(null);
  const queue = useRef<{ next: number | null; busy: boolean }>({ next: null, busy: false });
  useEffect(() => {
    if (!on) return;
    let alive = true, reg: any;
    const read = () => { if (!queue.current.busy) readOutput().then(o => { if (alive && o) setValue(o.out); }).catch(() => {}); };
    read();
    try { reg = system()?.Audio?.RegisterForDeviceVolumeChanged?.(read); } catch { /* no live updates */ }
    return () => { alive = false; stop(reg); };
  }, [on]);
  // Holding the d-pad outruns Steam: only the newest value waits its turn.
  const set = useCallback((v: number) => {
    const q = queue.current;
    q.next = clamp01(v); setValue(q.next);
    if (q.busy) return;
    q.busy = true;
    (async () => {
      while (q.next !== null) { const n = q.next; q.next = null; try { await writeOutput(n); } catch { /* ignored */ } }
      q.busy = false;
    })();
  }, []);
  return { value, set };
}

export interface Battery { level: number; charging: boolean }
export function useBattery(): Battery | null {
  const [b, setB] = useState<Battery | null>(null);
  useEffect(() => {
    let reg: any;
    try {
      reg = system()?.RegisterForBatteryStateChanges?.((s: any) => {
        if (s && s.bHasBattery !== false && typeof s.flLevel === 'number') setB({ level: clamp01(s.flLevel), charging: s.eACState === 2 || s.eACState === 3 });
      });
    } catch { /* no battery shown */ }
    return () => stop(reg);
  }, []);
  return b;
}

export function useClock(h24: boolean): string {
  const read = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !h24 });
  const [now, setNow] = useState(read);
  useEffect(() => { setNow(read()); const t = setInterval(() => setNow(read()), 10_000); return () => clearInterval(t); }, [h24]);
  return now;
}

export interface Progress { unlocked: number; total: number }
export function achievements(appid: number): Progress | null {
  try {
    const e = g.appAchievementProgressCache?.m_achievementProgress?.mapCache?.get?.(appid);
    return e && Number(e.total) > 0 ? { unlocked: Number(e.unlocked) || 0, total: Number(e.total) } : null;
  } catch { return null; }
}
/** Our stand-in for a gamerscore: 10 points per achievement Steam has cached as unlocked. */
export const scoreOf = (games: Game[]) => games.reduce((n, x) => n + (achievements(x.appid)?.unlocked ?? 0) * 10, 0);

export function avatarOf(home: HomeApi): string | null {
  try {
    const u = g.App?.m_CurrentUser;
    const custom = Object.values(home.settings.profilePictures ?? {}).find(v => typeof v === 'string' && v.startsWith('data:image/'));
    const hash = u?.strAvatarHash ?? u?.avatar_hash ?? u?.m_strAvatarHash;
    return custom ?? (/^(?!0+$)[0-9a-f]{40}$/i.test(hash ?? '') ? `https://avatars.steamstatic.com/${hash}_full.jpg` : null);
  } catch { return null; }
}

export type Remote<T> = { state: 'loading' | 'ready' | 'error'; data: T };
/** One host service call, optionally refreshed. A failed refresh keeps the last good data. */
export function useRequest<T>(request: HostRequest, op: string, args: unknown, empty: T, pick: (r: any) => T, opts: { on?: boolean; every?: number } = {}): Remote<T> {
  const { on = true, every } = opts, key = `${op}:${JSON.stringify(args)}`;
  const [r, setR] = useState<Remote<T> & { key: string }>({ key, state: 'loading', data: empty });
  useEffect(() => {
    if (!on) return;
    let alive = true, busy = false;
    const load = async () => {
      if (busy) return; busy = true;
      try { const data = pick(await request(op, args)); if (alive) setR({ key, state: 'ready', data }); }
      catch { if (alive) setR(old => (old.key === key && old.state === 'ready' ? old : { key, state: 'error', data: empty })); }
      finally { busy = false; }
    };
    void load();
    const timer = every ? setInterval(load, every) : undefined;
    return () => { alive = false; clearInterval(timer); };
  }, [key, on, every]);
  return r.key === key ? r : { state: 'loading', data: empty };
}

export function playtime(min: number): string {
  if (!min) return 'Not played yet';
  if (min < 60) return `${min} min`;
  const h = min / 60;
  return `${h < 10 ? h.toFixed(1) : Math.round(h).toLocaleString()} hours`;
}
export function lastPlayed(sec: number): string {
  if (!sec) return 'Never';
  const days = Math.floor((Date.now() / 1000 - sec) / 86400);
  if (days < 1) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(sec * 1000).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}
