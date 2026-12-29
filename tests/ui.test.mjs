// The theme used the way a person uses it: buttons in, what is on screen and what Steam was asked out.
// Every section opens its own page, so they run side by side. An optional argument picks sections by name.
import assert from 'node:assert/strict';
import { withPage } from './harness.mjs';

const look = () => {
  const text = (el, s) => el?.querySelector(s)?.textContent ?? null, panel = document.querySelector('.b5-panel[data-open=true]'), deep = document.querySelector('.b5-deep[data-open=true]'), blade = document.querySelector('.b5-blade[data-active=true]');
  const at = panel ?? deep ?? blade, row = at?.querySelector('.b5-list[data-focused=true] .b5-row[aria-selected=true]');
  return { blade: blade?.dataset.blade, title: text(deep ?? blade, '.b5-title'), page: !!deep, panel: panel?.dataset.side ?? null, panelTitle: panel?.querySelector('.b5-guide') ? 'Guide' : text(panel, '.b5-panel-title'), row: text(row, '.b5-row-label') ?? at?.querySelector('.b5-tile[data-on=true] span')?.textContent ?? at?.querySelector('[data-cell][aria-selected=true]')?.getAttribute('aria-label') ?? null,
    spot: at?.querySelector(':is(.b5-ad,.b5-banner,.b5-tray)[data-on=true]')?.className ?? null, legend: [...at?.querySelectorAll('.b5-legend span[data-btn]:not([data-off])') ?? []].map(e => `${e.dataset.btn} ${e.textContent}`).join(', '), value: text(row, '.b5-row-value'), on: row?.querySelector('.b5-switch')?.dataset.on ?? null, empty: text(at, '.b5-list-empty') };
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
    const web = async (blade, label, url) => { for (let i = 0; i < 12; i++) await press('up'); await reach(t, label); await press('a'); assert.match((await host.waitCall('nav:NavigateToSteamWeb', ++sites)).url, url, `${blade} > ${label}`); await host.setRoute('/library/home'); await see({ blade }); }; let sites = 0;
    for (const l of ['Spotlight', 'New Arrivals', 'Game Store']) await open('store', l, { title: l, row: /./ });
    for (const [l, u] of [['Video Store', /category1=992/], ['Redeem Code', /registerkey/], ['Account Management', /\/account\/$/]]) await web('store', l, u);
    await open('live', 'Friends', { title: 'Friends', row: /./ }); await web('live', 'Inside Xbox', /\/news\/$/); await reach(t, 'Chat and IM'); await press('a'); await host.waitCall('nav:NavigateToChat'); await host.setRoute('/library/home');
    await open('games', 'Games Library', { title: 'Games Library', row: /./ }); await open('games', 'Achievements', { title: 'Achievements', value: /\d+ \/ \d+/ }); await open('games', 'Played Games', { title: 'Played Games', row: /./ });
    await open('media', 'Music', { title: 'Music', value: /tracks/ }); await open('media', 'Pictures', { title: 'Pictures', row: /./ }); await open('media', 'Videos', { title: 'Videos', row: /./ });
    await web('media', 'Video Store', /category1=992/); await open('system', 'Dashboard Settings', { title: 'Dashboard Settings', row: 'Sounds' }); await web('system', 'Family Settings', /familymanagement/); await open('system', 'Active Downloads', { title: 'Active Downloads', row: /./ });
    for (const [label, op] of [['ThemeHub Options', 'openSettings'], ['Steam Home', 'showSteamHome']]) { for (let i = 0; i < 8; i++) await press('up'); await reach(t, label); await press('a'); await host.waitCall(op); await host.closeOverlay(); }
    for (let i = 0; i < 8; i++) await press('up'); for (const [label, path] of [['Console Settings', '/settings'], ['Memory', '/settings/storage'], ['Network Settings', '/settings/internet']]) { await reach(t, label); await press('a'); await page.locator(`[data-steam-page="${path}"]`).waitFor(); await host.setRoute('/library/home'); await see({ blade: 'system', row: label }); }
  }),
  library: () => use({}, async t => {
    const { press, see, host } = t, last = (await host.library()).filter(g => g.lastPlayed).sort((x, y) => y.lastPlayed - x.lastPlayed)[0];
    await press('right'); await reach(t, 'Played Games'); await press('a'); await see({ page: true, title: 'Played Games', row: last.name }, 'latest first:');
    await press('a'); assert.equal((await host.waitCall('activate')).appid, last.appid); await host.waitCall('launch'); await host.closeOverlay();
    await press('x'); await see({ page: true, title: last.name, row: /Game$/ }); await press('b'); await see({ title: 'Played Games', row: last.name });
    await press('y'); await see({ panel: 'right', panelTitle: last.name }); await press('b'); await see({ panel: null }); await press('b'); await see({ page: false, blade: 'games', row: 'Played Games' });
    await press('down'); await see({ spot: 'b5-banner' }, 'Xbox Originals:'); await press('down'); await see({ spot: 'b5-tray', legend: /y Options.*x Details.*a Play/ }, 'the tray:'); assert.match(await t.page.locator('.b5-blade[data-active=true] .b5-tray').innerText(), /^Open Tray/); await press('y'); await see({ panel: 'right' }); await press('b'); await see({ panel: null });
    await reach({ ...t, press: () => press('up') }, 'Games Library'); await press('a'); const all = await see({ title: 'Games Library', row: /./ });
    await press('right'); await see({ row: (await host.library()).map(g => g.name).sort((x, y) => x.localeCompare(y))[8] }, 'right jumps eight games on'); await press('left'); await see({ row: all.row }, 'and left back');
    const tab = () => t.page.locator('.b5-tabs [aria-selected=true]').innerText(); assert.equal(await tab(), 'All'); await press('r1'); await see({ row: /./ }); assert.equal(await tab(), 'Installed'); await press('l1'); assert.equal(await tab(), 'All'); await see({ row: all.row }, 'each tab keeps its place');
    await press('down', { times: 3 }); const third = await see({ row: /./ }); await press('x'); await see({ title: third.row }); await press('b'); await see({ title: 'Games Library', row: third.row }, 'back to the same game:');
  }),
  guide: () => use({}, async t => {
    const { press, see, host, page } = t;
    await press('steam'); await see({ panel: 'left', panelTitle: 'Guide', row: 'Messages', legend: 'y Xbox Dashboard, x Sign Out, b Back, a Select' }); assert.equal(await page.locator('[data-native-menu]').count(), 0, 'Steam\'s own menu stays shut');
    await press('left'); await see({ panel: 'left', blade: 'live' }, 'the blades behind keep still'); await press('steam'); await see({ panel: null }, 'the Steam button also closes it');
    await press('steam'); await press('qam'); await see({ panel: 'right', panelTitle: 'Quick Settings' }, 'the other button swaps panels'); await press('steam'); await see({ panel: 'left', row: 'Messages' });
    // three boxes beside each other, each with its own notices
    await page.waitForFunction(() => [...document.querySelectorAll('.b5-g-mail .b5-g-button b')].map(b => b.innerText).join() === '1,0,1');
    for (const [title, what] of [['Messages', /Juniper/], ['Friend Requests', null], ['Game Invites', /Marlowe/]]) { await see({ row: title }); await press('a'); await see(what ? { panelTitle: title, row: what } : { panelTitle: title, empty: /./ }); await press('b'); await see({ panelTitle: 'Guide', row: title }); await press('right'); }
    await see({ row: 'Game Invites' }, 'the last one is the end'); await press('down'); await see({ row: 'Chat and IM' }); await press('a'); await see({ panelTitle: 'Friends', row: /./ }); await press('b'); await see({ panelTitle: 'Guide', row: 'Chat and IM' });
    // music: only what works can be reached until something plays
    await press('down', { times: 2 }); await see({ row: 'Shuffle' }); await press('left'); await see({ row: 'Shuffle' }); await press('right'); await see({ row: 'Volume' }); await press('a'); await see({ panelTitle: 'Volume', row: 'Music', value: /%/ }); await press('right'); assert.ok((await host.settings()).musicVolume > 0); await press('b');
    await page.evaluate(() => window.__host.request('audio', { action: 'play', albumId: 'al-turbo', index: 0 })); await page.locator('.b5-g-music p', { hasText: 'Ignition' }).waitFor(); await see({ row: 'Volume' }); await press('left', { times: 5 }); await see({ row: 'Pause' }); await press('right', { times: 3 }); await see({ row: 'Next Track' }); await press('a'); await page.locator('.b5-g-music p', { hasText: 'Coast Road' }).waitFor();
    await press('left'); await see({ row: 'Stop' }); await press('a'); await page.locator('[data-cell=play][aria-label=Play]').waitFor(); await press('down'); await see({ row: 'Select Music' });
    await reach(t, 'Xbox 360'); await press('a'); await see({ panelTitle: 'Xbox 360', row: 'Dashboard' });
    for (const [label, title] of [['Friends', 'Friends'], ['Recent Games', 'Recent Games'], ['Active Downloads', 'Active Downloads'], ['Power', 'Power']]) { for (let i = 0; i < 9; i++) await press('up'); await reach(t, label); await press('a'); await see({ panelTitle: title, row: /./ }); await press('b'); await see({ panelTitle: 'Xbox 360', row: label }); }
    // power asks first
    await press('a'); await reach(t, 'Restart'); await press('a'); await see({ panelTitle: 'Restart?' }); await press('down'); await press('a'); await see({ panelTitle: 'Power' }, '"No" goes back:');
    assert.deepEqual((await host.calls('system:*')).map(c => c.op).filter(o => /Restart|Shutdown/i.test(o)), []); await press('a'); await see({ panelTitle: 'Restart?' }); await press('a'); await host.waitCall('system:RestartPC');
    // pages open in place of the panel, and Dashboard brings the blades back
    await see({ panel: null }); await press('steam'); await reach(t, 'Personal Settings'); await press('a'); await see({ panel: null, page: true, title: 'Dashboard Settings' }); await press('steam'); await see({ panel: 'left', row: 'Messages' }); await press('y'); await see({ panel: null, page: false });
    // X signs out: Steam's home, another account or the power, each asked for once more
    await press('x'); await see({ panel: 'left', panelTitle: 'Sign Out', row: 'Show Steam Home' }); await reach(t, 'Change Steam Account'); await press('a'); await see({ panelTitle: 'Change Account?', row: 'Yes, restart Steam' }); assert.equal((await host.calls('user:RestartToUserChooser')).length, 0); await press('a'); await host.waitCall('user:RestartToUserChooser');
    // and the way out to Steam's own menu
    await press('steam'); await reach(t, 'Xbox 360'); await press('a'); await reach(t, 'Steam Menu'); await press('a'); await page.locator('[data-native-menu=main]').waitFor(); await see({ panel: null });
  }),
  marketplace: () => use({}, async ({ press, see, host, page }) => {
    const pics = b => page.locator(`.b5-blade[data-blade=${b}] :is(.b5-ad-pic,.b5-strip-ad) img:first-child`), names = b => page.locator(`.b5-blade[data-blade=${b}] :is(.b5-ad-pic,.b5-strip-ad) b`).allInnerTexts();
    await pics('live').nth(1).waitFor(); assert.equal(await page.locator('.b5-blade[data-blade=live] .b5-row-badge + .b5-row-value').innerText(), '2');
    await press('down', { times: 4 }); await see({ spot: 'b5-banner' }); const [strip, advert] = await names('live'); await press('a'); await see({ page: true, title: strip, row: 'Buy Game' }, 'an advert opens that game\'s own page:'); await press('b'); await see({ page: false, spot: 'b5-banner' }); await press('down'); await see({ spot: 'b5-ad' }); await press('a'); await see({ title: advert, row: 'Buy Game' }); await press('b'); await see({ page: false, spot: 'b5-ad' }); await press('down'); await see({ spot: 'b5-tray' });
    await press('left'); await pics('store').nth(1).waitFor(); const all = [...await names('live'), ...await names('store')]; assert.equal(new Set(all.slice(0, 2)).size, 2); assert.equal(new Set(all.slice(2)).size, 2, 'two different games on a blade');
    for (const l of ['Spotlight', 'New Arrivals', 'Game Store', 'Video Store', 'Redeem Code', 'Active Downloads', 'Account Management']) { await see({ row: l, legend: 'x Sign Out, a Select' }); await press('down'); } await see({ spot: 'b5-ad' }); await press('down'); await see({ spot: 'b5-banner' });
    await press('up', { times: 9 }); await see({ row: 'Spotlight' }); await press('a'); const first = await see({ page: true, title: 'Spotlight', row: /./, legend: 'y Marketplace Home, x Add Microsoft Points, b Back, a Select' });
    const tab = () => page.locator('.b5-tabs [aria-selected=true]').innerText(); assert.equal(await tab(), 'Games'); assert.match(await page.locator('.b5-count').innerText(), /^1 of \d+$/); await page.locator('.b5-detail', { hasText: 'Rating: 81' }).waitFor(); assert.equal(await page.locator('.b5-detail header').innerText(), first.row);
    await press('right'); assert.equal(await tab(), 'Top Games'); await see({ row: /./ }); await press('r1'); assert.equal(await tab(), 'New Arrivals'); await press('left', { times: 3 }); assert.equal(await tab(), 'Games'); await see({ row: first.row });
    await press('x'); assert.match((await host.waitCall('nav:NavigateToSteamWeb', 1)).url, /addfunds/); await host.setRoute('/library/home'); await press('y'); await see({ page: false, blade: 'store' });
  }),
  'a game in the store': () => use({}, async t => {
    const { press, see, host, page } = t; await press('left'); await see({ row: 'Spotlight' }); await press('a'); const { row: name } = await see({ title: 'Spotlight', row: /./ });
    await press('a'); await see({ title: name, row: 'Buy Game', value: /\$/, legend: 'b Back, a Select' }); await page.locator('.b5-facts', { hasText: '81 of 100' }).waitFor(); assert.match(await page.locator('.b5-band').innerText(), new RegExp(name));
    await press('a'); assert.match((await host.waitCall('nav:NavigateToSteamWeb')).url, /\/app\/\d+/, 'buying is left to Steam'); await host.setRoute('/library/home'); await see({ title: name, row: 'Buy Game' });
    await reach(t, 'Watch Trailer'); await press('a'); await host.waitCall('playTrailer'); await host.closeOverlay(); await reach(t, 'Community'); await press('a'); assert.match((await host.waitCall('nav:NavigateToSteamWeb', 2)).url, /steamcommunity\.com\/app\/\d+/); await host.setRoute('/library/home');
    await press('up'); await see({ row: 'Pictures', value: '4' }); await press('a'); const at = () => page.locator('.b5-page .b5-head-info').innerText(), on = () => page.locator('.b5-shots img[data-on=true]').count();
    await page.locator('.b5-shots').waitFor(); assert.equal(await at(), '1 of 4'); await press('left'); assert.equal(await at(), '1 of 4'); await press('right', { times: 2 }); await press('a'); assert.equal(await at(), '4 of 4'); assert.equal(await on(), 1); await press('right'); assert.equal(await at(), '4 of 4');
    await press('b'); await see({ title: name, row: 'Pictures' }); await press('b'); await see({ title: 'Spotlight', row: name }); await press('b'); await see({ page: false, row: 'Spotlight' });
  }),
  'a game of yours': () => use({}, async t => {
    const { press, see, host, page } = t; await press('right'); await reach(t, 'Played Games'); await press('a'); const { row: name } = await see({ title: 'Played Games', row: /./ }), g = (await host.library()).find(x => x.name === name);
    await press('x'); await see({ title: name, row: 'Play Game' }); await page.locator('.b5-facts', { hasText: /Ready to Play[\s\S]*Time Played/ }).waitFor();
    assert.deepEqual(await page.locator('.b5-deep .b5-row-label').allInnerTexts(), ['Play Game', 'Achievements', 'Pictures', 'Watch Trailer', 'View in Store', 'Hide Game', 'Steam Game Page']);
    await press('a'); assert.equal((await host.waitCall('launch')).appid, g.appid); assert.equal((await host.calls('activate')).length, 0, 'starts it, whatever A is set to do elsewhere'); await host.closeOverlay();
    await reach(t, 'Achievements'); const { value } = await see({ value: /\d+ \/ \d+/ }); await press('a'); await see({ title: name, row: 'First Light' }); assert.equal((await host.waitCall('apps:GetMyAchievementsForApp')).gameid, g.gameid); assert.equal(await page.locator('.b5-count').innerText(), `1 of ${value.split(' / ')[1]}`);
    await press('b'); await see({ title: name, row: 'Achievements' }); await reach(t, 'Pictures'); await press('a'); assert.equal((await host.waitCall('openMedia')).appid, g.appid); await host.closeOverlay();
    await reach(t, 'View in Store'); await press('a'); assert.ok((await host.waitCall('nav:NavigateToSteamWeb')).url.includes(`/app/${g.appid}`)); await host.setRoute('/library/home');
    await reach(t, 'Hide Game'); await press('a'); assert.deepEqual(await host.waitCall('apps:SetAppHidden').then(({ appid, hidden }) => ({ appid, hidden })), { appid: g.appid, hidden: true }); await see({ row: 'Show in Library' }); await press('a'); await see({ row: 'Hide Game' });
    await reach(t, 'Steam Game Page'); await press('a'); assert.equal((await host.waitCall('nav:Navigate')).path, `/library/app/${g.appid}`); await host.setRoute('/library/home'); await press('b'); await see({ title: 'Played Games', row: name });
    // one that is not installed, and a game's achievements from the list of all of them
    await press('b'); await reach({ ...t, press: () => press('up') }, 'Achievements'); await press('a'); const { row: other } = await see({ title: 'Achievements', row: /./ }); await press('a'); await see({ title: other, row: 'First Light' }); await press('b'); await press('x'); await see({ title: other, row: /^(Play|Install) Game$/ });
  }),
  'a game is running': () => use({}, async t => {
    const { press, see, host, page } = t, g = (await host.library()).find(x => x.lastPlayed), app = { appid: g.appid, gameid: g.gameid, display_name: g.name }, tray = page.locator('.b5-blade[data-active=true] .b5-tray');
    assert.match(await tray.innerText(), /^Open Tray/);
    await host.setWindows(app, [{ id: 7, title: 'ModOrganizer', exe: 'ModOrganizer.exe' }, { id: 9, title: g.name, exe: 'game.exe' }]); await host.setRoute('/library/home');
    await page.waitForFunction(() => /^Now Playing/.test(document.querySelector('.b5-blade[data-active=true] .b5-tray')?.innerText)); assert.ok((await tray.innerText()).includes(g.name));
    await press('down', { times: 7 }); await see({ spot: 'b5-tray', legend: 'y Switch Windows, x Sign Out, a Resume' }); await press('a'); await host.waitCall('steam:NavigateToRunningApp'); assert.equal((await host.calls('launch')).length, 0, 'not started a second time'); await host.setRoute('/library/home');
    // its windows, the game itself on top
    const list = () => page.locator('.b5-panel[data-open=true] .b5-row-label').allInnerTexts(), want = ['Resume Game', g.name, 'ModOrganizer', 'Game Details', 'Exit Game', 'Xbox 360'];
    await press('y'); await see({ panel: 'right', panelTitle: g.name, row: 'Resume Game' }); await page.locator('.b5-panel[data-open=true] .b5-row', { hasText: 'ModOrganizer' }).waitFor(); assert.deepEqual(await list(), want);
    await reach(t, 'ModOrganizer'); await see({ value: 'In Front' }); await press('up'); await see({ row: g.name, value: 'Switch' }); await press('a'); assert.deepEqual(await host.waitCall('steam:SetFocusedAppWindowID'), { appid: g.appid, window: 9 }); await host.waitCall('steam:NavigateToRunningApp', 2); await host.setRoute('/library/home');
    // the Guide opens on the game; leaving it is asked for once more
    await see({ panel: null }); await press('steam'); await see({ panel: 'left', panelTitle: 'Guide', row: g.name }); await press('a'); await see({ panelTitle: g.name }); await reach(t, 'Exit Game'); await press('a'); await see({ panelTitle: 'Exit Game?' }); assert.equal((await host.calls('apps:TerminateApp')).length, 0); await press('a'); assert.equal((await host.waitCall('apps:TerminateApp')).gameid, g.gameid);
    await host.setWindows(null); await host.setRoute('/library/home'); await page.waitForFunction(() => /^Open Tray/.test(document.querySelector('.b5-blade[data-active=true] .b5-tray')?.innerText));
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
    await press('steam'); await reach(t, 'Personal Settings'); await press('a'); await see({ page: true, title: 'Dashboard Settings' });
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
      use({ query: { empty: 1 } }, async ({ press, see }) => { await press('down', { times: 2 }); await see({ row: 'Friends' }); await press('a'); await see({ empty: 'No friends to show.' }); await press('x'); await see({ empty: 'You have no messages.' }); }),
      use({ query: { fail: 1 } }, async ({ press, see }) => { await press('down', { times: 2 }); await see({ row: 'Friends' }); await press('a'); await see({ empty: /not available right now/ }); await press('b'); await press('steam'); await see({ panel: 'left', row: 'Messages' }); }),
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
  // WebGL on the page's own thread makes the page wait for the graphics chip, so a busy one would freeze the dashboard.
  'the light has to wait': async () => { await Promise.all(['silent', 'impossible'].map(kind => withPage({ init: `
    window.__asked = 0; const own = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (!/webgl/.test(k)) return own.call(this, k, ...a); window.__asked++; return null; };
    window.Worker = function () { ${kind === 'silent' ? 'this.postMessage = this.terminate = () => {};' : 'throw new Error("not allowed here");'} };` }, async ({ page, press }) => {
    const drawn = () => page.evaluate(() => [window.__asked, document.querySelectorAll('.b5-wash canvas:not([hidden])').length, document.querySelectorAll('.b5-drift').length > 0]);
    if (kind === 'impossible') { await page.locator('.b5-drift').first().waitFor({ state: 'attached' }); const [asked] = await drawn(); return assert.ok(asked > 0, 'without a worker the page tries it itself'); }
    await page.waitForTimeout(4000); assert.deepEqual(await drawn(), [0, 0, false], 'a worker that is slow to start: the page keeps its still background and leaves WebGL alone');
    await press('right'); await page.waitForTimeout(700); assert.equal((await page.evaluate(look)).blade, 'games');
  }))); },
  'coming and going': () => use({}, async ({ press, see, host, page }) => {
    // a game or a ThemeHub window in front: our panels stay out of the way and Steam's menu works
    await press('steam'); await see({ panel: 'left' }); await host.setBusy(true); await see({ panel: null }); await press('steam'); await page.locator('[data-native-menu=main]').waitFor(); await press('steam'); await host.setBusy(false);
    // pages ThemeHub opens itself wear the theme too
    let closed = 0; const game = (await host.library()).filter(g => g.installed && g.playtime && !g.shortcut)[0];
    for (const [place, title, row] of [['friends', 'Friends'], ['notifications', 'Messages'], ['downloads', 'Active Downloads'], ['library', 'Games Library'], ['store', 'Spotlight'], ['game', game.name, 'Play Game'], ['achievements', game.name, 'First Light']]) {
      await host.openPage(place, row && game.appid); if (row) await page.locator('.b5-page .b5-row-label', { hasText: row }).first().waitFor(); await page.locator('.b5-page .b5-title', { hasText: title }).last().waitFor(); assert.equal(await page.locator('[data-host-overlay]').count(), 0, `${place} is drawn by the theme`);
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
// PART=1/2 does half of them.
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number), names = Object.keys(SECTIONS).filter((n, i) => (process.argv[2] ? n.includes(process.argv[2]) : i % parts === part - 1)), queue = [...names], failed = [];
await Promise.all(Array.from({ length: parts > 1 ? 2 : 4 }, async () => { for (let n; (n = queue.shift());) await SECTIONS[n]().catch(e => failed.push(`${n}: ${String(e.message ?? e).slice(0, 700)}`)); }));
if (failed.length) { console.error(failed.join('\n\n')); process.exitCode = 1; } else console.log(`PASS ui: ${names.join(', ')}`);
