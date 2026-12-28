// Icon set for Blades '05. All artwork is original and drawn in code on a 64-unit grid.
// Mount <IconDefs/> once; every icon refers to its shared gradients.
import * as React from 'react';
import {
  G, T, alt, arc, at, ball, band, cir, defList, draw, ell, f, gear, gloss, isPale, isSmall, l, m, poly, rr, shadow, slab, tube,
  type El, type Mat,
} from './kit';

export type IconName = 'controller' | 'library' | 'trophy' | 'recent' | 'disc' | 'friends' | 'profile' | 'messages' | 'bell' | 'globe' | 'store' | 'tag' | 'star' | 'chart' | 'calendar' | 'download' | 'music' | 'picture' | 'video' | 'settings' | 'display' | 'sound' | 'mute' | 'brightness' | 'buttons' | 'palette' | 'power' | 'sleep' | 'restart' | 'home' | 'steam-menu' | 'quick-menu' | 'plug' | 'search' | 'folder' | 'info' | 'play' | 'pause' | 'next' | 'previous' | 'battery' | 'check' | 'lock' | 'console';

// ---------------------------------------------------------------- shared assemblies
const MIRROR = 'matrix(-1 0 0 1 64 0)';
const person = (body: Mat, head: 'g' | 's' | 'a' | 'b', at: string): El => T(at,
  m(body, 'M-17 25C-19 9 -11 3 0 3S19 9 17 25C10 28 -10 28 -17 25Z'),
  gloss('M-13 14C-11 8 -7 5.5 0 5.5S11 8 13 14C6 11.5 -6 11.5 -13 14Z', 0.8),
  ball(head, 0, -8, 10.5),
);
const speaker = (): El => G(
  shadow(17, 58, 22),
  m('d', rr(3, 21, 15, 22, 3)), f('@hs', rr(3, 21, 15, 22, 3), 0.7),
  m('s', 'M14 21L30 7C34 14 34 50 30 57L14 43Z'),
  gloss('M15 22L29 10C30.5 15 31 22 31 27L15 30Z', 0.9),
  m('k', ell(31, 32, 6, 25)), f('@go', ell(31.6, 32, 3.4, 15)), f('@gl', ell(31.2, 22, 2.4, 9), 0.7),
);
/** Round transport button: chrome ring, green dome, white glyph. */
const transport = (glyph: string): El => G(
  shadow(24, 60),
  m('s', cir(32, 31, 27), 'br'), f('@bi', cir(32, 31, 23.5)),
  ball(alt('g', 'd'), 32, 31, 21),
  T('translate(0 1.4)', f('#1d4303', glyph, 0.6)), m('g', glyph, 'w'),
);
const panelScreen = (): El => G(
  shadow(28, 58),
  slab(alt('k', 'w'), rr(4, 10, 56, 42, 7), 3), f('@c', rr(9, 15, 46, 32, 3)),
);
const NEXT = 'M16 21L30 31L16 41ZM29 21L43 31L29 41ZM43.5 21H48V41H43.5Z';
const HOUSE = 'M12 29L32 12L52 29V55H12Z';

