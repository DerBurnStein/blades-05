import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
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

// Covers in lists. Steam's are 600x900; unpacking one for every row that scrolls by is what a
// handheld notices most. Each is shrunk once, away from the page's own thread, and kept.
const TALL = 90, KEEP = 1200, AT_ONCE = 2;
/** By game and first address: the small picture, or null when only the plain way works. */
const covers = new Map<string, string | null>();
interface Job { key: string; urls: string[]; for: Set<() => void> }
const waiting = new Map<string, Job>();
let busy = 0;
async function shrink(urls: string[]): Promise<string | null> {
  for (const url of urls) {
    try {
      const file = await fetch(url);
      if (!file.ok) continue;
      const small = await createImageBitmap(await file.blob(), { resizeHeight: TALL, resizeQuality: 'medium' });
      const canvas = new OffscreenCanvas(small.width, small.height);
      canvas.getContext('2d')!.drawImage(small, 0, 0); small.close();
      return URL.createObjectURL(await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 }));
    } catch { /* not reachable this way, or a format that cannot be shrunk: the next one, then the plain way */ }
  }
  return null;
}
function work() {
  while (busy < AT_ONCE && waiting.size) {
    const job = [...waiting.values()].pop()!; // what came into view last
    waiting.delete(job.key); busy++;
    void shrink(job.urls).then(url => {
      busy--; covers.set(job.key, url);
      if (covers.size > KEEP) { const [old, gone] = covers.entries().next().value!; covers.delete(old); if (gone) URL.revokeObjectURL(gone); }
      job.for.forEach(f => f()); work();
    });
  }
}
/** Lets the small pictures go. */
export function dropCovers() { waiting.clear(); covers.forEach(u => { if (u) URL.revokeObjectURL(u); }); covers.clear(); }

const COVER: Kind[] = ['portrait', 'landscape'];
export const Cover = React.memo(function Cover({ game }: { game: Game }) {
  return <Small id={game.appid} urls={COVER.flatMap(k => game.art?.[k] ?? []).filter(Boolean)} className="b5-thumb" plain={<Art game={game} kinds={COVER} className="b5-thumb"/>}/>;
});
/** A picture in a list row; `plain` is what stands there when it cannot be shrunk. */
export function Small({ id, urls, className, plain: instead }: { id: number; urls: string[]; className: string; plain: React.ReactElement }) {
  const key = `${id}:${urls[0] ?? ''}`;
  const [, bump] = useState(0), shown = useRef<string | null>(null), small = (shown.current = covers.get(key) ?? shown.current), plain = !urls.length || covers.get(key) === null || typeof OffscreenCanvas === 'undefined';
  useEffect(() => {
    if (plain || covers.has(key)) return;
    const done = () => bump(n => n + 1), job = waiting.get(key) ?? { key, urls, for: new Set<() => void>() };
    job.for.add(done); waiting.delete(key); waiting.set(key, job); work();
    // Scrolled past before its turn: not needed any more.
    return () => { job.for.delete(done); if (!job.for.size) waiting.delete(key); };
  }, [key, plain]);
  if (plain) return instead;
  return small ? <img className={className} src={small} alt="" decoding="async" draggable={false} style={{ objectFit: 'cover' }}/> : <span className={className}/>;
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
