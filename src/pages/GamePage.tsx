// A game's own page, for games you own and for games in the store: its picture across the top, what you can do
// with it on the left, what is known about it on the right. Also its achievements and the store's pictures.
import * as React from 'react';
import { useEffect, useState } from 'react';
import type { Game } from 'themehub/native';
import { start, type App, type InputSlot } from '../app';
import { Art } from '../components/Art';
import { Legend } from '../components/Chrome';
import { InfoPreview } from '../components/Preview';
import { Bar, type Row } from '../components/RecessedList';
import { GEOMETRY } from '../config/theme';
import { achievements, canHide, hide, lastPlayed, openWeb, playtime, trophiesOf, useRequest, type Trophy } from '../data/steam';
import { showGame } from '../native/windows';
import { ListPage } from './ListPage';

interface P { app: App; slot: InputSlot; back(): void }
/** What the store says about a game (ThemeHub's `storeDetails`). */
interface Details { short?: string; genres?: string[]; release?: string; developers?: string[]; publishers?: string[]; priceText?: string; originalText?: string; discount?: number; free?: boolean; metacritic?: number; hasTrailer?: boolean; screenshots?: string[]; background?: string }

/** The game's wide picture with its logo, or its name where there is none. */
function Banner({ game }: { game: Game }) {
  const name = <b>{game.name}</b>;
  return <><Art game={game} kinds={['hero', 'landscape']} className="b5-band-art" fallback={<i className="b5-band-art"/>}/><i className="b5-band-shade"/>
    {game.art?.logo?.length ? <Art game={game} kinds={['logo']} className="b5-band-logo" contain fallback={name}/> : name}<i className="b5-gloss"/></>;
}

