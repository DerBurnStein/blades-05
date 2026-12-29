// Icons only ThemeHub's own screens need, in the same style. Exported to package/assets/icons.
import type { Glyph } from './glyphs';
import { band, cir, rr } from './shapes';

export const EXTRA = {
  search: { d: `${band(26, 25, 13, 20.5, 0, 359.9)}M37.4 42.2L43.2 36.600L59.200 52.800Q60.600 54.400 59.200 55.800L56.400 58.600Q54.800 60 53.400 58.600Z` },
  cloud: { d: 'M15 52C6 52 2.600 46 3 40.400C3.400 34.600 7.400 31 12.600 30.200C12.400 20 19.600 12.400 29.400 12C37 11.800 42.800 15.600 45.400 21.800C54.600 21 61.400 27.600 61.200 36.200C61 45.600 55 51.800 46.600 52Z' },
  dots: { d: cir(11.5, 34, 7.5) + cir(32, 31, 7.5) + cir(52.5, 28, 7.5) },
  plus: { turn: 'rotate(-12 32 32)', d: rr(26, 6, 12, 52, 2) + 'M8 26H24V38H8Q6 38 6 36V28Q6 26 8 26ZM40 26H56Q58 26 58 28V36Q58 38 56 38H40Z' },
} satisfies Record<string, Glyph>;
