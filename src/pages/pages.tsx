import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { updateSettings, type Game } from 'themehub/native';
import type { App, InputSlot, PageRef } from '../app';
import { launch } from '../app';
import type { Cue } from '../audio/engine';
import { Bar } from '../components/RecessedList';
import { GamePreview, InfoPreview } from '../components/Preview';
import { GamePage, Shots, Trophies } from './GamePage';
import { Small } from '../components/Art';
import { Ripples, TwoLine } from '../components/Emblem';
import { CUE_GROUPS, type CueGroup, type Prefs } from '../config/prefs';
import { LABEL_SETS } from '../config/theme';
import { achievements, lastPlayed, openChat, openWeb, toggleDownload, useDownloads, useRequest, type Download, type Remote } from '../data/steam';
import { asGame, priceOf, STORE_TABS, type StoreItem } from '../data/store';
import { NOTICE_ICON, byPresence, downloadLine, items, nameOf, thumb, type Friend, type Notice } from '../panels/guide';
import { ListPage } from './ListPage';
import type { Row } from '../components/RecessedList';

interface P { app: App; slot: InputSlot; back(): void }
const waiting = (r: Remote<unknown>, none: string) => (r.state === 'loading' ? 'Please wait...' : r.state === 'error' ? 'This is not available right now. Try again later.' : none);
const gameRow = (g: Game): Row => ({ id: String(g.appid), label: g.name, thumb: thumb(g), dim: !g.installed });

type Lib = App['home']['library'];
interface Shelf { name: string; games: Game[]; rows: Row[] }
const shelves = new WeakMap<Lib, Shelf[]>(), alphabet = new Intl.Collator();
/** The library sorted into its tabs. Kept with the library, so opening the page a second time costs nothing. */
export function shelvesOf(library: Lib): Shelf[] {
  let lists = shelves.get(library);
  if (!lists) {
    const byName = [...library.games].sort((a, b) => alphabet.compare(a.name, b.name));
    lists = [
      { name: 'All', games: byName }, { name: 'Installed', games: byName.filter(g => g.installed) },
      { name: 'Recent', games: byName.filter(g => g.lastPlayed).sort((a, b) => b.lastPlayed - a.lastPlayed) },
      ...library.collections.filter(c => c.games.length).slice(0, 12).map(c => ({ name: c.name, games: c.games })),
    ].map(({ name, games }) => { let rows: Row[] | undefined; return { name, games, get rows() { return (rows ??= games.map(gameRow)); } }; });
    shelves.set(library, lists);
  }
  return lists;
}
/** Played games, latest first. */
const played = (library: Lib) => shelvesOf(library)[2];

function Library({ app, ...p }: P) {
  const lists = shelvesOf(app.home.library), [tab, setTab] = useState(app.memory.get('library-tab') ?? 0);
  const index = Math.min(tab, lists.length - 1), { games, rows } = lists[index];
  return <ListPage {...p} app={app} id="library" title="Games Library" rows={rows} empty="No games in this list."
    tabs={{ names: lists.map(l => l.name), index, set: i => { app.memory.set('library-tab', i); setTab(i); } }}
    preview={i => games[i] && <GamePreview game={games[i]}/>} aLabel={i => (games[i]?.installed ? 'Play' : 'Install')} onA={i => launch(app, games[i])}
    onX={i => app.open({ kind: 'game', appid: games[i].appid })} onY={i => app.options(games[i])}/>;
}

function Played({ app, ...p }: P) {
  const { games, rows } = played(app.home.library);
  return <ListPage {...p} app={app} id="played" title="Played Games" rows={rows} empty="Nothing played yet."
    preview={i => games[i] && <GamePreview game={games[i]}/>} aLabel={i => (games[i]?.installed ? 'Play' : 'Install')} onA={i => launch(app, games[i])}
    onX={i => app.open({ kind: 'game', appid: games[i].appid })} onY={i => app.options(games[i])}/>;
}