const ART: Record<IconName, () => El> = {
  controller: () => G(
    shadow(26, 57),
    m('k', 'M11 24C11 12 15 9 21 9S28 13 28 20ZM53 24C53 12 49 9 43 9S36 13 36 20Z'),
    m('w', 'M20 14C25 14 27 16.5 32 16.5S39 14 44 14C52 14 56 20 58.5 32C60.8 42 60 52.5 54 53C49 53.4 47 49.5 44 47C42 45.4 38 45.5 32 45.5S22 45.4 20 47C17 49.5 15 53.4 10 53C4 52.5 3.2 42 5.5 32C8 20 12 14 20 14Z', 's'),
    gloss('M20 16C25 16 27 18.5 32 18.5S39 16 44 16C49.5 16 53.4 20 55.8 28.5C47 24.5 40 27 32 27S17 24.5 8.2 28.5C10.6 20 14.5 16 20 16Z'),
    f('#232b32', 'M13.6 20.4h4.8v4.2h4.2v4.8h-4.2v4.2h-4.8v-4.2h-4.2v-4.8h4.2z'), f('#6d7983', 'M14.8 21.6h2.4v4.2h4.2v1.1H10.6v-1.1h4.2z', 0.8),
    ...[23.5, 40.5].map((x) => (isSmall() ? G(f('#10161a', cir(x, 38, 5.4)), f('@ko', cir(x, 37.5, 4.2))) : ball('k', x, 38, 4.6))),
    ...([[48, 21, '#a86c00', '#fdc13a'], [53, 26.5, '#8a160c', '#ee5a44'], [48, 32, '#2c5f06', '#8fd03a'], [43, 26.5, '#0d4371', '#58b0e6']] as [number, number, string, string][]).map(([x, y, a, b]) => G(f(a, cir(x, y, 3)), f(b, cir(x, y - 0.3, 2.1)), f('#fff', ell(x, y - 1, 1.3, 0.8), 0.7))),
    ball('g', 32, 25.5, isSmall() ? 3 : 3.6),
  ),
  library: () => G(
    shadow(28, 60),
    slab('s', rr(4, 50, 56, 5, 2), 2.5),
    m('g', rr(7, 12, 13, 37, 2)), f('@hs', rr(7, 12, 13, 37, 2)),
    m('w', rr(23.5, 7, 12, 42, 2), 's'), f('@hs', rr(23.5, 7, 12, 42, 2), 0.8),
    T('rotate(-14 48 49)', m('a', rr(48, 11, 12, 38, 2)), f('@hs', rr(48, 11, 12, 38, 2)), f('#fff', rr(51, 16, 6, 13, 1), 0.85), f('#7a4300', cir(54, 41, 2.6), 0.75)),
    f('#fff', rr(10.5, 17, 6, 13, 1), 0.9), f('#1d3a06', cir(13.5, 41, 2.6), 0.75),
    f('#4d900f', rr(26.5, 12, 6, 16, 1), 0.9), f('#3b454e', cir(29.5, 41, 2.6), 0.75),
  ),
  trophy: () => G(
    shadow(21, 60),
    tube('a', 'M19 14C5 11 6 29 23 31', 4), T(MIRROR, tube('a', 'M19 14C5 11 6 29 23 31', 4)),
    m('a', 'M27.5 34H36.5L35 41L41 47H23L29 41Z'),
    m('a', 'M16 9H48C48 25 44 38 32 38S16 25 16 9Z'), f('@hs', 'M16 9H48C48 25 44 38 32 38S16 25 16 9Z', 0.8),
    m('a', rr(14, 5.5, 36, 5, 2.5)), gloss(rr(16, 6, 32, 2, 1)),
    f('#fff', 'M20 13H25C24.5 22 26 29 29.5 35C23 32 20 23 20 13Z', 0.7),
    slab(alt('k', 's'), 'M20 47H44L47 55H17Z', 2), m(alt('g', 'd'), rr(25, 49, 14, 4, 1)),
  ),
  recent: () => G(
    shadow(24, 60),
    m('s', cir(32, 31, 27), 'br'), f('@bi', cir(32, 31, 23)),
    f('@w', cir(32, 31, 21)), f('@ad', cir(32, 31, 21), 0.5),
    f('@g', 'M32 31V12A19 19 0 0 1 48.5 40.5Z', 0.9),
    l('#56616a', 'M32 13V16.5M50 31H46.5M32 49V45.5M14 31H17.5', 2.6),
    l('#141b20', 'M32 31V17.5M32 31L41.5 36.5', isSmall() ? 4.6 : 3.6), f('#141b20', cir(32, 31, 3.4)), f('#b9d98a', cir(31.5, 30.4, 1.3)),
    gloss('M13.5 27C14 17 22 11.5 32 11.5S50 17 50.5 27C44 21.5 20 21.5 13.5 27Z', 0.75),
  ),
  disc: () => G(
    shadow(24, 60),
    m('s', cir(32, 31, 27) + cir(32, 31, 4, true), 'br'),
    ...['#ff8f7a', '#ffd95e', '#9be35a', '#5cc8f5', '#a88cf0'].map((c, i) => f(c, band(32, 31, 10.5, 26, -88 + i * 13, -74 + i * 13) + band(32, 31, 10.5, 26, 92 + i * 13, 106 + i * 13), 0.6)),
    f('#fff', band(32, 31, 10.5, 26, 176, 214) + band(32, 31, 10.5, 26, -4, 34), 0.65),
    l('#5d6871', cir(32, 31, 22), 0.7, 0.35), l('#5d6871', cir(32, 31, 17), 0.7, 0.3),
    m('g', cir(32, 31, 10) + cir(32, 31, 4.5, true)), gloss(band(32, 31, 5.5, 9.5, 185, 355)),
  ),
  friends: () => G(
    shadow(27, 58),
    person('s', 's', 'translate(44 25) scale(.88)'),
    person('g', 'g', 'translate(23 30)'),
  ),
  profile: () => G(
    shadow(26, 60),
    slab('s', rr(6, 4, 52, 50, 8), 3, 'br'), m(alt('g', 'd'), rr(12, 10, 40, 38, 4)),
    f('#1d3a06', 'M14 48C14 36 21 33 32 33S50 36 50 48Z', 0.5),
    f('@w', 'M16 48C16 37.5 22 34.5 32 34.5S48 37.5 48 48Z'),
    m('g', cir(32, 24.5, 9), 'so'), f('@gl', ell(32, 20.5, 6, 3.8)),
    gloss('M12 14A4 4 0 0 1 16 10H48A4 4 0 0 1 52 14V25C42 30 22 30 12 25Z', 0.5),
  ),
  messages: () => G(
    shadow(27, 59),
    slab('w', rr(5, 13, 54, 38, 4), 3), f('@ad', 'M6 50L27 31H37L58 50C56 51.5 8 51.5 6 50Z', 0.55),
    l('#7d8993', 'M7 49L26 32M57 49L38 32', 1.2, 0.8),
    m('w', 'M7 13H57C59 13 59.5 15 58 16.5L36 35C33.5 37 30.5 37 28 35L6 16.5C4.5 15 5 13 7 13Z'),
    gloss('M9 14.5H55L46 22H18Z'),
    ball(alt('g', 'd'), 32, 34, 8.5),
  ),
  bell: () => G(
    shadow(21, 60),
    ball('a', 32, 50, 6.5), tube('a', 'M28 9C28 3 36 3 36 9', 3.5),
    m('a', 'M32 8C21 8 17.5 17 17 28C16.6 37 13 40 10 44H54C51 40 47.4 37 47 28C46.5 17 43 8 32 8Z'),
    f('@hs', 'M32 8C21 8 17.5 17 17 28C16.6 37 13 40 10 44H54C51 40 47.4 37 47 28C46.5 17 43 8 32 8Z', 0.6),
    m('a', rr(7, 42, 50, 7, 3.5)), gloss(rr(9, 43, 46, 2.6, 1.3)),
    f('#fff', 'M22.5 34C21.5 22 24 13 31 11C27.5 17 26.5 25 27.5 34C27.5 37 22.5 37 22.5 34Z', 0.8),
  ),
  globe: () => G(
    shadow(23, 60),
    m('b', cir(32, 31, 27), 'bo'),
    f(alt('@g', '#4a4a4a'), 'M11 20C15 12 23 6.5 31 6C34 8.5 30 11 31.5 14C28.5 16 27 20 23 21C22 25.5 18 25 16 29C12 29 9 25 11 20ZM22 32C27 30.5 34 33 35 38C34.5 43 30 47 28 54C24 51.5 23 46 21.5 42C19 39 19 34 22 32ZM40 14C46 11 51 16 54 22C57 29 56.5 36 53.5 40C49.5 38 50 32 46 32C41 31 36.5 27 36.5 22C36.5 18 38 15 40 14Z'),
    l('#fff', `${ell(32, 31, 12, 26.5)}M32 4.5V57.5M5.2 30Q32 38 58.8 30M10.5 15.5Q32 22 53.5 15.5M9.5 45Q32 53 54.5 45`, 1.1, 0.35),
    f('@ca', ell(32, 49, 17, 7.5), 0.8), gloss(ell(32, 17.5, 19, 11)),
  ),
  store: () => G(
    shadow(28, 60),
    slab('s', rr(5, 52, 54, 4, 1.5), 2), m('w', rr(10, 24, 44, 28, 1)), f('@ad', 'M10 24H54V34H10Z', 0.4),
    m(alt('b', 'd'), rr(14.5, 34, 11, 18, 1)), m('b', rr(33, 34, 16, 10.5, 1)), gloss(rr(14.5, 34, 11, 8, 1), 0.7), gloss(rr(33, 34, 16, 5, 1), 0.7),
    m(alt('g', 'd'), 'M13 7H51L60 24A5.6 5.6 0 0 1 48.8 25A5.6 5.6 0 0 1 37.6 25A5.6 5.6 0 0 1 26.4 25A5.6 5.6 0 0 1 15.2 25A5.6 5.6 0 0 1 4 24Z'),
    f('@w', 'M20.6 7H28.2L26.4 25A5.6 5.6 0 0 1 15.2 25ZM35.8 7H43.4L48.8 25A5.6 5.6 0 0 1 37.6 25Z'),
    f('@ad', 'M6.5 19H57.5L60 24A5.6 5.6 0 0 1 48.8 25A5.6 5.6 0 0 1 37.6 25A5.6 5.6 0 0 1 26.4 25A5.6 5.6 0 0 1 15.2 25A5.6 5.6 0 0 1 4 24Z', 0.7),
    gloss('M13 7H51L55 14.5C40 17.5 24 17.5 9 14.5Z', 0.6),
  ),
  tag: () => G(
    shadow(20, 60, 30),
    tube('s', 'M46.5 17C46 7 55 2.5 59 6.5S57 17.5 46.5 17', 2),
    slab('g', `M30 8H51C54 8 56 10 56 13V33L33 55.5C31 57.5 28.5 57.5 26.5 55.5L7.5 37C5.5 35 5.5 32.5 7.5 30.5Z${cir(46.5, 17.5, 4.2, true)}`, 2.5),
    gloss('M30.5 9.5H40L42 13C40 25 24 32 9.5 31Z', 0.75),
    l('#fff', 'M22 36L33 25M28 42L39 31', 4, 0.92),
  ),
  star: () => G(
    shadow(21, 60),
    slab('a', poly(32, 32, [27, 12.5, 27, 12.5, 27, 12.5, 27, 12.5, 27, 12.5]), 2.5),
    f('#fff', 'M32 32L32 5L39.3 21.9ZM32 32L57.7 23.7L43.9 35.9ZM32 32L47.9 53.8L32 44.5ZM32 32L16.1 53.8L20.1 35.9ZM32 32L6.3 23.7L24.7 21.9Z', 0.28),
    f('#8a4b00', 'M32 32L57.7 23.7L39.3 21.9ZM32 32L47.9 53.8L43.9 35.9ZM32 32L16.1 53.8L32 44.5Z', 0.2),
    gloss('M32 6L39 22.5L56 24C48 30 16 30 8 24L25 22.5Z', 0.8),
  ),
  chart: () => G(
    shadow(27, 60),
    slab('s', rr(5, 49, 54, 5, 2), 3),
    ...([['b', 9.5, 32], ['a', 25.5, 20], ['g', 41.5, 7]] as [Mat, number, number][]).map(([c, x, y]) =>
      G(m(c, rr(x, y, 13, 49 - y, 2)), f('@hs', rr(x, y, 13, 49 - y, 2)), gloss(rr(x + 1.5, y + 1.2, 10, 4, 1.5), 0.8))),
  ),
  calendar: () => G(
    shadow(26, 60),
    slab('w', rr(7, 11, 50, 43, 5), 3), m(alt('g', 'd'), 'M12 11H52A5 5 0 0 1 57 16V24H7V16A5 5 0 0 1 12 11Z'), gloss('M12 12H52A4 4 0 0 1 56 16V17.5H8V16A4 4 0 0 1 12 12Z', 0.8),
    f('#8d99a3', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (i === 6 ? '' : rr(12.5 + (i % 4) * 10.7, 28.5 + ((i / 4) | 0) * 8, 7, 5, 1))).join('')),
    m(alt('g', 'k'), rr(33.2, 35.7, 8.5, 7, 1.5)),
    m('s', rr(17, 5, 5.5, 11, 2.7)), m('s', rr(41.5, 5, 5.5, 11, 2.7)),
  ),
  download: () => G(
    shadow(27, 60),
    slab('s', 'M5 36H15L19 45H45L49 36H59V51C59 53 57.5 54.5 55.5 54.5H8.5C6.5 54.5 5 53 5 51Z', 2.5),
    f('@ad', 'M19 45H45L49 36H59V40H51L47 49H17L13 40H5V36H15Z', 0.35),
    slab('g', 'M24 5H40V22H51L32 42L13 22H24Z', 2),
    gloss('M25 6H39V22.5C39 24 25 24 25 22.5Z'), f('#fff', 'M16 23.5H48L45 27C38 25.5 26 25.5 19 27Z', 0.4),
  ),
  music: () => G(
    shadow(23, 60, 30),
    m('g', `M21 15C21 12.5 22 11.5 24 11L51 5.5C53.5 5 55 6.5 55 9V44H47.5V20.5L28.5 24.5V52H21Z`),
    gloss('M23 14.5L53 8.3V12.5L23 18.7Z'),
    T('rotate(-20 19 51)', m('g', ell(19, 50, 10, 7.5), 'go'), gloss(ell(19, 47, 6.5, 3))),
    T('rotate(-20 45 43)', m('g', ell(45, 43, 10, 7.5), 'go'), gloss(ell(45, 40, 6.5, 3))),
  ),
  picture: () => G(
    shadow(27, 60),
    T('rotate(9 32 32)', m('s', rr(8, 8, 50, 40, 2))),
    T('rotate(-4 32 32)', slab('w', rr(5, 13, 52, 41, 2), 2), f('#2b363e', rr(9, 17, 44, 32, 1)), f('@c', rr(10, 18, 42, 30, 0.5)),
      f('@ao', cir(41, 26.5, 4.8)), f('@b', 'M10 40L22 27L32 38L38 33L52 43V48H10Z'), f('@g', 'M10 43C18 35 30 38 36 42C42 39 48 38 52 40V48H10Z'),
      gloss('M10 18H52V22C40 24 22 30 10 36Z', 0.55)),
  ),
  video: () => T('translate(1.6 3.4) scale(.95)',
    shadow(27, 60),
    slab(alt('k', 's'), rr(6, 25, 52, 30, 3.5), 2), m('w', rr(6, 22, 52, 9, 1.5)),
    f('#10161a', 'M8 31L14 22H22L16 31ZM24 31L30 22H38L32 31ZM40 31L46 22H54L48 31Z'),
    T('rotate(-15 8 21)', m('w', rr(6, 12, 52, 9, 1.5)), f('#10161a', 'M14 21L8 12H16L22 21ZM30 21L24 12H32L38 21ZM46 21L40 12H48L54 21Z'), gloss(rr(7, 12.5, 50, 3, 1), 0.6)),
    ball('s', 10.5, 21.5, 2.6), m(alt('g', 'd'), 'M27 35.5L40 43L27 50.5Z'), gloss('M8 33H56V38C40 41 24 41 8 38Z', 0.28),
  ),
  settings: () => G(
    shadow(24, 60),
    slab('s', gear(32, 30, 20, 26.5, 8) + cir(32, 30, 8, true), 3),
    f('@bi', cir(32, 30, 16.5) + cir(32, 30, 8, true)), f('@s', cir(32, 30, 15) + cir(32, 30, 8, true)),
    gloss('M14 26C14 18 22 12 32 12S50 18 50 26C44 20 20 20 14 26Z', 0.8),
    ball(alt('g', 'd'), 32, 30, 9),
  ),
  display: () => G(
    shadow(22, 60), m('s', 'M26 45H38L40 54H24Z'), m('s', rr(15, 53, 34, 5, 2.5)),
    m('s', rr(4, 7, 56, 40, 5), 'br'), f('#10161a', rr(7.5, 10.5, 49, 31, 2)), f('@c', rr(9, 12, 46, 28, 1)),
    f('@g', 'M9 34C20 26 32 38 55 27V39A1 1 0 0 1 54 40H10A1 1 0 0 1 9 39Z'),
    gloss('M9 12H55V18C38 19 24 24 9 31Z', 0.65), f('#86ca2b', cir(32, 44.3, 1.5)),
  ),
  sound: () => G(
    speaker(), tube('g', arc(29, 32, 17, -36, 36), 4.5), tube('g', arc(29, 32, 28, -40, 40), 5),
  ),
  mute: () => G(speaker(), tube('r', 'M42.5 24.5L57.5 39.6M57.5 24.5L42.5 39.6', 6)),
  brightness: () => G(
    shadow(18, 61),
    m('a', [0, 1, 2, 3, 4, 5, 6, 7].map((i) => poly(32, 31, i % 2 ? [25, 10, 10] : [28.5, 11, 11], -90 + i * 45)).join('')),
    ball('a', 32, 31, 14.5),
  ),
  buttons: () => G(
    shadow(25, 60),
    m('s', cir(32, 31, 28), 'br'), f('@s', cir(32, 31, 24.5)),
    ball(alt('a', 'd'), 32, 16.5, 8), ball(alt('r', 'd'), 46.5, 31, 8), ball(alt('g', 'd'), 32, 45.5, 8), ball(alt('b', 'd'), 17.5, 31, 8),
  ),
  palette: () => G(
    shadow(26, 59),
    slab('w', `M32 7C16 7 5 17 5 30C5 43 15 53 27 53C34 53 33.5 48.5 31.5 45.5C29.5 42 32 38.5 37 38.5H47C54 38.5 59 34.5 59 27.5C59 16 47 7 32 7Z`, 2.5),
    gloss('M32 9C19 9 9 16.5 7.5 27C18 19 46 19 56.5 26C56 16 45 9 32 9Z', 0.8),
    ...([['r', 15.5, 30], ['a', 23.5, 17.5], ['g', 37.5, 15.5], ['b', 49, 24], ['p', 19.5, 42.5]] as ['r', number, number][]).map(([c, x, y]) => ball(alt(c, 'd'), x, y, 4.8)),
  ),
  power: () => G(
    shadow(24, 60),
    m('s', cir(32, 31, 27), 'br'), f('@bi', cir(32, 31, 23.5)), f('@so', cir(32, 31, 22)),
    gloss(ell(32, 19.5, 16, 8.5)),
    tube(alt('g', 'k'), `${arc(32, 32, 12, -52, 232)}M32 16.5V29`, alt(5.5, 5)),
  ),
  sleep: () => G(
    shadow(20, 60, 28),
    slab('b', 'M37 6C27 10 21.5 19 23 29.5C24.5 40 34 47.5 45 46.5C49 46 52.5 44.5 55.5 42C51 51 42 56 32 55.5C17 54.5 6 42.5 7 28.5C8 15 21 4.5 37 6Z', 2),
    gloss('M31 8C22 12 17.5 20 18.5 31C15 31 11 30 9 28.5C10 17 19 9 31 8Z', 0.8),
    m('a', poly(46, 19, [10.5, 4, 10.5, 4, 10.5, 4, 10.5, 4])), isSmall() ? null : m('a', poly(53.5, 33.5, [5, 2, 5, 2, 5, 2, 5, 2])),
  ),
  restart: () => G(
    shadow(23, 60),
    slab('g', `${band(31, 34, 13.5, 22.5, -24, 266)}M28 3.5L46 16L28 28.5Z`, 2.5),
    gloss(band(31, 34, 18, 21.5, 165, 262), 0.75), gloss('M29.5 7L41.5 15.5L29.5 18Z', 0.7),
    f('@ca', ell(31, 52.5, 14, 3.5)),
  ),
  home: () => G(
    shadow(27, 60),
    m('s', rr(43, 9, 8, 16, 1)), slab('w', HOUSE, 2), f('@ad', 'M12 29L32 12L52 29V38L32 21L12 38Z', 0.5),
    m(alt('b', 'd'), rr(27, 36, 10.5, 20, 1.5)), gloss(rr(28, 37, 8.5, 8, 1)),
    m('g', 'M32 5L60 29.5L55 35.5L32 15.5L9 35.5L4 29.5Z'), gloss('M32 6.5L57 28.5L54.5 30L32 10.5L9.5 30L7 28.5Z', 0.8),
  ),
  'steam-menu': () => G(
    panelScreen(), gloss('M34 15H52A3 3 0 0 1 55 18V25C48 28 40 29 34 29Z', 0.5),
    m('s', rr(7, 13, 26, 36, 3)),
    m(alt('g', 'k'), rr(10.5, 17, 19, 7, 1.5)), f('#5d6871', rr(10.5, 28, 19, 5.5, 1) + rr(10.5, 37.5, 19, 5.5, 1)),
  ),
  'quick-menu': () => G(
    panelScreen(), gloss('M12 15H36V29C28 29 18 28 9 25V18A3 3 0 0 1 12 15Z', 0.5),
    m('s', rr(35, 13, 22, 36, 3)),
    ...[20.5, 31, 41.5].map((y) => (isPale() ? f('#333', cir(46, y, 3.8)) : isSmall() ? G(f('#1d3a06', cir(46, y, 4.8)), f('@go', cir(46, y, 3.8)), f('#fff', ell(46, y - 1.5, 2, 1), 0.7)) : ball('g', 46, y, 3.7))),
  ),
  plug: () => T('translate(1.6 4) scale(.94)',
    shadow(18, 60, 30),
    T('rotate(38 32 32)',
      tube('k', 'M32 48C32 56 31 60 24 63', 5), m('s', rr(20, 0, 6.5, 18, 2)), m('s', rr(37.5, 0, 6.5, 18, 2)),
      m('g', 'M13 16H51V29C51 38 44 43 38 45V51H26V45C20 43 13 38 13 29Z'), f('@hs', 'M13 16H51V29C51 38 44 43 38 45V51H26V45C20 43 13 38 13 29Z', 0.6),
      m('s', rr(11, 14, 42, 6, 2))),
  ),
  search: () => G(
    shadow(20, 60, 36),
    T('rotate(45 25 25)', m('s', rr(43, 21.5, 8, 7, 1)), m('g', rr(48, 19, 22, 12, 4)), f('#fff', rr(50, 20.5, 18, 3.5, 1.7), 0.65)),
    m('s', cir(25, 25, 21), 'br'), f('@bi', cir(25, 25, 17.5)), f('#0f4d78', cir(25, 25, 16)), f('#d3f0fb', cir(25, 25.5, 15)), alt(f('@bo', cir(25, 25.5, 15), 0.45), f('#444', cir(25, 25.5, 15), 0.7)),
    f('@ca', ell(26, 34, 12, 6.5)), gloss('M10.5 25C11 15.5 17 10.5 25 10.5S39 15.5 39.5 22C33 17.5 18 18.5 10.5 25Z'),
  ),
  folder: () => G(
    shadow(27, 60),
    m('a', 'M5 14C5 11.5 6 10.5 8.5 10.5H23L28 16H54C56.5 16 57.5 17 57.5 19.5V50H5Z'), f('@ad', 'M5 18H57.5V50H5Z', 0.5),
    T('rotate(-3 32 32)', m('w', rr(10, 15, 43, 30, 1.5)), l('#8d99a3', 'M15 20.5H40', 1.6)),
    slab('a', 'M5 25H59C60.5 25 61 26 60.8 27.5L57.5 51C57.2 53 56 54 54 54H10C8 54 6.8 53 6.5 51L3.2 27.5C3 26 3.5 25 5 25Z', 2),
    gloss('M5.5 26.5H58.5L57.5 35C40 39 24 39 6.5 35Z', 0.7), m(alt('g', 'd'), rr(38, 42, 14, 6, 1.5)),
  ),
  info: () => G(
    shadow(23, 60), ball(alt('b', 's'), 32, 31, 27),
    m(alt('b', 'k'), `${cir(32, 17.5, 4.5)}M25.5 26H36V43H39.5V48.5H25V43H28.5V31.5H25.5Z`, alt('w', 'k')),
  ),
  play: () => transport('M25 18.5L45 31L25 43.5Z'),
  pause: () => transport(rr(22, 20, 7.5, 22, 1) + rr(34.5, 20, 7.5, 22, 1)),
  next: () => transport(NEXT),
  previous: () => G(shadow(24, 60), T(MIRROR, transport(NEXT))),
  battery: () => G(
    shadow(27, 55),
    m('s', rr(55, 24, 6, 14, 2)), slab('s', rr(3, 14, 52, 34, 7), 3), f('@bi', rr(7, 18, 44, 26, 4)), f('@k', rr(8, 19, 42, 24, 3)),
    ...[10.5, 23.5, 36.5].map((x) => G(f('@g', rr(x, 21.5, 11, 19, 1.5)), f('@hs', rr(x, 21.5, 11, 19, 1.5), 0.5))),
    gloss('M10 16H48C51 16 53 18 53 21V28C36 31 22 31 5 28V21C5 18 7 16 10 16Z', 0.6),
  ),
  check: () => G(
    shadow(21, 60),
    slab('g', 'M6 33L15.5 23.5L26 34L48 8L58 16.5L27 53.5Z', 3),
    gloss('M48.5 10.5L55.5 16.5L27 49.5L25 46.5L27 38Z', 0.6), gloss('M8.5 33L15.5 26L24.5 35L22 41Z', 0.6),
  ),
  lock: () => G(
    shadow(23, 60),
    tube('s', 'M19 32V20C19 3.5 45 3.5 45 20V32', 7),
    slab('a', rr(10, 28, 44, 27, 5), 2), f('@hs', rr(10, 28, 44, 27, 5), 0.5), gloss(rr(12, 29.5, 40, 9, 4), 0.75),
    m('a', cir(32, 41.5, 7), 'bi'), f('#141b20', 'M32 36.5A3.4 3.4 0 0 1 34 42.7L35.2 47.5H28.8L30 42.7A3.4 3.4 0 0 1 32 36.5Z'),
  ),
  console: () => G(
    shadow(28, 55),
    m('d', 'M7 15C9 10 17 10.5 19 14ZM57 15C55 10 47 10.5 45 14Z'),
    slab(alt('k', 'w'), 'M12 13.5H52C58 13.5 61.5 18 61.5 26V40C61.5 47 59 49.5 55 49.5C51 49.5 50 47 46 47H18C14 47 13 49.5 9 49.5C5 49.5 2.5 47 2.5 40V26C2.5 18 6 13.5 12 13.5Z', 2),
    f('#000', rr(15, 16.5, 34, 26, 2)), f('@c', rr(16.5, 18, 31, 23, 1)), f('@g', 'M16.5 34C24 28 33 38 47.5 30V41H16.5Z'), gloss('M16.5 18H47.5V23C36 23.5 26 27 16.5 32Z', 0.65),
    ball(alt('s', 'd'), 9, 23, 4), ball(alt('s', 'd'), 55, 23, 4),
    f(alt('#c4ccd2', '#333'), 'M7.6 31.5h2.8v2.6h2.6v2.8h-2.6v2.6H7.6v-2.6H5v-2.8h2.6z'),
    f('#f7b52c', cir(55, 32, 1.7)), f('#e03a28', cir(58.3, 35.4, 1.7)), f('#8ed03a', cir(55, 38.8, 1.7)), f('#4aa3dc', cir(51.7, 35.4, 1.7)),
  ),
};

