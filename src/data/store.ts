// Steam's store lists as the blades show them: two pictures on the Marketplace and Xbox LIVE blades,
// and the names the store page gives ThemeHub's lists.
import { useEffect, useState } from 'react';
import type { Game, HostRequest } from 'themehub/native';

export interface StoreItem { id: number; name: string; header: string; capsule?: string; priceText?: string; discount?: number; soon?: boolean }
export type StoreTab = 'featured' | 'specials' | 'top' | 'new' | 'soon';
export const STORE_TABS: [StoreTab, string][] = [['featured', 'Games'], ['top', 'Top Games'], ['new', 'New Arrivals'], ['specials', 'Specials'], ['soon', 'Coming Soon']];
/** A store entry in the form of a library game, for the pages both share. */
export const asGame = (s: StoreItem): Game => ({ appid: s.id, gameid: String(s.id), name: s.name, lastPlayed: 0, playtime: 0, installed: false, shortcut: false, kind: 'game', art: { portrait: [], landscape: [s.header].filter((u): u is string => !!u), hero: [s.capsule].filter((u): u is string => !!u), logo: [] } });
export const priceOf = (s: StoreItem) => (s.soon ? 'Coming soon' : [s.discount ? `-${s.discount}%` : '', s.priceText ?? ''].filter(Boolean).join('  '));

/** The large picture and the strip of one blade. */
export interface Ads { ad: StoreItem | null; strip: StoreItem | null }
const AGAIN = 30 * 60e3, RETRY = 60e3;
let kept: Record<'store' | 'live', Ads> | null = null, next = 0, asking = false;
const watching = new Set<() => void>();
const list = (r: any): StoreItem[] => (Array.isArray(r?.items) ? r.items.filter((s: StoreItem) => s?.id && s.name && (s.header || s.capsule)) : []);

/** Other games every day, never the same one twice on a blade. */
export function choose(featured: StoreItem[], specials: StoreItem[], day = Math.floor(Date.now() / 864e5)): Record<'store' | 'live', Ads> {
  const from = (all: StoreItem[], n: number, not?: StoreItem | null) => { for (let i = 0; i < all.length; i++) { const s = all[(day * 2 + n + i) % all.length]; if (s.id !== not?.id) return s; } return null; };
  const blade = (n: number): Ads => { const ad = from(featured.length ? featured : specials, n); return { ad, strip: from(specials.length ? specials : featured, n, ad) }; };
  return { store: blade(0), live: blade(1) };
}
async function ask(request: HostRequest) {
  if (asking || Date.now() < next) return;
  asking = true;
  try { const [a, b] = await Promise.all(['featured', 'specials'].map(tab => request('store', { tab }))); kept = choose(list(a), list(b)); next = Date.now() + AGAIN; }
  catch { next = Date.now() + RETRY; }
  asking = false; watching.forEach(f => f());
}
/** What is on show now; null fields until the store has answered (or while there is no network). */
export const adsOf = (blade: string): Ads => (kept && (blade === 'store' || blade === 'live') ? kept[blade] : { ad: null, strip: null });
export function useAds(request: HostRequest, blade: string, on: boolean): Ads {
  const [, redraw] = useState(0), wanted = blade === 'store' || blade === 'live';
  useEffect(() => { if (!wanted) return; const f = () => redraw(n => n + 1); watching.add(f); return () => { watching.delete(f); }; }, [wanted]);
  useEffect(() => { if (wanted && on) void ask(request); }, [wanted, on]);
  return adsOf(blade);
}
