// A made-up library, store and set of friends for the preview. No real games or people.
import type { Collection, Game, Library } from 'themehub/native';
import { ArtKind, draw, Look, SceneName, TypeName } from './art';

const DAY = 86400;
type Entry = {
  name: string; look: Look; days?: number; min?: number; installed?: boolean; shortcut?: boolean;
  /** Which awkward case this entry covers. */
  edge?: 'broken-first' | 'slow-first' | 'all-broken' | 'no-art' | 'landscape-only';
};
const g = (name: string, scene: SceneName, type: TypeName, c: Look['c'], maker: string, { label, ...more }: Partial<Entry> & { label?: string } = {}): Entry => ({ name, look: { scene, type, c, maker, label }, ...more });

const GAMES: Entry[] = [
  g('Turbo Meridian', 'racer', 'chrome', ['#2b1055', '#b5179e', '#ff7b54', '#e63946'], 'Redline Eight', { days: 0.1, min: 2874 }),
  g('The Lantern King', 'castle', 'serif', ['#17143a', '#4a3f8f', '#e58a6b', '#8d2f4f'], 'Old Oak', { days: 0.9, min: 7421 }),
  g('Kestrel Wing Zero', 'space', 'chrome', ['#0a1630', '#1f5f8b', '#7fd1ff', '#ff8a3d'], 'Farside', { days: 2, min: 1210 }),
  g('Neon Precinct 9', 'city', 'fire', ['#101426', '#2b3a67', '#7b2d6b', '#ff2e88'], 'Umbra House', { days: 3.2, min: 655, edge: 'broken-first' }),
  g('Pocket Gardeners', 'toon', 'bubble', ['#2f8f3a', '#58c4f2', '#9be15d', '#ff8fb1'], 'Button Mash', { days: 4, min: 96 }),
  g('Iron Dahlia', 'mech', 'chrome', ['#170d1f', '#50264d', '#ffc2dd', '#c81d4e'], 'Farside', { days: 6, min: 3390 }),
  g('Saltwater Saints', 'ocean', 'thin', ['#04222f', '#0e6a80', '#8fe3e0', '#f2a33a'], 'Tern & Tide', { days: 8, min: 1822 }),
  g("Gravel & Glory '06", 'racer', 'fire', ['#1f3b4d', '#5b8a72', '#e8d9a0', '#f29f05'], 'Redline Eight', { days: 12, min: 418, installed: false }),
  g('The Extraordinarily Long and Winding Chronicles of Captain Bartholomew Quillfeather: Definitive Anniversary Collector\'s Edition', 'realm', 'serif', ['#143d3a', '#2b7a78', '#6fc3b2', '#b3262e'], 'Old Oak', { days: 14, min: 61234, label: 'Chronicles of Quillfeather' }),
  g('Midnight Ferry', 'horror', 'blood', ['#07090f', '#2c3a4a', '#8fa3a8', '#ffcf5c'], 'Umbra House', { days: 19, min: 311 }),
  g('Rock & <b>Roll</b> "Riot"', 'sport', 'fire', ['#1b1035', '#f72585', '#ffbe0b', '#3a86ff'], 'Loud Shed', { days: 23, min: 187, edge: 'slow-first', label: 'Rock & Roll Riot' }),
  g('Copperhead Gulch', 'desert', 'slab', ['#5b2412', '#d9642b', '#ffb45c', '#e08b3e'], 'Dry Creek', { days: 31, min: 2046 }),
  g('Gumdrop Gearworks', 'gems', 'bubble', ['#3b0f6b', '#8f3bd6', '#ff5fa2', '#38d9a9'], 'Button Mash', { days: 40, min: 744 }),
  g('Orbit Janitor', 'space', 'thin', ['#1c0f2e', '#6a3d9a', '#f7b7ff', '#37e2b5'], 'Small Hours', { days: 52, min: 35, installed: false }),
  g('Marrowgate', 'horror', 'blood', ['#120607', '#4b1a1c', '#b9604a', '#ff3b2f'], 'Umbra House', { days: 66, min: 5120, installed: false }),
  g('Cartridge Club Arcade', 'gems', 'chrome', ['#0b1f3a', '#1769aa', '#58d3ff', '#ffb703'], 'Homebrew', { days: 71, min: 0, shortcut: true, edge: 'landscape-only' }),
  g('Halfpipe Heretics', 'sport', 'chrome', ['#0f1a12', '#2a9d55', '#d8f34e', '#ff5d2e'], 'Loud Shed', { days: 88, min: 990 }),
  g('Crown of Nine Rivers', 'realm', 'serif', ['#4a1020', '#9b2743', '#e06a7d', '#2d6cdf'], 'Old Oak', { days: 120, min: 15880, installed: false }),
  g('Deep Signal', 'ocean', 'thin', ['#020814', '#12305e', '#3f7fbf', '#ff5b4d'], 'Small Hours', { days: 164, min: 402, edge: 'all-broken' }),
  g('Bramblewick Lane', 'toon', 'serif', ['#7a4a1d', '#f7b267', '#f4845f', '#c9d64a'], 'Tern & Tide', { days: 240, min: 1333 }),
  g('Moss Cathedral', 'castle', 'serif', ['#0f2a1f', '#2f6b4a', '#c7d98a', '#3e7d5a'], 'Small Hours', { days: 420, min: 58, installed: false, edge: 'no-art' }),
  g('Zamboni Zero Hour', 'sport', 'fire', ['#0d2440', '#4aa8d8', '#dff6ff', '#e4312b'], 'Loud Shed', { installed: true }),
  g('Skyhook Couriers', 'city', 'chrome', ['#1d2440', '#5672b8', '#f6b48f', '#38e8ff'], 'Farside', { installed: false }),
  g('Static Bloom', 'mech', 'thin', ['#0b2a33', '#157a84', '#b8fff0', '#ff9e00'], 'Small Hours', { installed: false }),
];
const APPS: Entry[] = [
  g('Couch Browser', 'gems', 'thin', ['#12324f', '#2f79b5', '#9cd6ff', '#ffd166'], 'Homebrew', { days: 1.5, min: 300, shortcut: true }),
  g('Tapedeck Studio', 'sport', 'bubble', ['#2b1b0e', '#a0622d', '#ffcf99', '#4cc9a0'], 'Homebrew', { days: 90, min: 40 }),
];

