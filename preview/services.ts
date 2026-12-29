// The preview's answers to `request(operation, args)`. Shapes follow what ThemeHub's native
// layout host really returns (store entries have `id`, downloads carry no name, and so on).
import type { Game, HomeApi, HostRequest, Settings } from 'themehub/native';
import { draw } from './art';
import { albums, friends, notices, Sample, STORE, StoreEntry } from './library';
import type { Recorder } from './steam';

export interface ServiceOptions {
  /** Extra answer time in ms. */ slow: number;
  /** `true` fails everything, a list fails those operations. */ fail: true | string[];
  /** Same, for empty answers. */ empty: true | string[];
}
interface Download { appid: number; paused: boolean; completed: boolean; total: number; start: number; base: number; rate: number }

const money = (cents?: number) => (cents === undefined ? '' : cents === 0 ? 'Free to Play' : `$${(cents / 100).toFixed(2)}`);
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const has = (v: true | string[], op: string) => v === true || v.includes(op);

export function makeServices(sample: () => Sample, opts: ServiceOptions, record: Recorder, home: () => HomeApi & { playVideo(v: unknown): void }, getSettings: () => Settings, setSettings: (p: Partial<Settings>) => void, openWeb: (url: string) => void) {
  // ── downloads: progress follows the clock ──
  const GB = 1024 ** 3, t0 = Date.now();
  const picks = () => sample().library.games.filter(g => !g.installed && !g.shortcut).concat(sample().library.games.filter(g => g.installed && !g.shortcut));
  let queue: Download[] | null = null;
  const downloads = () => {
    queue ??= picks().slice(0, 4).map((g, i) => ({ appid: g.appid, paused: i === 1, completed: i === 3, total: (6 + i * 9) * GB, start: t0, base: [0.34, 0.71, 0, 1][i], rate: i === 0 ? 38_500_000 : 0 }));
    return queue;
  };
  const progress = (d: Download) => (d.completed ? 1 : Math.min(0.995, d.base + (d.paused ? 0 : (d.rate * (Date.now() - d.start)) / 1000 / d.total)));
  const downloadItems = () => {
    const list = downloads(), active = list.find(d => !d.paused && !d.completed);
    return list.map((d, i) => {
      const p = progress(d), on = d === active;
      return { appid: d.appid, progress: i === 2 && !on ? -1 : p, paused: d.paused, completed: d.completed, active: on, queue: i, bytes: Math.round(p * d.total), total: d.total, rate: on ? d.rate || 21_000_000 : 0, secondsLeft: on ? Math.round(((1 - p) * d.total) / (d.rate || 21_000_000)) : 0 };
    });
  };

  // ── store ──
  const item = (s: StoreEntry) => ({ id: s.id, name: s.name, header: draw.landscape(s.name, s.look), capsule: draw.capsule(s.name, s.look), price: s.price, original: s.original, discount: s.discount, currency: 'USD', free: !!s.free, soon: s.soon, priceText: money(s.price) });
  const owned = (g: Game) => ({ id: g.appid, name: g.name, header: g.art.landscape[0] ?? '', capsule: g.art.hero[0] ?? '', price: 1999, discount: 0, currency: 'USD', free: false, priceText: '$19.99' });
  const tabs: Record<string, () => unknown[]> = {
    featured: () => [...STORE.slice(0, 7).map(item), ...sample().library.games.slice(0, 1).map(owned)],
    specials: () => STORE.filter(s => s.discount).map(item),
    top: () => [...STORE].filter(s => !s.soon).reverse().map(item),
    new: () => STORE.slice(4, 12).map(item),
    soon: () => STORE.filter(s => s.soon).map(item),
  };
  const details = (id: number) => {
    const s = STORE.find(x => x.id === id), g = sample().library.byId.get(id), name = s?.name ?? g?.name, look = s?.look ?? sample().entries.get(id)?.look;
    if (!name || !look) return null;
    return {
      id, name, short: `${name} is a made-up game that exists only in this preview. Explore, upgrade, get lost, and be home before dinner.`,
      description: `About ${name}\n\nThis text stands in for the full store description. It has a few paragraphs so scrolling can be tried.\n\nFeatures\n- A handful of worlds, each with its own weather\n- Two-player split screen\n- Plays offline\n\nOn a Steam Deck this comes from the Steam Store.`,
      header: draw.landscape(name, look), background: draw.hero(name, look), screenshots: [0, 1, 2, 3].map(i => draw.shot(name, look, i)),
      genres: ['Adventure', 'Indie'], release: s?.soon ? 'Coming soon' : '14 Nov, 2006', developers: [look.maker ?? 'Small Hours'], publishers: ['Paperkite'],
      priceText: s ? money(s.price) : '$19.99', originalText: s?.original ? money(s.original) : undefined, discount: s?.discount ?? 0, free: !!s?.free, metacritic: s?.soon ? undefined : 81, hasTrailer: !s?.soon, platforms: ['windows'],
    };
  };

  // ── screenshots and clips ──
  const media = () => {
    const now = Math.floor(Date.now() / 1000), games = sample().library.games.slice(0, 7);
    const shots = games.flatMap((g, k) => Array.from({ length: (k % 3) + 1 }, (_, i) => ({ appid: g.appid, url: draw.shot(g.name, sample().entries.get(g.appid)!.look, i), created: now - (k * 5 + i) * 7300, caption: '', w: 1280, h: 800 })));
    const videos = games.slice(0, 3).map((g, k) => ({ id: `clip${k}`, name: `${g.name} clip`, appid: g.appid, duration: 24 + k * 31, thumb: k === 2 ? '' : draw.shot(g.name, sample().entries.get(g.appid)!.look, 7), kind: 'clip' }));
    return { shots, videos };
  };

  // ── music ──
  const player = { album: null as (typeof albums)[number] | null, index: 0, playing: false, at: 0, since: 0, shuffle: false, repeat: 'off' as 'off' | 'all' | 'one' };
  const time = () => Math.min(player.album?.tracks[player.index]?.length ?? 0, player.at + (player.playing ? (Date.now() - player.since) / 1000 : 0));
  const audioState = () => ({ albumId: player.album?.id ?? null, albumName: player.album?.name ?? '', artist: player.album?.artist ?? '', title: player.album?.tracks[player.index]?.title ?? '', index: player.index, playing: player.playing, time: time(), duration: player.album?.tracks[player.index]?.length ?? 0, shuffle: player.shuffle, repeat: player.repeat, error: '' });
  const audio = (a: any) => {
    const jump = (i: number) => { const len = player.album?.tracks.length ?? 1; Object.assign(player, { index: (i + len) % len, at: 0, since: Date.now() }); };
    switch (a?.action) {
      case 'state': break;
      case 'play': {
        const album = albums.find(x => x.id === a.albumId);
        if (!album || !Number.isInteger(a.index) || !album.tracks[a.index]) throw Error('Track is unavailable');
        Object.assign(player, { album, playing: true }); jump(a.index); break;
      }
      case 'toggle': if (player.album) Object.assign(player, { at: time(), since: Date.now(), playing: !player.playing }); break;
      case 'next': jump(player.index + 1); break;
      case 'prev': jump(player.index - 1); break;
      case 'shuffle': player.shuffle = !player.shuffle; break;
      case 'repeat': player.repeat = player.repeat === 'off' ? 'all' : player.repeat === 'all' ? 'one' : 'off'; break;
      case 'seek': if (!Number.isFinite(a.time) || a.time < 0 || a.time > audioState().duration) throw Error('Invalid seek position'); Object.assign(player, { at: a.time, since: Date.now() }); break;
      default: throw Error('Unsupported audio action');
    }
    return audioState();
  };

  const loads = (url: string) => new Promise<boolean>(done => { const i = new Image(); i.onload = () => done(true); i.onerror = () => done(false); i.src = url; });
  const appidOf = (a: any) => { if (!Number.isSafeInteger(a?.appid) || a.appid <= 0) throw Error('Invalid app'); return a.appid as number; };

  const answers: Record<string, [ms: number, run: (a: any, empty: boolean) => unknown]> = {
    friends: [160, (_, e) => ({ items: e ? [] : friends(sample().library) })],
    notifications: [60, (_, e) => ({ items: e ? [] : notices(sample().library) })],
    downloads: [40, (_, e) => ({ items: e ? [] : downloadItems() })],
    download: [40, a => {
      const d = downloads().find(x => x.appid === a?.appid);
      if (!d || !['pause', 'resume'].includes(a?.action)) throw Error('Download is no longer in the queue');
      d.base = progress(d); d.start = Date.now(); d.paused = a.action === 'pause'; if (!d.paused && !d.rate) d.rate = 21_000_000;
      return { ok: true };
    }],
    store: [420, (a, e) => {
      if (a?.tab === 'search') { const q = String(a.query ?? '').trim().toLowerCase(); return { items: e || !q ? [] : STORE.filter(s => s.name.toLowerCase().includes(q)).map(item) }; }
      if (!Object.hasOwn(tabs, String(a?.tab))) throw Error('Unknown store section');
      return { items: e ? [] : tabs[a.tab]() };
    }],
    storeDetails: [380, a => details(appidOf(a))],
    checkout: [30, a => { openWeb(`https://store.steampowered.com/app/${appidOf(a)}/`); return { ok: true }; }],
    media: [500, (a, e) => {
      const { shots, videos } = e ? { shots: [], videos: [] } : media(), from = Number.isSafeInteger(a?.offset) ? Math.max(0, a.offset) : 0;
      return { shots: shots.slice(from, from + 12), videos: videos.slice(from, from + 12), totalShots: shots.length, totalVideos: videos.length };
    }],
    video: [60, a => { const v = media().videos.find(x => x.id === a?.id); if (!v) throw Error('Video is no longer available'); home().playVideo(v); return { ok: true }; }],
    audioLibrary: [260, (_, e) => ({ albums: e ? [] : albums.map(x => ({ id: x.id, name: x.name, artist: x.artist, appid: x.appid, tracks: x.tracks.map(t => ({ id: t.id, title: t.title })) })), state: audioState() })],
    audio: [30, audio],
    settings: [20, a => {
      if (a?.key !== undefined) {
        if (['sfxVolume', 'musicVolume'].includes(a.key)) { if (!Number.isInteger(a.value) || a.value < 0 || a.value > 100) throw Error('Invalid volume'); }
        else if (!(['animations', 'clock24', 'sounds', 'tvMode'].includes(a.key) && typeof a.value === 'boolean')) throw Error('Unsupported setting');
        setSettings({ [a.key]: a.value });
      }
      const s = getSettings(); return { animations: s.animations, clock24: s.clock24, sounds: s.sounds, tvMode: s.tvMode, sfxVolume: s.sfxVolume, musicVolume: s.musicVolume };
    }],
    gameArtwork: [80, async a => {
      const g = sample().library.byId.get(a?.appid), kind = (a?.kind ?? 'portrait') as keyof Game['art'];
      if (!g) throw Error('Game is not in the library');
      if (!['portrait', 'landscape', 'hero', 'logo'].includes(kind)) throw Error('Invalid artwork kind');
      for (const url of kind === 'portrait' ? [...g.art.portrait, ...g.art.landscape] : g.art[kind]) if (await loads(url)) return { appid: g.appid, kind, url };
      return { appid: g.appid, kind, url: '' };
    }],
  };

  const request: HostRequest = async (op, args = {}) => {
    record(`request:${op}`, args);
    const answer = Object.hasOwn(answers, op) ? answers[op] : undefined;
    await wait((answer?.[0] ?? 10) + opts.slow);
    if (!answer) throw Error('Page service is unavailable. Update ThemeHub to use live pages.');
    if (has(opts.fail, op)) throw Error(`Preview: ${op} was told to fail`);
    return answer[1](args, has(opts.empty, op));
  };
  return { request, downloading: () => downloadItems().some(d => d.active) };
}
