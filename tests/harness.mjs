// Opens the theme in the preview host inside a real (headless) Chrome.
//
//   import { withPage } from './harness.mjs';
//   await withPage({ query: { games: 5 } }, async ({ page, host, press, errors }) => {
//     await press('right');                       // a button name or any Playwright key
//     await press('steam');                       // Steam button; 'qam' is the "..." button
//     (await host.calls('launch')).length;        // everything the theme asked the host or Steam for
//     await host.setBusy(true);                   // every window.__host function works like this
//   });                                           // closes, and fails if the page reported any error
//
// `open()` is the same without the wrapper: call close() yourself; it never checks `errors` for you.
//
// Recorded operations: launch, activate, details, nativeMenu, showSteamHome, openSettings, openMedia,
// playTrailer, playVideo, openDestination, closeDestination, playSound, updateSettings, request:<op>,
// themeMounted, dispose, steam:back (B the theme left to Steam), steam:<MenuStore method>,
// nav:<Navigation method>, system:<SteamClient.System method>, apps:TerminateApp.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const cache = resolve(root, '.cache/harness');
const tmp = resolve(cache, 'tmp');
mkdirSync(tmp, { recursive: true });
Object.assign(process.env, { TMP: tmp, TEMP: tmp, TMPDIR: tmp }); // before Chrome or Python start

const { chromium } = await import('playwright');
const { startPreview } = await import('../preview/serve.mjs');

export const BUTTONS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'Enter', b: 'Escape', x: 'x', y: 'y', menu: 'm', l1: 'q', r1: 'e', l2: 'z', r2: 'c', steam: 'F1', qam: 'F2' };

/** Chrome that can only reach this machine, with everything drawn in software so it works the same without a graphics card. `gpu`: with it. */
export async function launchChrome(gpu = false) {
  const draw = gpu ? ['--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const start = () => chromium.launch({ channel: 'chrome', timeout: 40000, args: [...draw, '--ignore-gpu-blocklist', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  // A test once hung for its full 3 minutes before any page opened, which is how long Playwright waits for Chrome by default.
  // Nothing of the theme runs by then, so one more try hides no fault of it.
  return start().catch(e => { if (e.name !== 'TimeoutError') throw e; console.log('  note: Chrome did not start within 40 s; trying once more'); return start(); });
}

/** Missing on purpose: the preview's broken artwork, and the one sound the theme always makes itself. */
const EXPECTED_404 = /\/missing\/|\/sounds\/blades\/error\.wav$/;

/** Collects what goes wrong on a page: exceptions, console errors, failed files, requests to the internet. */
export function watch(page, ignore = () => false) {
  const errors = [];
  page.on('pageerror', e => errors.push(`page error: ${e.stack ?? e}`));
  page.on('console', m => {
    const from = m.location().url ?? ''; if (m.type() === 'error' && !EXPECTED_404.test(from) && !ignore(from, m.text())) errors.push(`console: ${m.text()} (${from})`);
  });
  page.on('request', r => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol) && u.hostname !== '127.0.0.1') errors.push(`outside request: ${r.url()}`); });
  return errors;
}

/** Saves a screenshot; tries again when Windows has the old picture open somewhere (a viewer, a virus scan). */
export async function savePng(page, path) {
  const data = await page.screenshot({ timeout: 30000 }); mkdirSync(dirname(path), { recursive: true });
  for (let left = 10; ; left--) {
    try { writeFileSync(path, data); return path; } catch (e) { if (!left) throw e; await new Promise(r => setTimeout(r, 100)); }
  }
}

// One Chrome of each kind and one server per theme for the whole test file, closed shortly after the last page.
let pages = 0, idle;
const browsers = new Map();
const servers = new Map();
async function shutdown() {
  const b = [...browsers.values()], s = [...servers.values()]; browsers.clear(); servers.clear();
  await Promise.allSettled([...b.map(x => x.then(y => y.close())), ...s.map(x => x.then(y => y.close()))]);
}

export async function open({ query = {}, viewport = { width: 1280, height: 800 }, entry = process.env.BLADES_ENTRY || undefined, packageDir, ready = true, init, gpu = false } = {}) {
  clearTimeout(idle); pages++;
  let context;
  const close = async () => {
    if (!context && !pages) return;
    const c = context; context = undefined;
    await c?.close().catch(() => {});
    if (--pages === 0) idle = setTimeout(shutdown, 200);
  };
  try {
    const key = JSON.stringify([entry, packageDir]);
    if (!servers.has(key)) servers.set(key, startPreview({ entry, packageDir }));
    if (!browsers.has(gpu)) browsers.set(gpu, launchChrome(gpu));
    const [server, chrome] = await Promise.all([servers.get(key), browsers.get(gpu)]);
    context = await chrome.newContext({ viewport });
    const page = await context.newPage(), errors = watch(page);
    if (init) await page.addInitScript(init);
    const q = new URLSearchParams(query).toString();
    await page.goto(server.url + (q ? `?${q}` : ''));
    if (ready) await page.waitForFunction(() => window.__host?.roots() > 0 || document.querySelector('[data-host-error]'), null, { timeout: 15000 });
    if (ready && await page.locator('[data-host-error]').count()) throw new Error(`The theme did not start: ${await page.locator('[data-host-error]').innerText()}`);

    const call = (name, args) => page.evaluate(([n, a]) => window.__host[n](...a), [name, args]);
    const host = new Proxy({
      themeId: server.themeId,
      /** All recorded calls, or those of one operation ("steam:*" matches a prefix). */
      calls: async op => (await page.evaluate(() => window.__host.calls)).filter(c => !op || (op.endsWith('*') ? c.op.startsWith(op.slice(0, -1)) : c.op === op)),
      /** Waits until an operation was recorded and returns its last arguments. */
      waitCall: async (op, count = 1) => {
        await page.waitForFunction(([o, n]) => window.__host.calls.filter(c => c.op === o).length >= n, [op, count], { timeout: 5000 }).catch(() => { throw new Error(`"${op}" was not called ${count}x within 5 s`); });
        return (await host.calls(op)).at(-1).args;
      },
    }, { get: (own, name) => (name in own ? own[name] : name === 'then' ? undefined : (...args) => call(name, args)) });

    /** `times` separate presses, or with `hold` one long press with that many key repeats. */
    const press = async (key, { times = 1, hold = 0, gap = 0 } = {}) => {
      const k = BUTTONS[key] ?? key;
      if (hold) { await page.keyboard.down(k); for (let i = 0; i < hold; i++) { await page.keyboard.down(k); if (gap) await page.waitForTimeout(gap); } return page.keyboard.up(k); }
      for (let i = 0; i < times; i++) { await page.keyboard.press(k); if (gap) await page.waitForTimeout(gap); }
    };
    const shot = name => savePng(page, resolve(root, 'out', `${name}.png`));
    return { page, errors, host, press, shot, close, url: server.url, viewport };
  } catch (e) { await close(); throw e; }
}

/** `allow` is a pattern for errors a test causes on purpose. */
export async function withPage({ allow, ...options }, run) {
  const t = await open(options);
  try { const result = await run(t); assert.deepEqual(t.errors.filter(e => !allow?.test(e)), [], 'the page reported errors'); return result; }
  finally { await t.close(); }
}
