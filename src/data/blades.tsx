// What each blade lists. Every entry leads somewhere real: a page of this theme, a host
// overlay or a Steam screen.
import * as React from 'react';
import type { Game } from 'themehub/native';
import type { App } from '../app';
import { launch } from '../app';
import type { Row } from '../components/RecessedList';
import type { BladeId } from '../config/theme';
import { thumb } from '../panels/guide';
import { navigate, openWeb } from './steam';

export interface Entry { row: Row; run(): void; /** Shown on the right while the row is selected. */ text?: React.ReactNode; game?: Game; aLabel?: string }

/** Right-hand text while the gamercard is selected. */
export function welcome(id: BladeId, brand: 'xbox' | 'plain'): { title: string; text: string } {
  if (brand === 'xbox') return { title: 'Xbox LIVE', text: 'Games. Tournaments. Entertainment. All the rewards. Endless possibilities. What are you waiting for?' };
  return id === 'live' ? { title: 'Live Network', text: 'Friends. Messages. Groups. Everyone you play with, one blade away.' }
    : id === 'games' ? { title: 'Your Games', text: 'New favourites. Old classics. All the achievements. What are you waiting for?' }
      : { title: 'Your Media', text: 'Music, pictures and videos from this device, ready when you are.' };
}
const Points = ({ lead, points }: { lead: string; points: string[] }) => <>{lead}<ul className="b5-points">{points.map(p => <li key={p}>{p}</li>)}</ul></>;

export function entriesFor(id: BladeId, app: App, recent: Game[]): Entry[] {
  const { home } = app, lib = home.library;
  const item = (rowId: string, label: string, icon: NonNullable<Row['icon']>, text: React.ReactNode, run: () => void, value?: string): Entry => ({ row: { id: rowId, label, icon, value }, run, text });
  const away = (f: () => void) => () => { app.play('select'); f(); };
  switch (id) {
    case 'live': return [
      item('messages', 'Messages', 'messages', 'Messages, invites and notices from Steam.', () => app.open({ kind: 'messages' })),
      item('friends', 'Friends', 'friends', 'See who is online and what they are playing.', () => app.open({ kind: 'friends' })),
      item('community', 'Community', 'globe', 'Hubs, guides and discussions, in the Steam browser.', away(() => openWeb('https://steamcommunity.com/'))),
    ];
    case 'games': return [
      item('library', 'Games Library', 'library', `${lib.games.length} games, ${lib.games.filter(g => g.installed).length} ready to play.`, () => app.open({ kind: 'library' }), String(lib.games.length)),
      item('achievements', 'Achievements', 'trophy', 'Your progress in every game.', () => app.open({ kind: 'achievements' })),
      ...recent.map((g): Entry => ({ row: { id: String(g.appid), label: g.name, thumb: thumb(g), dim: !g.installed }, game: g, aLabel: g.installed ? 'Play' : 'Install', run: () => launch(app, g) })),
    ];
    case 'media': return [
      item('music', 'Music', 'music', 'Play music stored on this device while you browse.', () => app.open({ kind: 'music' })),
      item('pictures', 'Pictures', 'picture', 'Screenshots from your games.', () => app.open({ kind: 'pictures' })),
      item('videos', 'Videos', 'video', 'Recordings and videos on this device.', () => app.open({ kind: 'videos' })),
    ];
    case 'system': return [
      item('steam', 'Console Settings', 'console', <Points lead="Edit your console settings, including:" points={['Display', 'Audio', 'Network', 'Controller', 'and more']}/>, away(() => navigate('/settings'))),
      item('settings', 'Dashboard Settings', 'settings', <Points lead="Make this dashboard yours:" points={['Sounds', 'Steam and ... buttons', 'Moving background', 'Blade order and names']}/>, () => app.open({ kind: 'settings' })),
      item('themes', 'ThemeHub Options', 'palette', 'Change theme, wallpaper and other ThemeHub options.', away(() => home.openSettings())),
      item('downloads', 'Active Downloads', 'download', 'Watch, pause and resume downloads.', () => app.open({ kind: 'downloads' })),
      item('steamhome', 'Steam Home', 'home', 'Show Steam\'s own home screen.', away(() => home.showSteamHome())),
    ];
    case 'store': {
      const tab = (key: string, label: string, icon: NonNullable<Row['icon']>, text: string) => item(key, label, icon, text, () => { app.memory.delete('store-tab'); app.open({ kind: 'store', tab: key }); });
      return [
        tab('featured', 'Featured', 'star', 'Games picked out by the store today.'), tab('specials', 'Specials', 'tag', 'Games on sale right now.'),
        tab('top', 'Top Sellers', 'chart', 'What everyone else is buying.'), tab('new', 'New Releases', 'store', 'Fresh arrivals.'),
        tab('soon', 'Coming Soon', 'calendar', 'Games on the way.'),
        item('downloads', 'Active Downloads', 'download', 'Watch, pause and resume downloads.', () => app.open({ kind: 'downloads' })),
      ];
    }
  }
}
