// Icons only ThemeHub's own screens need, in the same style. Exported to package/assets/icons.
import type { Glyph } from './glyphs';
import { band, cir, rr } from './shapes';

// The rune, drawn as one outline with its two holes.
const RUNE = 'M30 8.500L45.400 22.300L35.400 32L45.400 41.700L30 55.500V38.200L22.800 45L19.200 41.300L28.700 32L19.200 22.700L22.800 19L30 25.800ZM35 19.400V26.600L38.400 22.900ZM35 37.400V44.600L38.400 41.100Z';

export const EXTRA = {
  bluetooth: { d: rr(12, 2, 40, 60, 20), dark: RUNE },
  keyboard: { turn: 'rotate(-9 32 32)', d: rr(2, 15, 60, 35, 4) + [21, 30].flatMap((y, r) => [8, 16.500, 25, 33.500, 42, 50.500].map(x => rr(x + r, y, 5.200, 5.600, 1))).join('') + rr(8, 39, 5.200, 5.600, 1) + rr(17, 39, 30, 5.600, 1) + rr(50.500, 39, 5.200, 5.600, 1) },
  search: { d: `${band(26, 25, 13, 20.5, 0, 359.9)}M37.4 42.2L43.2 36.600L59.200 52.800Q60.600 54.400 59.200 55.800L56.400 58.600Q54.800 60 53.400 58.600Z` },
  cloud: { d: 'M15 52C6 52 2.600 46 3 40.400C3.400 34.600 7.400 31 12.600 30.200C12.400 20 19.600 12.400 29.400 12C37 11.800 42.800 15.600 45.400 21.800C54.600 21 61.400 27.600 61.200 36.200C61 45.600 55 51.800 46.600 52Z' },
  dots: { d: cir(11.5, 34, 7.5) + cir(32, 31, 7.5) + cir(52.5, 28, 7.5) },
  plus: { turn: 'rotate(-12 32 32)', d: rr(26, 6, 12, 52, 2) + 'M8 26H24V38H8Q6 38 6 36V28Q6 26 8 26ZM40 26H56Q58 26 58 28V36Q58 38 56 38H40Z' },
} satisfies Record<string, Glyph>;
