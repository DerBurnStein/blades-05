// The living background: slow swells, sweeping beams of light and rings that spread like
// ripples on water. One tiny WebGL surface per window paints every page at a quarter of the
// stage size (the blur is free that way) and copies the result into the page's own canvas.
import type { Palette } from '../config/theme';

const FPS = 30, WIDTH = 320, PULSES = 3, PULSE_LIFE = 2.6;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `
precision highp float;
uniform vec2 size;      // buffer pixels
uniform float ratio;    // width / height of the page
uniform float t;
uniform vec3 page[4];
uniform vec3 hot, dark;
uniform vec3 pulse[${PULSES}]; // x, y in page heights, age in seconds (negative: unused)

float bell(float x, float w) { x /= w; return exp(-x * x); }
// A streak of light: crisp on its outer side, washed out behind.
float beam(float d, float edge, float tail) { return smoothstep(edge, 0., d) * smoothstep(-tail, 0., d); }

void main() {
  vec2 uv = gl_FragCoord.xy / size; uv.y = 1. - uv.y;
  vec2 p = vec2(uv.x * ratio, uv.y);

  vec3 c = mix(page[0], page[1], smoothstep(.12, .40, uv.y));
  c = mix(c, page[2], smoothstep(.46, .72, uv.y));
  c = mix(c, page[3], smoothstep(.68, .90, uv.y));

  // Swell: everything below is seen through slowly rolling water.
  vec2 q = p + .055 * vec2(sin(p.y * 4.1 + t * .43) + .6 * sin(p.y * 7.3 - t * .31), cos(p.x * 3.2 - t * .37) + .6 * sin(p.x * 5.9 + t * .27));

  // Rings that spread from a drifting centre.
  vec2 o = vec2(ratio * (.50 + .10 * sin(t * .083)), .40 + .07 * cos(t * .11));
  vec2 v = (q - o) * vec2(.82, 1.22);
  float r = length(v);
  float phase = r * 10.5 - t * .62 + 1.3 * sin(v.x * 2.3 + t * .19) * v.y;
  float ring = sin(phase), body = smoothstep(.0, .22, r) * smoothstep(1.35, .35, r);
  c = mix(c, dark, .30 * body * smoothstep(.05, -1., ring));
  c = mix(c, hot, .42 * body * smoothstep(.1, 1., ring));

  // Broad waves of light rolling through, left to right.
  float roll = sin(q.x * 2.1 + q.y * 1.5 - t * .33) * .5 + sin(q.x * 1.3 - q.y * 2.6 + t * .21) * .5;
  c = mix(c, hot, .34 * smoothstep(.05, .95, roll) * smoothstep(1.02, .55, uv.y));
  c = mix(c, dark, .26 * smoothstep(.10, .95, -roll));

  // Beams: arcs of light around a point far off the lower right, swinging slowly.
  vec2 b = vec2(1.70 + .10 * sin(t * .13), 1.20 + .06 * cos(t * .10));
  float d = length(p - b), swing = .10 * sin(t * .17);
  float reach = smoothstep(.62 * ratio, .05, p.x) * smoothstep(.95, .25, uv.y);
  float light = .60 * beam(d - (1.84 + swing), .035, .24)
              + .50 * beam(d - (1.965 + swing * .7 + .03 * sin(t * .29)), .016, .06)
              + .34 * beam(d - (1.62 - swing * 1.3), .05, .20);
  c += (mix(hot, vec3(1.), .35) - c) * light * reach * .72;

  // Ripples set off by the blades and the A button.
  for (int i = 0; i < ${PULSES}; i++) {
    float age = pulse[i].z;
    if (age < 0.) continue;
    float away = length((p - pulse[i].xy) * vec2(1., 1.12)) - age * .78;
    float fade = pow(max(0., 1. - age / ${PULSE_LIFE.toFixed(1)}), 1.6);
    float crest = bell(away, .045) + .55 * bell(away + .13, .05) + .30 * bell(away + .27, .06);
    c = mix(c, mix(hot, vec3(1.), .55), crest * fade * .55);
    c = mix(c, dark, bell(away - .075, .035) * fade * .28);
  }

  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(c, 1.);
}`;

