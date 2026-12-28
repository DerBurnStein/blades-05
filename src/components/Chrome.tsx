// Pieces that sit on every screen: gamercard, button legend and the sign-in toast.
import * as React from 'react';
import { useState } from 'react';
import type { Btn, HomeApi } from 'themehub/native';
import { Brand, Icon, PadButton, RingLight } from '../icons/icons';
import { LABEL_SETS } from '../config/theme';
import { avatarOf } from '../data/steam';

function Avatar({ home }: { home: HomeApi }) {
  const src = avatarOf(home), [bad, setBad] = useState<string | null>(null);
  return <span className="b5-avatar">{src && src !== bad ? <img src={src} alt="" onError={() => setBad(src)}/> : <Icon name="profile" size={70}/>}</span>;
}

/** Name bar, picture and three totals. */
export function GamerCard({ home, score: total, unlocked, focused, onPick }: { home: HomeApi; score: number; unlocked: number; focused?: boolean; onPick?(): void }) {
  const score = LABEL_SETS[React.useContext(Brand)].score;
  return <section className="b5-card" data-focused={focused} aria-label="Gamercard" role={onPick && 'button'} onClick={onPick}>
    <header>{home.user}</header>
    <div><Avatar home={home}/>
      <dl><dt>Games</dt><dd>{home.library.games.length.toLocaleString()}</dd>
        <dt aria-label={`G${score}`}><b className="b5-g">G</b>{score}</dt><dd>{total.toLocaleString()}</dd>
        <dt>Achievements</dt><dd>{unlocked.toLocaleString()}</dd></dl></div>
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
