import * as React from 'react';
import { useEffect, useState } from 'react';
import type { Game } from 'themehub/native';
import { Orb } from '../icons/icons';

type Kind = keyof Game['art'];
// Remembers which candidate worked (or that none did), so scrolling back never flickers through dead links.
const settled = new Map<string, number>();
const remember = (key: string, i: number) => { if (settled.size > 3000) settled.clear(); settled.set(key, i); };

/** The first candidate that loads. Custom (SteamGridDB) art comes first in ThemeHub's lists. */
export function Art({ game, kinds, className, contain, fallback }: { game: Game; kinds: Kind[]; className?: string; contain?: boolean; fallback?: React.ReactNode }) {
  const urls = kinds.flatMap(k => game.art?.[k] ?? []).filter(Boolean), key = `${game.appid}:${kinds}:${urls[0] ?? ''}`;
  const [, bump] = useState(0), i = settled.get(key) ?? 0;
  if (i >= urls.length) return <>{fallback ?? <Case game={game} className={className}/>}</>;
  return <img key={urls[i]} className={className} src={urls[i]} alt="" decoding="async" draggable={false}
    style={{ objectFit: contain ? 'contain' : 'cover' }} onError={() => { remember(key, i + 1); bump(n => n + 1); }}/>;
}

/** Plain game case for titles without any artwork. */
export function Case({ game, className }: { game: Game; className?: string }) {
  const hue = [...game.name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
  return <div className={`b5-case ${className ?? ''}`} style={{ background: `linear-gradient(155deg,hsl(${hue} 34% 62%),hsl(${hue} 42% 30%))` }}>
    <Orb size={34}/><span>{game.name}</span>
  </div>;
}

/** Follows `value`, but only once it has rested: flying down a list must not load every cover. */
export function useRested<T>(value: T, ms = 110): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
