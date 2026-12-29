// Box art for the preview's made-up games, drawn as SVG data: URIs. Preview only, never packaged.
// Each scene is drawn for any size, so one game gets a matching cover, header and hero.

export type SceneName = 'racer' | 'space' | 'castle' | 'city' | 'toon' | 'ocean' | 'mech' | 'horror' | 'desert' | 'realm' | 'gems' | 'sport';
export interface Look { scene: SceneName; /** dark, mid, bright, accent */ c: [string, string, string, string]; type: TypeName; seed?: number; maker?: string; /** Shorter title for the artwork. */ label?: string }

type Rng = () => number;
const rng = (seed: number): Rng => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const n = (v: number) => Math.round(v * 10) / 10;
const many = (count: number, f: (i: number) => string) => Array.from({ length: count }, (_, i) => f(i)).join('');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lin = (id: string, stops: [number, string, number?][], dir = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rad = (id: string, stops: [number, string, number?][], at = 'cx=".5" cy=".5" r=".5"') =>
  `<radialGradient id="${id}" ${at}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const full = (w: number, h: number, fill: string, extra = '') => `<rect width="${w}" height="${h}" fill="${fill}" ${extra}/>`;

/** A jagged or rolling ridge across the picture. */
function ridge(w: number, h: number, y: number, amp: number, steps: number, r: Rng, smooth = false) {
  const p = Array.from({ length: steps + 1 }, (_, i) => [n((w / steps) * i), n(y - r() * amp)]);
  const line = smooth
    ? p.slice(1).map(([x, v], i) => `Q${p[i][0]} ${p[i][1]} ${n((p[i][0] + x) / 2)} ${n((p[i][1] + v) / 2)}`).join('') + `L${w} ${p[steps][1]}`
    : p.slice(1).map(([x, v]) => `L${x} ${v}`).join('');
  return `M0 ${h}V${p[0][1]}${line}V${h}Z`;
}

const SCENES: Record<SceneName, (w: number, h: number, c: Look['c'], r: Rng) => string> = {
  racer(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600, hz = h * 0.52, cx = w * 0.5, cy = h * 0.79, s = Math.min(w / 600, h / 620) * 1.05;
    return `<defs>${lin('a', [[0, dark], [0.6, mid], [1, bright]])}${lin('b', [[0, '#fff3b0'], [1, accent]])}${lin('c', [[0, '#4a4f5c'], [1, '#0c0d12']])}</defs>
      ${full(w, hz + 2, 'url(#a)')}<circle cx="${cx}" cy="${n(hz - 30 * u)}" r="${n(170 * u)}" fill="url(#b)"/>
      ${many(6, i => `<rect x="${n(cx - 190 * u)}" y="${n(hz - 20 * u - i * 24 * u)}" width="${n(380 * u)}" height="${n((9 - i * 1.3) * u)}" fill="${mid}"/>`)}
      <path d="${ridge(w, hz + 2, hz, 90 * u, 12, r)}" fill="${dark}"/><rect y="${n(hz)}" width="${w}" height="${n(h - hz)}" fill="#1a1622"/>
      <path d="M${n(cx - 40 * u)} ${n(hz)}H${n(cx + 40 * u)}L${n(cx + w * 0.85)} ${h}H${n(cx - w * 0.85)}Z" fill="#2c2a36"/>
      ${many(6, i => { const t = (i / 6) ** 2, t2 = ((i + 0.55) / 6) ** 2, y = (v: number) => hz + (h - hz) * v; return `<path d="M${n(cx - 3 * u - 12 * t * u)} ${n(y(t))}H${n(cx + 3 * u + 12 * t * u)}L${n(cx + 3 * u + 16 * t2 * u)} ${n(y(t2))}H${n(cx - 3 * u - 16 * t2 * u)}Z" fill="#ffd95a"/>`; })}
      ${many(16, () => { const y = hz + r() * (h - hz), x = r() * w; return `<rect x="${n(x)}" y="${n(y)}" width="${n((60 + r() * 220) * u)}" height="${n(2.5 * u)}" fill="${bright}" opacity=".35"/>`; })}
      <g transform="translate(${n(cx)} ${n(cy)}) scale(${n(s * 10) / 10})"><ellipse cy="78" rx="215" ry="22" fill="#000" opacity=".55"/>
        <path d="M-120 -30L-78 -92H78L120 -30Z" fill="url(#c)"/><path d="M-98 -34L-66 -82H66L98 -34Z" fill="${bright}" opacity=".45"/>
        <path d="M-185 58Q-196 -22 -140 -32H140Q196 -22 185 58Z" fill="${accent}"/><path d="M-185 58Q-190 30 -186 12H186Q190 30 185 58Z" fill="#17141d"/>
        <rect x="-172" y="-16" width="74" height="24" rx="10" fill="#ff3b30"/><rect x="98" y="-16" width="74" height="24" rx="10" fill="#ff3b30"/>
        <rect x="-160" y="-12" width="40" height="8" rx="4" fill="#ffd0c4"/><rect x="120" y="-12" width="40" height="8" rx="4" fill="#ffd0c4"/>
        <path d="M-150 -44H150L158 -62H-158Z" fill="#22202b"/><rect x="-176" y="46" width="60" height="36" rx="8" fill="#08080b"/><rect x="116" y="46" width="60" height="36" rx="8" fill="#08080b"/></g>`;
  },
  space(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600, px = w * 0.7, py = h * 0.66, pr = 250 * u;
    return `<defs>${rad('a', [[0, mid], [0.55, dark], [1, '#03040a']], 'cx=".3" cy=".25" r="1"')}${rad('p', [[0, bright], [0.55, mid], [1, '#05060c']], 'cx=".3" cy=".25" r=".85"')}${lin('t', [[0, accent, 0], [1, '#fff']], 'x1="0" y1="0" x2="1" y2="0"')}</defs>
      ${full(w, h, 'url(#a)')}${many(110, () => `<circle cx="${n(r() * w)}" cy="${n(r() * h)}" r="${n((0.6 + r() * 1.8) * u + 0.3)}" fill="#fff" opacity="${n(0.3 + r() * 0.7)}"/>`)}
      <ellipse cx="${n(w * 0.25)}" cy="${n(h * 0.3)}" rx="${n(w * 0.45)}" ry="${n(90 * u)}" fill="${accent}" opacity=".13" transform="rotate(-24 ${n(w * 0.25)} ${n(h * 0.3)})"/>
      <circle cx="${n(px)}" cy="${n(py)}" r="${n(pr * 1.06)}" fill="${bright}" opacity=".16"/><circle cx="${n(px)}" cy="${n(py)}" r="${n(pr)}" fill="url(#p)"/>
      <ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(pr * 1.7)}" ry="${n(pr * 0.3)}" fill="none" stroke="${bright}" stroke-width="${n(16 * u)}" opacity=".55" transform="rotate(-18 ${n(px)} ${n(py)})" stroke-dasharray="${n(pr * 2.9)} ${n(pr * 1.5)}" stroke-dashoffset="${n(pr * -3.2)}"/>
      ${[[0.36, 0.5, 1], [0.2, 0.62, 0.5], [0.55, 0.36, 0.42]].map(([x, y, k]) => `<g transform="translate(${n(w * x)} ${n(h * y)}) rotate(-24) scale(${n(u * k * 100) / 100})">
        <path d="M-460 -7L-90 -13V13L-460 7Z" fill="url(#t)" opacity=".85"/><path d="M-96 -22L60 -26L172 0L60 26L-96 22Z" fill="#dfe6ee"/><path d="M-96 0L60 26L172 0L-96 6Z" fill="#7b8797"/>
        <path d="M-60 -22L-112 -108L-30 -92L34 -25Z" fill="${accent}"/><path d="M-60 22L-112 108L-30 92L34 25Z" fill="#59324a"/><ellipse cx="72" cy="-6" rx="34" ry="9" fill="#0d2c44"/></g>`).join('')}`;
  },
  castle(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600, cx = w * 0.52, gy = h * 0.8;
    const tower = (x: number, tw: number, th: number, lit = 1) => `<rect x="${n(cx + x * u - (tw * u) / 2)}" y="${n(gy - th * u)}" width="${n(tw * u)}" height="${n(th * u + 40 * u)}" fill="url(#w)"/>
      <path d="M${n(cx + (x - tw * 0.68) * u)} ${n(gy - th * u)}H${n(cx + (x + tw * 0.68) * u)}L${n(cx + x * u)} ${n(gy - (th + tw * 1.7) * u)}Z" fill="${accent}"/>
      ${many(lit, i => `<rect x="${n(cx + (x - 5) * u)}" y="${n(gy - (th - 26 - i * 46) * u)}" width="${n(10 * u)}" height="${n(20 * u)}" rx="${n(5 * u)}" fill="#ffe28a"/>`)}`;
    return `<defs>${lin('a', [[0, dark], [0.55, mid], [1, bright]])}${lin('w', [[0, '#59506e'], [1, '#1d1930']])}${rad('m', [[0, '#fffbe6'], [0.5, '#ffeeb8'], [0.52, '#ffeeb8', 0.35], [1, '#ffeeb8', 0]])}</defs>
      ${full(w, h, 'url(#a)')}<circle cx="${n(w * 0.3)}" cy="${n(h * 0.34)}" r="${n(170 * u)}" fill="url(#m)"/>
      <path d="${ridge(w, h, h * 0.62, 170 * u, 9, r)}" fill="${mid}" opacity=".9"/><path d="${ridge(w, h, h * 0.74, 120 * u, 7, r)}" fill="${dark}" opacity=".8"/>
      ${tower(-120, 48, 190, 3)}${tower(118, 52, 160, 2)}${tower(-62, 58, 120, 1)}${tower(62, 56, 230, 4)}${tower(0, 74, 300, 5)}
      <rect x="${n(cx - 140 * u)}" y="${n(gy - 74 * u)}" width="${n(280 * u)}" height="${n(130 * u)}" fill="#2a2440"/>${many(8, i => `<rect x="${n(cx - 140 * u + i * 37 * u)}" y="${n(gy - 90 * u)}" width="${n(21 * u)}" height="${n(18 * u)}" fill="#2a2440"/>`)}
      <path d="M${n(cx - 24 * u)} ${n(gy + 50 * u)}V${n(gy - 10 * u)}Q${n(cx)} ${n(gy - 48 * u)} ${n(cx + 24 * u)} ${n(gy - 10 * u)}V${n(gy + 50 * u)}Z" fill="#ffc861"/>
      <path d="${ridge(w, h, h * 0.86, 46 * u, 6, r, true)}" fill="#0d0b18"/>${many(7, () => { const x = w * (0.1 + r() * 0.8), y = h * (0.16 + r() * 0.3); return `<path d="M${n(x - 12 * u)} ${n(y)}Q${n(x - 6 * u)} ${n(y - 8 * u)} ${n(x)} ${n(y)}Q${n(x + 6 * u)} ${n(y - 8 * u)} ${n(x + 12 * u)} ${n(y)}" fill="none" stroke="#0d0b18" stroke-width="${n(2.6 * u)}"/>`; })}`;
  },
  city(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600; let x = -20 * u, back = '', front = '';
    while (x < w) { const bw = (46 + r() * 60) * u, bh = h * (0.36 + r() * 0.36); back += `<rect x="${n(x)}" y="${n(h - bh)}" width="${n(bw)}" height="${n(bh)}" fill="${mid}" opacity=".75"/>`; x += bw + 4 * u; }
    x = -30 * u;
    while (x < w) {
      const bw = (84 + r() * 80) * u, bh = h * (0.2 + r() * 0.34), top = h - bh;
      front += `<rect x="${n(x)}" y="${n(top)}" width="${n(bw)}" height="${n(bh)}" fill="${dark}"/>`;
      for (let wy = top + 16 * u; wy < h - 20 * u; wy += 24 * u) for (let wx = x + 10 * u; wx < x + bw - 14 * u; wx += 20 * u) if (r() > 0.6) front += `<rect x="${n(wx)}" y="${n(wy)}" width="${n(10 * u)}" height="${n(12 * u)}" fill="${r() > 0.8 ? accent : '#ffe6a1'}" opacity="${n(0.45 + r() * 0.5)}"/>`;
      x += bw + 6 * u;
    }
    return `<defs>${lin('a', [[0, '#05060d'], [0.55, dark], [1, bright]])}${rad('g', [[0, accent, 0.8], [1, accent, 0]])}</defs>${full(w, h, 'url(#a)')}
      <circle cx="${n(w * 0.66)}" cy="${n(h * 0.5)}" r="${n(330 * u)}" fill="url(#g)"/>${back}${front}
      <g transform="translate(${n(w * 0.68)} ${n(h * 0.56)}) rotate(-6) scale(${n(u * 100) / 100})"><rect x="-92" y="-34" width="184" height="68" rx="12" fill="#0a0a12" stroke="${accent}" stroke-width="7"/><path d="M-66 14L-44 -16L-22 14L0 -16L22 14L44 -16L66 14" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></g>
      <g transform="translate(${n(w * 0.3)} ${n(h * 0.985)}) scale(${n(u * 100) / 100})" fill="#020207"><path d="M-54 0L-40 -190Q-46 -232 0 -236Q46 -232 40 -190L58 0Z"/><circle cy="-262" r="30"/><path d="M-58 -268H58L30 -280L24 -308H-24L-30 -280Z"/></g>
      ${many(80, () => { const a = r() * w, b = r() * h; return `<path d="M${n(a)} ${n(b)}l${n(-9 * u)} ${n(44 * u)}" stroke="#cfe4ff" stroke-width="${n(1.5 * u)}" opacity=".32"/>`; })}`;
  },
  toon(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600;
    const cloud = (x: number, y: number, k: number) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * u * 100) / 100})" fill="#fff" opacity=".93"><circle r="34"/><circle cx="40" cy="-14" r="42"/><circle cx="86" r="32"/><rect x="-6" y="2" width="96" height="32" rx="16"/></g>`;
    const tree = (x: number, y: number, k: number) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * u * 100) / 100})"><rect x="-9" y="-50" width="18" height="60" fill="#8a5a33"/><circle cy="-88" r="54" fill="${accent}"/><circle cx="-16" cy="-106" r="16" fill="#fff" opacity=".4"/></g>`;
    return `<defs>${lin('a', [[0, mid], [1, '#eafaff']])}${lin('h', [[0, bright], [1, dark]])}${rad('b', [[0, '#fff'], [0.3, accent], [1, dark]], 'cx=".35" cy=".28" r=".8"')}</defs>${full(w, h, 'url(#a)')}
      <circle cx="${n(w * 0.84)}" cy="${n(h * 0.2)}" r="${n(62 * u)}" fill="#ffe25c"/>${many(12, i => `<path d="M${n(w * 0.84)} ${n(h * 0.2)}m0 ${n(-80 * u)}v${n(-26 * u)}" stroke="#ffe25c" stroke-width="${n(10 * u)}" stroke-linecap="round" transform="rotate(${i * 30} ${n(w * 0.84)} ${n(h * 0.2)})"/>`)}
      ${cloud(w * 0.1, h * 0.3, 1)}${cloud(w * 0.56, h * 0.4, 0.7)}
      <ellipse cx="${n(w * 0.18)}" cy="${n(h * 1.02)}" rx="${n(w * 0.55)}" ry="${n(h * 0.36)}" fill="${bright}" opacity=".75"/><ellipse cx="${n(w * 0.8)}" cy="${n(h * 1.06)}" rx="${n(w * 0.62)}" ry="${n(h * 0.42)}" fill="url(#h)"/>
      ${tree(w * 0.13, h * 0.74, 1)}${tree(w * 0.9, h * 0.69, 0.85)}${tree(w * 0.75, h * 0.67, 0.55)}
      <g transform="translate(${n(w * 0.48)} ${n(h * 0.78)}) scale(${n(u * 100) / 100})"><ellipse cy="112" rx="120" ry="18" fill="#000" opacity=".22"/><ellipse cx="-44" cy="100" rx="40" ry="20" fill="#c43d2e"/><ellipse cx="50" cy="100" rx="40" ry="20" fill="#c43d2e"/>
        <ellipse rx="112" ry="104" fill="url(#b)"/><ellipse cx="-34" cy="-18" rx="24" ry="32" fill="#fff"/><ellipse cx="34" cy="-18" rx="24" ry="32" fill="#fff"/><circle cx="-26" cy="-12" r="12" fill="#1b1630"/><circle cx="42" cy="-12" r="12" fill="#1b1630"/>
        <path d="M-30 36Q4 72 44 32" fill="none" stroke="#1b1630" stroke-width="9" stroke-linecap="round"/><path d="M-88 -62Q0 -158 88 -62L104 -48H-104Z" fill="#c43d2e"/><circle cy="-116" r="17" fill="#ffe25c"/></g>
      ${many(9, () => `<circle cx="${n(r() * w)}" cy="${n(h * (0.88 + r() * 0.1))}" r="${n(8 * u)}" fill="#fff" opacity=".7"/>`)}`;
  },
  ocean(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600;
    return `<defs>${lin('a', [[0, bright], [0.35, mid], [1, dark]])}${lin('l', [[0, '#fff', 0.55], [1, '#fff', 0]])}${rad('g', [[0, accent, 0.9], [1, accent, 0]])}</defs>${full(w, h, 'url(#a)')}
      ${many(6, i => { const x = w * (0.06 + i * 0.18), d = (60 + r() * 70) * u; return `<path d="M${n(x)} -10H${n(x + d)}L${n(x + d * 2.6)} ${n(h * 0.86)}H${n(x + d * 0.6)}Z" fill="url(#l)" opacity="${n(0.25 + r() * 0.4)}"/>`; })}
      <path d="${ridge(w, h, h * 0.84, 100 * u, 8, r)}" fill="${dark}"/><path d="${ridge(w, h, h * 0.93, 60 * u, 11, r, true)}" fill="#02090f"/>
      <g transform="translate(${n(w * 0.5)} ${n(h * 0.55)}) scale(${n(u * 100) / 100})"><circle cx="178" r="190" fill="url(#g)" opacity=".75"/><path d="M-176 0Q-176 -64 -70 -68H80Q190 -60 190 0Q190 60 80 68H-70Q-176 64 -176 0Z" fill="${accent}"/><path d="M-176 0Q-176 64 -70 68H80Q190 60 190 0Z" fill="#000" opacity=".28"/>
        <path d="M-40 -66V-112H44V-66Z" fill="${accent}"/><path d="M20 -112V-150H56" fill="none" stroke="${accent}" stroke-width="14"/><circle cx="128" r="38" fill="#0b2a3a" stroke="#f4e3b0" stroke-width="10"/><circle cx="118" cy="-10" r="10" fill="#fff" opacity=".8"/>
        ${[-90, -20, 48].map(x => `<circle cx="${x}" cy="-6" r="17" fill="#ffe9a8" stroke="#6b4a1e" stroke-width="6"/>`).join('')}<path d="M-172 -8L-226 -56V56L-172 8Z" fill="#37424e"/></g>
      ${many(26, () => { const q = (3 + r() * 12) * u; return `<circle cx="${n(w * r())}" cy="${n(h * (0.12 + r() * 0.76))}" r="${n(q)}" fill="none" stroke="#fff" stroke-width="${n(1.6 * u)}" opacity=".5"/>`; })}
      ${many(8, i => `<path transform="translate(${n(w * (0.08 + 0.05 * i) + r() * 40 * u)} ${n(h * (0.3 + r() * 0.12))}) scale(${n(u * 100) / 100})" d="M0 0Q16 -12 32 0L44 -10V10L32 0Q16 12 0 0Z" fill="${dark}" opacity=".7"/>`)}`;
  },
  mech(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600, hex = (x: number, y: number, q: number) => 'M' + many(6, i => `${i ? 'L' : ''}${n(x + q * Math.cos((Math.PI / 3) * i))} ${n(y + q * Math.sin((Math.PI / 3) * i))}`) + 'Z';
    let grid = ''; const q = 46 * u;
    for (let c = 0; c * q * 1.5 < w + q; c++) for (let k = 0; k * q * 1.732 < h + q; k++) if (r() > 0.45) grid += hex(c * q * 1.5, k * q * 1.732 + (c % 2) * q * 0.866, q * 0.92);
    return `<defs>${lin('a', [[0, dark], [1, mid]], 'x1="0" y1="0" x2="1" y2="1"')}${lin('m', [[0, '#eef2f6'], [0.5, '#8f9baa'], [1, '#38404d']])}${rad('g', [[0, bright, 0.95], [1, bright, 0]])}</defs>${full(w, h, 'url(#a)')}
      <path d="${grid}" fill="none" stroke="${bright}" stroke-width="${n(2 * u)}" opacity=".25"/><path d="M${n(w * 0.52)} 0H${n(w * 0.86)}L${n(w * 0.42)} ${h}H${n(w * 0.08)}Z" fill="${accent}" opacity=".85"/><path d="M${n(w * 0.9)} 0H${n(w * 0.94)}L${n(w * 0.5)} ${h}H${n(w * 0.46)}Z" fill="${bright}"/>
      <circle cx="${n(w / 2)}" cy="${n(h * 0.58)}" r="${n(320 * u)}" fill="url(#g)" opacity=".5"/>
      <g transform="translate(${n(w / 2)} ${n(h * 0.72)}) scale(${n(u * 112) / 100})"><path d="M-250 250L-216 -14L-150 -70L-104 250Z" fill="#4a5361"/><path d="M250 250L216 -14L150 -70L104 250Z" fill="#2b323d"/><path d="M-222 -4L-196 -104L-92 -84L-108 14Z" fill="url(#m)"/><path d="M222 -4L196 -104L92 -84L108 14Z" fill="url(#m)"/>
        <path d="M-116 250L-98 -34L0 -66L98 -34L116 250Z" fill="url(#m)"/><path d="M-40 40L0 -8L40 40L0 92Z" fill="${accent}" stroke="#1a1d25" stroke-width="7"/><path d="M-76 -58L-62 -186L0 -216L62 -186L76 -58L0 -26Z" fill="url(#m)" stroke="#1a1d25" stroke-width="6"/>
        <path d="M-58 -132L-10 -112H10L58 -132L46 -96L8 -84H-8L-46 -96Z" fill="#0d1016"/><path d="M-46 -120L-12 -106L-18 -98L-42 -104ZM46 -120L12 -106L18 -98L42 -104Z" fill="${bright}"/><path d="M-12 -200L-64 -284L-26 -196ZM12 -200L64 -284L26 -196Z" fill="${accent}"/></g>`;
  },
  horror(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600;
    const tree = (x: number, k: number, flip: number) => `<g transform="translate(${n(x)} ${h}) scale(${n(k * u * flip * 100) / 100} ${n(k * u * 100) / 100})" fill="none" stroke="#050507" stroke-linecap="round"><path d="M0 10Q-14 -180 10 -470" stroke-width="34"/><path d="M4 -240Q70 -300 88 -420M0 -320Q-60 -360 -76 -470M8 -380Q50 -430 40 -540M62 -318Q110 -330 136 -384" stroke-width="13"/></g>`;
    return `<defs>${rad('a', [[0, bright], [0.45, mid], [1, dark]], 'cx=".52" cy=".5" r=".7"')}${lin('f', [[0, bright, 0], [0.6, bright, 0.5], [1, bright, 0]])}</defs>${full(w, h, 'url(#a)')}
      <circle cx="${n(w * 0.55)}" cy="${n(h * 0.36)}" r="${n(96 * u)}" fill="#f4ecd2" opacity=".85"/><path d="${ridge(w, h, h * 0.8, 40 * u, 7, r, true)}" fill="#0a090d"/>
      <g transform="translate(${n(w * 0.52)} ${n(h * 0.79)}) scale(${n(u * 100) / 100})" fill="#08070b"><path d="M-120 20V-120L-60 -190L0 -120V20Z"/><path d="M-6 20V-190L44 -280L94 -190V20Z"/><path d="M86 20V-96L132 -146L178 -96V20Z"/><rect x="32" y="-168" width="24" height="40" fill="${accent}"/><rect x="-72" y="-94" width="22" height="30" fill="${accent}" opacity=".75"/><rect x="122" y="-72" width="18" height="24" fill="${accent}" opacity=".5"/></g>
      <rect y="${n(h * 0.62)}" width="${w}" height="${n(h * 0.34)}" fill="url(#f)" opacity=".6"/>${tree(w * 0.06, 1.05, 1)}${tree(w * 0.95, 1.15, -1)}
      ${many(3, () => { const x = w * (0.18 + r() * 0.64), y = h * (0.86 + r() * 0.08); return `<g fill="${accent}"><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(8 * u)}" ry="${n(5 * u)}"/><ellipse cx="${n(x + 26 * u)}" cy="${n(y)}" rx="${n(8 * u)}" ry="${n(5 * u)}"/></g>`; })}`;
  },
  desert(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600;
    const mesa = (x: number, y: number, k: number, fill: string) => `<path transform="translate(${n(x)} ${n(y)}) scale(${n(k * u * 100) / 100})" d="M-190 0L-150 -120H-126L-116 -176H96L112 -120H146L190 0Z" fill="${fill}"/>`;
    const cactus = (x: number, y: number, k: number) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * u * 100) / 100})" fill="none" stroke="#1f2a1a" stroke-width="32" stroke-linecap="round"><path d="M0 40V-180"/><path d="M0 -50H-58V-112M0 -84H56V-150" stroke-width="24" stroke-linejoin="round"/></g>`;
    return `<defs>${lin('a', [[0, mid], [0.6, bright], [1, '#fff0c2']])}${lin('d', [[0, accent], [1, dark]])}</defs>${full(w, h, 'url(#a)')}<circle cx="${n(w * 0.62)}" cy="${n(h * 0.42)}" r="${n(118 * u)}" fill="#fff6d8"/>
      ${mesa(w * 0.2, h * 0.7, 1.05, mid)}${mesa(w * 0.86, h * 0.7, 1.3, dark)}<path d="${ridge(w, h, h * 0.72, 40 * u, 6, r, true)}" fill="url(#d)"/><path d="${ridge(w, h, h * 0.88, 50 * u, 5, r, true)}" fill="${dark}"/>
      ${cactus(w * 0.14, h * 0.9, 1)}${cactus(w * 0.93, h * 0.84, 0.6)}
      <g transform="translate(${n(w * 0.52)} ${n(h * 0.8)}) scale(${n(u * 100) / 100})" fill="#1c0f0a"><path d="M-96 -20Q-80 -64 -20 -58H52L92 -112L124 -96L116 -70L92 -62L78 -8L84 74H66L52 6H-46L-58 74H-76L-74 8L-104 40Z"/><path d="M-10 -56Q-22 -136 14 -142Q46 -138 38 -56Z"/><circle cx="16" cy="-160" r="18"/><path d="M-26 -166H58L36 -176L32 -196H0L-4 -176Z"/></g>
      ${many(4, () => { const x = w * r(), y = h * (0.12 + r() * 0.16); return `<path d="M${n(x)} ${n(y)}q${n(12 * u)} ${n(-10 * u)} ${n(24 * u)} 0q${n(12 * u)} ${n(-10 * u)} ${n(24 * u)} 0" fill="none" stroke="${dark}" stroke-width="${n(3 * u)}"/>`; })}`;
  },
  realm(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600;
    return `<defs>${rad('a', [[0, '#fbf0cf'], [0.7, '#e2c98f'], [1, '#8d6a37']], 'cx=".5" cy=".5" r=".75"')}${lin('s', [[0, bright], [1, dark]])}${lin('k', [[0, '#fff'], [0.5, '#a9b4c0'], [1, '#5f6a77']], 'x1="0" y1="0" x2="1" y2="0"')}</defs>${full(w, h, 'url(#a)')}
      <path d="${ridge(w, h, h * 0.34, 60 * u, 9, r, true)}" fill="${mid}" opacity=".18"/><path d="M${n(-10 * u)} ${n(h * 0.24)}Q${n(w * 0.3)} ${n(h * 0.3)} ${n(w * 0.34)} ${n(h * 0.56)}T${n(w * 1.02)} ${n(h * 0.86)}" fill="none" stroke="${mid}" stroke-width="${n(24 * u)}" opacity=".45"/>
      ${many(26, () => { const x = r() * w, y = r() * h; return `<path d="M${n(x)} ${n(y)}l${n(16 * u)} ${n(-28 * u)}l${n(16 * u)} ${n(28 * u)}Z" fill="none" stroke="#7a5a2c" stroke-width="${n(3 * u)}" opacity=".55"/>`; })}
      <g transform="translate(${n(w / 2)} ${n(h * 0.6)}) scale(${n(u * 108) / 100})">${[-1, 1].map(f => `<g transform="scale(${f} 1) rotate(42)"><rect x="-11" y="-262" width="22" height="330" fill="url(#k)"/><path d="M-11 -262L0 -296L11 -262Z" fill="#e8edf2"/><rect x="-54" y="66" width="108" height="18" rx="8" fill="#c89a35"/><rect x="-9" y="84" width="18" height="66" fill="#5d3216"/><circle cy="160" r="16" fill="#c89a35"/></g>`).join('')}
        <path d="M-128 -138Q-60 -138 0 -170Q60 -138 128 -138Q136 74 0 170Q-136 74 -128 -138Z" fill="url(#s)" stroke="#c89a35" stroke-width="15"/><path d="M0 -160V160M-124 -20H124" stroke="#fff" stroke-width="13" opacity=".32"/><path d="M-62 42L-74 -52L-32 -12L0 -76L32 -12L74 -52L62 42Z" fill="#ffd668" stroke="#7a5412" stroke-width="6"/><circle cy="18" r="13" fill="${accent}"/></g>`;
  },
  gems(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600, q = 92 * u, cols = [bright, accent, '#ffd23f', '#4cc9f0', mid]; let out = '';
    for (let y = 0; y < h + q; y += q) for (let x = 0; x < w + q; x += q) {
      const c = Math.floor(r() * 5), k = Math.floor(r() * 3), s = q * 0.4;
      const d = k === 0 ? `M0 ${n(-s)}L${n(s)} 0L0 ${n(s)}L${n(-s)} 0Z` : k === 1 ? `M${n(-s * 0.5)} ${n(-s * 0.87)}H${n(s * 0.5)}L${n(s)} 0L${n(s * 0.5)} ${n(s * 0.87)}H${n(-s * 0.5)}L${n(-s)} 0Z` : `M${n(-s * 0.8)} ${n(-s * 0.8)}H${n(s * 0.8)}V${n(s * 0.8)}H${n(-s * 0.8)}Z`;
      out += `<g transform="translate(${n(x + q * 0.4)} ${n(y + q * 0.4)})"><path d="${d}" fill="${cols[c]}" stroke="#fff" stroke-opacity=".75" stroke-width="${n(3 * u)}" stroke-linejoin="round"/><path d="${d}" fill="url(#g)"/><ellipse cx="${n(-s * 0.2)}" cy="${n(-s * 0.36)}" rx="${n(s * 0.42)}" ry="${n(s * 0.2)}" fill="#fff" opacity=".65"/></g>`;
    }
    return `<defs>${lin('a', [[0, mid], [1, dark]], 'x1="0" y1="0" x2="1" y2="1"')}${lin('g', [[0, '#fff', 0.25], [0.5, '#000', 0], [1, '#000', 0.4]])}${lin('v', [[0, dark, 0.92], [0.42, dark, 0.35], [1, dark, 0.55]])}</defs>${full(w, h, 'url(#a)')}${out}${full(w, h, 'url(#v)')}
      <g transform="translate(${n(w / 2)} ${n(h * 0.64)}) scale(${n(u * 100) / 100})"><path d="M-150 -40L-88 -120H88L150 -40L0 160Z" fill="${bright}" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M-150 -40H150M-88 -120L-54 -40L0 160L54 -40L88 -120M-54 -40L0 -120L54 -40" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M-150 -40L-88 -120L-54 -40Z" fill="#fff" opacity=".5"/><path d="M54 -40L150 -40L0 160Z" fill="${dark}" opacity=".35"/></g>`;
  },
  sport(w, h, [dark, mid, bright, accent], r) {
    const u = Math.min(w, h) / 600; let dots = '';
    for (let y = 0; y < 13; y++) for (let x = 0; x * 26 * u < w; x++) { const q = (11 - y * 0.85) * u; if (q > 0.6) dots += `<circle cx="${n(x * 26 * u + (y % 2) * 13 * u)}" cy="${n(h - y * 23 * u)}" r="${n(q)}"/>`; }
    return `<defs>${lin('a', [[0, bright], [1, mid]], 'x1="0" y1="0" x2="1" y2="1"')}</defs>${full(w, h, 'url(#a)')}
      ${many(14, i => `<path d="M${n(w * 0.5)} ${n(h * 0.6)}L${n(w * 0.5 + Math.cos(i * 0.4488) * w * 1.4)} ${n(h * 0.6 + Math.sin(i * 0.4488) * w * 1.4)}L${n(w * 0.5 + Math.cos(i * 0.4488 + 0.2) * w * 1.4)} ${n(h * 0.6 + Math.sin(i * 0.4488 + 0.2) * w * 1.4)}Z" fill="#fff" opacity=".17"/>`)}
      <g fill="${dark}" opacity=".5">${dots}</g><path d="M${n(-20 * u)} ${n(h * 0.9)}L${n(w + 20 * u)} ${n(h * 0.72)}V${n(h * 0.8)}L${n(-20 * u)} ${n(h * 0.98)}Z" fill="${accent}"/><path d="M${n(-20 * u)} ${n(h)}L${n(w + 20 * u)} ${n(h * 0.82)}V${h}Z" fill="${dark}"/>
      ${many(9, () => `<circle cx="${n(w * r())}" cy="${n(h * (0.3 + r() * 0.5))}" r="${n((3 + r() * 9) * u)}" fill="${accent}"/>`)}
      <g transform="translate(${n(w * 0.5)} ${n(h * 0.58)}) rotate(-16) scale(${n(u * 112) / 100})" fill="none" stroke="${dark}" stroke-linecap="round" stroke-linejoin="round"><circle cx="46" cy="-164" r="33" fill="${dark}" stroke="none"/><path d="M16 -176Q44 -214 82 -178L112 -172" stroke-width="15"/><path d="M34 -124L-6 -18" stroke-width="54"/><path d="M22 -110L-74 -136L-134 -92M44 -96L122 -78L156 -140" stroke-width="25"/><path d="M-10 -14L74 32L34 116M-14 -10L-78 48L-104 122" stroke-width="33"/><path d="M-160 116Q-150 138 -128 138H78Q100 138 112 116" stroke-width="15" stroke="${accent}"/><circle cx="-96" cy="160" r="15" fill="#fff" stroke-width="7"/><circle cx="52" cy="160" r="15" fill="#fff" stroke-width="7"/></g>`;
  },
};

