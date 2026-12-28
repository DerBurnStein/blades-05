import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { updateSettings, type Game } from 'themehub/native';
import type { App, InputSlot, PageRef } from '../app';
import { launch } from '../app';
import type { Cue } from '../audio/engine';
import { Bar } from '../components/RecessedList';
import { GamePreview, InfoPreview } from '../components/Preview';
import { CUE_GROUPS, type CueGroup, type Prefs } from '../config/prefs';
import { LABEL_SETS } from '../config/theme';
import { achievements, lastPlayed, useRequest, type Remote } from '../data/steam';
import { NOTICE_ICON, byPresence, downloadLine, items, nameOf, thumb, type Download, type Friend, type Notice } from '../panels/guide';
import { ListPage } from './ListPage';
import type { Row } from '../components/RecessedList';

interface P { app: App; slot: InputSlot; back(): void }
const waiting = (r: Remote<unknown>, none: string) => (r.state === 'loading' ? 'Please wait...' : r.state === 'error' ? 'This is not available right now. Try again later.' : none);
const gameRow = (g: Game): Row => ({ id: String(g.appid), label: g.name, thumb: thumb(g), dim: !g.installed });

function Library({ app, ...p }: P) {
  const { library } = app.home, [tab, setTab] = useState(app.memory.get('library-tab') ?? 0);
  const lists = useMemo(() => {
    const byName = [...library.games].sort((a, b) => a.name.localeCompare(b.name));
    return [
      { name: 'All', games: byName }, { name: 'Installed', games: byName.filter(g => g.installed) },
      { name: 'Recent', games: byName.filter(g => g.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed) },
      ...library.collections.filter(c => c.games.length).slice(0, 12).map(c => ({ name: c.name, games: c.games })),
    ];
  }, [library]);
  const index = Math.min(tab, lists.length - 1), games = lists[index].games, rows = useMemo(() => games.map(gameRow), [games]);
  return <ListPage {...p} app={app} id="library" title="Games Library" rows={rows} empty="No games in this list."
    tabs={{ names: lists.map(l => l.name), index, set: i => { app.memory.set('library-tab', i); setTab(i); } }}
    preview={i => games[i] && <GamePreview game={games[i]}/>} aLabel={i => (games[i]?.installed ? 'Play' : 'Install')} onA={i => launch(app, games[i])}
    onX={i => app.open({ kind: 'game', appid: games[i].appid })} onY={i => app.options(games[i])}/>;
}

function GamePage({ app, appid, ...p }: P & { appid: number }) {
  const g = app.home.library.byId.get(appid), home = app.home;
  if (!g) return <ListPage {...p} app={app} id="game" title="Game" rows={[]} empty="This game is no longer in your library."/>;
  const acts: [Row, () => void][] = [
    [{ id: 'play', label: g.installed ? 'Play Game' : 'Install Game', icon: g.installed ? 'play' : 'download' }, () => { app.play('select'); home.launch(g); }],
    [{ id: 'steam', label: 'Steam Game Page', icon: 'info' }, () => { app.play('select'); home.details(g); }],
    [{ id: 'shots', label: 'Pictures', icon: 'picture' }, () => { app.play('select'); home.openMedia(g.appid); }],
    ...(g.shortcut ? [] : [[{ id: 'trailer', label: 'Watch Trailer', icon: 'video' }, () => { app.play('select'); home.playTrailer(g); }] as [Row, () => void]]),
    [{ id: 'more', label: 'More Options', icon: 'steam-menu' }, () => { app.play('select'); home.nativeMenu(g); }],
  ];
  return <ListPage {...p} app={app} id={`game-${appid}`} title={g.name} rows={acts.map(a => a[0])} onA={i => acts[i][1]()} preview={() => <GamePreview game={g}/>}/>;
}