export const ICON_NAMES = Object.keys(ART) as IconName[];

const frame = (w: number, h: number, box: string, dim: boolean | undefined, art: El, style?: React.CSSProperties): El => (
  <svg width={w} height={h} viewBox={box} aria-hidden="true" focusable="false" style={{ display: 'block', flex: 'none', overflow: 'visible', opacity: dim ? 0.42 : undefined, ...style }}>{art}</svg>
);

/** Mount once, near the root. Zero-sized rather than hidden: gradients inside display:none do not resolve. */
export function IconDefs(): React.ReactElement {
  return <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}><defs>{defList()}</defs></svg>;
}

/** `full`: coloured plastic. `pale`: near-white mouldings shaded with the inherited CSS `color`, for list rows. */
export function Icon(p: { name: IconName; size?: number; dim?: boolean; tone?: 'full' | 'pale'; style?: React.CSSProperties }): React.ReactElement {
  const s = p.size || 32;
  return frame(s, s, '0 0 64 64', p.dim, draw(p.name, s, ART[p.name] || ART.info, p.tone === 'pale'), p.style);
}

// ---------------------------------------------------------------- pad buttons
type Btn = 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'menu' | 'view' | 'dpad' | 'guide' | 'quick';
const DISC = cir(32, 32, 27.5), PILL = rr(4, 12, 88, 40, 20), BUMPER = 'M9 50V30C9 19 17 12 30 12H81C85 12 88 15 88 19V44C88 48 86 50 82 50Z';
const CROSS = 'M25 12H39V25H52V39H39V52H25V39H12V25H25Z';
const L = 'V42.5H45', B = 'M54 21.5V42.5H62C70 42.5 70 32 62 32H54M61.5 32C68.5 32 68.5 21.5 61.5 21.5H54';
/** Outline and glyph strokes; letters are drawn, never typeset. */
const PAD: Record<Btn, [shape: string, glyph: string]> = {
  a: [DISC, 'M20.5 45L32 18L43.5 45M25 37H39'],
  b: [DISC, 'M24 18.5V44.5H33.5C43.5 44.5 43.5 31 33.5 31H24M33 31C41.5 31 41.5 18.5 33 18.5H24'],
  x: [DISC, 'M22 18.5L42 44.5M42 18.5L22 44.5'],
  y: [DISC, 'M21 18.5L32 32.5L43 18.5M32 32.5V45'],
  lb: [BUMPER, 'M32 21.5' + L + B], rb: [BUMPER, 'M28 42.5V21.5H37C45 21.5 45 32.5 37 32.5H28M37 32.5L43 42.5' + B],
  menu: [DISC, 'M22 24H42M22 32H42M22 40H42'], view: [DISC, 'M28 21.5H42.5V34.5M21.5 28.5H35.5V41.5H21.5Z'],
  dpad: [DISC, ''], guide: [PILL, ''], quick: [PILL, 'M28 32H28.01M48 32H48.01M68 32H68.01'],
};
const FLIP = 'matrix(-1 0 0 1 96 0)';
const pill = (inner: El): El => G(m('s', PILL), f('@bi', rr(8, 16, 80, 32, 16), 0.55), f('@s', rr(9.5, 17.5, 77, 29, 14.5)), gloss(rr(14, 18.5, 68, 11, 5.5), 0.8), inner);

