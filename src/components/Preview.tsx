// The right-hand column: emblem or artwork above a rule, plain text below it.
import * as React from 'react';
import type { Game } from 'themehub/native';
import { achievements, lastPlayed, playtime } from '../data/steam';
import { Art } from './Art';
import { Bar } from './RecessedList';

const facts = (game: Game) => {
  const a = achievements(game.appid);
  return { a, list: [['Last played', lastPlayed(game.lastPlayed)], ['Time played', playtime(game.playtime)], ...(a ? [['Achievements', `${a.unlocked} of ${a.total}`]] : []), ...(game.installed ? [] : [['Status', 'Not installed']])] };
};
export const Frame = ({ children }: { children: React.ReactNode }) => <div className="b5-frame">{children}<i className="b5-gloss"/></div>;

/** Artwork, name and what Steam knows about it. */
export function GamePreview({ game }: { game: Game }) {
  const { a, list } = facts(game);
  return <div className="b5-preview" key={game.appid}>
    <Frame><Art game={game} kinds={['hero', 'landscape', 'portrait']} className="b5-hero"/>
      {(game.art?.logo?.length ?? 0) > 0 && <Art game={game} kinds={['logo']} className="b5-logo" contain fallback={<span/>}/>}</Frame>
    <h2>{game.name}</h2>
    <dl>{list.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
    {a && <Bar value={a.unlocked / a.total} wide/>}
  </div>;
}

/** Text column; `head` is the drawing above the rule (the emblem on the blades). */
export function InfoPreview({ title, children, image, head }: { title?: string; children?: React.ReactNode; image?: string | null; head?: React.ReactNode }) {
  return <div className="b5-preview" key={title}>
    {image && <Frame><img className="b5-hero" src={image} alt="" decoding="async"/></Frame>}
    {head}
    {title && <h2>{title}</h2>}
    {children && <div className="b5-copy">{children}</div>}
  </div>;
}
export const BladeInfo = ({ emblem, title, children }: { emblem: React.ReactNode; title?: string; children: React.ReactNode }) =>
  <InfoPreview title={title} head={<><div className="b5-emblem-box">{emblem}</div><hr/></>}>{children}</InfoPreview>;
