// The dashboard's own lettering and the rings that ripple out of the store and live panels.
import * as React from 'react';
import { WORDMARK } from '../config/theme';
import { Brand, Orb } from '../icons/icons';
import { Xbox360, XboxLive } from './XboxMarks';

const TONES = { green: ['#1f4a08', '#a5e34a'], orange: ['#6d2504', '#ff8a2c'], silver: ['#444d51', '#e6eaeb'] } as const;
export type Tone = keyof typeof TONES;
/** Capitals drawn as a thin glowing outline; `inside` is what shows through them. */
export function Lettering({ children, tone, size, x = 0, y, anchor = 'start', length, inside }: { children: string; tone: Tone; size: number; x?: number; y: number; anchor?: 'start' | 'middle' | 'end'; length?: number; inside: string }) {
  const [rim, line] = TONES[tone], text = { x, y, fontSize: size, textAnchor: anchor, textLength: length, lengthAdjust: 'spacingAndGlyphs' as const, strokeLinejoin: 'round' as const };
  return <g className="b5-lettering">
    <text {...text} fill="none" stroke={rim} strokeOpacity=".7" strokeWidth={size * 0.17}>{children}</text>
    <text {...text} fill="none" stroke={line} strokeWidth={size * 0.118}>{children}</text>
    <text {...text} fill={inside} stroke={inside} strokeWidth={size * 0.028}>{children}</text>
    <text {...text} fill={rim} fillOpacity=".2">{children}</text>
  </g>;
}

export const Emblem = ({ inside }: { inside: string }) => <div className="b5-emblem"><Orb size={74}/>{React.useContext(Brand) === 'xbox' ? <Xbox360/> :
  <svg width="210" height="44" viewBox="0 0 210 44" aria-hidden="true"><Lettering tone="green" size={38} x={4} y={35} length={142} inside={inside}>{WORDMARK[0]}</Lettering><Lettering tone="silver" size={38} x={156} y={35} length={48} inside={inside}>{WORDMARK[1]}</Lettering></svg>}</div>;

/** The live panels' lettering: the Xbox LIVE logo, or two words in the same manner. */
export function TwoLine({ words, inside, width = 200 }: { words: string; inside: string; width?: number }) {
  if (React.useContext(Brand) === 'xbox') return <XboxLive width={width * 0.86}/>;
  const [a, ...rest] = words.toUpperCase().split(' '), b = rest.join(' ');
  return <svg width={width} height={width * 0.46} viewBox="0 0 200 92" aria-hidden="true">
    {b ? <><Lettering tone="green" size={40} x={100} y={37} anchor="middle" inside={inside}>{a}</Lettering><Lettering tone="orange" size={46} x={100} y={82} anchor="middle" length={Math.min(188, b.length * 28)} inside={inside}>{b}</Lettering></>
      : <Lettering tone="orange" size={48} x={100} y={62} anchor="middle" length={Math.min(190, a.length * 32)} inside={inside}>{a}</Lettering>}
  </svg>;
}

const RINGS = 7;
/** Rings that keep spreading from the left edge. Only transform and opacity move. */
export const Ripples = ({ moving, size, period = 9, color }: { moving: boolean; size: number; period?: number; color: string }) =>
  <div className="b5-ripples" data-moving={moving} aria-hidden="true" style={{ width: size, height: size, left: -size / 2, marginTop: -size / 2, color }}>
    {Array.from({ length: RINGS }, (_, i) => <i key={i} style={{ animationDuration: `${period}s`, animationDelay: `${(-period * (i + (i % 2) * 0.32)) / RINGS}s`, borderWidth: 4 + ((i * 5) % 4) }}/>)}
  </div>;