function padArt(btn: Btn): El {
  const [shape, glyph] = PAD[btn], w = isSmall() ? 7 : 6;
  const mark = { a: 'g', b: 'r', x: 'b', y: 'a' }[btn as 'a'] as 'g' | undefined;
  if (mark) return G(ball(mark, 32, 32, 27.5, btn === 'a' ? 'gv' : undefined), T('translate(0 1.3)', l('#fff', glyph, w, 0.4)), l('#0b1210', glyph, w, 0.92));
  if (btn === 'lb' || btn === 'rb') {
    const body = G(m('s', shape), gloss('M12 29C13 20 20 14 30 14H81C84 14 86 16 86 19V26C60 31 34 31 12 29Z', 0.9));
    return G(btn === 'rb' ? T(FLIP, body) : body, T('translate(0 1.2)', l('#fff', glyph, 6, 0.9)), l('#29323a', glyph, w - 0.4));
  }
  if (btn === 'guide') return pill(T('translate(27.5 11) scale(.64)', sphereArt()));
  if (btn === 'quick') return pill(G(ball('g', 28, 32, 6), ball('g', 48, 32, 6), ball('g', 68, 32, 6)));
  if (btn === 'dpad') return G(m('s', DISC, 'br'), f('@bi', cir(32, 32, 24.5)), m('k', CROSS), gloss('M26.5 13.5H37.5V25H26.5ZM13.5 26.5H50.5V30H13.5Z', 0.55),
    f('#dfe6ea', 'M32 15L35.5 20H28.5ZM32 49L35.5 44H28.5ZM15 32L20 28.5V35.5ZM49 32L44 28.5V35.5Z'));
  return G(m('s', DISC), f('@bi', cir(32, 32, 23.5), 0.7), ball('k', 32, 32, 21.5), l('#fff', glyph, w - 2));
}
/** Inactive: a flat, colourless, see-through disc with a grey letter. */
function padDim(btn: Btn): El {
  const [shape, glyph] = PAD[btn], c = '#50595c';
  const disc = G(f('#f3f6f5', shape, 0.56), l('#fff', shape, 1.6, 0.35));
  return G(btn === 'rb' ? T(FLIP, disc) : disc,
    btn === 'dpad' ? f(c, CROSS, 0.8) : btn === 'guide' ? T('translate(48 32) scale(.6)', f(c, cir(0, 0, 27), 0.3), blades(c)) : l(c, glyph, btn === 'quick' ? 11 : btn === 'menu' || btn === 'view' ? 4.6 : isSmall() ? 6.4 : 5.6, 0.85));
}

