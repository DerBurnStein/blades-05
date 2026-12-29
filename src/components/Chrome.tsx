// Pieces that sit on every screen: gamercard, button legend and the sign-in toast.
import * as React from 'react';
import { useState } from 'react';
import type { Btn, HomeApi } from 'themehub/native';
import { Brand, Icon, PadButton, RingLight } from '../icons/icons';
import { LABEL_SETS } from '../config/theme';
import { avatarOf } from '../data/steam';

export function Avatar({ home }: { home: HomeApi }) {
  const src = avatarOf(home), [bad, setBad] = useState<string | null>(null);
  return <span className="b5-avatar">{src && src !== bad ? <img src={src} alt="" onError={() => setBad(src)}/> : <Icon name="person" size={70}/>}</span>;
}

const PITCH = 35, STARS = Array.from({ length: 5 }, (_, i) => 'M' + Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 6.7 : 15, a = (k * 36 - 90) * Math.PI / 180; return `${(i * PITCH + 15 + r * Math.cos(a)).toFixed(1)} ${(16 + r * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z').join('');
const Stars = ({ n }: { n: number }) => <svg className="b5-stars" width="174" height="32" viewBox="-1 0 174 32" role="img" aria-label={`${n} of 5 stars`}>
  <defs>{[0, 1, 2, 3, 4].map(i => <radialGradient key={i} id={`b5-star${i}`} gradientUnits="userSpaceOnUse" cx={i * PITCH + 15} cy="16.5" r="14"><stop offset=".1" stopColor="#e2d610"/><stop offset=".55" stopColor="#cdb600"/><stop offset="1" stopColor="#a07a00"/></radialGradient>)}</defs>
  <path d={STARS} fill="none" stroke="#fff" strokeOpacity=".34" strokeWidth="6" strokeLinejoin="round"/><path d={STARS} fill="#0000002e" stroke="#6b4a10" strokeWidth="2.6" strokeLinejoin="round" paintOrder="stroke"/>
  <g style={{ clipPath: `inset(0 ${(1 - (Math.floor(n) * PITCH + (n % 1) * 30) / 170) * 100}% 0 0)` }}>{STARS.split('Z').slice(0, 5).map((d, i) => <path key={i} d={d + 'Z'} fill={`url(#b5-star${i})`}/>)}</g></svg>;
/** Totals on the gamercard. */
export interface Card { score: number; rep: number; zone: string }
export const G = () => <b className="b5-g">G</b>;

/** Name bar, picture, stars, score and zone. */
export function GamerCard({ home, card, focused, onPick }: { home: HomeApi; card: Card; focused?: boolean; onPick?(): void }) {
  const score = LABEL_SETS[React.useContext(Brand)].score;
  return <section className="b5-card" data-focused={focused} aria-label="Gamercard" role={onPick && 'button'} onClick={onPick}>
    <header><span>{home.user}</span><Icon name="person" size={38}/></header>
    <div><Avatar home={home}/>
      <dl><dt>Rep</dt><dd className="b5-rep"><Stars n={card.rep}/></dd>
        <dt aria-label={`G${score}`}><G/>{score}</dt><dd>{card.score}</dd>
        <dt>Zone</dt><dd>{card.zone}</dd></dl></div>
  </section>;
}

export type LegendItem = { btn: 'a' | 'b' | 'x' | 'y'; label: string };
/** Y over X on the left, B over A on the right. Buttons that do nothing here stay as pale discs. */
export function Legend({ items, press }: { items: LegendItem[]; press(b: Btn): void }) {
  const cell = (btn: LegendItem['btn'], right?: boolean) => {
    const label = items.find(i => i.btn === btn)?.label, pad = <PadButton btn={btn} size={label ? 30 : 27} dim={!label}/>;
    return label ? <span data-btn={btn} role="button" aria-label={label} onClick={() => press(btn)}>{right && label}{pad}{!right && label}</span> : <span data-btn={btn} data-off="true" aria-hidden="true">{pad}</span>;
  };
  return <div className="b5-legend"><div>{cell('y')}{cell('x')}</div><div>{cell('b', true)}{cell('a', true)}</div></div>;
}

export const Toast = ({ open, title, text }: { open: boolean; title: string; text: string }) =>
  <div className="b5-toast" data-open={open} role="status" aria-hidden={!open}><RingLight size={56} quadrant={0}/><span>{title}<br/>{text}</span></div>;