const FIRST = 'Amber Brass Cobalt Drift Ember Ferrous Glass Hollow Ivory Jade Kindred Lunar Mirror North Onyx Paper Quartz Rust Silver Thunder Umber Velvet Winter Zephyr'.split(' ');
const LAST = 'Arcade Brigade Circuit District Expedition Foundry Garrison Harvest Island Junction Kingdom Lagoon Machine Nocturne Outpost Parade Quarters Regatta Syndicate Terrace Union Valley Workshop Yard'.split(' ');
const PALETTES = GAMES.map(x => x.look.c), SCENE_NAMES = [...new Set(GAMES.map(x => x.look.scene))], TYPE_NAMES = [...new Set(GAMES.map(x => x.look.type))];
function generated(i: number): Entry {
  const a = FIRST[i % FIRST.length], b = LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length], round = Math.floor(i / (FIRST.length * LAST.length));
  return { name: `${a} ${b}${round ? ` ${round + 1}` : ''}`, look: { scene: SCENE_NAMES[i % SCENE_NAMES.length], type: TYPE_NAMES[(i * 5) % TYPE_NAMES.length], c: PALETTES[(i * 11) % PALETTES.length], seed: i + 1 }, days: i % 9 === 8 ? undefined : 45 + i * 1.3, min: i % 9 === 8 ? 0 : (i * 7919) % 9000, installed: i % 3 !== 1 };
}

