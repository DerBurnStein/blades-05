// Runs the real sound engine in headless Chrome against the real files. node tests/audio.test.mjs
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sounds = resolve(root, 'package/sounds/blades');
// Chrome's throw-away profile stays inside the project; must be set before playwright loads.
const tmp = resolve(root, '.cache/audio/tmp');
mkdirSync(tmp, { recursive: true });
Object.assign(process.env, { TEMP: tmp, TMP: tmp, TMPDIR: tmp });
const { build } = await import('esbuild');
const { chromium } = await import('playwright');

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: String(detail) });

// ---- files on disk ----
const wavs = readdirSync(sounds).filter(f => f.endsWith('.wav'));
const pack = JSON.parse(readFileSync(resolve(sounds, 'pack.json'), 'utf8'));
const mapped = Object.values(pack.mappings).flat();
check('pack.json maps only to files that exist', mapped.length && mapped.every(f => existsSync(resolve(sounds, f))), mapped.filter(f => !existsSync(resolve(sounds, f))));
const sources = readFileSync(resolve(sounds, 'SOURCES.md'), 'utf8');
const md5 = f => createHash('md5').update(readFileSync(resolve(sounds, f))).digest('hex');
const unlisted = wavs.filter(f => !sources.split('\n').some(l => l.includes(`\`${f}\``) && l.includes(md5(f))));
check('SOURCES.md lists every file with its md5', wavs.length && !unlisted.length, unlisted);

