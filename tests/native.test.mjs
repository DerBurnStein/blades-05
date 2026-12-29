// What the theme does to Steam itself: names of Steam's classes, the menus' look, the launch screen and
// the list of open windows.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { root, withPage } from './harness.mjs';

const load = async (contents) => { const r = await build({ stdin: { contents, resolveDir: root, loader: 'ts' }, bundle: true, write: false, format: 'esm', external: ['react'], plugins: [{ name: 'stub', setup(b) { b.onResolve({ filter: /^(react|themehub\/native)$/ }, a => ({ path: a.path, namespace: 'x' })); b.onLoad({ filter: /.*/, namespace: 'x' }, () => ({ contents: 'export const useEffect=()=>{},useRef=()=>({}),useState=()=>[],useCallback=f=>f' })); } }] }); return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')); };
let n = 0; const ok = name => { n++; console.log('  ok', name); };
globalThis.CSS = { escape: s => s };
const { className, expand, gameFirst, likeness, skin } = await load(`export { className, expand } from './src/native/classes'; export { gameFirst, likeness } from './src/native/windows'; export { skin } from './src/native/skin';`);

{ // Taken from Steam's stylesheet of 22 December 2026.
  const real = { 'mainMenu Item': 'K8qCeOKfwRI-', 'quickAccess Menu': 'kJMfcnIo664-', 'quickAccess Tab': 'TjZx2D7-FNc-', 'dialog Field': 'kwxrGJQL5-4-', 'slider SliderHandle': '_1MCEBwX9aDk-', 'appRunning CurrentGameLogo': '_4PE5OS2tbGk-', 'glass Visible': 'qvzarh029jY-', 'footer BasicFooter': '_7byyHZsSfW4-' };
  for (const [k, v] of Object.entries(real)) assert.equal(className(...k.split(' ')), v, k);
  ok('Steam\'s class names are worked out correctly');
}
{
  const item = className('mainMenu', 'Item');
  assert.equal(expand('{mainMenu.Item}{color:red}', new Set([item])), `.${item}{color:red}`);
  assert.equal(expand('{mainMenu.Item}{color:red}', new Set(['other'])), null, 'an unknown name drops the whole part');
  globalThis.DFL = { quickAccessMenuClasses: { Tab: 'old-tab' } };
  assert.equal(expand('{quickAccess.Tab}{}', new Set(['old-tab'])), '.old-tab{}', 'Decky\'s table helps out'); delete globalThis.DFL;
  const file = f => `http://x/${f}`, all = skin({ menus: true, launch: true, brand: 'xbox' }, file, null), some = skin({ menus: true, launch: true, brand: 'plain' }, file, new Set(['nothing']));
  assert.deepEqual(all.missing, []); assert.ok(!/\{\w+\.\w+\}/.test(all.css), 'every name was filled in'); assert.ok(!/undefined|null|NaN/.test(all.css));
  assert.deepEqual(some.missing, ['Steam menu', 'bars', 'Quick Access', 'Friends tab']); assert.match(some.css, /b5-launch/); assert.match(some.css, /orb-plain\.svg/);
  assert.equal(skin({ menus: false, launch: false, brand: 'xbox' }, file, null).css, '');
  // What opens and closes Steam's menus, and what the game shows through, must stay Steam's.
  const { css } = all, menus = css.slice(0, css.indexOf('.b5-launch'));
  for (const bad of [/(^|[},])\s*(html|body|#popup_target|\.BasicUI)[^{]*\{/, /[;{](transition|display:(?!none)|visibility|position)/, /:has\(/, /backdrop-filter:(?!none)/]) assert.ok(!bad.test(menus.replace(/#s\)|data:[^)]*\)/g, '')), `menus contain ${bad}`);
  ok('a part of the menus is restyled completely or not at all');
}
{
  const W = { 1: { title: 'Mod Organizer 2', exe: 'ModOrganizer.exe' }, 2: { title: 'Fallout: New Vegas', exe: 'FalloutNV.exe' }, 3: { title: '', exe: 'x.exe' }, 4: { title: 'Heroic Games Launcher', exe: 'heroic' } }, info = id => W[id], game = 'Fallout: Tale of Two Wastelands';
  assert.deepEqual(gameFirst([1, 2], info, game, 2, 2), [2, 1]);
  assert.deepEqual(gameFirst([4, 3, 1, 2], info, game, 1, 1)[0], 2, 'the game leads although another window was chosen');
  assert.deepEqual(gameFirst([2, 1], info, game, 0, 1), [1, 2], 'with nothing chosen Steam marks the first as in front, so that one stays first');
  assert.deepEqual(gameFirst([1, 2], info, game, 0, 2), [2, 1]);
  assert.deepEqual(gameFirst([5, 6], () => ({ title: 'Untitled', exe: '' }), 'Some Game', 0, 0), [5, 6], 'no hint: Steam\'s order');
  assert.ok(likeness({ title: 'House Flipper Launcher', exe: '' }, 'House Flipper') < likeness({ title: 'House Flipper', exe: '' }, 'House Flipper'));
  assert.ok(likeness({ title: 'Console Wars', exe: '' }, 'Console Wars') > 0, 'a game that is named like a tool');
  ok('the game comes first in the list of windows');
}

const TTW = { appid: 3000000001, gameid: '12884901892000000000', display_name: 'Fallout: Tale of Two Wastelands' }, STEAM_GAME = { appid: 1000010, gameid: '1000010', display_name: 'A Steam game' };
const cover = page => page.locator('.b5-launch:not([data-off])').count(), style = page => page.evaluate(() => document.getElementById('blades05-steam')?.textContent ?? '');
const gone = (page, ms = 9000) => page.waitForFunction(() => !document.querySelector('.b5-launch'), null, { timeout: ms });
const route = page => page.evaluate(() => window.__host.route?.() ?? SteamUIStore.WindowStore.GamepadUIMainWindowInstance.m_history.location.pathname);
const prepare = page => page.evaluate(a => { window.appStore = { GetAppOverviewByGameID: id => a.find(x => x.gameid === id) }; }, [TTW, STEAM_GAME]);

await Promise.all([
  withPage({}, async ({ page, host }) => {
    await prepare(page); const start = g => host.startGame(g);
    await start(TTW); await page.waitForTimeout(60);
    assert.equal(await cover(page), 1, 'covers Steam\'s page at once'); assert.equal(await route(page), `/library/app/${TTW.appid}`);
    assert.match(await page.locator('.b5-launch').innerText(), /Tale of Two Wastelands/); assert.match(await style(page), /b5-launch/, 'dressed, although the menus are not looked up yet');
    const top = await page.evaluate(() => !!document.elementFromPoint(640, 400)?.closest('.b5-launch')); assert.ok(top, 'nothing of Steam is visible');
    // Steam's page must not get A while it is hidden.
    const leaked = await page.evaluate(() => { let seen = 0; document.body.addEventListener('vgp_onbuttondown', () => { seen++; }); for (const button of [1, 9, 27]) document.body.dispatchEvent(new CustomEvent('vgp_onbuttondown', { bubbles: true, cancelable: true, detail: { button } })); return seen; });
    assert.equal(leaked, 1, 'only the Steam button gets through');
    await host.setWindows(TTW, [{ id: 7, title: 'Fallout: New Vegas', exe: 'FalloutNV.exe' }]); await gone(page);
    ok('the launch screen covers Steam\'s page until the game\'s window opens');
    await host.setWindows(null);
    await page.waitForFunction(() => SteamUIStore.WindowStore.GamepadUIMainWindowInstance.m_history.location.pathname === '/library/home', null, { timeout: 5000 }).catch(() => assert.fail('the dashboard is not back after the game'));
    await page.waitForFunction(() => window.__host.roots() > 0); await page.waitForTimeout(300); ok('after the game the dashboard returns');

    for (const [name, act, home] of [
      ['a dialog', () => page.evaluate(() => { const d = document.createElement('div'); d.className = 'ModalPosition'; d.innerHTML = '<p>Sure?</p>'; document.body.append(d); })],
      ['an error', () => host.launchEvent('ShowError', 1, TTW.gameid, 'LaunchApp', 'no')], ['a cancelled launch', () => host.launchEvent('TaskChange', 1, TTW.gameid, 'LaunchApp', 'Cancelled')],
      ['a question', async () => { await page.evaluate(() => { window.__waitingForUI = true; }); await host.launchEvent('UserRequest', 1, TTW.gameid, 'LaunchApp', 'ShowInterstitials'); }],
      ['the Steam menu', () => page.keyboard.press('F1')],
      ['B', () => page.evaluate(() => document.body.dispatchEvent(new CustomEvent('vgp_onbuttondown', { bubbles: true, cancelable: true, detail: { button: 2 } }))), true],
    ]) {
      await host.setRoute('/library/home'); await page.waitForTimeout(60); await start(TTW); await page.waitForTimeout(80); assert.equal(await cover(page), 1, name);
      await act(); await gone(page); if (home) assert.equal(await route(page), '/library/home');
      await page.evaluate(() => { window.__waitingForUI = false; document.querySelectorAll('.ModalPosition').forEach(e => e.remove()); SteamUIStore.WindowStore.GamepadUIMainWindowInstance.MenuStore.CloseSideMenus(); });
      ok(`the launch screen gives way to ${name}`);
    }
    // A request that answers itself is no reason to leave, not even one that takes a second.
    const again = async g => { await host.setRoute('/library/home'); await page.waitForTimeout(60); return start(g); }, task = (n, g = TTW) => host.launchEvent('TaskChange', 1, g.gameid, 'LaunchApp', n);
    await again(TTW); await page.evaluate(() => { window.__waitingForUI = true; setTimeout(() => { window.__waitingForUI = false; }, 1000); }); await host.launchEvent('UserRequest', 1, TTW.gameid, 'LaunchApp', 'ShowInterstitials'); await page.waitForTimeout(2400); assert.equal(await cover(page), 1);
    // An empty dialog layer, or one that is not shown, asks nothing.
    await page.evaluate(() => { for (const css of ['', 'display:none']) { const d = document.createElement('div'); d.className = 'ModalPosition'; d.style.cssText = css; if (css) d.innerHTML = '<p>old</p>'; document.body.append(d); } }); await page.waitForTimeout(500); assert.equal(await cover(page), 1);
    await task('Failed'); await gone(page); await page.evaluate(() => document.querySelectorAll('.ModalPosition').forEach(e => e.remove()));
    // After an answer the start goes on, and Steam's page must not come back into view.
    await again(TTW); await page.evaluate(() => { const d = document.createElement('div'); d.className = 'ModalPosition'; d.innerHTML = '<p>Sure?</p>'; document.body.append(d); }); await gone(page);
    await task('ShowEula'); await page.waitForTimeout(500); assert.equal(await cover(page), 0, 'still asking'); await page.evaluate(() => document.querySelector('.ModalPosition').remove());
    await task('CreatingProcess'); await page.waitForTimeout(500); assert.equal(await cover(page), 1, 'covered again after the answer'); await task('Failed'); await gone(page); ok('the launch screen waits out questions and comes back after them');
    // A step that can be skipped.
    await again(TTW); await task('ProcessingShaderCache'); assert.match(await page.locator('.b5-launch').innerText(), /Preparing graphics[^]*Skip/); await page.evaluate(() => document.body.dispatchEvent(new CustomEvent('vgp_onbuttondown', { bubbles: true, cancelable: true, detail: { button: 1 } })));
    assert.equal((await host.calls('apps:ContinueGameAction')).at(-1)?.args.what, 'SkipShaders'); await task('CreatingProcess'); assert.ok(!/Skip/.test(await page.locator('.b5-launch').innerText())); await task('Failed'); await gone(page); ok('preparing graphics can be skipped');
    // Started from Steam's own library: Steam's business.
    await host.setRoute('/library'); await page.waitForTimeout(1700); await start(TTW); await page.waitForTimeout(500); assert.equal(await cover(page), 0); ok('games started from Steam\'s own pages are left alone');
    // Steam games have ThemeHub's own screen too, but it leaves whenever Steam checks something. Ours is there from start to end.
    await page.evaluate(() => { const d = document.createElement('div'); d.className = 'dht-launch'; d.textContent = 'theirs'; document.body.append(d); }); await again(STEAM_GAME); await page.waitForTimeout(100); assert.equal(await cover(page), 1); assert.equal(await page.locator('.dht-launch').isVisible(), false, 'one screen, not two');
    const heard = await page.evaluate(() => { let n = 0; document.body.addEventListener('vgp_onbuttondown', () => { n++; }); for (const button of [1, 4]) document.body.dispatchEvent(new CustomEvent('vgp_onbuttondown', { bubbles: true, cancelable: true, detail: { button } })); return n; }); assert.equal(heard, 0);
    for (const t of ['UpdatingAppInfo', 'ShowInterstitials', 'SynchronizingCloud', 'ShowStreamingEncoderConfig', 'CreatingProcess']) { await page.evaluate(() => document.querySelector('.dht-launch')?.remove()); await task(t, STEAM_GAME); await page.waitForTimeout(120); assert.equal(await cover(page), 1, t); }
    // Steam lists it as running long before it does, and a splash screen comes and goes.
    const starting = { ...STEAM_GAME, display_status: 1 }; await host.setWindows(starting); await page.waitForTimeout(700); assert.equal(await cover(page), 1, 'only starting');
    await host.setWindows(starting, [{ id: 5, title: 'Splash', exe: 'splash.exe' }]); await page.waitForTimeout(700); await host.setWindows(starting); await page.waitForTimeout(1800); assert.equal(await cover(page), 1, 'the splash screen has gone again'); assert.equal(await route(page), `/library/app/${STEAM_GAME.appid}`);
    await host.setWindows({ ...STEAM_GAME, display_status: 4 }, [{ id: 6, title: 'A Steam game', exe: 'game.exe' }]); await gone(page); assert.equal(await route(page), '/apprunning'); ok('Steam\'s "Starting launch" page is never seen, for Steam games too');
    await host.setWindows(null); await page.waitForTimeout(300);
  }),
  withPage({}, async ({ page, host }) => {
    await prepare(page); await page.waitForFunction(id => document.getElementById('blades05-steam')?.textContent.includes(id), `.${className('mainMenu', 'Menu')}`, { timeout: 20000 }); ok('Steam\'s menus are dressed');
    const id = await page.evaluate(() => window.__host.settings().activeTheme);
    const wait = (has, what) => page.waitForFunction(h => !!document.getElementById('blades05-steam') === h, has, { timeout: 15000 }).catch(() => assert.fail(what)); // the theme looks 2.5 s after it starts; a busy PC needs longer
    await host.setSettings({ activeTheme: 'x360:blades' }); await wait(false, 'another theme: ours must be gone');
    await host.setSettings({ activeTheme: id }); await host.unmount(); await host.remount(); await wait(true, 'back again');
    await host.setSettings({ enabled: false }); await wait(false, 'ThemeHub off: ours must be gone'); await host.setSettings({ enabled: true }); ok('another theme or ThemeHub switched off: no trace left');
    await host.unmount(); await host.remount(); await wait(true, 'back again'); await host.unmount(); await page.waitForTimeout(2600); assert.ok(await style(page), 'in a game the dashboard may be gone, the menus stay dressed'); ok('the menus keep their look while a game runs');
    await page.evaluate(() => document.getElementById('blades05-steam').remove()); await wait(true, 'a new Steam window is dressed within two seconds');
    await host.setSettings({ frameData: { [id]: { steamMenus: false } } }); await page.waitForTimeout(2300); const css = await style(page); assert.ok(css && !css.includes(className('mainMenu', 'Menu'))); assert.match(css, /b5-launch/);
    await host.setSettings({ frameData: { [id]: { steamMenus: false, steamPages: false, gamePanels: false, launchScreen: false } } }); await wait(false, 'all off: nothing left'); ok('every part can be switched off');
  }),
  withPage({}, async ({ page, host }) => {
    const win = [{ id: 11, title: 'Mod Organizer 2', exe: 'ModOrganizer.exe' }, { id: 12, title: 'Fallout: New Vegas', exe: 'FalloutNV.exe' }], ids = async () => (await host.windowList(TTW.appid)).ids;
    await host.setWindows(TTW, win, 12); await page.waitForTimeout(150); assert.deepEqual(await ids(), [12, 11]);
    await host.setWindows(TTW, win, 11); await page.waitForTimeout(150); assert.deepEqual(await ids(), [11, 12], 'the marker stays on the window that is in front');
    await page.evaluate(a => SteamUIStore.WindowStore.SetFocusedAppWindowID(a, 11), TTW.appid); await host.setWindows(TTW, win, 11); await page.waitForTimeout(150); assert.deepEqual(await host.windowList(TTW.appid), { ids: [12, 11], chosen: 11 }); ok('Steam\'s own list of windows gets the game first');
  }),
]);
console.log(`${n} passed`);