export function PadButton(p: { btn: Btn; size?: number; dim?: boolean }): React.ReactElement {
  const s = p.size || 26, wide = PAD[p.btn][0] === PILL || PAD[p.btn][0] === BUMPER;
  const art = draw(`pad-${p.btn}${p.dim ? '-dim' : ''}`, s, () => (p.dim ? padDim(p.btn) : padArt(p.btn)));
  // Bumpers and pills use a 96x64 box so their height sits level with the round buttons.
  return wide ? frame(Math.round(s * 1.5), s, '0 0 96 64', false, art) : frame(s, s, '0 0 64 64', false, art);
}

// ---------------------------------------------------------------- emblem
/** Groove between two blades, drawn around 0,0: leaves the hub on a tangent and sweeps a third of a turn. */
const GROOVE = `M${at(8.2, 0)}A17.5 17.5 0 0 1 ${at(28.4, 98)}A24 24 0 0 0 ${at(8.2, 30)}Z`;
const each = (fn: () => El): El => G(...[0, 90, 180, 270].map((a) => T(`rotate(${a})`, fn())));
/** Flat pinwheel mark. */
function blades(c: string): El { return each(() => f(c, GROOVE)); }
/** Silver sphere cut into four curved blades around a hub, with green light coming out of the cuts. */
function orbArt(): El {
  return G(
    m('s', cir(32, 32, 29), 'so'), f('@br', cir(32, 32, 28), 0.45), f('@ca', ell(32, 50, 17, 7)),
    <g transform="translate(32 32)"><g>
      {f('#8fe21a', cir(0, 0, 14), 0.28)}
      {each(() => T('rotate(-13)', f('#4a565f', GROOVE, 0.3)))}{each(() => T('rotate(-6)', f('#4a565f', GROOVE, 0.3)))}
      {each(() => l('#7ddc10', GROOVE, 5, 0.3))}<g transform="translate(.7 1)">{each(() => l('#fff', GROOVE, 1.8, 0.9))}</g>{each(() => l('#1f3d08', GROOVE, 1.7))}
      {f('#1f3d08', cir(0, 0, 10))}{f('#a6ee2e', cir(0, 0, 9))}
      {each(() => G(f('#8ee01c', GROOVE), l('#f3ffc4', `M${at(9, 15)}A20 20 0 0 1 ${at(24, 85)}`, 1.4, 0.95)))}
      {f('#1f3d08', cir(0, 0, 7))}
    </g></g>,
    f('@so', cir(32, 32, 6)), f('#fff', ell(31, 29.6, 2.8, 1.7), 0.9),
    gloss('M8 28C9.5 14.5 19.5 6 32 6S54.5 14.5 56 28C47 20 17 20 8 28Z', 0.6),
  );
}
/** The X sphere: four curved cuts that let the green light out. */
const CUTS = 'M12.6 9.8C19.4 8.1 26.2 10.3 31.3 14.3C36.4 10.3 43.3 8.1 50.1 9.8C45.8 12.4 41.6 16.2 38 20.5C45.8 28.6 52.2 39.7 54.2 50.8C48.4 40.5 40.7 32 31.3 25.4C22.8 32 15.1 40.5 9.6 50.8C11.3 39.7 16.8 28.6 25 20.5C21.1 16.2 16.8 12.4 12.6 9.8Z';
function sphereArt(): El {
  return G(
    f('#0c1a0a', cir(32, 32, 31), 0.34), f('#33452f', cir(32, 32, 29.6)), f('@xs', cir(32, 32, 28.8)), f('@ca', ell(25, 23, 12, 11), 0.9), f('@ca', ell(35, 55, 17, 5), 0.8),
    l('#1d5512', CUTS, 2.6, 0.75), f('@xg', CUTS), l('#fbffd8', 'M29 27.6C22.4 33 16.4 39.4 12 46.4M33.8 27.6C41 33 47 39.6 51.6 46.6', 1.3, 0.62), f('@ca', ell(31.4, 23, 6.5, 5.5)),
    gloss('M9 25C11.5 13.5 20.5 6.6 32 6.6S52.5 13.5 55 25C46 17.5 18 17.5 9 25Z', 0.3),
  );
}
/** Which emblem the orb shows. */
export const Brand = React.createContext<'xbox' | 'plain'>('xbox');
const emblem = (brand: 'xbox' | 'plain') => (brand === 'xbox' ? sphereArt() : orbArt());
export function Orb(p: { size?: number }): React.ReactElement {
  const s = p.size || 48, brand = React.useContext(Brand);
  return frame(s, s, '0 0 64 64', false, draw(`orb-${brand}`, s, () => emblem(brand)));
}