// Lettering. `wide` is the average glyph width in em, used to fit a title without measuring it.
const TYPES = {
  chrome: { font: 'Impact, Haettenschweiler, sans-serif', wide: 0.55, top: '#ffffff', mid: '#b9c6d4', low: '#5c6b7c', line: '#0d1420', caps: true, skew: -8 },
  fire: { font: '"Arial Black", Impact, sans-serif', wide: 0.76, top: '#fff6a8', mid: '#ff9d1f', low: '#c4200c', line: '#2b0803', caps: true, skew: -6 },
  serif: { font: 'Palatino Linotype, Book Antiqua, Georgia, serif', wide: 0.6, top: '#fff8dc', mid: '#e7bd5a', low: '#8b5a16', line: '#1d1206', caps: false, skew: 0 },
  bubble: { font: '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif', wide: 0.64, top: '#ffffff', mid: '#ffe95e', low: '#ff9f1c', line: '#5b1f7a', caps: false, skew: 0 },
  thin: { font: '"Century Gothic", "Trebuchet MS", sans-serif', wide: 0.72, top: '#ffffff', mid: '#e8f4fb', low: '#a9c9dc', line: '#0a1a26', caps: true, skew: 0 },
  blood: { font: 'Georgia, "Times New Roman", serif', wide: 0.9, top: '#fff', mid: '#d9d2c6', low: '#8e1414', line: '#050304', caps: true, skew: 0 },
  slab: { font: 'Rockwell, "Courier New", serif', wide: 0.84, top: '#fff3cf', mid: '#f3c06b', low: '#7a3410', line: '#2a1006', caps: true, skew: 0 },
} as const;
export type TypeName = keyof typeof TYPES;