/** ?photos=1: picture files of Steam's real sizes from .cache/photos, for measuring speed. */
const PHOTOS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('photos');
const KINDS: ArtKind[] = ['portrait', 'landscape', 'hero', 'logo'];
/** Like Steam's lists: custom art first, the store's own file last. Drawn on first use, so thousands of games stay cheap. */
function artOf(e: Entry, id: number, missing: string): Game['art'] {
  const made: Partial<Record<ArtKind, string[]>> = {};
  const list = (kind: ArtKind): string[] => {
    if (PHOTOS && kind !== 'logo') return [`/photo/${kind}-${id % 12}.jpg?${id}`];
    const own = () => draw[kind](e.name, e.look), gone = (n: number, slow = '') => `${missing}/${slow}${id}-${kind}-${n}.jpg`;
    switch (e.edge) {
      case 'no-art': return [];
      case 'all-broken': return [gone(1), gone(2)];
      case 'broken-first': return [gone(1), gone(2), own()];
      case 'slow-first': return [gone(1, 'slow-'), own()];
      case 'landscape-only': return kind === 'landscape' ? [own()] : [];
      default: return [own()];
    }
  };
  const art = {} as Game['art'];
  for (const kind of KINDS) Object.defineProperty(art, kind, { enumerable: true, get: () => (made[kind] ??= list(kind)) });
  return art;
}

export const FIRST_ID = 9_900_010;
export interface Sample { lib: Library; library: Library; entries: Map<number, Entry> }

/** `lib` is what ThemeHub's Home shows (recent first, at most 400); `library` is everything. */
export function makeLibrary(count: number, missing: string): Sample {
  const now = Math.floor(Date.now() / 1000), entries = new Map<number, Entry>();
  const make = (e: Entry, i: number, kind: Game['kind']): Game => {
    const appid = e.shortcut ? 3_221_225_472 + i * 7919 : FIRST_ID + i * 10; // non-Steam ids are above 2^31
    entries.set(appid, e);
    return {
      appid, gameid: e.shortcut ? String((BigInt(appid) << 32n) | 0x02000000n) : String(appid), name: e.name,
      lastPlayed: e.days === undefined ? 0 : Math.round(now - e.days * DAY), playtime: e.min ?? 0,
      installed: e.installed ?? true, shortcut: !!e.shortcut, kind, art: artOf(e, appid, missing),
    };
  };
  const recent = (list: Game[]) => [...list].sort((a, b) => b.lastPlayed - a.lastPlayed || a.name.localeCompare(b.name));
  const games = recent(Array.from({ length: count }, (_, i) => make(GAMES[i] ?? generated(i - GAMES.length), i, 'game')));
  const apps = count ? recent(APPS.map((e, i) => make(e, 50_000 + i, 'app'))) : [];
  const pick = (id: string, name: string, f: (x: Game, i: number) => boolean): Collection => ({ id, name, games: games.filter(f) });
  const collections = count ? [
    pick('favorite', 'Favorites', (_, i) => i % 5 === 1),
    pick('uc-couch', 'Couch Co-op', (_, i) => i % 4 === 2),
    pick('uc-rainy', 'Rainy Sunday Afternoon Comfort Games', (_, i) => i % 7 === 3),
  ] : [];
  const build = (list: Game[]): Library => {
    const all = recent([...list, ...apps]);
    return { games: list, apps, all, byId: new Map([...games, ...apps].map(x => [x.appid, x])), collections };
  };
  return { lib: build(games.slice(0, 400)), library: build(games), entries };
}

// ───────────── store ─────────────
export interface StoreEntry { id: number; name: string; look: Look; price?: number; original?: number; discount: number; free?: boolean; soon?: boolean }
const s = (name: string, scene: SceneName, type: TypeName, palette: number, price?: number, discount = 0, more: Partial<StoreEntry> = {}): Omit<StoreEntry, 'id'> =>
  ({ name, look: { scene, type, c: PALETTES[palette] }, price: price === undefined ? undefined : Math.round(price * (1 - discount / 100)), original: discount ? price : undefined, discount, ...more });
