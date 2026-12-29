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

/** Known from last time, so that a panel is complete when it opens. */
const last: { brightness: number | null; volume: number | null } = { brightness: null, volume: null };
/** Screen brightness, 0..1. */
export function useBrightness(on: boolean): Level {
  const [value, setValue] = useState(last.brightness);
  if (value !== null) last.brightness = value;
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
  const [value, setValue] = useState(last.volume);
  if (value !== null) last.volume = value;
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
export interface Trophy { id: string; name: string; text: string; icon: string | null; done: boolean; /** Unix seconds. */ when: number; /** Percent of players. */ share: number }
/** Everything there is to earn in one game: earned first, newest on top. */
export async function trophiesOf(appid: number, gameid: string): Promise<Trophy[]> {
  const r = await g.SteamClient.Apps.GetMyAchievementsForApp(gameid), list = r?.data?.rgAchievements ?? r?.rgAchievements ?? r?.achievements;
  if (!Array.isArray(list)) throw Error('No achievements in the answer');
  const icon = (x: unknown) => typeof x !== 'string' || !x ? null : /^(https?:|data:)/.test(x) ? x : `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${appid}/${x}`;
  return list.map((x: any, i: number): Trophy => { const done = !!x.bAchieved, secret = !!x.bHidden && !done;
    return { id: String(x.strID ?? i), name: secret ? 'Secret Achievement' : String(x.strName ?? 'Achievement'), text: secret ? 'Continue playing to unlock this secret achievement.' : String(x.strDescription ?? ''), icon: icon(x.strImage), done, when: Number(x.rtUnlocked) || 0, share: Number(x.flAchieved) || 0 }; })
    .sort((a, b) => Number(b.done) - Number(a.done) || b.when - a.when || b.share - a.share);
}
export const canHide = () => typeof g.SteamClient?.Apps?.SetAppHidden === 'function';
export function hide(appid: number, on: boolean) { try { void Promise.resolve(g.SteamClient.Apps.SetAppHidden(appid, on)).catch(() => {}); } catch { /* not in this client */ } }
/** Our stand-in for a gamerscore: 10 points per achievement Steam has cached as unlocked. */
export const scoreOf = (games: Game[]) => games.reduce((n, x) => n + (achievements(x.appid)?.unlocked ?? 0) * 10, 0);

/** The card's stars, 3 to 5 in quarters: new players start at three, finished achievements add the rest. */
export function repOf(games: Game[]): number {
  let done = 0, n = 0;
  for (const x of games) { const a = achievements(x.appid); if (a) { done += a.unlocked / a.total; n++; } }
  return 3 + Math.min(2, Math.round((n ? done / n : 0) * 16) / 4);
}
/** Recreation is where everyone starts; a thousand hours make a Pro. */
export const zoneOf = (games: Game[]) => (games.reduce((n, x) => n + x.playtime, 0) >= 60_000 ? 'Pro' : 'Recreation');

/** Steam's word for being signed in and seen. */
export function statusOf(): string {
  try {
    const f = g.friendStore, me = (f?.m_FriendsUIFriendStore?.self ?? f?.self ?? f?.m_self)?.persona, s = me?.m_ePersonaState;
    if (typeof s === 'number') return ['Offline', 'Online', 'Busy', 'Away', 'Away', 'Online', 'Online', 'Appear Offline'][s] ?? 'Online';
  } catch { /* unknown to this client */ }
  return navigator.onLine === false ? 'Offline' : 'Online';
}
/** Steam restarts and shows its list of accounts. */
export const canChangeAccount = () => typeof g.SteamClient?.User?.RestartToUserChooser === 'function';
export function changeAccount() { try { g.SteamClient.User.RestartToUserChooser(); } catch { /* not in this client */ } }
export function openChat(): boolean { try { const go = g.DFL?.Navigation?.NavigateToChat; if (!go) return false; go(); return true; } catch { return false; } }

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

export interface Download { appid: number; progress: number; paused: boolean; completed: boolean; active: boolean; rate: number; secondsLeft: number }
/** Steam's own list, which goes on while the dashboard is away. null: this client keeps none we can read. */
export function steamDownloads(): Download[] | null {
  try {
    const s = g.downloadsStore, list = s?.m_DownloadItems?.get?.('0'), now = s?.m_DownloadOverview?.get?.('0');
    if (!list || !now) return null;
    return Array.from(list as Iterable<any>).filter(d => d.active || d.completed || Number(d.queue_index) >= 0).map(d => {
      const active = !!d.active || now.update_appid === d.appid, done = Number((now.update_appid === d.appid ? now : d).overall_percent_complete) || 0, completed = !!d.completed;
      return { at: Number(d.queue_index), appid: Number(d.appid), completed, active: active && !completed, paused: !completed && (!!d.paused || !!now.paused), progress: completed ? 1 : active || done > 0 ? clamp01(done / 100) : -1,
        rate: active ? Number(now.update_network_bytes_per_second) || 0 : 0, secondsLeft: active ? Math.max(0, Number(now.overall_estimated_time_remaining_sec) || 0) : 0 };
    }).sort((a, b) => Number(a.completed) - Number(b.completed) || Number(b.active) - Number(a.active) || a.at - b.at);
  } catch { return null; }
}
/** What is being downloaded: from Steam itself, or else from ThemeHub. */
export const useDownloads = (request: HostRequest, opts: { on?: boolean; every: number }) =>
  useRequest<Download[]>(async (op, args) => { const items = steamDownloads(); return items ? { items } : request(op, args); }, 'downloads', {}, [], r => (Array.isArray(r?.items) ? r.items : []), opts);
export async function toggleDownload(request: HostRequest, d: Download) {
  const own = steamDownloads() && g.SteamClient?.Downloads, action = d.paused ? 'ResumeAppUpdate' : 'PauseAppUpdate';
  if (typeof own?.[action] === 'function') await own[action](d.appid, '0'); else await request('download', { appid: d.appid, action: d.paused ? 'resume' : 'pause' });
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
