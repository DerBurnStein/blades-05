// The Guide and Quick Settings over a game and on Steam's own pages, and Steam's Settings in the theme's look.
import assert from 'node:assert/strict';
import { withPage } from './harness.mjs';

let n = 0; const ok = name => { n++; console.log('  ok', name); };
const P = '#blades05-panels', still = { still: 1 };
const facts = page => page.evaluate(() => {
  const root = document.documentElement, rest = document.getElementById('MainNavMenu-Rest');
  return { open: [...document.querySelectorAll('#blades05-panels .b5-panel[data-open=true]')].map(e => e.dataset.side).join(), steam: __host.openMenu(), mark: root.getAttribute('data-b5-panels'), away: document.querySelectorAll('[data-b5-away]').length,
    seen: !!document.querySelector('[data-native-menu]') && Number(getComputedStyle([...rest?.children ?? []].find(e => e.contains(document.querySelector('[data-native-menu]'))) ?? document.body).opacity) > 0 };
});
const until = async (page, want, what) => { const end = Date.now() + 9000; let f; do { f = await facts(page); if (Object.entries(want).every(([k, v]) => f[k] === v)) return f; await page.waitForTimeout(60); } while (Date.now() < end); assert.deepEqual(f, { ...f, ...want }, what); };
const SHUT = { open: '', steam: 0, mark: null, away: 0 };
/** A game with two windows is running and the panels are ready. */
const play = async (page, host, windows = 2, at = 2) => {
  const g = (await host.games())[at], app = { appid: g.appid, gameid: String(g.appid), display_name: g.name };
  await host.setWindows(app, [{ id: 7, title: g.name, exe: 'game.exe' }, { id: 5, title: 'Mod Organizer 2', exe: 'ModOrganizer.exe' }].slice(0, windows), 7);
  await host.setRoute('/apprunning'); // also when one was running already
  assert.equal(await host.roots(), 0, 'Steam has taken the dashboard away');
  await page.waitForSelector(`${P} .b5-panel[data-side=right][data-warm=true]`, { state: 'attached', timeout: 15000 }); await host.clear();
  return g;
};
const label = page => page.locator(`${P} .b5-panel[data-open=true] .b5-panel-title`).innerText();
const row = (page, words) => page.locator(`${P} .b5-panel[data-open=true] .b5-row`, { hasText: words });
const selected = page => page.evaluate(() => document.querySelector('#blades05-panels .b5-panel[data-open=true] .b5-row[aria-selected=true]')?.textContent ?? '');
/** What `read` gives once it is `good`, or whatever it is after six seconds: a press shows with the page's next picture, which is late on a busy computer. */
const soon = async (read, good) => { const end = Date.now() + 6000; let v; do { v = await read(); if (good(v)) return v; await new Promise(r => setTimeout(r, 25)); } while (Date.now() < end); return v; };
/** Goes down until that row is selected, each time waiting for the bar to arrive. */
const focus = async (page, press, words) => {
  const seen = [];
  for (let i = 0; i < 20; i++) { const now = await selected(page); seen.push(now); if (typeof words === 'string' ? now.includes(words) : words.test(now)) return; await press('down'); for (let t = 0; t < 40 && (await selected(page)) === now; t++) await page.waitForTimeout(25); }
  assert.fail(`no row "${words}" among ${seen.join(' | ')}`);
};