export const STORE: StoreEntry[] = [
  s('Clockwork Tundra', 'mech', 'chrome', 23, 2999, 40), s('Peach Pit Panic', 'toon', 'bubble', 19, 1499), s('Farewell, Platform Six', 'city', 'thin', 22, 1999, 25),
  s('Ninth Watch', 'castle', 'serif', 1, 3999), s('Drift Cathedral', 'racer', 'fire', 7, 2499, 60), s('Lichen', 'horror', 'blood', 14, 999, 15),
  s('Tin Can Admirals', 'ocean', 'slab', 6, 1999), s('Free Range Robots', 'sport', 'bubble', 16, 0, 0, { free: true }), s('Sundial Cartel', 'desert', 'slab', 11, 2999, 33),
  s('Perihelion Post Office', 'space', 'thin', 13, 1799), s('Hex & Hearth', 'realm', 'serif', 17, 2499, 50), s('Marble Weather', 'gems', 'thin', 12, 799),
  s('Glasswing', 'space', 'chrome', 2, undefined, 0, { soon: true }), s('The Tollkeeper\'s Daughter', 'castle', 'serif', 20, undefined, 0, { soon: true }), s('Rocket Lawnmower 2', 'racer', 'fire', 4, undefined, 0, { soon: true }),
].map((x, i) => ({ id: 9_800_010 + i * 10, ...x }));

// ───────────── people and notices ─────────────
export const friends = (lib: Library) => {
  const at = (i: number) => (lib.games[i] ? { game: lib.games[i].name, appid: lib.games[i].appid } : {});
  return [
    { id: 'f1', name: 'Marlowe', online: true, ...at(0) }, { id: 'f2', name: 'pixel_otter', online: true, ...at(4) }, { id: 'f3', name: 'Juniper Vale', online: true, game: 'Peach Pit Panic', appid: STORE[1].id },
    { id: 'f4', name: 'dr. bandwidth', online: true }, { id: 'f5', name: 'Søren & Ünal', online: true }, { id: 'f6', name: 'xX_TheVeryLongestPersonaNameSteamAllows_Xx', online: true },
    { id: 'f7', name: 'Hattie', online: false }, { id: 'f8', name: 'moth-man', online: false }, { id: 'f9', name: 'Quill', online: false },
  ];
};
export const notices = (lib: Library) => {
  const now = Math.floor(Date.now() / 1000), one = lib.games[2];
  return [
    { id: 'n1', kind: 'friend', title: 'Marlowe invited you to play', body: lib.games[0]?.name ?? '', appid: lib.games[0]?.appid, time: now - 300, unread: true },
    { id: 'n2', kind: 'message', title: 'New message from Juniper Vale', body: 'Co-op tonight? I found the third lantern.', time: now - 5400, unread: true },
    { id: 'n3', kind: 'achievement', title: 'Achievement unlocked', body: 'Graveyard Shift', appid: one?.appid, time: now - 90000, unread: false },
    { id: 'n4', kind: 'download', title: 'Download complete', body: `${one?.name ?? 'A game'} is ready to play`, appid: one?.appid, time: now - 172800, unread: false },
  ];
};
export const albums = [
  { id: 'al-lantern', name: 'The Lantern King OST', artist: 'Old Oak Ensemble', appid: FIRST_ID + 10, tracks: ['Harbour Lights', 'The Long Stair', 'King of Moths', 'Embers'].map((title, i) => ({ id: `lk${i}`, title, length: 142 + i * 31 })) },
  { id: 'al-turbo', name: 'Turbo Meridian: Night Mix', artist: 'DJ Undertow', appid: FIRST_ID, tracks: ['Ignition', 'Coast Road', 'Redline'].map((title, i) => ({ id: `tm${i}`, title, length: 201 + i * 17 })) },
  { id: 'al-local', name: 'Living Room Tapes', artist: undefined, appid: 0, tracks: ['Side A', 'Side B'].map((title, i) => ({ id: `lr${i}`, title, length: 1260 })) },
];
