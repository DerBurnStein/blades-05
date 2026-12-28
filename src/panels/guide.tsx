// Contents of the two panels: the Guide (Steam button, left) and Quick Settings ("...", right),
// plus the Y options list, which borrows the right panel.
import * as React from 'react';
import { updateSettings, type Game } from 'themehub/native';
import type { App } from '../app';
import { launch } from '../app';
import { GamerCard } from '../components/Chrome';
import { RingLight } from '../icons/icons';
import { Art } from '../components/Art';
import { achievements, power, useBattery, useBrightness, useClock, useRequest, useVolume, type Level, type PowerAction } from '../data/steam';
import type { PanelPage, PanelRow, PageSource } from './SidePanel';

const DECKY_TAB = 999; // @decky/ui QuickAccessTab.Decky

export interface Friend { id: string; name: string; online: boolean; game?: string; appid?: number }
export interface Notice { id: string; kind: string; title: string; body: string; appid?: number; unread: boolean }
export interface Download { appid: number; progress: number; paused: boolean; completed: boolean; active: boolean; rate: number; secondsLeft: number }
export interface Track { playing: boolean; title: string; albumName: string; albumId: string | null }

export const items = (r: any) => (Array.isArray(r?.items) ? r.items : []);
export const byPresence = (a: Friend, b: Friend) => Number(!!b.game) - Number(!!a.game) || Number(b.online) - Number(a.online) || a.name.localeCompare(b.name);
export const nameOf = (app: App, appid: number) => app.home.library.byId.get(appid)?.name ?? `App ${appid}`;
export const thumb = (g: Game) => <Art game={g} kinds={['portrait', 'landscape']} className="b5-thumb"/>;
export const NOTICE_ICON: Record<string, PanelRow['icon']> = { friend: 'friends', message: 'messages', download: 'download', achievement: 'trophy', other: 'bell' };
export function downloadLine(d: Download): string {
  if (d.completed) return 'Done';
  if (d.paused) return 'Paused';
  if (d.progress < 0) return 'Queued';
  return `${Math.round(d.progress * 100)}%`;
}

const POWER: [PowerAction, string, PanelRow['icon']][] = [['SuspendPC', 'Sleep', 'sleep'], ['RestartPC', 'Restart', 'restart'], ['ShutdownPC', 'Turn Off', 'power'], ['SwitchToDesktop', 'Switch to Desktop', 'console']];
const pct = (n: number) => `${Math.round(n * 100)}%`;
const slider = (id: string, label: string, icon: PanelRow['icon'], l: Level): PanelRow[] => l.value === null ? []
  : [{ id, label, icon, bar: l.value, value: pct(l.value), adjust: d => l.set((Math.round(l.value! * 20) + d) / 20) }];

