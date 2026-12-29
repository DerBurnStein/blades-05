// First page of the Guide: card, message buttons, two rows, music buttons and the console's own bar.
import * as React from 'react';
import type { Game, HomeApi } from 'themehub/native';
import { Art } from '../components/Art';
import { Avatar, G, type Card } from '../components/Chrome';
import { Lettering } from '../components/Emblem';
import { Xbox360 } from '../components/XboxMarks';
import { LABEL_SETS, WORDMARK } from '../config/theme';
import { statusOf } from '../data/steam';
import { KEYS } from '../icons/glyphs';
import { Brand, Icon, Orb, type IconName } from '../icons/icons';

/** Avatar, score and status; also stands above the other lists of the left panel. */
export function GuideCard({ home, card }: { home: HomeApi; card: Card }) {
  const score = LABEL_SETS[React.useContext(Brand)].score;
  return <section className="b5-g-box b5-g-card" aria-label="Gamercard"><Avatar home={home}/><dl>
    <dt aria-label={`G${score}`}><G/>{score}</dt><dd>{card.score} <G/></dd><dt>Status</dt><dd>{statusOf()}</dd></dl></section>;
}

export type Glyph = keyof typeof KEYS;

export interface GuideProps {
  home: HomeApi; card: Card; focus: string; pick(id: string): void;
  mail: { id: string; icon: IconName; label: string; count: number }[];
  music: { id: string; glyph: Glyph; label: string; dim?: boolean; on?: boolean }[]; track: string;
  /** The game that is running, on the bar in place of the logo. */ playing: { name: string; game: Game | null } | null;
}
export function GuideHome({ home, card, focus, pick, mail, music, track, playing }: GuideProps) {
  const brand = React.useContext(Brand), cell = (id: string, label: string, dim?: boolean) => ({ 'data-cell': id, role: 'button', 'aria-label': label, 'aria-selected': focus === id, 'data-dim': dim, onClick: () => pick(id) });
  return <>
    <GuideCard home={home} card={card}/>
    <section className="b5-g-box b5-g-mail"><h2>Messages</h2><div>{mail.map(m => <span key={m.id} className="b5-g-button" {...cell(m.id, m.label)}><Icon name={m.icon} size={40}/><b>{m.count}</b></span>)}</div></section>
    <div className="b5-g-rows"><div {...cell('chat', 'Chat and IM')}><span>Chat and IM</span><Icon name="chat" size={38}/></div><div {...cell('settings', 'Personal Settings')}><span>Personal Settings</span></div></div>
    <section className="b5-g-box b5-g-music"><div>{music.map(m => <span key={m.id} className="b5-g-button" data-on={m.on} {...cell(m.id, m.label, m.dim)}><svg width="30" height="30" viewBox="0 0 64 64" aria-hidden="true"><path d={KEYS[m.glyph]}/></svg></span>)}</div>
      <p {...cell('track', 'Select Music')}>{track || 'Select Music'}</p></section>
    <section className="b5-g-bar" data-playing={!!playing} {...cell('bar', playing ? playing.name : 'Xbox 360')}>
      {playing ? <>{playing.game && <Art game={playing.game} kinds={['hero', 'landscape']} fallback={<span/>}/>}<p><small>Now Playing</small><span>{playing.name}</span></p></>
        : brand === 'xbox' ? <><Orb size={58}/><Xbox360 width={214}/></>
        : <><Orb size={58}/><svg width="220" height="46" viewBox="0 0 210 44" aria-hidden="true"><Lettering tone="green" size={38} x={4} y={35} length={142} inside="#f4f5f4">{WORDMARK[0]}</Lettering><Lettering tone="silver" size={38} x={156} y={35} length={48} inside="#f4f5f4">{WORDMARK[1]}</Lettering></svg></>}
    </section>
  </>;
}
