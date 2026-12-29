// Path helpers for everything drawn in code.
export const n = (v: number) => Math.round(v * 100) / 100;
export const cir = (x: number, y: number, r: number, hole?: boolean) => ell(x, y, r, r, hole);
export const ell = (x: number, y: number, a: number, b: number, hole?: boolean) => {
  const s = hole ? 0 : 1;
  return `M${n(x - a)} ${y}A${n(a)} ${n(b)} 0 0 ${s} ${n(x + a)} ${y}A${n(a)} ${n(b)} 0 0 ${s} ${n(x - a)} ${y}Z`;
};
export const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${n(x + r)} ${n(y)}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${n(x)} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${n(y)}Z`;
const pt = (x: number, y: number, r: number, a: number) => `${n(x + r * Math.cos((a * Math.PI) / 180))} ${n(y + r * Math.sin((a * Math.PI) / 180))}`;
/** Polar point around 0,0. */
export const at = (r: number, a: number) => pt(0, 0, r, a);
/** Annular sector from angle a to b (degrees, clockwise from 3 o'clock). */
export const band = (x: number, y: number, r0: number, r1: number, a: number, b: number) => {
  const big = b - a > 180 ? 1 : 0;
  return `M${pt(x, y, r1, a)}A${r1} ${r1} 0 ${big} 1 ${pt(x, y, r1, b)}L${pt(x, y, r0, b)}A${r0} ${r0} 0 ${big} 0 ${pt(x, y, r0, a)}Z`;
};