const bundle = await build({
  absWorkingDir: root, bundle: true, write: false, format: 'iife', globalName: 'Snd', target: 'es2020',
  stdin: { resolveDir: root, loader: 'ts', contents: `export * from './src/audio/engine'; export { CUES } from './src/audio/cues'; export { renderCue } from './src/audio/synth';` },
  plugins: [{ name: 'host-stub', setup(b) {
    b.onResolve({ filter: /^themehub\/native$/ }, a => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const getSettings = () => ({}), updateSettings = () => {};' }));
  } }],
});

// /ok/ real files, /none/ 404, /html/ a web page with status 200, /slow/ real files after 400 ms
const server = createServer((req, res) => {
  const [, mode, ...rest] = new URL(req.url, 'http://x').pathname.split('/');
  const file = resolve(sounds, basename(rest.join('/')));
  if (mode === 'html' || !rest.length) return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>t</title>');
  if (mode === 'none' || !existsSync(file)) return res.writeHead(404).end('not found');
  setTimeout(() => res.writeHead(200, { 'content-type': 'audio/wav' }).end(readFileSync(file)), mode === 'slow' ? 400 : 0);
});

let browser;
const cleanUp = async () => { await browser?.close().catch(() => {}); server.closeAllConnections(); server.close(); };
const watchdog = setTimeout(async () => { console.error('FAIL  timed out after 27 s'); await Promise.race([cleanUp(), new Promise(r => setTimeout(r, 2000))]); process.exit(1); }, 27000);

async function inPage() {
  const { createSfx, CUES, renderCue } = Snd;
  const out = { checks: [], table: [] };
  const ok = (name, pass, detail = '') => out.checks.push({ name, ok: !!pass, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
  const section = async (name, fn) => { try { await fn(); } catch (e) { ok(name, false, e.stack); } };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, ms = 3000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await sleep(5); } return true; };
  const groups = { blade: true, move: true, select: true, back: true, guide: true, error: true };
  const cfg = (over = {}) => ({ enabled: true, volume: 1, groups: { ...groups, ...over.groups }, fallback: over.fallback ?? 'synth', ...(({ groups: _, ...r }) => r)(over) });
  const from = mode => path => `/${mode}/${path}`;
  const cues = Object.keys(CUES);

  // The engine runs in this window but must only ever use the one it is given.
  window.AudioContext = class { constructor() { throw new Error('engine used the global AudioContext'); } };

  /** An iframe standing in for Steam's UI window, logging every node the engine makes in it. */
  function makeView() {
    const frame = document.body.appendChild(document.createElement('iframe')), w = frame.contentWindow;
    const log = Object.assign([], { nodes: 0, fetches: 0, contexts: [] });
    const Real = w.AudioContext, proto = w.BaseAudioContext.prototype;
    w.AudioContext = class extends Real { constructor(o) { super(o); log.contexts.push(this); log.options = o; } };
    for (const k of ['createBufferSource', 'createGain']) { const f = proto[k]; proto[k] = function () { log.nodes++; return f.call(this); }; }
    const fetch = w.fetch;
    w.fetch = function (...a) { log.fetches++; return fetch.apply(this, a); };
    const start = w.AudioBufferSourceNode.prototype.start, stop = w.AudioScheduledSourceNode.prototype.stop;
    w.AudioBufferSourceNode.prototype.start = function (when, offset = 0) { log.push({ when, offset, buffer: this.buffer, src: this, at: this.context.currentTime }); return start.call(this, when, offset); };
    w.AudioScheduledSourceNode.prototype.stop = function (t) { const e = log.find(e => e.src === this); if (e) e.stop = t - this.context.currentTime; return stop.call(this, t); };
    return { frame, w, log };
  }
  async function ready(mode = 'ok', over) {
    const v = makeView(), sfx = createSfx(typeof mode === 'function' ? mode : from(mode));
    sfx.attach(v.w); sfx.configure(cfg(over)); await sfx.preload();
    await until(() => sfx.status().context === 'running');
    v.log.length = v.log.nodes = 0;
    return { ...v, sfx, ctx: v.log.contexts[0] };
  }
  /** Same engine, same node graph, rendered to samples instead of a speaker. */
  async function render(mode, script, { seconds = 1, rate = 48000, volume = 1 } = {}) {
    const v = makeView(), off = new v.w.OfflineAudioContext(2, rate * seconds, rate);
    Object.defineProperty(off, 'state', { get: () => 'running' });
    off.close = async () => {};
    v.w.AudioContext = function () { return off; };
    const sfx = createSfx(from(mode));
    sfx.attach(v.w); sfx.configure(cfg({ volume })); await sfx.preload();
    for (const [t, fn] of script) { if (!t) fn(sfx); else off.suspend(t).then(() => { fn(sfx); off.resume(); }); }
    const b = await off.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1);
    v.frame.remove();
    return { L, R, rate };
  }
  const peakOf = ({ L, R, rate }) => { let p = 0, at = 0; for (let i = 0; i < L.length; i++) { const a = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (a > p) { p = a; at = i; } } return { peak: p, ms: at / rate * 1000 }; };
  const loud = ({ L, R, rate }) => { const w = rate * 0.05; let e = 0, best = 0; for (let i = 0; i < L.length; i++) { e += L[i] ** 2 + R[i] ** 2; if (i >= w) e -= L[i - w] ** 2 + R[i - w] ** 2; best = Math.max(best, e); } return 10 * Math.log10(best / w / 2 + 1e-12); };
  const firstSound = ({ L, R, rate }, p) => { for (let i = 0; i < L.length; i++) if (Math.max(Math.abs(L[i]), Math.abs(R[i])) > p * 0.05) return i / rate * 1000; };

  await section('real files', async () => {
    const { sfx, log, w, ctx } = await ready();
    const st = sfx.status();
    ok('every file decodes; only error is a stand-in', st.context === 'running' && cues.every(c => st.cues[c] === (c === 'error' ? 'synth' : 'file')), st);
    ok('context asks for interactive latency', log.options?.latencyHint === 'interactive', `base latency ${(ctx.baseLatency * 1000).toFixed(1)} ms`);

    for (const cue of cues) {
      log.length = 0;
      sfx.play(cue);
      const [e] = log;                       // same task: nothing awaited since play()
      ok(`${cue}: starts synchronously`, log.length === 1 && e.when === 0, log.length);
      if (e) out.table.push({ cue, file: st.cues[cue] === 'file' ? CUES[cue].files.join(' ') : '(synth)', gain: CUES[cue].gain, trimMs: +(e.offset * 1000).toFixed(1), lengthMs: Math.round(e.buffer.duration * 1000) });
    }
    const trim = Object.fromEntries(out.table.map(r => [r.cue, r.trimMs]));
    const range = { move: [45, 56], select: [28, 36], toggle: [28, 36], back: [9, 16], enter: [0, 10], guideOpen: [0, 10], guideClose: [0, 10], error: [0, 3] };
    for (const [c, [lo, hi]] of Object.entries(range)) ok(`${c}: trim offset is sane`, trim[c] >= lo && trim[c] <= hi, `${trim[c]} ms, expected ${lo}-${hi}`);
    ok('blade: not trimmed', trim.blade === 0, trim.blade);

    log.length = 0;
    for (const v of [0, 1, 2, 3, 4, -1, NaN]) sfx.play('blade', v);
    const b = log.map(e => e.buffer);
    ok('blade: variation picks 4 different files', b.length === 7 && new Set(b.slice(0, 4)).size === 4, b.map(x => x.duration.toFixed(3)));
    ok('blade: variation wraps and survives nonsense', b[4] === b[0] && b[5] === b[3] && b[6] === b[0]);
    ok('blade: each new slide stops the one before within 40 ms', log.slice(0, 6).every(e => Math.abs(e.stop - 0.04) < 0.002) && log[6].stop === undefined, log.map(e => e.stop));

    await sleep(60); log.length = 0;
    for (let i = 0; i < 5; i++) sfx.play('move');
    const burst = log.length; await sleep(60); sfx.play('move');
    ok('move: repeats within 45 ms are dropped, later ones play', burst === 1 && log.length === 2, [burst, log.length]);

    log.length = log.nodes = 0;
    for (const off of [{ enabled: false }, { volume: 0 }, { volume: NaN }, { groups: Object.fromEntries(Object.keys(groups).map(g => [g, false])) }]) {
      sfx.configure(cfg(off)); await sleep(50); for (const c of cues) sfx.play(c);
    }
    ok('muted, volume 0 or groups off: no nodes created', log.nodes === 0 && log.length === 0, log.nodes);
    sfx.configure(cfg({ groups: { move: false } })); sfx.play('move'); sfx.play('select');
    ok('one group off leaves the others on', log.length === 1, log.length);
    sfx.configure(cfg({ enabled: false }));
    ok('muting cuts a sound that is playing', log[0].stop <= 0.021, log[0].stop);
    sfx.configure(cfg());

    // A context that went to sleep.
    const wake = ctx.resume.bind(ctx);
    const asleep = async delay => { await ctx.suspend(); ctx.resume = () => sleep(delay).then(wake); log.length = 0; sfx.play('select'); const now = log.length; await sleep(delay + 150); return [now, log.length]; };
    const quick = await asleep(30), late = await asleep(260);
    ok('suspended: plays once resumed in time', quick[0] === 0 && quick[1] === 1, quick);
    ok('suspended: dropped when resumed too late', late[1] === 0 && ctx.state === 'running', late);
    delete ctx.resume;

    // Steam replaces its window.
    const second = makeView();
    sfx.attach(second.w); document.body.removeChild(w.frameElement);
    ok('second window: files reload without another preload()', await until(() => sfx.status().cues.blade === 'file' && sfx.status().context === 'running'), sfx.status());
    log.nodes = 0; sfx.play('select');
    ok('second window: plays there, first context closed', second.log.length === 1 && log.nodes === 0 && ctx.state === 'closed', [second.log.length, log.nodes, ctx.state]);

    sfx.dispose(); sfx.dispose(); second.log.length = 0; sfx.play('select'); await sfx.preload();
    ok('dispose: twice is fine, closes the context, later calls do nothing', second.log.length === 0 && second.log.contexts.length === 1 && await until(() => second.log.contexts[0].state === 'closed'), second.log.contexts[0].state);
  });

  await section('missing files', async () => {
    for (const mode of ['none', 'html']) {
      const what = mode === 'none' ? '404' : 'HTML instead of audio';
      const { sfx, log } = await ready(mode), asked = log.fetches;
      for (const c of cues) sfx.play(c);
      ok(`${what}: not asked for again on every press`, asked === 12 - 1 && log.fetches === asked, [asked, log.fetches]);
      ok(`${what}: every cue has a stand-in, played synchronously`, cues.every(c => sfx.status().cues[c] === 'synth') && log.length === cues.length, [sfx.status().cues, log.length]);
      sfx.configure(cfg({ fallback: 'silent' })); await sleep(50); log.nodes = 0;
      for (const c of cues) sfx.play(c);
      ok(`${what}: fallback 'silent' is silent`, cues.every(c => sfx.status().cues[c] === 'silent') && log.nodes === 0, [sfx.status().cues, log.nodes]);
      sfx.dispose();
    }
    const dead = await ready(() => 'http://127.0.0.1:1/x.wav');
    dead.sfx.play('select');
    ok('no server: stand-in plays, nothing rejects', dead.log.length === 1 && dead.sfx.status().cues.select === 'synth', dead.sfx.status());
    dead.sfx.dispose();

    let up = false;
    const boot = await ready(path => up ? from('ok')(path) : null);
    ok('server not ready: pending', cues.every(c => boot.sfx.status().cues[c] === 'pending'), boot.sfx.status());
    boot.sfx.play('back');
    ok('server not ready: stand-in meanwhile', boot.log.length === 1, boot.log.length);
    up = true; boot.log.length = 0; boot.sfx.play('back');
    await until(() => boot.log.length);
    ok('server ready: next press loads and plays the file', boot.sfx.status().cues.back === 'file' && Math.abs(boot.log[0]?.buffer.duration - 0.333) < 0.002, boot.log[0]?.buffer.duration);
    await boot.sfx.preload();
    ok('server ready: preload picks up the rest', cues.every(c => boot.sfx.status().cues[c] === (c === 'error' ? 'synth' : 'file')), boot.sfx.status());
    boot.sfx.dispose();

    const slow = makeView(), s = createSfx(from('slow'));
    s.attach(slow.w); s.configure(cfg()); s.play('select');
    await until(() => s.status().cues.select === 'file');
    await sleep(50);
    ok('file arrives too late: that press stays silent', slow.log.length === 0 && s.status().cues.select === 'file', slow.log.length);
    s.play('select');
    ok('file arrives too late: the next press plays', slow.log.length === 1, slow.log.length);
    s.dispose();

    const muted = makeView(), m = createSfx(from('ok'));
    m.attach(muted.w); await m.preload(); m.play('move');
    m.configure(cfg({ enabled: false })); await m.preload(); m.play('move');
    ok('muted from the start: audio device never opened', muted.log.contexts.length === 0 && m.status().context === 'none', muted.log.contexts.length);
    m.configure(cfg());
    ok('unmuting loads the files', await until(() => m.status().cues.move === 'file'), m.status());
    m.dispose();

    const broken = makeView(), k = createSfx(() => { throw new Error('boom'); });
    broken.w.AudioContext = class { constructor() { throw new Error('no device'); } };
    k.play('move'); k.attach(broken.w); k.configure(cfg()); await k.preload(); k.play('move'); k.play('nonsense'); k.dispose();
    ok('no audio device: nothing throws', true);
  });

  await section('rendered sound', async () => {
    const level = {};
    for (const mode of ['ok', 'none']) for (const cue of cues) for (let v = 0; v < CUES[cue].files.length; v++) {
      const r = await render(mode, [[0, s => s.play(cue, v)]]), p = peakOf(r), first = firstSound(r, p.peak);
      const id = `${cue}${CUES[cue].files.length > 1 ? v + 1 : ''} (${mode === 'ok' && cue !== 'error' ? 'file' : 'synth'})`;
      ok(`${id}: audible, no clipping`, p.peak > 0.08 && p.peak <= 0.551, `peak ${p.peak.toFixed(3)}`);
      if (CUES[cue].trim) ok(`${id}: heard within 7 ms of the press`, first <= 7, `${first.toFixed(1)} ms`);
      if (cue === 'blade') {
        if (mode === 'none') ok(`${id}: peak lands at 370-410 ms`, p.ms >= 370 && p.ms <= 410, `${p.ms.toFixed(0)} ms`);
        else { const n = r.rate * 0.3, c = peakOf({ L: r.L.subarray(n), R: r.R.subarray(n), rate: r.rate }); ok(`${id}: clunk lands at 370-410 ms`, c.ms + 300 >= 370 && c.ms + 300 <= 410, `${(c.ms + 300).toFixed(0)} ms`); }
      }
      (level[mode] ??= {})[cue] ??= loud(r);
      if (mode === 'ok' && !v) Object.assign(out.table.find(t => t.cue === cue) ?? {}, { outPeak: +p.peak.toFixed(2), rms50: +level.ok[cue].toFixed(1) });
    }
    const l = level.ok;
    ok('balance: cursor is the quietest', cues.every(c => c === 'move' || l[c] > l.move), l);
    ok('balance: guide is within 6 dB of select', Math.abs(l.guideOpen - l.select) < 6 && Math.abs(l.guideClose - l.select) < 6, [l.guideOpen, l.guideClose, l.select]);
    ok('balance: stand-ins are within 6 dB of the files', cues.every(c => Math.abs(l[c] - level.none[c]) < 6), level.none);

    const half = peakOf(await render('ok', [[0, s => s.play('select')]], { volume: 0.5 })).peak, full = peakOf(await render('ok', [[0, s => s.play('select')]])).peak;
    ok('volume scales linearly', Math.abs(half * 2 - full) < 1e-3, [half, full]);
    const pile = peakOf(await render('ok', [[0, s => { for (let i = 0; i < 8; i++) for (const c of cues) s.play(c, i); }]])).peak;
    ok('everything at once, 8 times over, still does not clip', pile < 1, pile.toFixed(3));

    const one = await render('ok', [[0, s => s.play('blade', 1)]]);
    const both = await render('ok', [[0, s => s.play('blade', 0)], [0.128, s => s.play('blade', 1)]]);
    const shift = Math.round(0.128 * 48000);  // on a render-quantum boundary
    const diff = (a, b) => { let d = 0; for (let i = a * 48 | 0; i < b * 48; i++) d = Math.max(d, Math.abs(both.L[shift + i] - one.L[i])); return d; };
    ok('blade: the old slide is still fading at 10 ms and gone after 45', diff(0, 15) > 0.02 && diff(45, 500) < 1e-3, [diff(0, 15), diff(45, 500)]);

    for (const rate of [44100, 48000]) for (const v of [0, 1, 2, 3]) {
      const x = renderCue('blade', rate, v); let at = 0; x.forEach((s, i) => { if (Math.abs(s) > Math.abs(x[at])) at = i; });
      const ms = at / rate * 1000; ok(`synth blade ${v + 1} at ${rate} Hz: clunk on time`, ms >= 370 && ms <= 410, `${ms.toFixed(0)} ms`);
    }
    ok('stand-ins are identical every time', cues.every(c => { const a = renderCue(c, 48000), b = renderCue(c, 48000); return a.every((s, i) => s === b[i] && Number.isFinite(s)); }));
  });
  return out;
}

const pageErrors = [];
let table = [];
try {
  await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const r = await page.evaluate(inPage);
  results.push(...r.checks);
  table = r.table;
  check('no uncaught errors or rejections', !pageErrors.length, pageErrors.join(' | '));
} catch (e) {
  check('test run', false, e.stack);
} finally {
  clearTimeout(watchdog);
  await cleanUp();
}

const failed = results.filter(r => !r.ok), verbose = process.argv.includes('-v');
for (const r of results) if (!r.ok || verbose) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name}${r.detail ? `  [${r.detail}]` : ''}`);
if (verbose) console.table(table);
console.log(`audio: ${results.length - failed.length}/${results.length} passed`);
process.exitCode = failed.length ? 1 : 0;