/** Breaks a title into at most `max` balanced lines. */
function lines(text: string, max: number): string[] {
  const words = text.split(/\s+/), want = Math.min(max, Math.max(1, Math.round(Math.sqrt(text.length / 7)), words.length > 1 && text.length > 9 ? 2 : 1));
  const target = Math.max(text.length / want, ...words.map(x => x.length)), out: string[] = [''];
  for (const x of words) { const cur = out[out.length - 1]; if (cur && (cur + ' ' + x).length > target * 1.15 && out.length < want) out.push(x); else out[out.length - 1] = cur ? cur + ' ' + x : x; }
  return out;
}

function title(name: string, type: TypeName, box: { x: number; y: number; w: number; h: number; anchor?: 'start' | 'middle' }, max = 3) {
  const t = TYPES[type], ls = lines(t.caps ? name.toUpperCase() : name, max), long = Math.max(...ls.map(l => l.length));
  const size = Math.min(box.w / (long * t.wide), box.h / (ls.length * 0.98)), mid = box.anchor !== 'start', x = mid ? box.x + box.w / 2 : box.x;
  const top = box.y + (box.h - size * 0.98 * ls.length) / 2 + size * 0.8;
  const text = (paint: string) => ls.map((l, i) => `<text x="${n(x)}" y="${n(top + i * size * 0.98)}" ${paint}>${esc(l)}</text>`).join('');
  return `<defs>${lin('tt', [[0, t.top], [0.45, t.mid], [0.55, t.low], [1, t.mid]])}</defs><g font-family="${esc(t.font)}" font-weight="700" font-size="${n(size)}" text-anchor="${mid ? 'middle' : 'start'}" transform="${t.skew ? `translate(${n(-Math.tan((t.skew * Math.PI) / 180) * (top - size * 0.3))} 0) skewX(${t.skew})` : ''}">
    ${text(`fill="${t.line}" stroke="${t.line}" stroke-width="${n(size * 0.17)}" stroke-linejoin="round" transform="translate(0 ${n(size * 0.04)})"`)}${text(`fill="url(#tt)" stroke="${t.top}" stroke-width="${n(size * 0.012)}"`)}</g>`;
}