// ---------------------------------------------------------------- ring light
/** Arc start angles by quadrant: 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right. */
const QUAD = [180, 270, 90, 0];
/** `level` fills clockwise from the top. */
const CLOCK = [1, 3, 2, 0];
/** Dark ring of four segments split by a cross-shaped gap, our emblem in the middle. */
export function RingLight(p: { size?: number; quadrant?: 0 | 1 | 2 | 3; level?: number }): React.ReactElement {
  const brand = React.useContext(Brand), s = p.size || 64, gap = 9, span = 90 - gap * 2;
  const lit = (q: number) => (p.level === undefined ? (p.quadrant === q ? 1 : 0) : Math.max(0, Math.min(1, p.level * 4 - CLOCK.indexOf(q))));
  return frame(s, s, '0 0 64 64', false, G(
    draw('ring-base', s, () => G(
      f('#0b0e0c', cir(32, 32, 31.5)), l('#fff', cir(32, 32, 30.8), 0.9, 0.22),
      ...QUAD.map((a) => G(f('#5f6764', band(32, 32, 22, 29.4, a + gap, a + 90 - gap)), f('#8e9693', band(32, 32, 27, 28.8, a + gap + 1, a + 89 - gap), 0.75))),
    )),
    ...QUAD.map((a, q) => {
      const v = lit(q), b = a + gap + span * v;
      if (v <= 0) return null;
      return G(l('#46f03c', band(32, 32, 23, 28.4, a + gap + 1.5, b), 4.5, 0.35), f('#2fce2c', band(32, 32, 22, 29.4, a + gap, b)), f('#6dfa58', band(32, 32, 23.6, 28.4, a + gap, b)), f('#e2ffd2', band(32, 32, 26, 27.6, a + gap, b), 0.85));
    }),
    draw(`ring-cap-${brand}`, s, () => T('translate(12.8 12.8) scale(.6)', emblem(brand))),
  ));
}
