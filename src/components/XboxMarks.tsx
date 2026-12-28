// The console's lettering, redrawn as vectors so it stays sharp at any size.
import * as React from 'react';

/** XBOX: thin strokes, the B's bar reaching out to the first X. Drawn on a 660x190 grid at 0,0. */
const XBOX = 'M20 0L145 190M147 0L13 190M190 10V180M190 11H262C296 11 312 27 312 50C312 75 296 93 262 93H168M262 93C300 93 317 110 317 136C317 162 299 179 262 179H190'
  + 'M422 2C473 2 503 38 503 95C503 152 473 188 422 188C371 188 341 152 341 95C341 38 371 2 422 2ZM510 0L648 190M648 0L512 190';
/** The bar's pointed end. */
const SPUR = 'M142 104L155 82H172V104Z';
const DIGITS = 'M12 42C14 18 32 5 58 5C88 5 108 21 108 47C108 74 90 90 58 90H52M58 90C94 90 114 108 114 136C114 164 92 181 58 181C28 181 8 166 5 138'
  + 'M257 38C252 17 236 5 211 5C171 5 149 38 149 96C149 151 171 181 211 181C243 181 263 160 263 130C263 100 242 82 213 82C180 82 153 101 149 131M302 93C302 36 324 5 362 5C400 5 422 36 422 93C422 150 400 181 362 181C324 181 302 150 302 93Z';
/** LIVE: fat rounded tubes with slanted ends, 917x215. */
const LIVE = 'M0 0H40V161Q40 173 52 173H226L223 213H47Q0 213 0 166ZM266 213V50L308 0V213ZM342 0H388L488 163Q495 175 503 163L595 0H640L527 194Q515 214 495 214Q475 214 464 195ZM915 0L884 42H726Q706 42 706 60V89H846L820 124H706V155Q706 172 724 172H912V213H714Q665 213 665 164V49Q665 0 714 0Z';
const LIGHT = 'M19 14V150M52 193H205M289 54V120M368 14L446 142M617 14L552 128M685 116V60Q685 21 722 21H850M722 192H790';

const Green = ({ line = '#a6d843' }: { line?: string }) => <>
  <path d={XBOX} fill="none" stroke="#26400a" strokeOpacity=".32" strokeWidth="42" transform="translate(5 7)"/>
  <path d={XBOX} fill="none" stroke="#3c5a10" strokeOpacity=".55" strokeWidth="31"/><path d={SPUR} fill="#3c5a10" fillOpacity=".55" stroke="#3c5a10" strokeOpacity=".5" strokeWidth="8"/>
  <path d={XBOX} fill="none" stroke={line} strokeWidth="22"/><path d={SPUR} fill={line}/>
</>;

export function XboxLive({ width = 200 }: { width?: number }) {
  return <svg className="b5-mark" width={width} height={width * 0.482} viewBox="-20 -14 960 463" aria-hidden="true">
    <defs>
      <linearGradient id="b5-live" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb23c"/><stop offset=".45" stopColor="#ff9126"/><stop offset="1" stopColor="#ff641c"/></linearGradient>
      <linearGradient id="b5-live-hi" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="213"><stop offset="0" stopColor="#fff" stopOpacity=".95"/><stop offset=".55" stopColor="#fff0c0" stopOpacity=".55"/><stop offset=".72" stopColor="#ffd98a" stopOpacity=".1"/><stop offset=".88" stopColor="#fff" stopOpacity=".62"/><stop offset="1" stopColor="#fff" stopOpacity=".2"/></linearGradient>
    </defs>
    <g transform="translate(126 0)"><Green/></g>
    <g transform="translate(0 220)" strokeLinejoin="round">
      <path d={LIVE} fill="#5a1e02" fillOpacity=".34" stroke="#5a1e02" strokeOpacity=".34" strokeWidth="20" transform="translate(5 8)"/>
      <path d={LIVE} fill="#b8420a" stroke="#b8420a" strokeWidth="9"/>
      <path d={LIVE} fill="url(#b5-live)"/>
      <g fill="none" stroke="url(#b5-live-hi)" strokeLinecap="round"><path d={LIGHT} strokeWidth="15" strokeOpacity=".5"/><path d={LIGHT} strokeWidth="7"/></g>
    </g>
  </svg>;
}

export function Xbox360({ width = 178 }: { width?: number }) {
  return <svg className="b5-mark" width={width} height={width * 0.191} viewBox="-14 -12 1190 227" aria-hidden="true">
    <Green line="#93dc35"/>
    <g transform="translate(712 2)" fill="none"><path d={DIGITS} stroke="#2c3a2c" strokeOpacity=".32" strokeWidth="42" transform="translate(5 7)"/><path d={DIGITS} stroke="#55645a" strokeOpacity=".7" strokeWidth="31"/><path d={DIGITS} stroke="#c3cec4" strokeWidth="21"/></g>
  </svg>;
}