function Facts({ game, own, d }: { game: Game; own: boolean; d: Details | null }) {
  const a = own ? achievements(game.appid) : null, maker = d?.developers?.[0] ?? d?.publishers?.[0];
  const list: [string, React.ReactNode][] = own
    ? [['Last Played', lastPlayed(game.lastPlayed)], ['Time Played', playtime(game.playtime)]]
    : [...(d?.priceText ? [['Price', <>{d.originalText && <s>{d.originalText}</s>}{d.priceText}</>] as [string, React.ReactNode]] : []), ...(d?.metacritic ? [['Rating', `${d.metacritic} of 100`] as [string, string]] : [])];
  if (d?.release) list.push(['Released', d.release]);
  if (maker) list.push(['Developer', maker]);
  if (!own && d?.genres?.length) list.push(['Genre', d.genres.slice(0, 2).join(', ')]);
  return <div className="b5-detail b5-facts" data-own={own}>
    <header>{own ? (game.shortcut || game.installed ? 'Ready to Play' : 'Not Installed') : 'Game Store'}{!own && d?.discount ? <em>Save {d.discount}%</em> : null}</header>
    <div>{own && <span><Art game={game} kinds={['portrait', 'landscape']}/></span>}<dl>{list.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl></div>
    {a && <><p><span>Achievements</span>{a.unlocked} of {a.total}</p><Bar value={a.unlocked / a.total} wide/></>}
    {d?.short && <p className="b5-detail-text">{d.short}</p>}
  </div>;
}

export function GamePage({ app, appid, game, ...p }: P & { appid: number; game?: Game }) {
  const { home } = app, mine = home.library.byId.get(appid), g = mine ?? game, own = !!mine, [hidden, setHidden] = useState(!!g?.hidden);
  const { data: d } = useRequest<Details | null>(app.request, 'storeDetails', { appid }, null, x => x, { on: !!g && !g.shortcut });
  if (!g) return <ListPage {...p} app={app} id="game" title="Game" rows={[]} empty="This game is no longer in your library."/>;
  const does = (f: () => void) => () => { app.play('select'); f(); }, store = does(() => { app.request('checkout', { appid }).catch(() => app.play('error')); });
  const a = achievements(appid), playing = app.running?.appid === appid;
  const acts: ([Row, () => void] | false)[] = own ? [
    playing ? [{ id: 'play', label: 'Resume Game', icon: 'play' }, does(() => showGame(appid))]
      : [{ id: 'play', label: g.installed || g.shortcut ? 'Play Game' : 'Install Game', icon: g.installed || g.shortcut ? 'play' : 'download' }, does(() => start(home, g))],
    !g.shortcut && [{ id: 'trophies', label: 'Achievements', icon: 'trophy', value: a ? `${a.unlocked} / ${a.total}` : '' }, () => app.open({ kind: 'trophies', appid, game: g })],
    [{ id: 'shots', label: 'Pictures', icon: 'picture' }, does(() => home.openMedia(appid))],
    !g.shortcut && [{ id: 'trailer', label: 'Watch Trailer', icon: 'video' }, does(() => home.playTrailer(g))],
    !g.shortcut && [{ id: 'store', label: 'View in Store', icon: 'coin' }, store],
    canHide() && [{ id: 'hide', label: hidden ? 'Show in Library' : 'Hide Game', icon: 'games' }, () => { app.play('toggle'); setHidden(!hidden); hide(appid, !hidden); }],
    [{ id: 'steam', label: 'Steam Game Page', icon: 'tools' }, does(() => app.steamPage(appid))],
  ] : [
    [{ id: 'buy', label: d?.free ? 'Get Free Game' : 'Buy Game', icon: 'coin', value: d?.priceText ?? '' }, store],
    d?.hasTrailer !== false && [{ id: 'trailer', label: 'Watch Trailer', icon: 'video' }, does(() => home.playTrailer(g))],
    !!d?.screenshots?.length && [{ id: 'shots', label: 'Pictures', icon: 'picture', value: String(d.screenshots.length) }, () => app.open({ kind: 'shots', title: g.name, urls: d.screenshots! })],
    [{ id: 'community', label: 'Community', icon: 'globe' }, does(() => openWeb(`https://steamcommunity.com/app/${appid}`))],
  ];
  const list = acts.filter((x): x is [Row, () => void] => !!x), wide = !own && d?.background && !g.art.hero.includes(d.background) ? { ...g, art: { ...g.art, hero: [d.background, ...g.art.hero] } } : g;
  return <ListPage {...p} app={app} id={`game-${appid}`} title={g.name} rows={list.map(x => x[0])} onA={i => list[i][1]()} band={<Banner game={wide}/>} preview={() => <Facts game={g} own={own} d={d}/>}/>;
}

/** One game's achievements: earned first, newest on top. */
export function Trophies({ app, appid, game, ...p }: P & { appid: number; game?: Game }) {
  const g = app.home.library.byId.get(appid) ?? game, [list, setList] = useState<Trophy[] | null | undefined>();
  useEffect(() => { let alive = true; trophiesOf(appid, g?.gameid ?? String(appid)).then(l => { if (alive) setList(l); }, () => { if (alive) setList(null); }); return () => { alive = false; }; }, [appid]);
  const rows = list ?? [], date = (n: number) => new Date(n * 1000).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  const Picture = ({ t, size }: { t: Trophy; size: number }) => t.icon ? <img className="b5-trophy" src={t.icon} width={size} height={size} alt="" decoding="async"/> : <i className="b5-trophy" style={{ width: size, height: size }}/>;
  return <ListPage {...p} app={app} id={`trophies-${appid}`} title={g?.name ?? 'Achievements'} empty={list === undefined ? 'Please wait...' : list ? 'This game has no achievements.' : 'This is not available right now. Try again later.'}
    rows={rows.map(t => ({ id: t.id, label: t.name, dim: !t.done, thumb: <Picture t={t} size={36}/>, value: t.done ? (t.when ? date(t.when) : 'Unlocked') : '' }))}
    preview={i => { const t = rows[i]; return t && <InfoPreview title={t.name} head={<Picture t={t} size={128}/>}><p>{t.text}</p><p>{t.done ? (t.when ? `Unlocked ${date(t.when)}` : 'Unlocked') : 'Locked'}{t.share > 0 ? `. ${t.share.toFixed(1)}% of players have it.` : ''}</p></InfoPreview>; }}/>;
}

/** The store's pictures of a game, one at a time. */
export function Shots({ app, slot, back, title, urls }: P & { title: string; urls: string[] }) {
  const [at, setAt] = useState(0), HEAD = Math.round(app.H * GEOMETRY.head), turn = (d: number) => { if (urls[at + d]) { setAt(at + d); app.play('move'); } else app.play('error'); };
  slot.current = ({ btn, repeat }) => {
    if (btn === 'left' || btn === 'l1' || btn === 'up') turn(-1); else if (btn === 'right' || btn === 'r1' || btn === 'down' || btn === 'a') turn(1); else if (btn === 'b') { if (!repeat) back(); } else return btn === 'x' || btn === 'y';
    return true;
  };
  return <div className="b5-page" role="region" aria-label={title}><h1 className="b5-title">{title}</h1><span className="b5-head-info">{at + 1} of {urls.length}</span>
    <div className="b5-shots" style={{ top: HEAD + (app.H < 760 ? 18 : 34) }}>{urls.slice(0, at + 2).map((u, i) => i >= at - 1 && <img key={u} src={u} alt="" decoding="async" data-on={i === at}/>)}<i className="b5-gloss"/></div>
    {[-1, 1].map(d => <svg key={d} className="b5-turn" data-off={!urls[at + d]} role="button" aria-label={d < 0 ? 'Previous picture' : 'Next picture'} onClick={() => turn(d)} style={{ left: d < 0 ? 172 : 1080, top: HEAD + 236 }} width="28" height="44" viewBox="0 0 28 44"><path d={d < 0 ? 'M24 4L5 22L24 40Z' : 'M4 4L23 22L4 40Z'}/></svg>)}
    <Legend items={[{ btn: 'b', label: 'Back' }, ...(urls[at + 1] ? [{ btn: 'a' as const, label: 'Next' }] : [])]} press={btn => { slot.current?.({ btn, repeat: false }); }}/></div>;
}
