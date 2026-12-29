// Paints the living background (see waves.ts). Runs in a worker, or in the page where that is not possible.
const FPS = 30, LATE = 50, WIDTH = 320, PULSES = 3, PULSE_LIFE = 2.6;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `
precision highp float;
uniform vec2 size;      // buffer pixels
uniform float ratio;    // width / height of the page
uniform float t;
uniform float down;     // 1: the first row of pixels is the top one
uniform vec3 page[4];
uniform vec3 hot, dark;
uniform vec3 pulse[${PULSES}]; // x, y in page heights, age in seconds (negative: unused)

float bell(float x, float w) { x /= w; return exp(-x * x); }
// A streak of light: crisp on its outer side, washed out behind.
float beam(float d, float edge, float tail) { return smoothstep(edge, 0., d) * smoothstep(-tail, 0., d); }

void main() {
  vec2 uv = gl_FragCoord.xy / size; uv.y = mix(1. - uv.y, uv.y, down);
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

export interface Look { page: number[]; hot: number[]; dark: number[] }
/** Called when a picture has just been painted: it is on the canvas, or in `pixels()`. */
export type Show = () => void;
/** Pixels of a page's picture. */
export const sizeFor = (w: number, h: number): [number, number] => [WIDTH, Math.max(1, Math.round((WIDTH * h) / w))];
interface Target { show: Show; look: Look; w: number; h: number; on: boolean; stale: boolean; /** Seconds it has been moving, and when it was last painted. */ time: number; seen: number; pulses: { x: number; y: number; at: number }[] }
export interface Painted { move(on: boolean): void; ripple(x: number, y: number): void; remove(): void; time(): number }
/** `frame` calls back when the next picture is due, at least `ms` from now. */
export interface Clock { now(): number; frame(ms: number, f: () => void): () => void }

export class Surface {
  private gl: WebGLRenderingContext | null = null;
  private at: Record<string, WebGLUniformLocation | null> = {};
  private targets = new Set<Target>();
  private next: (() => void) | null = null; private last = 0; private due = 0; private rest = 0; private lost = false; private held = false;
  /** `read`: pictures are fetched with `pixels()` instead of being copied from the canvas. */
  constructor(private clock: Clock, private canvas: HTMLCanvasElement | OffscreenCanvas, private read = false) {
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
    for (const n of ['size', 'ratio', 't', 'down', 'page', 'hot', 'dark', 'pulse']) this.at[n] = gl.getUniformLocation(program, n);
    return true;
  }
  /** The picture just painted, top row first. Waits until the graphics chip is done with it, so call it off the page's thread. */
  pixels(spare?: ArrayBuffer): ArrayBuffer {
    const { width, height } = this.canvas, size = width * height * 4, out = spare?.byteLength === size ? spare : new ArrayBuffer(size);
    this.gl!.readPixels(0, 0, width, height, this.gl!.RGBA, this.gl!.UNSIGNED_BYTE, new Uint8Array(out)); return out;
  }
  add(show: Show, look: Look, w: number, h: number, time: number): Painted {
    const now = this.clock.now(), t: Target = { show, look, w, h, time, seen: now, on: false, stale: true, pulses: [] };
    this.targets.add(t); this.paint(t, now);
    return {
      move: on => { t.on = on; if (on) this.wake(); },
      ripple: (x, y) => { if (t.on) t.pulses = [...t.pulses.slice(1 - PULSES), { x: x / h, y: y / h, at: this.clock.now() }]; },
      remove: () => { this.targets.delete(t); }, time: () => t.time,
    };
  }
  hold(on: boolean) { this.held = on; if (!on) this.wake(); }
  // Sleeps between its own pictures: asking for every screen refresh would keep the machine busy for nothing.
  private wake() {
    if (this.next || this.held) return;
    const now = this.clock.now(), ms = Math.max(0, 1000 / FPS + this.rest - (now - this.last));
    this.due = now + ms; this.next = this.clock.frame(ms, this.frame);
  }
  private frame = () => {
    this.next = null;
    const busy = [...this.targets].filter(t => t.on || t.stale), now = this.clock.now();
    if (this.held || !busy.length) return;
    // Called late: the machine has more important work, so the light leaves it twice that much time.
    const late = now - this.due; this.rest = late > LATE ? Math.min(1200, 2 * late) : 0;
    this.last = now; busy.forEach(t => this.paint(t, now)); this.wake();
  };
  private paint(t: Target, now: number) {
    const { gl, at, canvas } = this, [width, height] = sizeFor(t.w, t.h);
    if (!gl || this.lost || gl.isContextLost()) return;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    t.time += Math.min(0.05, Math.max(0, (now - t.seen) / 1000)); t.seen = now;
    t.pulses = t.pulses.filter(p => now - p.at < PULSE_LIFE * 1000);
    const pulses = new Float32Array(PULSES * 3).fill(-1); t.pulses.forEach((p, i) => pulses.set([p.x, p.y, (now - p.at) / 1000], i * 3));
    gl.viewport(0, 0, width, height);
    gl.uniform2f(at.size, width, height); gl.uniform1f(at.ratio, t.w / t.h); gl.uniform1f(at.t, t.time); gl.uniform1f(at.down, this.read ? 1 : 0);
    gl.uniform3fv(at.page, t.look.page); gl.uniform3fv(at.hot, t.look.hot); gl.uniform3fv(at.dark, t.look.dark); gl.uniform3fv(at.pulse, pulses);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    t.show(); t.stale = false;
  }
  end() { this.next?.(); this.held = true; this.targets.clear(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
}
