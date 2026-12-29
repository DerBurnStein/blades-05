// Contents of the two panels: the Guide (Steam button, left) and Quick Settings ("...", right),
// plus the Y options list, which borrows the right panel.
import * as React from 'react';
import { updateSettings, type Game } from 'themehub/native';
import type { App } from '../app';
import { launch, start } from '../app';
import { closeGame, showGame, useWindows } from '../native/windows';
import { RingLight } from '../icons/icons';
import { Cover } from '../components/Art';
import { achievements, canChangeAccount, changeAccount, openChat, openWeb, power, useBattery, useBrightness, useClock, useRequest, useVolume, type Level, type PowerAction } from '../data/steam';
import { GuideCard, GuideHome, type Glyph } from './GuideHome';
import type { PanelPage, PanelRow, PageSource } from './SidePanel';

const DECKY_TAB = 999; // @decky/ui QuickAccessTab.Decky

export interface Friend { id: string; name: string; online: boolean; game?: string; appid?: number }
export interface Notice { id: string; kind: string; title: string; body: string; appid?: number; unread: boolean }
export interface Download { appid: number; progress: number; paused: boolean; completed: boolean; active: boolean; rate: number; secondsLeft: number }
export interface Track { playing: boolean; title: string; albumName: string; albumId: string | null; shuffle?: boolean }

export const items = (r: any) => (Array.isArray(r?.items) ? r.items : []);
/** Which of the Guide's three message buttons a notice belongs to: messages, friend requests or game invites. */
export const boxOf = (n: Notice): 'messages' | 'requests' | 'invites' => (n.kind !== 'friend' ? 'messages' : /request|be your friend/i.test(`${n.title} ${n.body}`) ? 'requests' : 'invites');
export const byPresence = (a: Friend, b: Friend) => Number(!!b.game) - Number(!!a.game) || Number(b.online) - Number(a.online) || a.name.localeCompare(b.name);
export const nameOf = (app: App, appid: number) => app.home.library.byId.get(appid)?.name ?? `App ${appid}`;
export const thumb = (g: Game) => <Cover game={g}/>;
export const NOTICE_ICON: Record<string, PanelRow['icon']> = { friend: 'person', message: 'messages', download: 'download', achievement: 'trophy', other: 'news' };
export function downloadLine(d: Download): string {
  if (d.completed) return 'Done';
  if (d.paused) return 'Paused';
  if (d.progress < 0) return 'Queued';
  return `${Math.round(d.progress * 100)}%`;
}

const POWER: [PowerAction, string, PanelRow['icon']][] = [['SuspendPC', 'Sleep', 'sleep'], ['RestartPC', 'Restart', 'restart'], ['ShutdownPC', 'Turn Off', 'power'], ['SwitchToDesktop', 'Switch to Desktop', 'display']];
const pct = (n: number) => `${Math.round(n * 100)}%`;
const slider = (id: string, label: string, icon: PanelRow['icon'], l: Level): PanelRow[] => l.value === null ? []
  : [{ id, label, icon, bar: l.value, value: pct(l.value), adjust: d => l.set((Math.round(l.value! * 20) + d) / 20) }];