function Achievements({ app, ...p }: P) {
  const list = useMemo(() => app.home.library.games.flatMap(g => { const a = achievements(g.appid); return a ? [{ g, a }] : []; })
    .sort((x, y) => y.a.unlocked / y.a.total - x.a.unlocked / x.a.total || x.g.name.localeCompare(y.g.name)), [app.home.library]);
  return <ListPage {...p} app={app} id="achievements" title="Achievements" empty="Steam has not loaded any achievement progress yet."
    rows={list.map(({ g, a }) => ({ id: String(g.appid), label: g.name, thumb: thumb(g), value: `${a.unlocked} / ${a.total}` }))}
    preview={i => list[i] && <GamePreview game={list[i].g}/>} aLabel="Details" onA={i => app.open({ kind: 'game', appid: list[i].g.appid })} onY={i => app.options(list[i].g)}/>;
}

function Friends({ app, ...p }: P) {
  const r = useRequest<Friend[]>(app.request, 'friends', {}, [], x => items(x).sort(byPresence), { every: 15000 });
  return <ListPage {...p} app={app} id="friends" title="Friends" empty={waiting(r, 'No friends to show.')}
    rows={r.data.map(f => ({ id: f.id, label: f.name, icon: 'profile', dim: !f.online, value: f.game ? 'Playing' : f.online ? 'Online' : 'Offline' }))}
    preview={i => { const f = r.data[i], g = f?.appid ? app.home.library.byId.get(f.appid) : undefined;
      return f && <><InfoPreview title={f.name}>{f.game ? `Playing ${f.game}` : f.online ? 'Online now' : 'Offline'}{g ? '. You own this game too.' : ''}</InfoPreview></>; }}
    aLabel="Chat" onA={() => { app.play('select'); try { (globalThis as any).DFL?.Navigation?.NavigateToChat?.(); } catch { app.play('error'); } }}/>;
}

function Messages({ app, ...p }: P) {
  const r = useRequest<Notice[]>(app.request, 'notifications', {}, [], items, { every: 15000 });
  return <ListPage {...p} app={app} id="messages" title="Messages" empty={waiting(r, 'You have no messages.')}
    rows={r.data.map(n => ({ id: n.id, label: n.title, icon: NOTICE_ICON[n.kind] ?? 'bell', value: n.unread ? 'New' : '' }))}
    preview={i => r.data[i] && <InfoPreview title={r.data[i].title}>{r.data[i].body}</InfoPreview>}/>;
}

function Downloads({ app, ...p }: P) {
  const r = useRequest<Download[]>(app.request, 'downloads', {}, [], items, { every: 1500 });
  const toggle = (d: Download) => { app.play('toggle'); app.request('download', { appid: d.appid, action: d.paused ? 'resume' : 'pause' }).catch(() => app.play('error')); };
  const left = (s: number) => (s > 3600 ? `${(s / 3600).toFixed(1)} hours left` : s > 60 ? `${Math.round(s / 60)} minutes left` : s > 0 ? 'Less than a minute left' : '');
  return <ListPage {...p} app={app} id="downloads" title="Active Downloads" empty={waiting(r, 'No active downloads.')}
    rows={r.data.map(d => ({ id: String(d.appid), label: nameOf(app, d.appid), icon: d.completed ? 'check' : d.paused ? 'pause' : 'download', bar: Math.max(0, d.progress), value: downloadLine(d) }))}
    preview={i => { const d = r.data[i], g = d && app.home.library.byId.get(d.appid); if (!d) return null;
      return <>{g ? <GamePreview game={g}/> : <InfoPreview title={nameOf(app, d.appid)}/>}
        <div className="b5-copy"><Bar wide value={Math.max(0, d.progress)}/>{[downloadLine(d), d.rate > 0 && !d.paused ? `${(d.rate / 1048576).toFixed(1)} MB/s` : '', d.paused ? '' : left(d.secondsLeft)].filter(Boolean).join(', ')}</div></>; }}
    aLabel="Pause / Resume" onA={i => { const d = r.data[i]; if (d.completed) app.play('error'); else toggle(d); }}/>;
}

