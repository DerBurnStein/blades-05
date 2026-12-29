// Everything you are likely to customise lives in this file:
// names, colours, blade order, sizes and timing.

export type BladeId = 'live' | 'games' | 'media' | 'system' | 'store';

export interface Palette {
  /** Page light from top to bottom: under the header, middle, lower third, above the footer. */ page: [string, string, string, string];
  /** Crest and trough of the moving waves. */ hot: string; dark: string;
  /** Header and footer bands, top to bottom. */ head: [string, string]; foot: [string, string];
  /** The coloured tab on the active spine. */ tab: string;
  /** Text, rules and shadows on the page. */ ink: string;
  /** Icons: body and shadow. */ icon: [string, string];
}
export interface BladeDef {
  id: BladeId;
  /** Shown in the page header. */
  title: string;
  /** Shown (lower-cased) on the vertical spine. */
  spine: string;
  color: Palette;
}

export const BLADES: Record<BladeId, BladeDef> = {
  store:  { id: 'store',  title: 'Marketplace',  spine: 'marketplace',  color: { page: ['#f09c62', '#ffa241', '#ff9152', '#ff966e'], hot: '#ffc64a', dark: '#e07f45', head: ['#e18c60', '#db6d2b'], foot: ['#ff6433', '#fa6e4d'], tab: '#dc7a35', ink: '#3b1504', icon: ['#fbe2cb', '#6b2a06'] } },
  live:   { id: 'live',   title: 'Xbox LIVE',    spine: 'xbox live',    color: { page: ['#f9ae69', '#fcbf4e', '#ffd562', '#ffdc78'], hot: '#fff36a', dark: '#e59b42', head: ['#f6a468', '#e78630'], foot: ['#ffbb42', '#ffcc5d'], tab: '#f3ae4a', ink: '#3a2204', icon: ['#f6dfb6', '#6b4000'] } },
  games:  { id: 'games',  title: 'Games',        spine: 'games',        color: { page: ['#79cd6a', '#5fe449', '#69e755', '#79df6a'], hot: '#74ff55', dark: '#409f39', head: ['#6fac69', '#429c3a'], foot: ['#3dab33', '#5cb44e'], tab: '#4be52b', ink: '#0f2c0b', icon: ['#b6e8ae', '#154a0e'] } },
  media:  { id: 'media',  title: 'Media',        spine: 'media',        color: { page: ['#6a9fd0', '#4097e8', '#50abfb', '#68b7f5'], hot: '#5cb9ff', dark: '#2d70ae', head: ['#677fae', '#3375b2'], foot: ['#34a1fa', '#4c90ee'], tab: '#418fdd', ink: '#0b1d33', icon: ['#bde8ff', '#0d3a66'] } },
  system: { id: 'system', title: 'System',       spine: 'system',       color: { page: ['#ad86dd', '#ac7cf9', '#a57ff0', '#a68cce'], hot: '#cd92ff', dark: '#7857b2', head: ['#a57ece', '#8957c4'], foot: ['#8062b2', '#7b6e92'], tab: '#9a6ee0', ink: '#1e1233', icon: ['#f7e2ff', '#43256b'] } },
};

/** `original`: the console's order. `brief`: the live blade first, store last. */
export const BLADE_ORDERS: Record<'brief' | 'original', BladeId[]> = {
  original: ['store', 'live', 'games', 'media', 'system'],
  brief: ['live', 'games', 'media', 'system', 'store'],
};

/** Alternative name sets, selectable in System > Dashboard Settings. */
export const LABEL_SETS: Record<string, { name: string; /** Which logos go with the names. */ brand: 'xbox' | 'plain'; score: string; labels: Partial<Record<BladeId, string>> }> = {
  xbox: { name: 'Xbox', brand: 'xbox', score: 'amerscore', labels: {} },
  plain: { name: 'Neutral', brand: 'plain', score: 'amescore', labels: { live: 'Live Network', store: 'Marketspace' } },
};
/** Shown under the orb with the neutral names. */
export const WORDMARK: [string, string] = ['BLADES', '05'];

/** All sizes are on ThemeHub's 1280-wide design stage. */
export const GEOMETRY = {
  /** First spine on the left, first rail pixel on the right. */ railLeft: 59, railRight: 1169,
  /** Distance between two stacked spines. */ tab: 46, tabRight: 48,
  /** Spine artwork: how far the curve bows, metal face, where the page begins. */ bow: 26, face: 46, page: 57,
  /** Header and footer edges as a share of the stage height. */ head: 0.121, foot: 0.83,
  /** List row pitch on pages and in the side panels. */ row: 49, panelRow: 41,
};

/**
 * Timing in ms. `blade` is measured, not guessed: the slide recordings run
 * 460-550 ms and their latch "clunk" peaks 370-401 ms in, so the blade lands with it.
 */
export const TIMING = { blade: 390, panelIn: 300, panelOut: 220, page: 460, focus: 150 };
export const EASE = {
  /** Pulls away, then drives into the latch. */ blade: 'cubic-bezier(.45,.05,.2,1)',
  /** Blades making room for a full page, and coming back. */ page: 'cubic-bezier(.42,.0,.4,1)',
  out: 'cubic-bezier(.16,.84,.3,1)',
  in: 'cubic-bezier(.5,0,.85,.35)',
};

/** "#rrggbb" plus an alpha of 0..1. */
export const alpha = (hex: string, a: number) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
/** Blend of two colours, `t` = 1 gives `b`. */
export const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
