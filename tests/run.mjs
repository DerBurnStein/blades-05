// npm test [-- name ...]: packs the theme once, then runs every tests/*.test.mjs, three at a time.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pack } from '../tools/pack.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..'), cache = resolve(root, '.cache/harness'), tmp = resolve(cache, 'tmp');
const AT_ONCE = 3, LIMIT = 180; // seconds for one job
// Pages are drawn by the processor in these tests, so more at once makes all of them slower: five were too many for 20 threads.
/** Files that can do a share of their work: started this many times with PART=1/n, 2/n... */
const PARTS = { 'align.test.mjs': 3, 'panels.test.mjs': 2, 'ui.test.mjs': 2 };
/** Files with checks that measure speed: once more with PART=alone, after everything else, one by one. */
const ALONE = ['ui.test.mjs'];
const wanted = process.argv.slice(2), dist = resolve(root, 'dist'), times = resolve(cache, 'times.json');
mkdirSync(tmp, { recursive: true });

const read = () => { try { return JSON.parse(readFileSync(times, 'utf8')); } catch { return {}; } };
const took = read(), secs = ms => `${(ms / 1000).toFixed(1)} s`;
const tests = readdirSync(here).filter(f => f.endsWith('.test.mjs') && (!wanted.length || wanted.some(w => f.includes(w))))
  .flatMap(f => (PARTS[f] ? Array.from({ length: PARTS[f] }, (_, i) => `${f} ${i + 1}/${PARTS[f]}`) : [f]))
  .sort((a, b) => (took[b] ?? 1e9) - (took[a] ?? 1e9)); // slowest first; new ones before all
if (!tests.length) { console.error(`No test matches ${wanted.join(', ')}`); process.exit(1); }

const start = Date.now();
await pack({ out: dist, synth: true });
const env = { ...process.env, TMP: tmp, TEMP: tmp, TMPDIR: tmp, BLADES_PACKED: dist };

/** Stops a test that hangs, together with the Chrome it started. */
const stop = child => (process.platform === 'win32' ? spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' }) : child.kill('SIGKILL'));
const run = file => new Promise(done => {
  const [name, part] = file.split(' '), from = Date.now(), child = spawn(process.execPath, [resolve(here, name)], { cwd: root, env: part ? { ...env, PART: part } : env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '', late = false;
  for (const s of [child.stdout, child.stderr]) s.setEncoding('utf8').on('data', d => { output += d; });
  const timer = setTimeout(() => { late = true; stop(child); }, LIMIT * 1000);
  child.on('error', e => { output += e.stack; });
  child.on('close', code => {
    clearTimeout(timer);
    const ok = code === 0 && !late, ms = Date.now() - from; if (ok) took[file] = ms;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${file}  ${secs(ms)}${late ? `  stopped after ${LIMIT} s` : ''}`);
    if (!ok) console.log(output.replace(/\r/g, '').trimEnd().replace(/^/gm, '      ') || '      (no output)');
    done(ok);
  });
});

const queue = [...tests], last = ALONE.filter(f => tests.some(t => t.startsWith(f))).map(f => `${f} alone`), results = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let f; (f = queue.shift());) results.push(await run(f)); }));
for (const f of last) results.push(await run(f));
writeFileSync(times, JSON.stringify(took));
const failed = results.filter(ok => !ok).length;
console.log(`${results.length - failed} of ${results.length} passed in ${secs(Date.now() - start)}`);
process.exitCode = failed ? 1 : 0;
