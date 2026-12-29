// What each blade lists. Every entry leads somewhere real: a page of this theme, a host
// overlay or a Steam screen.
import * as React from 'react';
import type { App } from '../app';
import type { Row } from '../components/RecessedList';
import type { BladeId } from '../config/theme';
import { navigate, openChat, openWeb } from './steam';

export interface Entry { row: Row; run(): void; /** A large glass tile above the list. */ tile?: boolean; /** Shown on the right while the row is selected. */ text?: React.ReactNode }

/** Right-hand text while the gamercard is selected. */
export function welcome(id: BladeId, brand: 'xbox' | 'plain'): { title: string; text: string } {
  if (brand === 'xbox') return { title: 'Xbox LIVE', text: 'Games. Tournaments. Entertainment. All the rewards. Endless possibilities. What are you waiting for?' };
  return id === 'live' ? { title: 'Live Network', text: 'Friends. Messages. Groups. Everyone you play with, one blade away.' }
    : id === 'games' ? { title: 'Your Games', text: 'New favourites. Old classics. All the achievements. What are you waiting for?' }
      : { title: 'Your Media', text: 'Music, pictures and videos from this device, ready when you are.' };
}
const Points = ({ lead, points }: { lead: string; points: string[] }) => <>{lead}<ul className="b5-points">{points.map(p => <li key={p}>{p}</li>)}</ul></>;

export function entriesFor(id: BladeId, app: App): Entry[] {
  const { home } = app, lib = home.library;
  const item = (rowId: string, label: string, icon: NonNullable<Row['icon']>, text: React.ReactNode, run: () => void, value?: string): Entry => ({ row: { id: rowId, label, icon, value }, run, text });
  const away = (f: () => void) => () => { app.play('select'); f(); };
  switch (id) {
    case 'live': return [
      item('inside', app.xbox ? 'Inside Xbox' : 'Inside Steam', 'news', 'News from Steam.', away(() => openWeb('https://store.steampowered.com/news/'))),
      item('friends', 'Friends', 'person', 'See who is online and what they are playing.', () => app.open({ kind: 'friends' })),
      item('chat', 'Chat and IM', 'chat', 'Talk to your friends.', () => app.play(openChat() ? 'select' : 'error')),
    ];
    case 'games': return [
      item('library', 'Games Library', 'joystick', `${lib.games.length} games, ${lib.games.filter(g => g.installed).length} ready to play.`, () => app.open({ kind: 'library' })),
      item('achievements', 'Achievements', 'trophy', 'Your progress in every game.', () => app.open({ kind: 'achievements' })),
      item('played', 'Played Games', 'controller', 'Review your game history.', () => app.open({ kind: 'played' })),
    ];
    case 'media': return [
      item('music', 'Music', 'music', 'Play music stored on this device while you browse.', () => app.open({ kind: 'music' })),
      item('pictures', 'Pictures', 'picture', 'Screenshots from your games.', () => app.open({ kind: 'pictures' })),
      item('videos', 'Videos', 'video', 'Recordings and videos on this device.', () => app.open({ kind: 'videos' })),
      item('video', 'Video Store', 'coin', 'Films and series in the Steam store.', away(() => openWeb('https://store.steampowered.com/search/?category1=992'))),
      item('center', app.xbox ? 'Media Center' : 'Steam Media', 'center', 'Steam\'s own page for everything you recorded.', away(() => navigate('/media'))),
    ];
    case 'system': return [
      item('steam', 'Console Settings', 'console', <Points lead="Edit your console settings, including:" points={['Display', 'Audio', 'Network', 'Controller', 'and more']}/>, away(() => navigate('/settings'))),
      item('family', 'Family Settings', 'family', 'Steam Families: who shares your games, and what children may play.', away(() => openWeb('https://store.steampowered.com/account/familymanagement'))),
      item('memory', 'Memory', 'memory', 'See what fills your storage, and move or remove games.', away(() => navigate('/settings/storage'))),
      item('network', 'Network Settings', 'network', 'Connect to a wireless network or check the connection.', away(() => navigate('/settings/internet'))),
      item('settings', 'Dashboard Settings', 'setup', <Points lead="Make this dashboard yours:" points={['Sounds', 'Steam and ... buttons', 'Moving background', 'Blade order and names']}/>, () => app.open({ kind: 'settings' })),
      item('themes', 'ThemeHub Options', 'themes', 'Change theme, wallpaper and other ThemeHub options.', away(() => home.openSettings())),
      item('downloads', 'Active Downloads', 'download', 'Watch, pause and resume downloads.', () => app.open({ kind: 'downloads' })),
      item('steamhome', 'Steam Home', 'display', 'Show Steam\'s own home screen.', away(() => home.showSteamHome())),
    ];
    case 'store': {
      const tile = (tab: string, label: string, icon: NonNullable<Row['icon']>): Entry => ({ ...item(tab, label, icon, '', () => { app.memory.delete('store-tab'); app.open({ kind: 'store', tab, title: label }); }), tile: true });
      const web = (path: string) => away(() => openWeb(`https://store.steampowered.com/${path}`));
      return [
        tile('featured', 'Spotlight', 'spotlight'), tile('new', 'New Arrivals', 'burst'), tile('top', 'Game Store', 'controller'),
        { ...item('video', 'Video Store', 'films', '', web('search/?category1=992')), tile: true },
        item('redeem', 'Redeem Code', 'card', '', web('account/registerkey')),
        item('downloads', 'Active Downloads', 'download', '', () => app.open({ kind: 'downloads' })),
        item('account', 'Account Management', 'crown', '', web('account/')),
      ];
    }
  }
}
