// The colour that floods the screen: moving light, with the darker header and footer bands on top.
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { alpha, GEOMETRY, type BladeDef } from '../config/theme';
import { addWave, type Wave } from './waves';

export type WaveSlot = { current: Wave | null };
interface Props { blade: BladeDef; moving: boolean; H: number; width: number; /** `blade`: bands follow the curved edges. */ shape: 'blade' | 'page'; wave?: WaveSlot; /** Starts with its light where this one's is. */ like?: WaveSlot }

const { bow, page: LEFT, head, foot } = GEOMETRY;
/** Page edges inside a blade (blade units); the spines cover whatever lies beyond them. */
const leftAt = (t: number) => LEFT + 4 * t * (1 - t) * bow, rightAt = (t: number) => 919 + bow - 4 * t * (1 - t) * bow;

function bands(H: number, width: number, shape: Props['shape']) {
  const y0 = Math.round(H * head), y1 = Math.round(H * foot), R = 30;
  if (shape === 'page') return { top: `M0 0H${width}V${y0}H0Z`, topLine: `M0 ${y0}H${width}`, low: `M0 ${H}H${width}V${y1}H0Z`, lowLine: `M0 ${y1}H${width}`, floor: `M0 ${H - 9}H${width}`, y0, y1 };
  const l = leftAt(head) + 3, r = rightAt(head) - 2, l2 = leftAt(foot) + 3, r2 = rightAt(foot) - 2;
  const topLine = `M${l - 9} ${y0 - R * 1.5}Q${l + 1} ${y0} ${l + R} ${y0}H${r - R}Q${r - 1} ${y0} ${r + 9} ${y0 - R * 1.5}`;
  const lowLine = `M${l2 - 8} ${y1 + R * 1.3}Q${l2 + 1} ${y1} ${l2 + R} ${y1}H${r2 - R}Q${r2 - 1} ${y1} ${r2 + 8} ${y1 + R * 1.3}`;
  return {
    top: `${topLine}V0H0V${y0 - R * 1.5}Z`, topLine, low: `${lowLine}V${H}H0V${y1 + R * 1.3}Z`, lowLine, y0, y1,
    floor: `M${LEFT + 4} ${H - 40}Q${LEFT + 6} ${H - 9} ${LEFT + 22} ${H - 9}H${919 + bow - 26}Q${919 + bow - 8} ${H - 9} ${919 + bow - 5} ${H - 40}`,
  };
}

export const Wash = React.memo(function Wash({ blade, moving, H, width, shape, wave, like }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), own = useRef<Wave | null>(null), [light, setLight] = useState<'soon' | 'on' | 'none'>('soon'), plain = light === 'none', c = blade.color, page = `${blade.id}:${H}:${width}`;
  useEffect(() => {
    let here = true;
    const w = addWave(canvas.current!, c, width, H, like?.current, on => { if (here) setLight(on ? 'on' : 'none'); });
    own.current = w; if (wave) wave.current = w;
    w?.move(moving);
    return () => { here = false; w?.remove(); own.current = null; if (wave) wave.current = null; };
  }, [page]);
  useEffect(() => { own.current?.move(moving); }, [moving]);
  const b = bands(H, width, shape), id = `b5-w-${shape}-${blade.id}`;
  return <div className="b5-wash" aria-hidden="true" style={{ width, background: `linear-gradient(180deg,${c.page[0]} 12%,${c.page[1]} 40%,${c.page[2]} 70%,${c.page[3]} 88%)` }}>
    <canvas key={page} ref={canvas} hidden={light !== 'on'}/>
    {plain && <><i className="b5-drift" data-moving={moving} style={{ background: `radial-gradient(closest-side,${alpha(c.hot, 0.75)},${alpha(c.hot, 0)})` }}/>
      <i className="b5-drift b5-drift-2" data-moving={moving} style={{ background: `radial-gradient(closest-side,${alpha(c.dark, 0.6)},${alpha(c.dark, 0)})` }}/></>}
    <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`}>
      <defs>
        <linearGradient id={`${id}-t`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={b.y0}><stop offset="0" stopColor={c.head[0]} stopOpacity=".86"/><stop offset=".55" stopColor={c.head[1]} stopOpacity=".80"/><stop offset="1" stopColor={c.head[1]} stopOpacity=".96"/></linearGradient>
        <linearGradient id={`${id}-b`} gradientUnits="userSpaceOnUse" x1="0" y1={b.y1} x2="0" y2={H}><stop offset="0" stopColor={c.foot[0]} stopOpacity=".95"/><stop offset=".6" stopColor={c.foot[1]} stopOpacity=".86"/><stop offset="1" stopColor={c.foot[1]} stopOpacity=".92"/></linearGradient>
      </defs>
      <g fill="none">
        <path d={b.topLine} stroke={c.ink} strokeOpacity=".10" strokeWidth="13"/><path d={b.topLine} stroke={c.ink} strokeOpacity=".16" strokeWidth="6"/>
        <path d={b.lowLine} stroke={c.ink} strokeOpacity=".08" strokeWidth="13"/><path d={b.lowLine} stroke={c.ink} strokeOpacity=".12" strokeWidth="6"/>
      </g>
      <path d={b.top} fill={`url(#${id}-t)`}/><path d={b.low} fill={`url(#${id}-b)`}/>
      <g fill="none">
        <path d={b.topLine} stroke={c.ink} strokeOpacity=".5" strokeWidth="1.8"/><path d={b.topLine} stroke="#fff" strokeOpacity=".22" strokeWidth="1.4" transform="translate(0 2.4)"/>
        <path d={b.lowLine} stroke={c.ink} strokeOpacity=".5" strokeWidth="1.8"/><path d={b.lowLine} stroke="#fff" strokeOpacity=".20" strokeWidth="1.4" transform="translate(0 -2.4)"/>
        <path d={b.floor} stroke={c.ink} strokeOpacity=".28" strokeWidth="1.6"/><path d={b.floor} stroke="#fff" strokeOpacity=".22" strokeWidth="1.2" transform="translate(0 1.8)"/>
      </g>
    </svg>
  </div>;
});