export const STORE_TABS: [string, string][] = [['featured', 'Featured'], ['specials', 'Specials'], ['top', 'Top Sellers'], ['new', 'New Releases'], ['soon', 'Coming Soon']];
export interface StoreItem { id: number; name: string; header: string; capsule?: string; priceText?: string; discount?: number; soon?: boolean }
function Store({ app, tab, ...p }: P & { tab: string }) {
  const [index, setIndex] = useState(() => app.memory.get('store-tab') ?? Math.max(0, STORE_TABS.findIndex(t => t[0] === tab)));
  const r = useRequest<StoreItem[]>(app.request, 'store', { tab: STORE_TABS[index][0] }, [], items);
  const price = (s: StoreItem) => (s.soon ? 'Soon' : [s.discount ? `-${s.discount}%` : '', s.priceText ?? ''].filter(Boolean).join('  '));
  return <ListPage {...p} app={app} id="store" title={app.blade.title} empty={waiting(r, 'Nothing here right now.')} tabs={{ names: STORE_TABS.map(t => t[1]), index, set: i => { app.memory.set('store-tab', i); setIndex(i); } }}
    rows={r.data.map(s => ({ id: String(s.id), label: s.name, icon: s.discount ? 'tag' : 'store', value: price(s) }))}
    preview={i => r.data[i] && <StorePreview app={app} item={r.data[i]} price={price(r.data[i])}/>}
    aLabel="View in Store" onA={i => { app.play('select'); app.request('checkout', { appid: r.data[i].id }).catch(() => app.play('error')); }}/>;
}
function StorePreview({ app, item, price }: { app: App; item: StoreItem; price: string }) {
  const d = useRequest<any>(app.request, 'storeDetails', { appid: item.id }, null, x => x);
  const facts = [d.data?.genres?.slice(0, 3).join(', '), d.data?.release, d.data?.developers?.[0]].filter(Boolean).join('  |  ');
  return <InfoPreview title={item.name} image={item.header || item.capsule}>{price && <p>{price}</p>}{facts && <p>{facts}</p>}<p>{d.data?.short ?? ''}</p></InfoPreview>;
}

interface Shot { appid: number; url: string; created: number; caption: string }
interface Clip { id: string; name: string; appid: number; duration: number; thumb: string }
function Media({ app, kind, ...p }: P & { kind: 'pictures' | 'videos' }) {
  const [list, setList] = useState<(Shot | Clip)[]>([]), [state, setState] = useState<Remote<null>['state']>('loading'), [total, setTotal] = useState(0), [asked, ask] = useState(0);
  useEffect(() => { let alive = true;
    app.request('media', { offset: asked }).then(r => { if (!alive) return; setTotal(kind === 'pictures' ? r.totalShots : r.totalVideos); setList(l => [...l.slice(0, asked), ...(kind === 'pictures' ? r.shots : r.videos)]); setState('ready'); },
      () => { if (alive) setState(s => (s === 'ready' ? s : 'error')); });
    return () => { alive = false; }; }, [asked]);
  const more = () => { if (list.length < total && list.length === asked + 12) ask(list.length); };
  const at = (x: Shot | Clip) => ('url' in x ? { title: x.caption || nameOf(app, x.appid), image: x.url, note: x.created ? lastPlayed(x.created) : '' } : { title: x.name, image: x.thumb, note: x.duration ? `${Math.floor(x.duration / 60)}:${String(Math.floor(x.duration % 60)).padStart(2, '0')}` : '' });
  const pics = kind === 'pictures';
  return <ListPage {...p} app={app} id={kind} title={pics ? 'Pictures' : 'Videos'} onEnd={more}
    empty={waiting({ state, data: null }, pics ? 'No screenshots yet. Press Steam + R1 in a game to take one.' : 'No videos yet.')}
    rows={list.map((x, i) => ({ id: String(i), label: at(x).title, icon: pics ? 'picture' : 'video', value: at(x).note }))}
    preview={i => { const x = list[i]; if (!x) return null; const v = at(x); return <InfoPreview title={v.title} image={v.image || null}>{nameOf(app, x.appid)}</InfoPreview>; }}
    aLabel={pics ? 'View' : 'Play'} onA={i => { const x = list[i]; app.play('select'); if ('url' in x) app.home.openMedia(x.appid); else app.request('video', { id: x.id }).catch(() => app.play('error')); }}/>;
}

