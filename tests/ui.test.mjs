// The theme used the way a person uses it: buttons in, what is on screen and what Steam was asked out.
// Every section opens its own page, so they run side by side. An optional argument picks sections by name.
import assert from 'node:assert/strict';
import { withPage } from './harness.mjs';

const look = () => {
  const text = (el, s) => el?.querySelector(s)?.textContent ?? null, panel = document.querySelector('.b5-panel[data-open=true]'), deep = document.querySelector('.b5-deep[data-open=true]'), blade = document.querySelector('.b5-blade[data-active=true]');
  const at = panel ?? deep ?? blade, row = at?.querySelector('.b5-list[data-focused=true] .b5-row[aria-selected=true]');
  return { blade: blade?.dataset.blade, title: text(deep ?? blade, '.b5-title'), page: !!deep, panel: panel?.dataset.side ?? null, panelTitle: text(panel, '.b5-panel-title'), row: text(row, '.b5-row-label'), value: text(row, '.b5-row-value'), on: row?.querySelector('.b5-switch')?.dataset.on ?? null, empty: text(at, '.b5-list-empty') };
};
/** Waits until the screen says what it should, and shows both when it does not. */
const screen = page => async (want, why = '') => {
  let got; const fits = () => Object.entries(want).every(([k, v]) => (v instanceof RegExp ? v.test(got[k] ?? '') : got[k] === v));
  for (const end = Date.now() + 6000; Date.now() < end;) { got = await page.evaluate(look); if (fits()) return got; await page.waitForTimeout(30); }
  assert.fail(`${why} expected ${JSON.stringify(want, (_, v) => (v instanceof RegExp ? String(v) : v))}, the screen shows ${JSON.stringify(got)}`);
};
const use = (options, f) => withPage({ viewport: { width: 1280, height: 720 }, ...options, query: { nogl: 1, ...options.query } }, t => f({ ...t, see: screen(t.page) }));
/** Moves down until a row is selected. */
const reach = async ({ page, press }, label, max = 30) => { for (let i = 0; i <= max; i++) { if ((await page.evaluate(look)).row === label) return; await press('down'); await page.waitForTimeout(25); } assert.fail(`could not reach "${label}"; at "${(await page.evaluate(look)).row}"`); };

