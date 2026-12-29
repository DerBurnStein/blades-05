// Icon set checks. Run: node tests/icons.test.mjs
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPOTS, exportIcons, loadIcons } from '../tools/export-icons.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAMES = 'spotlight burst controller films card download crown news person chat messages globe joystick trophy music picture video coin center console family memory network display setup games themes tools album pictures videos play next previous sound mute pause back brightness power sleep restart home check clock'.split(' ');
const BTNS = 'a b x y lb rb menu view dpad guide quick'.split(' ');
const { Icon, IconDefs, PadButton, Orb, RingLight, Brand, EXTRA, ICON_NAMES, h, render } = await loadIcons();

const ids = (s) => [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const refs = (s) => [...s.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]);
const defsMarkup = render(h(IconDefs));
const known = new Set(ids(defsMarkup));

/** Minimal well-formedness check: one root, balanced tags, quoted and unique attributes. */
function parseXml(src, label) {
  const open = []; let last = 0, roots = 0;
  for (const m of src.matchAll(/<(\/?)([A-Za-z][\w:-]*)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g)) {
    assert.equal(src.slice(last, m.index).trim(), '', `${label}: stray text`);
    last = m.index + m[0].length;
    if (m[1]) { assert.equal(open.pop(), m[2], `${label}: tag mismatch`); continue; }
    const attrs = [...m[3].matchAll(/([\w:-]+)="/g)].map((a) => a[1]);
    assert.equal(new Set(attrs).size, attrs.length, `${label}: repeated attribute`);
    if (!open.length) roots++;
    if (!m[4]) open.push(m[2]);
  }
  assert.equal(src.slice(last).trim(), '', `${label}: trailing content`);
  assert.equal(open.length, 0, `${label}: unclosed tags`); assert.equal(roots, 1, `${label}: one root`);
}
/** Rules every rendered piece has to meet. */
function check(markup, label) {
  parseXml(markup, label);
  assert.ok((markup.match(/<(path|ellipse)\b/g) || []).length >= 2, `${label}: empty`);
  assert.ok(!/<(filter|text|tspan|image|use|foreignObject|style|script)\b|\sfilter=|href=/.test(markup), `${label}: forbidden element`);
  assert.ok(!/NaN|undefined|null|Infinity/.test(markup), `${label}: bad number`);
  assert.deepEqual(ids(markup), [], `${label}: icons must not define ids`);
  for (const r of refs(markup)) assert.ok(known.has(r), `${label}: unresolved #${r}`);
}

const tests = {
  'names match the agreed list'() { assert.deepEqual([...ICON_NAMES].sort(), [...NAMES].sort()); },
  'shared defs: unique, prefixed, not display:none'() {
    const all = ids(defsMarkup);
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.length && all.every((i) => i.startsWith('b5i-')));
    assert.ok(!/display:\s*none/.test(defsMarkup));
    parseXml(defsMarkup, 'defs');
  },
  'every icon renders, takes its colours from the page and casts a shadow'() {
    for (const name of [...NAMES, ...Object.keys(EXTRA)]) for (const size of [28, 57, 120]) {
      const svg = render(h(Icon, { name, size })); check(svg, `${name}/${size}`); assert.match(svg, /aria-hidden="true"/);
      if (name !== 'center') { assert.ok(svg.includes('var(--pale,') && svg.includes('var(--cast,'), `${name}: colours`); assert.match(svg, /translate\(-[\d.]+ [\d.]+\)/, `${name}: shadow falls to the lower left`); }
    }
  },
  'the shadow is as wide on every size'() {
    const px = (size) => { const [, x, y] = render(h(Icon, { name: 'card', size })).match(/translate\(-([\d.]+) ([\d.]+)\)/); return [x * size / 64, y * size / 64]; };
    const [a, b] = [px(37), px(57)]; for (const i of [0, 1]) assert.ok(Math.abs(a[i] - b[i]) < 0.1, `${a} against ${b}`);
  },
  'pad buttons, active and dimmed'() {
    for (const btn of BTNS) for (const size of [26, 64]) {
      const on = render(h(PadButton, { btn, size })), off = render(h(PadButton, { btn, size, dim: true }));
      check(on, `pad ${btn}`); check(off, `pad ${btn} dim`);
      assert.deepEqual(refs(off), [], `pad ${btn} dim: must be flat and colourless`);
    }
  },
  'orb and ring light'() {
    const [xbox, plain] = ['xbox', 'plain'].map((brand) => render(h(Brand.Provider, { value: brand }, h(Orb, { size: 160 }))));
    check(xbox, 'X sphere'); check(plain, 'plain orb'); assert.notEqual(xbox, plain, 'the neutral names get their own emblem'); assert.equal(render(h(Orb, { size: 160 })), xbox, 'the X sphere is the standard one');
    for (const brand of ['xbox', 'plain']) check(render(h(Brand.Provider, { value: brand }, h(RingLight, { quadrant: 0 }))), `ring, ${brand}`);
    const lit = (p) => render(h(RingLight, p)).split('#2fce2c').length - 1;
    for (const quadrant of [0, 1, 2, 3]) { check(render(h(RingLight, { quadrant })), `ring ${quadrant}`); assert.equal(lit({ quadrant }), 1); }
    assert.deepEqual([0, 0.1, 0.25, 0.3, 0.6, 1].map((level) => lit({ level })), [0, 1, 1, 2, 3, 4]);
    check(render(h(RingLight, { level: 0.37 })), 'ring level');
  },
  'a screen full of icons has no duplicate ids'() {
    const page = render(h('div', null, h(IconDefs), NAMES.flatMap((name) => [h(Icon, { key: name, name }), h(Icon, { key: name + 2, name, size: 57 })])));
    const all = ids(page); assert.equal(new Set(all).size, all.length);
    for (const r of refs(page)) assert.ok(all.includes(r), `unresolved #${r}`);
  },
  async 'sources stay under 45 KB'() {
    let n = 0; for (const file of await readdir(path.join(root, 'src/icons'))) n += (await stat(path.join(root, 'src/icons', file))).size;
    assert.ok(n < 45 * 1024, `${n} bytes`);
  },
  async 'exported SVGs are standalone, well formed and up to date'() {
    const tmp = await mkdtemp(path.join(root, '.cache/icons/export-'));
    try {
      await exportIcons(tmp);
      const pkg = path.join(root, 'package/assets/icons'), files = (await readdir(pkg)).filter((f) => f.endsWith('.svg'));
      assert.deepEqual(files.sort(), Object.keys(SPOTS).map((s) => `${s}.svg`).sort());
      for (const file of files) {
        assert.match(file, /^[a-z0-9][a-z0-9-]{0,40}\.svg$/);
        const svg = await readFile(path.join(pkg, file), 'utf8');
        parseXml(svg, file); assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
        const own = ids(svg); assert.equal(new Set(own).size, own.length, `${file}: duplicate ids`);
        for (const r of refs(svg)) assert.ok(own.includes(r), `${file}: unresolved #${r}`);
        assert.ok(!/<(filter|text|image|script|style)\b|href=|currentColor|var\(/.test(svg), `${file}: forbidden content`);
        assert.equal(svg, await readFile(path.join(tmp, file), 'utf8'), `${file} is stale: run node tools/export-icons.mjs`);
      }
    } finally { await rm(tmp, { recursive: true, force: true }); }
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { await fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.error(`FAIL ${name}\n     ${e.message}`); }
}
console.log(failed ? `icons: ${failed} failed` : `icons: all ${Object.keys(tests).length} passed`);
process.exitCode = failed ? 1 : 0;