interface Album { id: string; name: string; artist?: string; tracks: { id: string; title: string }[] }
function Music({ app, album, ...p }: P & { album?: string }) {
  const r = useRequest<Album[]>(app.request, 'audioLibrary', {}, [], x => x?.albums ?? []), open = r.data.find(a => a.id === album);
  const [now, setNow] = useState<any>(null);
  const audio = (args: object) => app.request('audio', args).then(setNow, () => app.play('error'));
  if (album) return <ListPage {...p} app={app} id={`music-${album}`} title={open?.name ?? 'Music'} empty={waiting(r, 'This album is empty.')}
    rows={(open?.tracks ?? []).map((t, i) => ({ id: t.id, label: t.title, icon: now?.playing && now.index === i && now.albumId === album ? 'play' : 'music' }))}
    preview={i => open?.tracks[i] && <InfoPreview title={open.tracks[i].title}>{[open.artist, open.name].filter(Boolean).join(', ')}</InfoPreview>}
    aLabel="Play" onA={i => { app.play('select'); void audio({ action: 'play', albumId: album, index: i }); }} xLabel="Pause / Resume" onX={() => { app.play('toggle'); void audio({ action: 'toggle' }); }}/>;
  return <ListPage {...p} app={app} id="music" title="Music" empty={waiting(r, 'No music found on this device.')}
    rows={r.data.map(a => ({ id: a.id, label: a.name, icon: 'disc', value: `${a.tracks.length} tracks` }))}
    preview={i => r.data[i] && <InfoPreview title={r.data[i].name}>{r.data[i].artist ?? ''}</InfoPreview>} onA={i => app.open({ kind: 'music', album: r.data[i].id })}/>;
}

