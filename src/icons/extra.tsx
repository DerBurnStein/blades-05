// Icons only ThemeHub's own screens need. Exported to package/assets/icons, never bundled into the app.
import { G, arc, ball, cir, ell, f, gloss, l, m, rr, shadow, slab, tube, type El, type Mat } from './kit';

const CLOUD = `${cir(20, 38, 13)}${cir(33, 26, 16)}${cir(47, 37, 12)}${rr(19, 32, 30, 19, 2)}`;

export const EXTRA: Record<string, () => El> = {
  apps: () => G(
    shadow(26, 60),
    ...([['g', 6, 4], ['b', 36, 4], ['a', 6, 32], ['s', 36, 32]] as [Mat, number, number][]).map(([c, x, y]) =>
      G(slab(c, rr(x, y, 22, 21, 4.5), 2), gloss(rr(x + 1.5, y + 1.5, 19, 8.5, 3.5), 0.75))),
  ),
  card: () => G(
    shadow(22, 60),
    slab('k', 'M17 5H50C53 5 55 7 55 10V50C55 53 53 55 50 55H14C11 55 9 53 9 50V14Z', 2),
    f('#fbbd33', [19, 26, 33, 40, 47].map((x) => rr(x - 2, 9, 4.5, 10, 1)).join('')),
    m('w', rr(14, 25, 36, 25, 2)), m('g', rr(14, 25, 36, 8, 2)), l('#8d99a3', 'M19 39H44M19 44.5H36', 2),
    gloss('M17.5 6.5H50C52 6.5 53.5 8 53.5 10V20C38 24 24 24 10.5 22V14.5Z', 0.35),
  ),
  cloud: () => G(
    shadow(25, 58), m('w', CLOUD), f('@ad', `${cir(20, 38, 13)}${rr(19, 38, 30, 13, 2)}${cir(47, 37, 12)}`, 0.35),
    gloss(ell(33, 19.5, 11.5, 7)), gloss(ell(18, 32, 7.5, 4)), gloss(ell(49, 31, 6, 3.6)),
  ),
  wifi: () => G(
    shadow(16, 60),
    tube('g', arc(32, 50, 42, -128, -52), 5.5), tube('g', arc(32, 50, 28.5, -130, -50), 5.5), tube('g', arc(32, 50, 15.5, -134, -46), 5.5), ball('g', 32, 50.5, 5.5),
  ),
  network: () => G(
    shadow(25, 60),
    tube('s', 'M32 31L32.1 11M32 31L12 47M32 31L52 47', 5),
    ball('s', 32, 11.5, 7.5), ball('s', 11.5, 47.5, 7.5), ball('s', 52.5, 47.5, 7.5), ball('g', 32, 32, 12),
  ),
  dots: () => G(
    shadow(27, 48),
    slab('s', rr(3, 18, 58, 25, 12.5), 2.5), f('@bi', rr(6.5, 21.5, 51, 18, 9), 0.6),
    ball('g', 16.5, 30.5, 4.8), ball('g', 32, 30.5, 4.8), ball('g', 47.5, 30.5, 4.8),
  ),
  plus: () => G(
    shadow(20, 60),
    slab('g', 'M24 6H40V22H56V38H40V54H24V38H8V22H24Z', 3), gloss('M25.5 7.5H38.5V23.5H54.5V28C42 31 22 31 9.5 28V23.5H25.5Z', 0.7),
  ),
  back: () => G(
    shadow(23, 58),
    slab('g', 'M5 30L31 7V20H58V40H31V53Z', 3), gloss('M8.5 29.5L29.5 11V21.5H56.5V27C40 31 24 31 8.5 29.5Z', 0.7),
  ),
};
