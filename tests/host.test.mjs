// The preview host itself, checked with the small fixture theme: buttons, settings, pages,
// services, fake Steam menus, library sizes, unmounting. If this fails, distrust the other tests.
import assert from 'node:assert/strict';
import { withPage } from './harness.mjs';

const entry = 'tests/fixtures/theme.tsx';
const text = (page, sel) => page.locator(sel).innerText();

await withPage({ entry, allow: /404.*\.hidden/ }, async ({ page, host, press }) => {
  // buttons
  for (const btn of ['up', 'down', 'left', 'right', 'x', 'menu', 'r1', 'b']) { await press(btn); assert.equal(await text(page, '#last'), btn); }
  assert.equal((await host.calls('steam:back')).length, 1, 'B the theme did not take goes to Steam');
  await press('l2'); assert.equal(await text(page, '#last'), 'b', 'L2/R2 belong to the host');
  await press('left', { times: 3 }); await press('right', { hold: 3 });
  assert.equal(await text(page, '#last'), 'right*', 'a held key repeats');
  assert.equal(await text(page, 'h1'), (await host.games())[4].name);
  assert.deepEqual(await host.hints(), { a: 'Play', b: 'Back' });
  // saved data and services
  assert.deepEqual(await host.saved(), { count: 1 }); await press('x'); assert.equal(await text(page, '#count'), '2');
  await page.waitForFunction(() => document.querySelector('#text').textContent === '9 friends');
  // files come from another origin and can be fetched
  const asset = await text(page, '#asset');
  assert.notEqual(new URL(asset).origin, new URL(page.url()).origin);
  assert.equal(await page.evaluate(u => fetch(u).then(r => r.json()).then(j => j.schema), asset), 1);
  assert.equal(await page.evaluate(u => fetch(u.replace('theme.json', '.hidden')).then(r => r.status), asset), 404);
  // launch, own page, host page
  await press('a'); await host.waitCall('launch'); assert.equal(await text(page, '#busy'), 'true');
  await page.waitForFunction(() => document.querySelector('#busy').textContent === 'false');
  await press('y'); await page.locator('#page').waitFor(); assert.equal(await text(page, '#busy'), 'true');
  await press('b'); await page.locator('#page').waitFor({ state: 'detached' });
  await press('l1'); await page.locator('[data-host-overlay=store]').waitFor(); await press('b'); await page.locator('[data-host-overlay]').waitFor({ state: 'detached' });

  // Steam's menus
  await press('steam'); assert.equal(await page.locator('[data-native-menu=main]').innerText(), 'NATIVE STEAM MENU');
  await press('right'); assert.equal(await text(page, '#last'), 'l1', 'an open native menu keeps the input');
  await press('steam'); assert.equal(await page.locator('[data-native-menu]').count(), 0);
  await press('qam'); await page.locator('[data-native-menu=qam]').waitFor(); await press('b'); assert.equal(await host.openMenu(), 0);
  await page.evaluate(() => window.DFL.Navigation.OpenQuickAccessMenu(7)); assert.match(await page.locator('[data-native-menu=qam]').innerText(), /tab 7/); await press('b');
  assert.deepEqual((await host.calls('steam:*')).map(c => c.op).filter(op => op !== 'steam:PlayNavSound').slice(-3), ['steam:OpenQuickAccessMenu', 'steam:OpenSideMenu', 'steam:CloseSideMenus']);
  assert.deepEqual(await host.patchedMenuMethods(), []);
  const fresh = await page.evaluate(() => { const at = () => window.SteamUIStore.WindowStore.GamepadUIMainWindowInstance, before = at(); window.__host.replaceMenuStore(); return [before !== at(), before.MenuStore !== at().MenuStore, window.DFL.Router.WindowStore === window.SteamUIStore.WindowStore, Object.hasOwn(at().MenuStore, 'OpenMainMenu')]; });
  assert.deepEqual(fresh, [true, true, true, false]);
  // routes
  await page.evaluate(() => window.DFL.Navigation.Navigate('/settings')); await page.locator('[data-steam-page="/settings"]').waitFor();
  await press('b'); assert.equal(await page.locator('[data-steam-page]').count(), 0);

  // system
  const sys = await page.evaluate(async () => {
    const S = window.SteamClient.System, got = [], next = () => new Promise(r => setTimeout(r, 60));
    const regs = [S.Display.RegisterForBrightnessChanges(x => got.push(x.flBrightness)), S.Audio.RegisterForDeviceVolumeChanged((...a) => got.push(a)), S.RegisterForBatteryStateChanges(x => got.push(x.flLevel))];
    await next(); S.Display.SetBrightness(0.2); const { vecDevices, activeOutputDeviceId } = await S.Audio.GetDevices(); S.Audio.SetDeviceVolume(activeOutputDeviceId, 1, 0.9);
    const during = window.__host.listeners(); regs.forEach(r => r.unregister()); S.SuspendPC();
    return { got, during, after: window.__host.listeners(), out: vecDevices.find(d => d.id === activeOutputDeviceId).flOutputVolume };
  });
  assert.deepEqual(sys, { got: [0.55, 0.72, 0.2, [11, 1, 0.9]], during: { brightness: 1, volume: 1, battery: 1 }, after: { brightness: 0, volume: 0, battery: 0 }, out: 0.62 });
  assert.equal((await host.calls('system:SuspendPC')).length, 1);

  // leaving and coming back
  await host.switchTheme(); assert.equal(await host.roots(), 0);
  assert.deepEqual(await page.evaluate(() => window.__fixture), { mounts: 1, cleaned: false, disposed: true }, 'dispose() comes before the effects are cleaned up, as in ThemeHub');
  await host.remount(); assert.equal(await page.evaluate(() => window.__fixture.mounts), 2); assert.equal(await text(page, '#count'), '2', 'saved data survives');
});

