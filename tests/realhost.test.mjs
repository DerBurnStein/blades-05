// The installed package inside ThemeHub's own browser preview: its real Hub, Home, NativeLayout,
// ThemeRoot, Stage, settings and page services. Nothing here knows the theme's class names or texts.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { serveThemeFiles } from '../preview/serve.mjs';
import { launchChrome, root, savePng, watch } from './harness.mjs';
import { fakeSteamScript, startThemeHub } from './lib/realhost.mjs';
import { install, zips } from './lib/themehub.mjs';

const { dist, zip, catalog } = await zips();
const report = install('install-realhost', [zip, catalog, dist]);
const { result: { themeId: id }, folder } = report.installed['blades-05'], name = report.offered.themes[0].name;
const files = await serveThemeFiles({ [id]: folder });
const hub = await startThemeHub({ base: files.base, themes: [report.listed[id]], sources: [report.after] });
const chrome = await launchChrome();
const out = resolve(root, 'out/realhost');

try {
  const context = await chrome.newContext({ viewport: { width: 1280, height: 800 } }), page = await context.newPage(), errors = watch(page);
  page.setDefaultTimeout(8000);
  // The Hub fetches the card's picture from the repository. It is not published here, so the address is answered with
  // the file it stands for; a catalog that points anywhere else still fails.
  const cards = [], card = /^https:\/\/raw\.githubusercontent\.com\/preview-tester\/blades-05\/main\/(package\/[\w./-]+)$/;
  await page.route(card, r => { const file = card.exec(r.request().url())[1]; cards.push(file); return r.fulfill({ path: resolve(root, file) }); });
  await page.addInitScript(await fakeSteamScript());

  const settings = () => page.evaluate(() => window.__getThemeSettings());
  const saved = async () => JSON.stringify((await settings()).frameData?.[id] ?? null);
  /** The words presented to the user. Parts drawn in advance off-screen are marked aria-hidden and do not count. */
  const text = () => page.evaluate(() => {
    const top = document.querySelector('.dht-root[data-dht-theme="native"]'), words = []; if (!top) return '';
    const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) { const e = walk.currentNode.parentElement; if (e.tagName !== 'STYLE' && !e.closest('[aria-hidden="true"]') && e.checkVisibility({ visibilityProperty: true })) words.push(walk.currentNode.data); }
    return words.join('\n');
  });
  const markup = () => page.evaluate(() => document.querySelector('.dht-root[data-dht-theme="native"]')?.innerHTML ?? '');
  const press = async (key, times = 1) => { for (let i = 0; i < times; i++) { await page.keyboard.press(key); await page.waitForTimeout(30); } };
  const shot = file => savePng(page, resolve(out, `${file}.png`));
  const steam = (what, ...args) => page.evaluate(([w, a]) => { const v = window.__steam[w]; return typeof v === 'function' ? v(...a) : v; }, [what, args]);
  const bar = label => page.evaluate(l => { const b = [...document.querySelectorAll('#bar button')].find(x => x.textContent.trim().replace(/^\d+\. /, '') === l); if (!b) throw new Error(`ThemeHub's preview has no "${l}" button, only: ${[...document.querySelectorAll('#bar button')].map(x => x.textContent.trim()).join(' / ')}`); b.click(); }, label);
  const alerts = () => page.locator('[role="alert"]').allInnerTexts();
  /** Runs `act` and waits until what `read` returns is different. */
  const changes = async (what, read, act) => {
    const before = await read(); await act();
    for (let i = 0; i < 60; i++) { if (await read() !== before) return; await page.waitForTimeout(50); }
    assert.fail(`${what}: nothing changed`);
  };
  const themed = async () => {
    await page.waitForFunction(() => document.querySelector('.dht-root[data-dht-theme="native"]')?.innerText.trim().length > 20 && !document.querySelector('[data-theme-loading]'), null, { timeout: 15000 })
      .catch(async () => assert.fail(`the theme did not mount. ThemeHub shows: ${(await alerts()).join(' ') || (await page.locator('body').innerText()).slice(0, 300)}`));
    assert.deepEqual(await alerts(), []);
  };

  // ── ThemeHub's own way in: Hub > Your themes > the card > Activate ──
  await page.goto(hub.url());
  await page.locator('.dht-root[data-dht-theme="ps4"]').waitFor();
  await bar('Hub');
  await page.getByRole('tab', { name: /Your themes/ }).click();
  await page.getByRole('button', { name }).first().click();
  await page.getByRole('button', { name: /^Activate/ }).click();
  await themed();
  const s = await settings();
  assert.deepEqual([s.enabled, s.theme, s.activeTheme], [true, 'native', id]);
  await page.waitForTimeout(700); await shot('1-home');

  // the theme fills ThemeHub's stage and its files (font, sounds, script) came from the installed folder
  const box = await page.evaluate(() => { const r = document.querySelector('.dht-root[data-dht-theme="native"]').getBoundingClientRect(); return [r.width, r.height]; });
  assert.deepEqual(box, [1280, 800]);
  const loaded = await page.evaluate(base => performance.getEntriesByType('resource').filter(r => r.name.startsWith(base)).map(r => r.name), files.base);
  assert.ok(loaded.some(u => u.endsWith('/native.js')), 'native.js was not loaded from the package');

  // ── buttons, through ThemeHub's own input layer ──
  const home = await text();
  await changes('right', text, () => press('ArrowRight'));
  await page.waitForTimeout(500); await shot('2-next-blade');
  await changes('left', text, () => press('ArrowLeft'));
  await page.waitForTimeout(500);
  await changes('R1', text, () => press('e'));
  await changes('L1', text, () => press('q'));
  await changes('down', markup, () => press('ArrowDown'));
  await changes('up', markup, () => press('ArrowUp'));

  // ── the Steam and "..." buttons open the theme's panels, not Steam's menus ──
  for (const [key, side] of [['F1', 'left'], ['F2', 'right']]) {
    await changes(`${key} opens a panel`, text, () => press(key));
    assert.equal(await steam('openMenu'), 0, `${key} opened Steam's own menu`);
    await page.waitForTimeout(500); await shot(`3-panel-${side}`);
    await changes(`B closes the ${side} panel`, text, () => press('Escape'));
    await page.waitForTimeout(400);
  }

  // ── pages ThemeHub opens itself are the theme's, not ThemeHub's fallback: a second copy of its root element appears ──
  const rootClass = await page.evaluate(() => [...document.querySelectorAll('.dht-root[data-dht-theme="native"] [class]')].map(e => String(e.className).split(' ')[0]).find(c => c && !c.startsWith('dht-')));
  assert.ok(rootClass, 'the theme has no element with a class of its own');
  const copies = () => page.evaluate(c => document.getElementsByClassName(c).length, rootClass), alone = await copies();
  for (const place of ['library', 'friends', 'downloads']) {
    await changes(`page ${place}`, copies, () => page.evaluate(p => window.__openDestination({ place: p }), place));
    await page.waitForTimeout(500); await shot(`4-page-${place}`);
    assert.deepEqual(await alerts(), [], `page ${place}`);
    await changes(`B closes the page ${place}`, copies, () => press('Escape'));
    assert.equal(await copies(), alone);
  }

  // ── under a ThemeHub overlay (home.busy) the Steam button is Steam's own ──
  await bar('Hub'); await page.getByRole('dialog', { name: 'Hub' }).waitFor();
  await press('F1'); assert.equal(await steam('openMenu'), 1, 'the theme took the Steam button while the Hub was open'); await press('F1');
  await press('Escape'); await page.getByRole('dialog', { name: 'Hub' }).waitFor({ state: 'detached' });
  await themed();

  // ── a preference is saved in ThemeHub's settings ──
  const before = await saved();
  const path = await changeAPreference();
  assert.ok(path && await saved() !== before, 'no preference could be changed with the buttons');
  await shot('5-preference');
  const kept = await saved();

  // ── away and back ──
  await bar('PS4'); await page.locator('.dht-root[data-dht-theme="ps4"]').waitFor(); await page.waitForTimeout(400);
  assert.deepEqual(await steam('patchedMenuMethods'), [], 'the theme left its hooks on Steam\'s MenuStore');
  assert.deepEqual(Object.entries(await steam('listeners')).filter(([, n]) => n), [], 'the theme left Steam listeners behind');
  await press('F1'); assert.equal(await steam('openMenu'), 1, 'the Steam button is Steam\'s own again'); await press('F1'); assert.equal(await steam('openMenu'), 0);
  assert.equal(await saved(), kept);
  await shot('6-away');
  await bar(name); await themed(); await page.waitForTimeout(700); await shot('7-back');
  assert.equal(await saved(), kept, 'the saved preference was lost');
  await changes('right after coming back', text, () => press('ArrowRight'));

  // Pictures of ThemeHub's own sample games: logo files left out of this checkout, and Steam's CDN, which the tests block.
  const samples = /\/preview\/real-game-logos\/|https:\/\/[\w.]+\.steamstatic\.com\/steam\/apps\//;
  assert.ok(cards.length, 'the Hub showed no picture for the theme');
  assert.deepEqual(errors.filter(e => !samples.test(e) && !card.test(e.replace(/^outside request: /, ''))), [], 'the page reported errors');
  console.log(`PASS realhost: ThemeHub ${report.themeHub} activates the installed package from its Hub, mounts it in its real NativeLayout, passes buttons, opens 3 of its pages, saves a preference (${path.join(' > ')}), lets go of Steam on leaving and brings it back`);

  /** Opens pages with X and Y and tries A and Right on their rows, one level deep, until a press changes what the theme saved. */
  async function changeAPreference() {
    const start = await saved(), until = Date.now() + 30000, done = async () => await saved() !== start;
    const rows = async (depth, trail) => {
      for (let row = 1; row <= 14 && Date.now() < until; row++) {
        await page.waitForTimeout(150); // details beside the list follow a moment later
        const here = await text();
        await press('Enter'); if (await done()) return [...trail, `A on row ${row}`];
        if (trail.length) { await press('ArrowRight'); if (await done()) return [...trail, `Right on row ${row}`]; }
        await page.waitForTimeout(150);
        if (await text() !== here) {
          const found = depth > 0 && await rows(depth - 1, [...trail, `row ${row}`]);
          if (found) return found;
          await press('Escape'); await page.waitForTimeout(350);
        }
        const was = await markup(); await press('ArrowDown'); if (await markup() === was) break;
      }
      return undefined;
    };
    const turn = async key => { const was = await text(); await press(key); await page.waitForTimeout(450); return await text() !== was; };
    const tryHere = async blade => {
      for (const key of ['x', 'y']) {
        const here = await text();
        await press(key); await page.waitForTimeout(350);
        if (await text() === here) continue;
        const found = await rows(1, [`blade ${blade}`, key.toUpperCase()]); if (found) return found;
        await press('Escape'); await page.waitForTimeout(350);
      }
      return undefined;
    };
    // the blade it starts on, then all of them from the left
    const first = await tryHere('it starts on'); if (first) return first;
    while (await turn('q'));
    for (let blade = 1; Date.now() < until; blade++) { const found = await tryHere(blade); if (found) return found; if (!await turn('e')) break; }
    return undefined;
  }
} finally { await chrome.close(); hub.close(); files.close(); }