type PanelHeader = { clock: string; body: React.ReactNode };
export function usePanels(app: App, on: { left: boolean; right: boolean }, optionsFor: Game | null): { source: PageSource; guideHeader: PanelHeader; quickHeader: PanelHeader } {
  const { home, request } = app, any = on.left || on.right, s = home.settings;
  const friends = useRequest<Friend[]>(request, 'friends', {}, [], r => items(r).sort(byPresence), { on: any, every: 15000 });
  const notices = useRequest<Notice[]>(request, 'notifications', {}, [], items, { on: any, every: 15000 });
  const downloads = useRequest<Download[]>(request, 'downloads', {}, [], items, { on: any, every: 2000 });
  const music = useRequest<Track | null>(request, 'audio', { action: 'state' }, null, r => r ?? null, { on: any, every: 2000 });
  const brightness = useBrightness(on.right), volume = useVolume(any), { running, xbox } = app, windows = useWindows(running, any);
  const battery = useBattery(), clock = useClock(s.clock24);
  const online = friends.data.filter(f => f.online).length, unread = notices.data.filter(n => n.unread).length;
  const busy = downloads.data.filter(d => !d.completed), now = busy.find(d => d.active) ?? busy[0];

  const go = (page: Parameters<App['open']>[0]) => () => { app.closePanel(); app.open(page); };
  const leave = (f: () => void) => () => { app.closePanel(); f(); };
  const wait = (r: { state: string }, none: string) => (r.state === 'loading' ? 'Please wait...' : r.state === 'error' ? 'Not available right now.' : none);
  const ask = (args: object) => request('audio', args).catch(() => app.play('error')), audio = (action: string) => () => void ask({ action });
  const loaded = !!music.data?.albumId, playing = !!music.data?.playing, count = (box: string) => notices.data.filter(n => n.unread && boxOf(n) === box).length;
  const chat = () => { if (openChat()) app.closePanel(); else app.play('error'); };
  const list = (title: string, box: string, none: string) => (): PanelPage => ({ title, empty: wait(notices, none), rows: notices.data.filter(n => !box || boxOf(n) === box).map(n => ({
    id: n.id, label: n.title, icon: NOTICE_ICON[n.kind] ?? 'news', value: n.unread ? 'New' : '', run: go({ kind: 'messages' }) })) });
  const powerRows = (): PanelRow[] => POWER.map(([id, label, icon]) => ({ id, label, icon, ...(id === 'SuspendPC' ? { run: leave(() => power(id)) } : { to: `confirm:${id}` }) }));
  const sure = (title: string, yes: string, icon: PanelRow['icon'], run: () => void): PanelPage => ({ title, rows: [{ id: 'yes', label: yes, icon, run: leave(run) }, { id: 'no', label: 'No, go back', icon: 'back', to: '..' }] });
  const ownGame = running ? home.library.byId.get(running.appid) ?? null : null, gameName = ownGame?.name ?? running?.name ?? '';
  const playingRow: PanelRow[] = running ? [{ id: 'playing', label: 'Now Playing', icon: 'controller', to: 'playing', value: gameName }] : [];
  const system = xbox ? 'Xbox 360' : 'Dashboard', sounds: PanelRow = { id: 'sfxvol', label: 'Sound Effects', icon: 'sound', bar: s.sfxVolume / 100, value: `${s.sfxVolume}%`, dim: !s.sounds, adjust: d => updateSettings({ sfxVolume: Math.max(0, Math.min(100, s.sfxVolume + d * 5)) }) };
  const downloadsRow: PanelRow = { id: 'downloads', label: 'Active Downloads', icon: 'download', to: 'downloads', value: now ? downloadLine(now) : 'None' };
  const noticesRow: PanelRow = { id: 'messages', label: 'Messages', icon: 'messages', to: 'all', value: unread ? `${unread} new` : '' };

  const recent = React.useMemo(() => home.lib.games.filter(g => g.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed).slice(0, 12), [home.lib]);
  const pages: Record<string, () => PanelPage> = {
    guide: () => {
      const mail = ([['messages', 'messages', 'Messages'], ['requests', 'person', 'Friend Requests'], ['invites', 'controller', 'Game Invites']] as const).map(([id, icon, label]) => ({ id, icon, label, count: count(id) }));
      const keys: { id: string; glyph: Glyph; label: string; dim?: boolean; on?: boolean; run?(): void; to?: string }[] = [
        { id: 'play', glyph: playing ? 'pause' : 'play', label: playing ? 'Pause' : 'Play', dim: !loaded, run: audio('toggle') },
        { id: 'prev', glyph: 'previous', label: 'Previous Track', dim: !loaded, run: audio('prev') },
        { id: 'stop', glyph: 'stop', label: 'Stop', dim: !loaded, run: () => void (async () => { if (playing) await ask({ action: 'toggle' }); await ask({ action: 'seek', time: 0 }); })() },
        { id: 'next', glyph: 'next', label: 'Next Track', dim: !loaded, run: audio('next') },
        { id: 'shuffle', glyph: 'shuffle', label: 'Shuffle', on: !!music.data?.shuffle, run: audio('shuffle') },
        { id: 'volume', glyph: 'volume', label: 'Volume', to: 'volume' },
      ];
      return { title: 'Guide', rows: [], y: { label: xbox ? 'Xbox Dashboard' : 'Dashboard', run: () => app.dashboard() }, x: { label: 'Sign Out', to: 'signout' }, start: running ? 'bar' : undefined,
        grid: [mail.map(({ id, label }) => ({ id, label, to: id })), [{ id: 'chat', label: 'Chat and IM', to: 'friends' }], [{ id: 'settings', label: 'Personal Settings', run: go({ kind: 'settings' }) }],
          keys.map(({ id, label, dim, run, to }) => ({ id, label, dim, run, to })), [{ id: 'track', label: 'Select Music', run: go({ kind: 'music' }) }], [{ id: 'bar', label: system, to: running ? 'playing' : 'console' }]],
        draw: (focus, pick) => <GuideHome home={home} card={app.card} focus={focus} pick={pick} mail={mail} music={keys} track={(loaded && music.data?.title) || ''} playing={running && { name: gameName, game: ownGame }}/> };
    },
    // the game that runs: back to it, its windows with the game itself on top, and out of it
    playing: () => ({ title: gameName || 'Now Playing', empty: 'No game is running.', rows: running ? [
      { id: 'resume', label: 'Resume Game', icon: 'play', run: leave(() => showGame(running.appid)) },
      ...(windows.length > 1 ? windows.map((w): PanelRow => ({ id: `w${w.id}`, label: w.title, icon: 'display', value: w.front ? 'In Front' : 'Switch', run: leave(() => showGame(running.appid, w.id)) })) : []),
      ...(ownGame ? [{ id: 'details', label: 'Game Details', icon: 'games' as const, run: go({ kind: 'game', appid: running.appid }) }] : []),
      { id: 'exit', label: 'Exit Game', icon: 'power', to: 'confirm:exit' },
      { id: 'console', label: system, icon: 'console', to: 'console' },
    ] : [] }),
    console: () => ({ title: system, rows: [
      { id: 'dash', label: 'Dashboard', icon: 'themes', run: () => app.dashboard() }, ...playingRow,
      { id: 'recent', label: 'Recent Games', icon: 'controller', to: 'recent' },
      { id: 'library', label: 'Games Library', icon: 'joystick', run: go({ kind: 'library' }), value: String(home.library.games.length) },
      { id: 'achievements', label: 'Achievements', icon: 'trophy', run: go({ kind: 'achievements' }) },
      downloadsRow,
      { id: 'friends', label: 'Friends', icon: 'person', to: 'friends', value: friends.state === 'ready' ? `${online} online` : '' },
      { id: 'community', label: 'Community', icon: 'globe', run: leave(() => openWeb('https://steamcommunity.com/')) },
      { id: 'power', label: 'Power', icon: 'power', to: 'power' },
      { id: 'native', label: 'Steam Menu', icon: 'tools', run: leave(() => app.native('left')) },
    ] }),
    signout: () => ({ title: 'Sign Out', rows: [
      { id: 'steamhome', label: 'Show Steam Home', icon: 'display', run: leave(() => home.showSteamHome()) },
      ...(canChangeAccount() ? [{ id: 'account', label: 'Change Steam Account', icon: 'person' as const, to: 'confirm:account' }] : []),
      ...powerRows(),
    ] }),
    volume: () => ({ title: 'Volume', rows: [
      { id: 'music', label: 'Music', icon: 'music', bar: s.musicVolume / 100, value: `${s.musicVolume}%`, adjust: d => updateSettings({ musicVolume: Math.max(0, Math.min(100, s.musicVolume + d * 5)) }) },
      ...slider('volume', 'Volume', 'sound', volume), sounds,
    ] }),
    quick: () => ({ title: 'Quick Settings', rows: [
      ...playingRow,
      ...slider('brightness', 'Brightness', 'brightness', brightness),
      ...slider('volume', 'Volume', 'sound', volume),
      { id: 'sfx', label: 'Dashboard Sounds', icon: s.sounds ? 'sound' : 'mute', on: s.sounds, run: () => updateSettings({ sounds: !s.sounds }) },
      sounds,
      { id: 'music', label: 'Music', icon: music.data?.playing ? 'play' : 'pause', to: 'music', value: music.data?.title ?? '' },
      noticesRow, downloadsRow,
      { id: 'anim', label: 'Animations', icon: 'video', on: s.animations, run: () => updateSettings({ animations: !s.animations }) },
      { id: 'power', label: 'Power', icon: 'power', to: 'power' },
      { id: 'perf', label: 'Steam Quick Access', icon: 'tools', run: leave(() => app.native('right')) },
      { id: 'decky', label: 'Decky Plugins', icon: 'memory', run: leave(() => app.native('right', DECKY_TAB)) },
    ] }),
    friends: () => ({ title: 'Friends', empty: wait(friends, 'No friends to show.'), rows: friends.data.slice(0, 60).map(f => ({
      id: f.id, label: f.name, icon: 'person' as const, dim: !f.online, value: f.game ?? (f.online ? 'Online' : 'Offline'), run: chat })) }),
    all: list('Messages', '', 'No new messages.'), messages: list('Messages', 'messages', 'No new messages.'),
    requests: list('Friend Requests', 'requests', 'No friend requests.'), invites: list('Game Invites', 'invites', 'No game invites.'),
    recent: () => ({ title: 'Recent Games', empty: 'Nothing played yet.', rows: recent.map(g => ({ id: String(g.appid), label: g.name, thumb: thumb(g), run: leave(() => launch(app, g)) })) }),
    downloads: () => ({ title: 'Active Downloads', empty: wait(downloads, 'No active downloads.'), rows: downloads.data.map(d => ({
      id: String(d.appid), label: nameOf(app, d.appid), icon: d.paused ? 'pause' as const : 'download' as const, bar: Math.max(0, d.progress), value: downloadLine(d),
      run: () => { if (!d.completed) request('download', { appid: d.appid, action: d.paused ? 'resume' : 'pause' }).catch(() => app.play('error')); } })) }),
    music: () => ({ title: music.data?.title || 'Music', rows: [
      { id: 'toggle', label: music.data?.playing ? 'Pause' : 'Play', icon: music.data?.playing ? 'pause' : 'play', dim: !music.data?.albumId, run: audio('toggle') },
      { id: 'next', label: 'Next Track', icon: 'next', dim: !music.data?.albumId, run: audio('next') },
      { id: 'prev', label: 'Previous Track', icon: 'previous', dim: !music.data?.albumId, run: audio('prev') },
      { id: 'albums', label: 'Choose Music', icon: 'music', run: go({ kind: 'music' }) },
    ] }),
    power: () => ({ title: 'Power', rows: powerRows() }),
    options: () => {
      const g = optionsFor;
      if (!g) return { title: 'Options', rows: [] };
      const a = achievements(g.appid);
      return { title: g.name, rows: [
        { id: 'play', label: g.installed ? 'Play Game' : 'Install Game', icon: g.installed ? 'play' : 'download', run: leave(() => start(home, g)) },
        { id: 'details', label: 'Game Details', icon: 'games', run: go({ kind: 'game', appid: g.appid }) },
        ...(a ? [{ id: 'ach', label: 'Achievements', icon: 'trophy' as const, value: `${a.unlocked} of ${a.total}`, run: go({ kind: 'trophies' as const, appid: g.appid }) }] : []),
        { id: 'shots', label: 'Pictures', icon: 'picture', run: leave(() => home.openMedia(g.appid)) },
        ...(g.shortcut ? [] : [{ id: 'trailer', label: 'Watch Trailer', icon: 'video' as const, run: leave(() => home.playTrailer(g)) }]),
        { id: 'more', label: 'Steam Game Page', icon: 'tools', run: leave(() => app.steamPage(g.appid)) },
      ] };
    },
  };
  const source: PageSource = id => {
    if (id.startsWith('confirm:')) {
      if (id === 'confirm:exit') return running && sure('Exit Game?', 'Yes, exit the game', 'power', () => closeGame(running.gameid));
      if (id === 'confirm:account') return sure('Change Account?', 'Yes, restart Steam', 'person', changeAccount);
      const p = POWER.find(x => x[0] === id.slice(8));
      return p ? sure(`${p[1]}?`, `Yes, ${p[1].toLowerCase()}`, p[2], () => power(p[0])) : null;
    }
    return Object.hasOwn(pages, id) ? pages[id]() : null;
  };
  return {
    source,
    guideHeader: { clock, body: <GuideCard home={home} card={app.card}/> },
    quickHeader: { clock, body: <div className="b5-quick"><RingLight size={100} level={battery?.level ?? 1}/><div><b>{battery ? pct(battery.level) : 'Plugged in'}</b><span>{battery ? (battery.charging ? 'Battery, charging' : 'Battery') : ''}</span></div></div> },
  };
}