// library: size, awkward entries, every artwork that should load does
await withPage({ entry }, async ({ page, host }) => {
  assert.equal((await host.games()).length, 24);
  const art = await page.evaluate(async () => {
    const games = window.__host.library(), kinds = ['portrait', 'landscape', 'hero', 'logo'], out = { none: 0, broken: 0, second: 0, bad: [] };
    const ok = src => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = src; });
    for (const g of games) {
      const all = kinds.flatMap(k => g.art[k]); if (!all.length) { out.none++; continue; }
      const p = await Promise.all(g.art.portrait.map(ok)); if (p.length && !p.includes(true)) out.broken++; if (p.length > 1 && !p[0] && p.at(-1)) out.second++;
      for (const k of kinds) for (const src of g.art[k].filter(s => s.startsWith('data:'))) if (!await ok(src)) out.bad.push(`${g.name} ${k}`);
    }
    return out;
  });
  assert.deepEqual(art, { none: 1, broken: 1, second: 2, bad: [] });
});
for (const [games, shown] of [[0, 0], [2000, 400]]) await withPage({ entry, query: { games } }, async ({ host }) => assert.equal((await host.games()).length, shown));
await withPage({ entry, query: { fail: 'friends' } }, async ({ page, press }) => { await press('menu'); await page.waitForFunction(() => /told to fail/.test(document.querySelector('#text').textContent)); });
await withPage({ entry, viewport: { width: 1920, height: 1080 } }, async ({ page }) => assert.deepEqual(await page.locator('[data-host-stage]').evaluate(e => [e.offsetWidth, e.offsetHeight, Math.round(e.getBoundingClientRect().width)]), [1280, 720, 1920]));
const gl = page => page.evaluate(() => ['webgl', 'webgl2', '2d'].map(k => !!document.createElement('canvas').getContext(k)));
await withPage({ entry }, async ({ page }) => assert.deepEqual(await gl(page), [true, true, true]));
await withPage({ entry, query: { nogl: 1 } }, async ({ page }) => assert.deepEqual(await gl(page), [false, false, true]));
// only the known missing files are forgiven
await withPage({ entry, allow: /move\.wav/ }, async ({ page, errors }) => {
  await page.evaluate(async base => { for (const f of ['error', 'move']) await fetch(`${base}/sounds/blades/${f}.wav`); }, (await text(page, '#asset')).replace(/\/theme\.json$/, ''));
  await page.waitForTimeout(50); assert.equal(errors.length, 1); assert.match(errors[0], /move\.wav/);
});
console.log('PASS preview host: buttons, repeat, saved data, services, assets, pages, native menus, routes, system calls, leaving and returning, library sizes, artwork, WebGL on and off');