function Achievements({ app, ...p }: P) {
  const list = useMemo(() => app.home.library.games.flatMap(g => { const a = achievements(g.appid); return a ? [{ g, a }] : []; })
    .sort((x, y) => y.a.unlocked / y.a.total - x.a.unlocked / x.a.total || x.g.name.localeCompare(y.g.name)), [app.home.library]);
  return <ListPage {...p} app={app} id="achievements" title="Achievements" empty="Steam has not loaded any achievement progress yet."
    rows={list.map(({ g, a }) => ({ id: String(g.appid), label: g.name, thumb: thumb(g), value: `${a.unlocked} / ${a.total}` }))}
    preview={i => list[i] && <GamePreview game={list[i].g}/>} onA={i => app.open({ kind: 'trophies', appid: list[i].g.appid })} onX={i => app.open({ kind: 'game', appid: list[i].g.appid })} onY={i => app.options(list[i].g)}/>;
}

function Friends({ app, ...p }: P) {
  const r = useRequest<Friend[]>(app.request, 'friends', {}, [], x => items(x).sort(byPresence), { every: 15000 });
  return <ListPage {...p} app={app} id="friends" title="Friends" empty={waiting(r, 'No friends to show.')}
    rows={r.data.map(f => ({ id: f.id, label: f.name, icon: 'person', dim: !f.online, value: f.game ? 'Playing' : f.online ? 'Online' : 'Offline' }))}
    preview={i => { const f = r.data[i], g = f?.appid ? app.home.library.byId.get(f.appid) : undefined;
      return f && <><InfoPreview title={f.name}>{f.game ? `Playing ${f.game}` : f.online ? 'Online now' : 'Offline'}{g ? '. You own this game too.' : ''}</InfoPreview></>; }}
    x={{ label: 'Messages', run: () => app.open({ kind: 'messages' }) }} aLabel="Chat" onA={() => app.play(openChat() ? 'select' : 'error')}/>;
}

function Messages({ app, ...p }: P) {
  const r = useRequest<Notice[]>(app.request, 'notifications', {}, [], items, { every: 15000 });
  return <ListPage {...p} app={app} id="messages" title="Messages" empty={waiting(r, 'You have no messages.')}
    rows={r.data.map(n => ({ id: n.id, label: n.title, icon: NOTICE_ICON[n.kind] ?? 'news', value: n.unread ? 'New' : '' }))}
    preview={i => r.data[i] && <InfoPreview title={r.data[i].title}>{r.data[i].body}</InfoPreview>}/>;
}

function Downloads({ app, ...p }: P) {
  const r = useDownloads(app.request, { every: 1500 });
  const toggle = (d: Download) => { app.play('toggle'); toggleDownload(app.request, d).catch(() => app.play('error')); };
  const left = (s: number) => (s > 3600 ? `${(s / 3600).toFixed(1)} hours left` : s > 60 ? `${Math.round(s / 60)} minutes left` : s > 0 ? 'Less than a minute left' : '');
  return <ListPage {...p} app={app} id="downloads" title="Active Downloads" empty={waiting(r, 'No active downloads.')}
    rows={r.data.map(d => ({ id: String(d.appid), label: nameOf(app, d.appid), icon: d.completed ? 'check' : d.paused ? 'pause' : 'download', bar: Math.max(0, d.progress), value: downloadLine(d) }))}
    preview={i => { const d = r.data[i], g = d && app.home.library.byId.get(d.appid); if (!d) return null;
      return <>{g ? <GamePreview game={g}/> : <InfoPreview title={nameOf(app, d.appid)}/>}
        <div className="b5-copy"><Bar wide value={Math.max(0, d.progress)}/>{[downloadLine(d), d.rate > 0 && !d.paused ? `${(d.rate / 1048576).toFixed(1)} MB/s` : '', d.paused ? '' : left(d.secondsLeft)].filter(Boolean).join(', ')}</div></>; }}
    aLabel="Pause / Resume" onA={i => { const d = r.data[i]; if (d.completed) app.play('error'); else toggle(d); }}/>;
}

const StoreThumb = ({ item }: { item: StoreItem }) => { const urls = [item.header, item.capsule].filter((u): u is string => !!u);
  return <Small id={item.id} urls={urls} className="b5-thumb" plain={urls[0] ? <img className="b5-thumb" src={urls[0]} alt="" decoding="async" draggable={false} style={{ objectFit: 'cover' }}/> : <span className="b5-thumb"/>}/>; };