export interface Wave {
  /** Keeps it moving, or freezes it on the current frame. */ move(on: boolean): void;
  /** Lets a ripple go from a point on the page (design units). */ ripple(x: number, y: number): void;
  remove(): void;
}
interface Target { ctx: CanvasRenderingContext2D; colors: Float32Array; hot: number[]; dark: number[]; w: number; h: number; on: boolean; stale: boolean; pulses: { x: number; y: number; at: number }[] }

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

class Surface {
  private gl: WebGLRenderingContext | null = null;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private targets = new Set<Target>();
  private raf = 0; private last = 0; private lost = false;
  constructor(private view: Window & typeof globalThis, private canvas: HTMLCanvasElement) {
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = !this.build(); this.targets.forEach(t => { t.stale = true; }); this.wake(); });
  }
  build(): boolean {
    const gl = (this.gl ??= this.canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }) as WebGLRenderingContext | null);
    if (!gl) return false;
    const program = gl.createProgram()!;
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // one triangle covers it
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'p');
    const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['size', 'ratio', 't', 'page', 'hot', 'dark', 'pulse']) this.at[n] = gl.getUniformLocation(program, n);
    return true;
  }
  add(canvas: HTMLCanvasElement, look: Palette, w: number, h: number): Wave | null {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;
    canvas.width = WIDTH; canvas.height = Math.max(1, Math.round((WIDTH * h) / w));
    const t: Target = { ctx, colors: new Float32Array(look.page.flatMap(rgb)), hot: rgb(look.hot), dark: rgb(look.dark), w, h, on: false, stale: true, pulses: [] };
    this.targets.add(t); this.paint(t, this.view.performance.now());
    return {
      move: on => { t.on = on; if (on) this.wake(); },
      ripple: (x, y) => { if (t.on) t.pulses = [...t.pulses.slice(1 - PULSES), { x: x / h, y: y / h, at: this.view.performance.now() }]; },
      remove: () => { this.targets.delete(t); },
    };
  }
  private wake() { if (!this.raf) this.raf = this.view.requestAnimationFrame(this.frame); }
  private frame = (now: number) => {
    const busy = [...this.targets].filter(t => t.on || t.stale);
    this.raf = busy.length ? this.view.requestAnimationFrame(this.frame) : 0;
    if (now - this.last < 1000 / FPS - 3) return;
    this.last = now; busy.forEach(t => this.paint(t, now));
  };
  private paint(t: Target, now: number) {
    const { gl, at, canvas } = this, { width, height } = t.ctx.canvas;
    if (!gl || this.lost || gl.isContextLost()) return;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    t.pulses = t.pulses.filter(p => now - p.at < PULSE_LIFE * 1000);
    const pulses = new Float32Array(PULSES * 3).fill(-1); t.pulses.forEach((p, i) => pulses.set([p.x, p.y, (now - p.at) / 1000], i * 3));
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.size, width, height); gl.uniform1f(at.ratio, t.w / t.h); gl.uniform1f(at.t, (now / 1000) % 3600 + 8);
    gl.uniform3fv(at.page, t.colors); gl.uniform3fv(at.hot, t.hot); gl.uniform3fv(at.dark, t.dark); gl.uniform3fv(at.pulse, pulses);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    t.ctx.drawImage(canvas, 0, 0); t.stale = false;
  }
  end() { this.view.cancelAnimationFrame(this.raf); this.targets.clear(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
}

// `null` once a window has turned out to have no usable WebGL.
let surfaces = new Map<Window, Surface | null>();
/** Starts painting into `canvas`, or returns null when this window cannot do WebGL. */
export function addWave(canvas: HTMLCanvasElement, look: Palette, w: number, h: number): Wave | null {
  const view = canvas.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  if (!view) return null;
  if (!surfaces.has(view)) {
    let s: Surface | null = null;
    try { s = new Surface(view, canvas.ownerDocument.createElement('canvas')); if (!s.build()) s = null; } catch { s = null; }
    surfaces.set(view, s);
  }
  return surfaces.get(view)?.add(canvas, look, w, h) ?? null;
}
export function endWaves() { surfaces.forEach(s => s?.end()); surfaces = new Map(); }