const jobs = [
  () => withPage({ query: still }, async ({ page, host, press }) => {
    const g = await play(page, host);
    assert.deepEqual(await facts(page), { ...SHUT, seen: false }); assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#blades05-panels>div')).pointerEvents), 'none', 'closed, it is not in the way');
    await press('steam'); const f = await until(page, { open: 'left', steam: 1, mark: 'game', away: 3 }); assert.equal(f.seen, false, 'Steam\'s own menu is open but not seen');
    assert.match(await page.locator(`${P} .b5-panel[data-side=left] .b5-g-bar`).innerText(), new RegExp(`Now Playing\\s*${g.name}`));
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('Footer')).opacity), '0', 'nor its bars'); assert.equal((await host.calls('steam:PlayNavSound')).length, 0, 'one sound, not two');
    ok('Steam button in a game: the same Guide as on the dashboard, with the game selected');

    // Nothing may reach the menu below, except the two buttons themselves.
    const leaked = await page.evaluate(() => { const got = [], at = document.querySelector('[data-native-menu]'); at.addEventListener('vgp_onbuttondown', e => got.push(e.detail.button)); at.addEventListener('vgp_onbuttonup', e => got.push(-e.detail.button));
      for (const button of [5, 13, 27, 28]) for (const type of ['down', 'up']) at.dispatchEvent(new CustomEvent(`vgp_onbutton${type}`, { bubbles: true, cancelable: true, detail: { button } })); return got; });
    assert.deepEqual(leaked, [27, -27, 28, -28]);
    await press('a'); assert.equal(await soon(() => label(page), l => l === g.name), g.name); const rows = await page.locator(`${P} .b5-panel[data-open=true] .b5-row`).allInnerTexts();
    assert.match(rows[0], /Resume Game/); assert.match(rows[1], new RegExp(g.name)); assert.match(rows[1], /In Front/); assert.match(rows[2], /Mod Organizer 2[^]*Switch/);
    await focus(page, press, 'Mod Organizer'); await press('a'); await until(page, SHUT); assert.deepEqual((await host.calls('steam:SetFocusedAppWindowID')).at(-1).args, { appid: g.appid, window: 5 }); assert.equal(await host.roots(), 0);
    ok('the game\'s windows are listed, the game first, and can be brought to the front');

    await press('steam'); await until(page, { open: 'left' }); await press('b'); await until(page, SHUT); ok('B closes it, and nothing of ours is left on Steam\'s window');
    await press('steam'); await until(page, { open: 'left' }); await press('steam'); await until(page, SHUT); await press('steam'); await until(page, { open: 'left' });
    await press('qam'); await until(page, { open: 'right', steam: 2, mark: 'game', away: 3 }); await page.mouse.click(200, 400); await until(page, SHUT); ok('the buttons close and switch the panels, and so does a touch beside them');
    // Steam may close its menu by itself.
    await press('qam'); await until(page, { open: 'right' }); await page.evaluate(() => { SteamUIStore.WindowStore.GamepadUIMainWindowInstance.MenuStore.m_eOpenSideMenu = 0; }); await until(page, SHUT); ok('when Steam closes its menu, ours goes too');

    await press('steam'); await until(page, { open: 'left' }); await press('a'); await focus(page, press, 'Exit Game'); await press('a'); assert.match(await soon(() => label(page), l => /Exit/.test(l)), /Exit/); assert.equal((await host.calls('apps:TerminateApp')).length, 0);
    await press('a'); assert.equal((await host.waitCall('apps:TerminateApp')).gameid, String(g.appid)); await until(page, SHUT); ok('leaving the game asks first');
  }),

  () => withPage({ query: still }, async ({ page, host, press }) => {
    await play(page, host, 1); await press('qam'); await until(page, { open: 'right' });
    // The first time, Steam says a moment later how bright the screen is. The bar stays on its row when that one appears.
    await press('down'); const at = await soon(() => selected(page), s => !/Now Playing/.test(s)); await row(page, 'Brightness').waitFor(); assert.match(at, /Volume|Brightness/); assert.equal(await selected(page), at); if (/Volume/.test(at)) await press('up'); await page.waitForFunction(() => /Brightness/.test(document.querySelector('#blades05-panels .b5-panel[data-open=true] .b5-row[aria-selected=true]')?.textContent)); await press('right'); assert.equal((await host.waitCall('system:SetBrightness')).value, 0.6);
    // Downloads come from Steam itself: the dashboard's list stands still while it is away.
    await page.evaluate(() => { const item = (appid, queue_index, more) => ({ appid, queue_index, overall_percent_complete: 0, ...more }), calls = window.__dl = [];
      window.downloadsStore = { m_DownloadItems: new Map([['0', [item(1000050, -1, { completed: true }), item(1000040, 1), item(1000030, 0, { active: true }), item(1000060, -1)]]]), m_DownloadOverview: new Map([['0', { update_appid: 1000030, overall_percent_complete: 41.6, update_network_bytes_per_second: 5, paused: false }]]) };
      SteamClient.Downloads = { PauseAppUpdate: (...a) => calls.push(['pause', ...a]), ResumeAppUpdate: (...a) => calls.push(['resume', ...a]) }; });
    await focus(page, press, 'Active Downloads'); await row(page, /Active Downloads[^]*42%/).waitFor({ timeout: 5000 }); await press('a');
    const list = await soon(() => page.locator(`${P} .b5-panel[data-open=true] .b5-row`).allInnerTexts(), l => l.length === 3); assert.equal(list.length, 3, 'an update nobody asked for is not a download'); assert.match(list[0], /42%/); assert.match(list[1], /Queued/); assert.match(list[2], /Done/);
    await press('a'); assert.deepEqual(await page.evaluate(() => __dl), [['pause', 1000030, '0']]); await page.evaluate(() => { downloadsStore.m_DownloadOverview.get('0').overall_percent_complete = 63; }); await row(page, '63%').waitFor({ timeout: 5000 }); ok('Quick Settings work in a game, and downloads stay up to date');

    await press('b'); await press('b'); await until(page, SHUT); await press('qam'); await until(page, { open: 'right' }); await focus(page, press, 'Performance'); await press('a'); const f = await until(page, { open: '', steam: 2, mark: null, away: 0 }); assert.equal(f.seen, true); assert.match(await page.locator('[data-native-menu]').innerText(), /tab 5/); ok('Performance opens Steam\'s own page, visibly');
    await press('b'); await until(page, SHUT); await page.evaluate(() => DFL.Navigation.OpenQuickAccessMenu(999)); await page.waitForTimeout(150); const own = await facts(page); assert.deepEqual([own.open, own.steam, own.mark, own.seen], ['', 2, null, true], 'a plug-in that opens its own tab gets it');
    await press('qam'); await until(page, SHUT); ok('what other plug-ins open stays Steam\'s');

    // Pages of the theme: the dashboard comes back and opens them.
    await press('steam'); await until(page, { open: 'left' }); await page.locator(`${P} [data-cell=settings]`).click(); await page.waitForSelector('.b5:not([data-over]) .b5-deep[data-open=true]', { timeout: 9000 });
    assert.equal(await page.evaluate(() => SteamUIStore.WindowStore.GamepadUIMainWindowInstance.m_history.location.pathname), '/library/home'); assert.equal((await facts(page)).open, ''); assert.equal(await page.locator(`${P} .b5-panel`).count(), 0, 'on the dashboard its own panels are enough'); await press('b'); await page.waitForFunction(() => document.querySelector('.b5-deep').dataset.open === 'false'); ok('a page chosen over a game opens on the dashboard');
    const other = await play(page, host, 1, 3); await press('steam'); await until(page, { open: 'left' }); await press('a'); await focus(page, press, /^Xbox 360/); await press('a'); assert.match(await soon(() => label(page), l => /Xbox 360/.test(l)), /Xbox 360/); await focus(page, press, 'Recent Games'); await press('a'); assert.match(await soon(() => label(page), l => /Recent Games/.test(l)), /Recent Games/);
    await press('a'); await page.waitForSelector('.b5:not([data-over]) .b5-deep[data-open=true]', { timeout: 9000 }); assert.equal((await host.calls('launch')).length, 0, 'a second game is not started from here'); assert.ok(other); ok('another game can be looked up while one runs');
  }),

  () => withPage({ query: still, allow: /on purpose|error occurred in the <View>/ }, async ({ page, host, press }) => {
    // Steam's own pages: there the page itself stays in sight.
    await page.waitForTimeout(600); await host.setRoute('/settings/display'); await page.waitForSelector(`${P} .b5-panel[data-side=right][data-warm=true]`, { state: 'attached', timeout: 15000 });
    await press('steam'); await until(page, { open: 'left', mark: 'page', away: 3 }); assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('Footer')).opacity), '1'); await press('b'); await until(page, SHUT); ok('the panels also open on Steam\'s own pages');

    const id = await page.evaluate(() => __host.settings().activeTheme), prefs = p => host.setSettings({ frameData: { [id]: p } });
    const steams = async (key, menu, what) => { await page.waitForTimeout(80); await press(key); await page.waitForTimeout(200); const f = await facts(page); assert.deepEqual([f.open, f.steam, f.mark, f.away, f.seen], ['', menu, null, 0, true], what); await press(key); await until(page, SHUT); };
    await prefs({ steamButton: false }); await steams('steam', 1, 'the Steam button was given back to Steam'); await press('qam'); await until(page, { open: 'right' }); await press('b'); await until(page, SHUT);
    await prefs({ gamePanels: false }); await page.waitForFunction(() => !document.getElementById('blades05-panels'), null, { timeout: 5000 }); await steams('steam', 1, 'switched off'); await steams('qam', 2, 'switched off'); await prefs({}); ok('each button, and the panels in games, can be given back to Steam');

    // A fault of ours: Steam's own menu must be there at once.
    await page.waitForSelector(`${P} .b5-panel[data-side=right][data-warm=true]`, { state: 'attached', timeout: 15000 }); await press('qam'); await until(page, { open: 'right' });
    await page.evaluate(() => { const real = SP_REACTDOM; window.SP_REACTDOM = { createPortal() { throw Error('on purpose'); } }; setTimeout(() => { window.SP_REACTDOM = real; }, 1500); }); await press('steam');
    const f = await until(page, { open: '', steam: 1, mark: null, away: 0 }); assert.equal(f.seen, true); assert.equal(await page.locator('[data-steam-page]').count(), 1, 'Steam goes on'); ok('after a fault Steam\'s own menu is there');
  }),

  ...[['decky=0', 'without Decky\'s help'], ['menus=apart', 'when Steam draws its menus in windows of their own']].map(([q, what]) => () => withPage({ query: { ...still, ...Object.fromEntries([q.split('=')]) } }, async ({ page, host, press }) => {
    await page.waitForTimeout(600); await host.setRoute('/apprunning'); await page.waitForTimeout(4000); await press('steam'); await page.waitForTimeout(200);
    const f = await facts(page); assert.deepEqual([f.open, f.steam, f.mark, f.away], ['', 1, null, 0]); assert.equal(await page.locator('[data-native-menu=main]').isVisible(), true); ok(`${what} Steam's own menu opens`);
  })),

  () => withPage({ query: still }, async ({ page, host, press }) => {
    // Coming and going: one copy, never two, and nothing left when the theme goes.
    for (let i = 0; i < 2; i++) { await play(page, host, 1); await press('steam'); await until(page, { open: 'left' }); await press('b'); await until(page, SHUT); await host.setWindows(null); await host.setRoute('/library/home'); await page.waitForFunction(() => __host.roots() > 0); }
    await page.waitForSelector(P, { state: 'attached', timeout: 6000 }); assert.equal(await page.locator(P).count(), 1); await press('steam'); await page.waitForSelector('.b5:not([data-over]) .b5-panel[data-side=left][data-open=true]'); assert.equal(await host.openMenu(), 0, 'on the dashboard its own Guide opens'); await press('b');
    await play(page, host, 1); await press('steam'); await until(page, { open: 'left' }); await host.setSettings({ activeTheme: 'x360:blades' }); await page.waitForFunction(() => !document.getElementById('blades05-panels'), null, { timeout: 6000 });
    const f = await facts(page); assert.deepEqual([f.steam, f.mark, f.away, f.seen], [1, null, 0, true]); assert.deepEqual(await host.patchedMenuMethods(), []); assert.equal((await host.calls('decky:removeGlobalComponent')).length, 1); ok('another theme: Steam has its menu back, and nothing of ours is left');
  }),

  () => withPage({}, async ({ page, host, press }) => {
    const mark = () => page.evaluate(() => document.documentElement.getAttribute('data-b5-page')), css = () => page.evaluate(() => document.getElementById('blades05-steam')?.textContent ?? '');
    await page.waitForFunction(() => document.getElementById('blades05-steam')?.textContent.includes('data-b5-page'), null, { timeout: 20000 }); assert.equal(await mark(), null);
    await host.setRoute('/settings/audio'); assert.equal(await mark(), 'settings', 'before the page is drawn'); await host.setRoute('/library/home'); assert.equal(await mark(), null); await host.setRoute('/settingsother'); assert.equal(await mark(), null); await host.setRoute('/library/home');
    ok('Steam\'s Settings are dressed from their first picture on, and only they');
    // From the System blade: the blades leave first, then Steam's page comes, and on the way back they are there again.
    await page.waitForFunction(() => __host.roots() > 0); await press('right', { times: 5, gap: 450 }); await page.waitForTimeout(500); assert.equal(await page.locator('.b5-blade[data-active=true]').getAttribute('data-blade'), 'system'); await host.clear();
    await press('a'); assert.equal((await (await page.waitForFunction(() => document.querySelector('.b5-deep')?.dataset.open === 'true' && { calls: __host.calls.filter(c => c.op === 'nav:Navigate').length })).jsonValue()).calls, 0, 'not at once'); assert.match((await host.waitCall('nav:Navigate')).path, /^\/settings$/);
    await page.waitForTimeout(1300); await host.setRoute('/library/home'); await page.waitForFunction(() => document.querySelector('.b5-deep').dataset.open === 'false'); ok('the blades slide out before Steam\'s Settings open');
    const id = await page.evaluate(() => __host.settings().activeTheme); await host.setSettings({ frameData: { [id]: { steamPages: false } } }); await host.setRoute('/settings/audio'); await page.waitForTimeout(2300); assert.equal(await mark(), null); assert.ok(!(await css()).includes('data-b5-page')); ok('and stay as Steam draws them when that is wanted');
  }),
];
// `PART=1/2` does every second job; a few pages at a time, because the processor draws them.
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number), queue = jobs.filter((_, i) => i % parts === part - 1);
await Promise.all([1, 2].map(async () => { for (let job; (job = queue.shift());) await job(); }));
console.log(`${n} passed`);