type PanelHeader = { clock: string; body: React.ReactNode };
export function usePanels(app: App, on: { left: boolean; right: boolean }, optionsFor: Game | null): { source: PageSource; guideHeader: PanelHeader; quickHeader: PanelHeader } {
  const { home, request } = app, any = on.left || on.right, s = home.settings;
  const friends = useRequest<Friend[]>(request, 'friends', {}, [], r => items(r).sort(byPresence), { on: any, every: 15000 });
  const notices = useRequest<Notice[]>(request, 'notifications', {}, [], items, { on: any, every: 15000 });
  const downloads = useRequest<Download[]>(request, 'downloads', {}, [], items, { on: any, every: 2000 });
  const music = useRequest<Track | null>(request, 'audio', { action: 'state' }, null, r => r ?? null, { on: on.right, every: 2000 });
  const brightness = useBrightness(on.right), volume = useVolume(on.right);
  const battery = useBattery(), clock = useClock(s.clock24);
  const online = friends.data.filter(f => f.online).length, unread = notices.data.filter(n => n.unread).length;
  const busy = downloads.data.filter(d => !d.completed), now = busy.find(d => d.active) ?? busy[0];

  const go = (page: Parameters<App['open']>[0]) => () => { app.closePanel(); app.open(page); };
  const leave = (f: () => void) => () => { app.closePanel(); f(); };
  const wait = (r: { state: string }, none: string) => (r.state === 'loading' ? 'Please wait...' : r.state === 'error' ? 'Not available right now.' : none);
  const audio = (action: string) => () => { request('audio', { action }).catch(() => app.play('error')); };
  const downloadsRow: PanelRow = { id: 'downloads', label: 'Active Downloads', icon: 'download', to: 'downloads', value: now ? downloadLine(now) : 'None' };
  const noticesRow: PanelRow = { id: 'messages', label: 'Messages', icon: 'messages', to: 'messages', value: unread ? `${unread} new` : '' };

  const pages: Record<string, () => PanelPage> = {
    guide: () => ({ title: 'Guide', rows: [
      { id: 'dash', label: 'Dashboard', icon: 'home', run: () => app.dashboard() },
      { id: 'friends', label: 'Friends', icon: 'friends', to: 'friends', value: friends.state === 'ready' ? `${online} online` : '' },
      noticesRow,
      { id: 'recent', label: 'Recent Games', icon: 'recent', to: 'recent' },
      { id: 'achievements', label: 'Achievements', icon: 'trophy', run: go({ kind: 'achievements' }) },
      { id: 'library', label: 'Games Library', icon: 'library', run: go({ kind: 'library' }), value: String(home.library.games.length) },
      downloadsRow,
      { id: 'settings', label: 'Personal Settings', icon: 'settings', run: go({ kind: 'settings' }) },
      { id: 'power', label: 'Power', icon: 'power', to: 'power' },
      { id: 'native', label: 'Steam Menu', icon: 'steam-menu', run: leave(() => app.native('left')) },
    ] }),
    quick: () => ({ title: 'Quick Settings', rows: [
      ...slider('brightness', 'Brightness', 'brightness', brightness),
      ...slider('volume', 'Volume', 'sound', volume),
      { id: 'sfx', label: 'Dashboard Sounds', icon: s.sounds ? 'sound' : 'mute', on: s.sounds, run: () => updateSettings({ sounds: !s.sounds }) },
      { id: 'sfxvol', label: 'Sound Effects', icon: 'music', bar: s.sfxVolume / 100, value: `${s.sfxVolume}%`, dim: !s.sounds,
        adjust: d => updateSettings({ sfxVolume: Math.max(0, Math.min(100, s.sfxVolume + d * 5)) }) },
      { id: 'music', label: 'Music', icon: music.data?.playing ? 'play' : 'pause', to: 'music', value: music.data?.title ?? '' },
      noticesRow, downloadsRow,
      { id: 'anim', label: 'Animations', icon: 'display', on: s.animations, run: () => updateSettings({ animations: !s.animations }) },
      { id: 'power', label: 'Power', icon: 'power', to: 'power' },
      { id: 'perf', label: 'Steam Quick Access', icon: 'quick-menu', run: leave(() => app.native('right')) },
      { id: 'decky', label: 'Decky Plugins', icon: 'plug', run: leave(() => app.native('right', DECKY_TAB)) },
    ] }),
    friends: () => ({ title: 'Friends', empty: wait(friends, 'No friends to show.'), rows: friends.data.slice(0, 60).map(f => ({
      id: f.id, label: f.name, icon: 'profile' as const, dim: !f.online, value: f.game ?? (f.online ? 'Online' : 'Offline') })) }),
    messages: () => ({ title: 'Messages', empty: wait(notices, 'No new messages.'), rows: notices.data.map(n => ({
      id: n.id, label: n.title, icon: NOTICE_ICON[n.kind] ?? 'bell', value: n.unread ? 'New' : '', run: go({ kind: 'messages' }) })) }),
    recent: () => ({ title: 'Recent Games', empty: 'Nothing played yet.', rows: home.lib.games.filter(g => g.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 12)
      .map(g => ({ id: String(g.appid), label: g.name, thumb: thumb(g), run: leave(() => launch(app, g)) })) }),
    downloads: () => ({ title: 'Active Downloads', empty: wait(downloads, 'No active downloads.'), rows: downloads.data.map(d => ({
      id: String(d.appid), label: nameOf(app, d.appid), icon: d.paused ? 'pause' as const : 'download' as const, bar: Math.max(0, d.progress), value: downloadLine(d),
      run: () => { if (!d.completed) request('download', { appid: d.appid, action: d.paused ? 'resume' : 'pause' }).catch(() => app.play('error')); } })) }),
    music: () => ({ title: music.data?.title || 'Music', rows: [
      { id: 'toggle', label: music.data?.playing ? 'Pause' : 'Play', icon: music.data?.playing ? 'pause' : 'play', dim: !music.data?.albumId, run: audio('toggle') },
      { id: 'next', label: 'Next Track', icon: 'next', dim: !music.data?.albumId, run: audio('next') },
      { id: 'prev', label: 'Previous Track', icon: 'previous', dim: !music.data?.albumId, run: audio('prev') },
      { id: 'albums', label: 'Choose Music', icon: 'music', run: go({ kind: 'music' }) },
    ] }),
    power: () => ({ title: 'Power', rows: POWER.map(([id, label, icon]) => ({ id, label, icon, ...(id === 'SuspendPC' ? { run: leave(() => power(id)) } : { to: `confirm:${id}` }) })) }),
    options: () => {
      const g = optionsFor;
      if (!g) return { title: 'Options', rows: [] };
      const a = achievements(g.appid);
      return { title: g.name, rows: [
        { id: 'play', label: g.installed ? 'Play Game' : 'Install Game', icon: g.installed ? 'play' : 'download', run: leave(() => home.launch(g)) },
        { id: 'details', label: 'Game Details', icon: 'info', run: go({ kind: 'game', appid: g.appid }) },
        ...(a ? [{ id: 'ach', label: 'Achievements', icon: 'trophy' as const, value: `${a.unlocked} of ${a.total}`, run: go({ kind: 'achievements' as const }) }] : []),
        { id: 'shots', label: 'Pictures', icon: 'picture', run: leave(() => home.openMedia(g.appid)) },
        ...(g.shortcut ? [] : [{ id: 'trailer', label: 'Watch Trailer', icon: 'video' as const, run: leave(() => home.playTrailer(g)) }]),
        { id: 'more', label: 'More Options', icon: 'steam-menu', run: leave(() => home.nativeMenu(g)) },
      ] };
    },
  };
  const source: PageSource = id => {
    if (id.startsWith('confirm:')) {
      const p = POWER.find(x => x[0] === id.slice(8));
      return p ? { title: `${p[1]}?`, rows: [{ id: 'yes', label: `Yes, ${p[1].toLowerCase()}`, icon: p[2], run: leave(() => power(p[0])) }, { id: 'no', label: 'No, go back', icon: 'home', to: '..' }] } : null;
    }
    return Object.hasOwn(pages, id) ? pages[id]() : null;
  };
  return {
    source,
    guideHeader: { clock, body: <GamerCard home={home} score={app.score} unlocked={app.unlocked}/> },
    quickHeader: { clock, body: <div className="b5-quick"><RingLight size={100} level={battery?.level ?? 1}/><div><b>{battery ? pct(battery.level) : 'Plugged in'}</b><span>{battery ? (battery.charging ? 'Battery, charging' : 'Battery') : ''}</span></div></div> },
  };
}
