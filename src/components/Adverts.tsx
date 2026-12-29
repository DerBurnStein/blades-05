// The Marketplace's four glass tiles and the pictures that advertise something on the blades.
import * as React from 'react';
import { useState } from 'react';
import { priceOf, type StoreItem } from '../data/store';
import { Icon, type IconName } from '../icons/icons';

export function Tile({ icon, label, on, top, height, onPick }: { icon: IconName; label: string; on: boolean; top: number; height: number; onPick(): void }) {
  return <div className="b5-tile" data-on={on} role="button" aria-label={label} onClick={onPick} style={{ top, height }}><Icon name={icon} size={Math.round(height * 0.74)}/><span>{label}</span></div>;
}

interface AdProps { item: StoreItem | null; on: boolean; label: string; onPick(): void; style: React.CSSProperties; /** Shown while there is no picture. */ children: React.ReactNode }
/** The large advert: the game's picture, mirrored in the floor its name stands on. */
export function Advert({ item, on, label, onPick, style, children }: AdProps) {
  const [bad, setBad] = useState(''), src = item && (item.capsule || item.header);
  return <div className="b5-ad" data-on={on} role="button" aria-label={item?.name ?? label} onClick={onPick} style={style}>
    {item && src && src !== bad ? <div className="b5-ad-pic"><img src={src} alt="" decoding="async" draggable={false} onError={() => setBad(src)}/><img src={src} alt="" decoding="async" draggable={false}/><p><b>{item.name}</b><span>{priceOf(item) || 'Get it now!'}</span></p></div> : children}
    <i className="b5-gloss"/></div>;
}
/** The strip below it: words on the left, the picture coming out of the dark on the right. */
export function Strip({ item, on, label, onPick, style, children }: AdProps) {
  const [bad, setBad] = useState(''), src = item?.header || item?.capsule;
  return <div className="b5-banner" data-on={on} role="button" aria-label={item?.name ?? label} onClick={onPick} style={style}>
    {item && src && src !== bad ? <div className="b5-strip-ad"><img src={src} alt="" decoding="async" draggable={false} onError={() => setBad(src)}/><p><b>{item.name}</b><span>{priceOf(item)}</span><em>Get it now!</em></p>{!!item.discount && <s>Sale!</s>}</div> : <div>{children}</div>}
    <i className="b5-gloss"/></div>;
}

/** The green sphere behind "Experience Xbox Originals". */
export const Originals = ({ text }: { text: string }) => <div className="b5-originals">
  <svg viewBox="0 0 390 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="b5-orig" cx=".5" cy=".42" r=".62"><stop offset="0" stopColor="#d3d844"/><stop offset=".45" stopColor="#86b02c"/><stop offset="1" stopColor="#2e6b14"/></radialGradient>
      <linearGradient id="b5-orig-b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0a2207"/><stop offset=".3" stopColor="#1f5a16"/><stop offset=".7" stopColor="#1f5a16"/><stop offset="1" stopColor="#071a05"/></linearGradient>
    </defs>
    <path d="M0 0H390V96H0Z" fill="url(#b5-orig-b)"/><path d="M0 60C80 20 120 90 200 40S330 60 390 10V96H0Z" fill="#3f8f22" fillOpacity=".35"/>
    <circle cx="195" cy="52" r="92" fill="url(#b5-orig)"/>
    <path d="M118 -6C150 2 178 16 195 32C212 16 240 2 272 -6C250 20 226 40 208 54C222 72 236 90 246 110H222C214 94 204 80 195 70C186 80 176 94 168 110H144C154 90 168 72 182 54C164 40 140 20 118 -6Z" fill="#16440c" fillOpacity=".55"/>
    <path d="M124 -4C152 6 178 20 195 36C212 20 238 6 266 -4" fill="none" stroke="#eef58a" strokeOpacity=".55" strokeWidth="2.5"/>
  </svg><span>{text}</span></div>;