const ORDER = ['store', 'live', 'games', 'media', 'system'], TITLES = { store: 'Marketplace', live: 'Xbox LIVE', games: 'Games', media: 'Media', system: 'System' };
const SECTIONS = {
  blades: () => use({}, async ({ press, see, host, page }) => {
    await see({ blade: 'live', title: 'Xbox LIVE', page: false, panel: null });
    await press('left'); await see({ blade: 'store', title: TITLES.store }); await press('left'); await see({ blade: 'store' }, 'the first blade is the end');
    for (const b of ORDER.slice(1)) { await press('right'); await see({ blade: b, title: TITLES[b] }); }
    await press('right'); await see({ blade: 'system' }, 'the last blade is the end');
    await press('l1'); await see({ blade: 'media' }); await press('r1'); await see({ blade: 'system' });
    // the selection of a blade is remembered
    await reach({ page, press }, 'Active Downloads'); await press('left'); await see({ blade: 'media' }); await press('right'); await see({ blade: 'system', row: 'Active Downloads' });
    // quick presses all count
    await press('left', { times: 4 }); await see({ blade: 'store' }); await press('right', { times: 2 }); await see({ blade: 'games' });
    // clicking a spine
    await page.locator('.b5-edge b[aria-label=Media]').click(); await see({ blade: 'media' });
    assert.equal((await host.calls('steam:back')).length, 0); await press('b'); await host.waitCall('steam:back'); // B on the dashboard stays Steam's
  }),
  // every entry of every blade goes somewhere
  entries: () => use({}, async t => {
    const { press, see, host, page } = t, open = async (blade, label, want) => {
      while ((await page.evaluate(look)).blade !== blade) { await press(ORDER.indexOf((await page.evaluate(look)).blade) < ORDER.indexOf(blade) ? 'right' : 'left'); await page.waitForTimeout(40); }
      for (let i = 0; i < 12; i++) await press('up');
      await reach(t, label); await press('a'); await see({ page: true, ...want }, `${blade} > ${label}:`); await press('b'); await see({ page: false, blade, row: label }, 'B returns to the same row:');
    };
    for (const l of ['Featured', 'Specials', 'Top Sellers', 'New Releases', 'Coming Soon']) await open('store', l, { title: 'Marketplace', row: /./ });
    await open('live', 'Messages', { title: 'Messages', row: /./ }); await open('live', 'Friends', { title: 'Friends', row: /./ });
    await open('games', 'Games Library', { title: 'Games Library', row: /./ }); await open('games', 'Achievements', { title: 'Achievements', value: /\d+ \/ \d+/ });
    await open('media', 'Music', { title: 'Music', value: /tracks/ }); await open('media', 'Pictures', { title: 'Pictures', row: /./ }); await open('media', 'Videos', { title: 'Videos', row: /./ });
    await open('system', 'Dashboard Settings', { title: 'Dashboard Settings', row: 'Sounds' }); await open('system', 'Active Downloads', { title: 'Active Downloads', row: /./ });
    for (const [label, op] of [['ThemeHub Options', 'openSettings'], ['Steam Home', 'showSteamHome']]) { for (let i = 0; i < 8; i++) await press('up'); await reach(t, label); await press('a'); await host.waitCall(op); await host.closeOverlay(); }
    for (let i = 0; i < 8; i++) await press('up'); await reach(t, 'Console Settings'); await press('a'); await page.locator('[data-steam-page="/settings"]').waitFor(); await press('b');
  }),
  library: () => use({}, async t => {
    const { press, see, host } = t, games = await host.games(), first = games[0];
    await press('right'); await reach(t, first.name); await press('a'); assert.equal((await host.waitCall('activate')).appid, first.appid); await host.waitCall('launch'); await host.closeOverlay();
    await press('x'); await see({ page: true, title: first.name, row: /Game$/ }); await press('b'); await see({ page: false, row: first.name });
    await press('y'); await see({ panel: 'right', panelTitle: first.name }); await press('b'); await see({ panel: null });
    for (let i = 0; i < 6; i++) await press('up'); await reach(t, 'Games Library'); await press('a'); const all = await see({ title: 'Games Library', row: /./ });
    await press('right'); await see({ row: (await host.library()).map(g => g.name).sort((x, y) => x.localeCompare(y))[8] }, 'right jumps eight games on'); await press('left'); await see({ row: all.row }, 'and left back');
    const tab = () => t.page.locator('.b5-tabs [aria-selected=true]').innerText(); assert.equal(await tab(), 'All'); await press('r1'); await see({ row: /./ }); assert.equal(await tab(), 'Installed'); await press('l1'); assert.equal(await tab(), 'All'); await see({ row: all.row }, 'each tab keeps its place');
    await press('down', { times: 3 }); const third = await see({ row: /./ }); await press('x'); await see({ title: third.row }); await press('b'); await see({ title: 'Games Library', row: third.row }, 'back to the same game:');
  }),
  guide: () => use({}, async t => {
    const { press, see, host, page } = t;
    await press('steam'); await see({ panel: 'left', panelTitle: 'Guide', row: 'Dashboard' }); assert.equal(await page.locator('[data-native-menu]').count(), 0, 'Steam\'s own menu stays shut');
    await press('left'); await see({ panel: 'left', blade: 'live' }, 'the blades behind keep still'); await press('steam'); await see({ panel: null }, 'the Steam button also closes it');
    await press('steam'); await press('qam'); await see({ panel: 'right', panelTitle: 'Quick Settings' }, 'the other button swaps panels'); await press('steam'); await see({ panel: 'left', row: 'Dashboard' });
    await reach(t, 'Friends'); await press('a'); await see({ panelTitle: 'Friends', row: /./ }); await press('b'); await see({ panelTitle: 'Guide', row: 'Friends' });
    for (const [label, title] of [['Messages', 'Messages'], ['Recent Games', 'Recent Games'], ['Active Downloads', 'Active Downloads'], ['Power', 'Power']]) { await reach(t, label); await press('a'); await see({ panelTitle: title, row: /./ }); await press('b'); await see({ panelTitle: 'Guide', row: label }); }
    // power asks first
    await press('a'); await reach(t, 'Restart'); await press('a'); await see({ panelTitle: 'Restart?' }); await press('down'); await press('a'); await see({ panelTitle: 'Power' }, '"No" goes back:');
    assert.deepEqual((await host.calls('system:*')).map(c => c.op).filter(o => /Restart|Shutdown/i.test(o)), []); await press('a'); await see({ panelTitle: 'Restart?' }); await press('a'); await host.waitCall('system:RestartPC');
    // pages open in place of the panel, and Dashboard brings the blades back
    await see({ panel: null }); await press('steam'); await reach(t, 'Achievements'); await press('a'); await see({ panel: null, page: true, title: 'Achievements' }); await press('steam'); await see({ panel: 'left', row: 'Dashboard' }); await press('a'); await see({ panel: null, page: false });
    // and the way out to Steam's own menu
    await press('steam'); await reach(t, 'Steam Menu'); await press('a'); await page.locator('[data-native-menu=main]').waitFor(); await see({ panel: null });
  }),
  quick: () => use({}, async t => {
    const { press, see, host, page } = t;
    await press('qam'); const start = await see({ panel: 'right', panelTitle: 'Quick Settings', row: 'Brightness', value: /%/ });
    await press('right'); await host.waitCall('system:Display.SetBrightness').catch(async () => assert.ok((await host.calls('system:*')).some(c => /Brightness/.test(c.op)), `brightness was not set: ${JSON.stringify(await host.calls('system:*'))}`));
    assert.notEqual((await see({ row: 'Brightness' })).value, start.value); await press('down'); const loud = await see({ row: 'Volume', value: /%/ }); await press('left'); await page.waitForTimeout(120); assert.notEqual((await see({ row: 'Volume' })).value, loud.value);
    await reach(t, 'Dashboard Sounds'); await see({ on: 'true' }); await press('a'); await see({ on: 'false' }); assert.equal((await host.settings()).sounds, false); await press('a'); await see({ on: 'true' });
    await reach(t, 'Sound Effects'); await see({ value: '80%' }); await press('right'); await see({ value: '85%' });
    await reach(t, 'Animations'); await press('a'); await see({ on: 'false' }); await press('a'); await see({ on: 'true' });
    await reach(t, 'Decky Plugins'); await press('a'); await page.locator('[data-native-menu=qam]').waitFor(); await see({ panel: null });
  }),
  settings: () => use({}, async t => {
    const { press, see, host } = t, group = async (label, title) => { for (let i = 0; i < 9; i++) await press('up'); await reach(t, label); await press('a'); await see({ title }); };
    await press('right'); await press('left'); await press('x'); await see({ page: true, title: 'Dashboard Settings' });
    await group('Sounds', 'Sounds'); for (const [label, key] of [['Blade Slide', 'blade'], ['Move', 'move'], ['Select', 'select'], ['Back', 'back'], ['Guide Panels', 'guide'], ['End of List', 'error']]) { await reach(t, label); await press('a'); await see({ row: label, on: 'false' }); assert.equal((await host.saved()).cues[key], false, `${key} is saved`); }
    await reach(t, 'Missing Sound Files'); await press('right'); await see({ value: 'Silent' }); assert.equal((await host.saved()).fallback, 'silent'); await press('b');
    await group('Steam and ... Buttons', 'Steam and ... Buttons'); await press('a'); await see({ on: 'false' }); await press('b'); await see({ title: 'Dashboard Settings' });
    await group('Display', 'Display'); await reach(t, 'Moving Background'); await press('a'); await see({ on: 'false' }); assert.equal((await host.saved()).ambient, false); await press('b');
    await group('Blades', 'Blades'); await press('right'); await see({ value: 'Live First' }); await press('down'); await press('right'); await see({ value: 'Neutral' }); await press('b'); await press('b'); await see({ title: 'Live Network', blade: 'live', page: false });
    await press('left'); await see({ blade: 'live' }, 'Live is first in this order'); await press('right', { times: 4 }); await see({ blade: 'store', title: 'Marketspace' });
    assert.equal(await t.page.locator('text=/xbox/i').count(), 0, 'the neutral names leave no Xbox wording');
    // the Steam button was switched off above, the other one was not
    await press('steam'); await t.page.locator('[data-native-menu=main]').waitFor(); await see({ panel: null }); await press('steam'); await press('qam'); await see({ panel: 'right' });
  }),
  'lists end and fail well': async () => {
    await Promise.all([
      use({ query: { games: 0 } }, async ({ press, see }) => { await press('right'); await see({ blade: 'games' }); await press('down', { times: 2 }); await press('a'); await see({ page: true, empty: /./ }); await press('a'); await press('y'); await press('b'); await see({ page: false }); await press('steam'); await see({ panel: 'left' }); }),
      use({ query: { empty: 1 } }, async ({ press, see }) => { await press('down'); await see({ row: 'Messages' }); await press('a'); await see({ empty: 'You have no messages.' }); }),
      use({ query: { fail: 1 } }, async ({ press, see }) => { await press('down', { times: 2 }); await see({ row: 'Friends' }); await press('a'); await see({ empty: /not available right now/ }); await press('b'); await press('steam'); await see({ panel: 'left', row: 'Dashboard' }); }),
      use({ query: { slow: 3000 } }, async ({ press, see }) => { await press('down', { times: 2 }); await see({ row: 'Friends' }); await press('a'); await see({ empty: 'Please wait...' }); await see({ row: /./, empty: null }); }),
    ]);
  },
  'two thousand games': () => use({ query: { games: 2000 } }, async ({ press, see, page }) => {
    await press('right'); await press('down', { times: 2 }); await see({ blade: 'games', row: /./ }); await press('up'); await see({ row: 'Games Library' }); await press('a'); await see({ title: 'Games Library', row: /./ });
    await press('down', { hold: 60, gap: 8 }); await see({ row: /./ }); const rows = await page.locator('.b5-deep .b5-row').count(); assert.ok(rows < 40, `${rows} rows are mounted; only those near the view should be`);
  }),
  'still picture': () => use({ query: { still: 1 } }, async ({ press, see, page }) => {
    await press('right'); await see({ blade: 'games', title: 'Games' }); const x = await page.locator('.b5-blade[data-blade=games]').evaluate(e => e.getBoundingClientRect().left); await page.waitForTimeout(200);
    assert.equal(await page.locator('.b5-blade[data-blade=games]').evaluate(e => e.getBoundingClientRect().left), x, 'without animations a blade is there at once'); await press('steam'); await see({ panel: 'left' }); await press('b'); await see({ panel: null });
  }),
  'no sound files': async () => { const { open } = await import('./harness.mjs'), t = await open({ query: { nogl: 1 } }); try {
    await t.page.route('**/sounds/blades/*', r => r.abort()); await t.page.reload(); await t.page.waitForSelector('.b5-blade'); const see = screen(t.page);
    await t.press('right'); await see({ blade: 'games' }); await t.press('down'); await t.press('steam'); await see({ panel: 'left' }); await t.press('b'); await see({ panel: null }); assert.deepEqual(t.errors.filter(e => /page error/.test(e)), []); } finally { await t.close(); } },
  'coming and going': () => use({}, async ({ press, see, host, page }) => {
    // a game or a ThemeHub window in front: our panels stay out of the way and Steam's menu works
    await press('steam'); await see({ panel: 'left' }); await host.setBusy(true); await see({ panel: null }); await press('steam'); await page.locator('[data-native-menu=main]').waitFor(); await press('steam'); await host.setBusy(false);
    // pages ThemeHub opens itself wear the theme too
    let closed = 0;
    for (const [place, title] of [['friends', 'Friends'], ['notifications', 'Messages'], ['downloads', 'Active Downloads'], ['library', 'Games Library']]) {
      await host.openPage(place); await page.locator('.b5-page .b5-title', { hasText: title }).last().waitFor(); assert.equal(await page.locator('[data-host-overlay]').count(), 0, `${place} is drawn by the theme`);
      await press('b'); await host.waitCall('closeDestination', ++closed);
    }
    // back where you were after a remount, and nothing left behind when another theme takes over
    await press('right', { times: 2 }); await see({ blade: 'media' }); await host.remount(); await see({ blade: 'media' });
    await host.unmount(); assert.deepEqual(await host.patchedMenuMethods(), [], 'Steam\'s menus are untouched again'); assert.deepEqual(await host.listeners(), { brightness: 0, volume: 0, battery: 0 }); await press('steam'); await page.locator('[data-native-menu=main]').waitFor();
  }),
  '16:10 and full HD': async () => { await Promise.all([[1280, 800], [1920, 1080]].map(([width, height]) => use({ viewport: { width, height } }, async ({ press, see, page }) => {
    for (const b of ORDER.slice(2)) { await press('right'); await see({ blade: b }); } await press('steam'); await see({ panel: 'left' });
    await page.waitForFunction(() => { const p = document.querySelector('.b5-panel[data-open=true]'); return p.getBoundingClientRect().left >= -0.5 && !p.getAnimations().length; });
    const out = await page.evaluate(() => [...document.querySelectorAll('.b5-panel[data-open=true] :is(.b5-row,.b5-legend,.b5-card)')].flatMap(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ? [`${e.className} ${e.textContent.slice(0, 20)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`] : []; })); assert.deepEqual(out, [], 'everything in the panel is on the screen');
  }))); },
};
const names = Object.keys(SECTIONS).filter(n => !process.argv[2] || n.includes(process.argv[2])), queue = [...names], failed = [];
await Promise.all(Array.from({ length: 4 }, async () => { for (let n; (n = queue.shift());) await SECTIONS[n]().catch(e => failed.push(`${n}: ${String(e.message ?? e).slice(0, 700)}`)); }));
if (failed.length) { console.error(failed.join('\n\n')); process.exitCode = 1; } else console.log(`PASS ui: ${names.join(', ')}`);