function Store({ app, tab, title, ...p }: P & { tab: string; title: string }) {
  const [index, setIndex] = useState(() => app.memory.get('store-tab') ?? Math.max(0, STORE_TABS.findIndex(t => t[0] === tab)));
  const r = useRequest<StoreItem[]>(app.request, 'store', { tab: STORE_TABS[index][0] }, [], items), moving = app.animate && app.prefs.ambient, rings = <Ripples moving={moving} size={210} period={11} color="#d9d23a"/>;
  return <ListPage {...p} app={app} id="store" title={title} empty={waiting(r, 'Nothing here right now.')} tabs={{ names: STORE_TABS.map(t => t[1]), index, set: i => { app.memory.set('store-tab', i); setIndex(i); } }}
    hero={<>{rings}<span>{rings}</span><TwoLine words="Market Space" inside={app.blade.color.page[1]} width={158}/></>}
    rows={r.data.map(s => ({ id: String(s.id), label: s.name, sub: ['Game', priceOf(s)].filter(Boolean).join('  |  '), thumb: <StoreThumb item={s}/> }))}
    preview={i => r.data[i] && <StoreDetail app={app} item={r.data[i]}/>}
    y={{ label: `${app.blade.title} Home`, run: () => { app.play('back'); app.dashboard(); } }} x={{ label: app.xbox ? 'Add Microsoft Points' : 'Add Funds', run: () => { app.play('select'); openWeb('https://store.steampowered.com/steamaccount/addfunds'); } }}
    onA={i => app.open({ kind: 'game', appid: r.data[i].id, game: asGame(r.data[i]) })}/>;
}
function StoreDetail({ app, item }: { app: App; item: StoreItem }) {
  const { data: d } = useRequest<any>(app.request, 'storeDetails', { appid: item.id }, null, x => x), price = priceOf(item);
  return <div className="b5-detail"><header>{item.name}</header>
    <section>{d?.metacritic ? <p>Rating: {d.metacritic} of 100</p> : null}{price && <p>Price: {price}</p>}</section>
    <section>{[d?.publishers?.[0] ?? d?.developers?.[0], d?.genres?.slice(0, 3).join(', '), d?.release && `Released: ${d.release}`].filter(Boolean).map((t: string) => <p key={t}>{t}</p>)}{d?.short && <p className="b5-detail-text">{d.short}</p>}</section></div>;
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
    rows={r.data.map(a => ({ id: a.id, label: a.name, icon: 'album', value: `${a.tracks.length} tracks` }))}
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
  const pref = <K extends 'steamButton' | 'quickAccess' | 'gamePanels' | 'steamMenus' | 'steamPages' | 'launchScreen' | 'ambient'>(k: K, label: string, icon: Row['icon'], text: string) => flag(k, label, icon, prefs[k], text, v => app.setPrefs({ [k]: v } as Partial<Prefs>));
  const choice = <T extends string>(id: string, label: string, icon: Row['icon'], value: T, all: [T, string][], text: string, set: (v: T) => void): Setting => {
    const step = (d: number) => set(all[(all.findIndex(x => x[0] === value) + d + all.length) % all.length][0]);
    return { row: { id, label, icon, value: all.find(x => x[0] === value)?.[1] }, text, a: () => { step(1); app.play('toggle'); }, adjust: step };
  };
  const page = (id: string, label: string, icon: Row['icon'], text: string): Setting => ({ row: { id, label, icon }, text, a: () => app.open({ kind: 'settings', section: id }) });
  const volume = (d: number) => updateSettings({ sfxVolume: Math.max(0, Math.min(100, s.sfxVolume + d * 5)) });
  const sections: Record<string, { title: string; list: Setting[] }> = {
    root: { title: 'Dashboard Settings', list: [
      page('sounds', 'Sounds', 'sound', 'Volume, mute and a switch for every kind of dashboard sound.'),
      page('buttons', 'Steam and ... Buttons', 'controller', 'Choose what the Steam button and the ... button open while the dashboard is on screen.'),
      page('display', 'Display', 'display', 'Animations, the moving background and the clock.'),
      page('look', 'Blades', 'themes', 'Blade order and names.'),
    ] },
    sounds: { title: 'Sounds', list: [
      flag('all', 'Dashboard Sounds', s.sounds ? 'sound' : 'mute', s.sounds, 'Turns every dashboard sound on or off.', v => updateSettings({ sounds: v })),
      { row: { id: 'vol', label: 'Volume', icon: 'sound', bar: s.sfxVolume / 100, value: `${s.sfxVolume}%`, dim: !s.sounds }, text: 'Left and right change the volume.', a: () => app.play('select'), adjust: volume },
      ...CUE_GROUPS.map((g): Setting => { const [label, cue, text] = GROUPS[g], src = app.cueSource(cue);
        return { ...flag(g, label, 'music', prefs.cues[g], '', () => {}), text: <><p>{text}</p><p>{src === 'file' ? 'Playing from the theme\'s sound file.' : src === 'synth' ? 'No sound file for this one: using the built-in stand-in.' : src === 'silent' ? 'No sound file: silent.' : 'Loading...'}</p></>,
          a: () => { const on = !prefs.cues[g]; app.setPrefs({ cues: { ...prefs.cues, [g]: on } }); if (!on) app.play('toggle'); else setTimeout(() => app.play(cue, 1), 60); } }; }),
      choice('fallback', 'Missing Sound Files', 'album', prefs.fallback, [['synth', 'Stand-in'], ['silent', 'Silent']], 'What to do when a sound file is missing or cannot be read.', v => app.setPrefs({ fallback: v })),
    ] },
    buttons: { title: 'Steam and ... Buttons', list: [
      pref('steamButton', 'Steam Button Opens Guide', 'setup', 'Off: the Steam button opens the normal Steam menu. You can always reach the Steam menu from the bottom of the Guide.'),
      pref('quickAccess', '... Button Opens Quick Settings', 'tools', 'Off: the ... button opens Steam\'s Quick Access. You can always reach Quick Access and Decky from the bottom of Quick Settings.'),
      pref('gamePanels', 'Guide and Quick Settings in Games', 'controller', 'Both buttons open these same panels while a game is running and on Steam\'s own pages. Off: Steam\'s menus open there.'),
      pref('steamMenus', 'Themed Steam Menus', 'console', 'Steam\'s own menus get this look too, for when you open them: the Steam menu and Quick Access.'),
      pref('steamPages', 'Themed Steam Settings', 'setup', 'All of Steam\'s settings look like a page of the System blade. Off: they look the way Steam draws them.'),
      pref('launchScreen', 'Themed Launch Screen', 'play', 'Shown while a game starts, instead of Steam\'s page for that game. Press B to leave it.'),
    ] },
    display: { title: 'Display', list: [
      flag('anim', 'Animations', 'display', s.animations, 'Blade slides, panels and list movement.', v => updateSettings({ animations: v })),
      pref('ambient', 'Moving Background', 'brightness', 'Waves, beams of light and ripples behind each blade. Turn it off to save a little battery.'),
      flag('clock', '24-Hour Clock', 'clock', s.clock24, 'Used in the Guide and Quick Settings.', v => updateSettings({ clock24: v })),
    ] },
    look: { title: 'Blades', list: [
      choice('order', 'Blade Order', 'themes', prefs.order, [['original', 'Original'], ['brief', 'Live First']], 'Original keeps the console\'s order, with the store on the far left. Live First puts the store on the far right.', v => app.setPrefs({ order: v })),
      choice('labels', 'Blade Names', 'news', prefs.labels, Object.entries(LABEL_SETS).map(([k, v]) => [k, v.name]), 'Xbox: the console\'s own names and logos. Neutral: made-up names and a plain orb.', v => app.setPrefs({ labels: v })),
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
    case 'played': return <Played {...p}/>;
    case 'game': return <GamePage {...p} appid={page.appid} game={page.game}/>;
    case 'trophies': return <Trophies {...p} appid={page.appid} game={page.game}/>;
    case 'shots': return <Shots {...p} title={page.title} urls={page.urls}/>;
    case 'achievements': return <Achievements {...p}/>;
    case 'friends': return <Friends {...p}/>;
    case 'messages': return <Messages {...p}/>;
    case 'downloads': return <Downloads {...p}/>;
    case 'steam': return <></>;
    case 'store': return <Store {...p} tab={page.tab} title={page.title}/>;
    case 'pictures': case 'videos': return <Media {...p} kind={page.kind}/>;
    case 'music': return <Music {...p} album={page.album}/>;
    case 'settings': return <Settings {...p} section={page.section}/>;
  }
}