const GROUPS: Record<CueGroup, [string, Cue, string]> = {
  blade: ['Blade Slide', 'blade', 'The whoosh and latch when you change blades.'],
  move: ['Move', 'move', 'The tick when the highlight moves.'],
  select: ['Select', 'select', 'Confirming with A and opening a page.'],
  back: ['Back', 'back', 'Going back with B.'],
  guide: ['Guide Panels', 'guideOpen', 'The side panels opening and closing.'],
  error: ['End of List', 'error', 'The soft bump when there is nothing further.'],
};
interface Setting { row: Row; text: React.ReactNode; a(): void; adjust?(d: -1 | 1): void }
function Settings({ app, section, ...p }: P & { section?: string }) {
  const s = app.home.settings, { prefs } = app;
  const flag = (id: string, label: string, icon: Row['icon'], on: boolean, text: string, set: (v: boolean) => void): Setting => ({ row: { id, label, icon, on }, text, a: () => { set(!on); app.play('toggle'); } });
  const pref = <K extends 'steamButton' | 'quickAccess' | 'ambient'>(k: K, label: string, icon: Row['icon'], text: string) => flag(k, label, icon, prefs[k], text, v => app.setPrefs({ [k]: v } as Partial<Prefs>));
  const choice = <T extends string>(id: string, label: string, icon: Row['icon'], value: T, all: [T, string][], text: string, set: (v: T) => void): Setting => {
    const step = (d: number) => set(all[(all.findIndex(x => x[0] === value) + d + all.length) % all.length][0]);
    return { row: { id, label, icon, value: all.find(x => x[0] === value)?.[1] }, text, a: () => { step(1); app.play('toggle'); }, adjust: step };
  };
  const page = (id: string, label: string, icon: Row['icon'], text: string): Setting => ({ row: { id, label, icon }, text, a: () => app.open({ kind: 'settings', section: id }) });
  const volume = (d: number) => updateSettings({ sfxVolume: Math.max(0, Math.min(100, s.sfxVolume + d * 5)) });
  const sections: Record<string, { title: string; list: Setting[] }> = {
    root: { title: 'Dashboard Settings', list: [
      page('sounds', 'Sounds', 'sound', 'Volume, mute and a switch for every kind of dashboard sound.'),
      page('buttons', 'Steam and ... Buttons', 'buttons', 'Choose what the Steam button and the ... button open while the dashboard is on screen.'),
      page('display', 'Display', 'display', 'Animations, the moving background and the clock.'),
      page('look', 'Blades', 'palette', 'Blade order and names.'),
    ] },
    sounds: { title: 'Sounds', list: [
      flag('all', 'Dashboard Sounds', s.sounds ? 'sound' : 'mute', s.sounds, 'Turns every dashboard sound on or off.', v => updateSettings({ sounds: v })),
      { row: { id: 'vol', label: 'Volume', icon: 'sound', bar: s.sfxVolume / 100, value: `${s.sfxVolume}%`, dim: !s.sounds }, text: 'Left and right change the volume.', a: () => app.play('select'), adjust: volume },
      ...CUE_GROUPS.map((g): Setting => { const [label, cue, text] = GROUPS[g], src = app.cueSource(cue);
        return { ...flag(g, label, 'music', prefs.cues[g], '', () => {}), text: <><p>{text}</p><p>{src === 'file' ? 'Playing from the theme\'s sound file.' : src === 'synth' ? 'No sound file for this one: using the built-in stand-in.' : src === 'silent' ? 'No sound file: silent.' : 'Loading...'}</p></>,
          a: () => { const on = !prefs.cues[g]; app.setPrefs({ cues: { ...prefs.cues, [g]: on } }); if (!on) app.play('toggle'); else setTimeout(() => app.play(cue, 1), 60); } }; }),
      choice('fallback', 'Missing Sound Files', 'info', prefs.fallback, [['synth', 'Stand-in'], ['silent', 'Silent']], 'What to do when a sound file is missing or cannot be read.', v => app.setPrefs({ fallback: v })),
    ] },
    buttons: { title: 'Steam and ... Buttons', list: [
      pref('steamButton', 'Steam Button Opens Guide', 'steam-menu', 'Off: the Steam button opens the normal Steam menu. You can always reach the Steam menu from the bottom of the Guide.'),
      pref('quickAccess', '... Button Opens Quick Settings', 'quick-menu', 'Off: the ... button opens Steam\'s Quick Access. You can always reach Quick Access and Decky from the bottom of Quick Settings.'),
    ] },
    display: { title: 'Display', list: [
      flag('anim', 'Animations', 'display', s.animations, 'Blade slides, panels and list movement.', v => updateSettings({ animations: v })),
      pref('ambient', 'Moving Background', 'brightness', 'Waves, beams of light and ripples behind each blade. Turn it off to save a little battery.'),
      flag('clock', '24-Hour Clock', 'recent', s.clock24, 'Used in the Guide and Quick Settings.', v => updateSettings({ clock24: v })),
    ] },
    look: { title: 'Blades', list: [
      choice('order', 'Blade Order', 'console', prefs.order, [['original', 'Original'], ['brief', 'Live First']], 'Original keeps the console\'s order, with the store on the far left. Live First puts the store on the far right.', v => app.setPrefs({ order: v })),
      choice('labels', 'Blade Names', 'palette', prefs.labels, Object.entries(LABEL_SETS).map(([k, v]) => [k, v.name]), 'Xbox: the console\'s own names and logos. Neutral: made-up names and a plain orb.', v => app.setPrefs({ labels: v })),
    ] },
  };
  const at = sections[section && Object.hasOwn(sections, section) ? section : 'root'];
  return <ListPage {...p} app={app} id={`settings-${section ?? 'root'}`} title={at.title} rows={at.list.map(x => x.row)}
    preview={i => at.list[i] && <InfoPreview title={at.list[i].row.label}>{at.list[i].text}</InfoPreview>}
    aLabel={section ? 'Change' : 'Select'} onA={i => at.list[i].a()} onAdjust={(i, d) => { const f = at.list[i].adjust; f?.(d); return !!f; }}/>;
}

export function PageView({ page, ...p }: P & { page: PageRef }) {
  switch (page.kind) {
    case 'library': return <Library {...p}/>;
    case 'game': return <GamePage {...p} appid={page.appid}/>;
    case 'achievements': return <Achievements {...p}/>;
    case 'friends': return <Friends {...p}/>;
    case 'messages': return <Messages {...p}/>;
    case 'downloads': return <Downloads {...p}/>;
    case 'store': return <Store {...p} tab={page.tab}/>;
    case 'pictures': case 'videos': return <Media {...p} kind={page.kind}/>;
    case 'music': return <Music {...p} album={page.album}/>;
    case 'settings': return <Settings {...p} section={page.section}/>;
  }
}