/** Percent-encoded so it survives any quoting in src="" or url(). */
function uri(w: number, h: number, body: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body.replace(/\n\s+/g, '')}</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/[()'*!]/g, x => '%' + x.charCodeAt(0).toString(16).toUpperCase());
}

const seedOf = (name: string, look: Look) => look.seed ?? [...name].reduce((v, x) => (v * 33 + x.charCodeAt(0)) >>> 0, 7);
const scene = (name: string, look: Look, w: number, h: number) => SCENES[look.scene](w, h, look.c, rng(seedOf(name, look)));

export const draw = {
  portrait: (name: string, l: Look) => uri(600, 900, scene(name, l, 600, 900) + `<rect y="850" width="600" height="50" fill="#0b0c10" opacity=".86"/><text x="24" y="882" font-family="Verdana, sans-serif" font-size="19" font-weight="700" letter-spacing="3" fill="#e9edf2">${esc((l.maker ?? 'PAPERKITE').toUpperCase())}</text><rect x="548" y="858" width="28" height="34" fill="#fff"/><text x="562" y="883" font-family="Arial, sans-serif" font-size="22" font-weight="700" text-anchor="middle" fill="#0b0c10">${'EKT'[seedOf(name, l) % 3]}</text>` + title(l.label ?? name, l.type, { x: 34, y: 34, w: 532, h: 250 })),
  landscape: (name: string, l: Look) => uri(460, 215, scene(name, l, 460, 215) + `<defs>${lin('sh', [[0, '#000', 0.62], [0.75, '#000', 0]], 'x1="0" y1="0" x2="1" y2="0"')}</defs><rect width="460" height="215" fill="url(#sh)"/>` + title(l.label ?? name, l.type, { x: 20, y: 34, w: 270, h: 146, anchor: 'start' })),
  /** The store's large capsule. */
  capsule: (name: string, l: Look) => uri(616, 353, scene(name, l, 616, 353) + title(l.label ?? name, l.type, { x: 58, y: 18, w: 500, h: 150 })),
  hero: (name: string, l: Look) => uri(1920, 620, scene(name, l, 1920, 620)),
  logo: (name: string, l: Look) => uri(640, 260, title(l.label ?? name, l.type, { x: 24, y: 12, w: 592, h: 236 })),
  /** Screenshot-like picture: a scene with a small score display. */
  shot: (name: string, l: Look, i: number) => uri(1280, 800, scene(name, { ...l, seed: seedOf(name, l) + i * 97 }, 1280, 800) + `<g font-family="Verdana, sans-serif" font-weight="700" fill="#fff"><rect x="40" y="36" width="300" height="54" rx="10" fill="#000" opacity=".45"/><text x="62" y="73" font-size="28">SCORE ${(i + 1) * 13370}</text><rect x="1000" y="36" width="240" height="20" rx="10" fill="#000" opacity=".45"/><rect x="1003" y="39" width="${120 + ((i * 47) % 110)}" height="14" rx="7" fill="#7ee04a"/></g>`),
};
export type ArtKind = 'portrait' | 'landscape' | 'hero' | 'logo';
