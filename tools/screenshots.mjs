// Pictures for the README and the ThemeHub card, taken from the preview (its games are made up).
//   node tools/screenshots.mjs [name ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, withPage } from '../tests/harness.mjs';

const SHOTS = { live: ['down'], preview: ['down'], marketplace: ['left'], games: ['right', 'down', 'down', 'down'], media: ['right', 'right', 'down'], system: ['right', 'right', 'right', 'down'],
  library: ['right', 'down', 'a', 'down', 'down'], friends: ['down', 'down', 'a', 'down'], guide: ['steam'], game: ['right', 'down', 'a', 'x'], 'store-game': ['left', 'a', 'a'], spotlight: ['left', 'a'], 'quick-settings': ['qam', 'down', 'down'], sounds: ['steam', 'down', 'down', 'a', 'a', 'down', 'down'] };
/** Over a running game with two windows. */
const IN_GAME = { 'in-game-guide': ['steam'], 'in-game-windows': ['steam', 'a'], 'in-game-quick-settings': ['qam', 'down', 'down'] };
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys({ ...SHOTS, ...IN_GAME }), queue = [...names], out = resolve(root, 'docs/screenshots');
mkdirSync(out, { recursive: true });
await Promise.all(Array.from({ length: 3 }, async () => { for (let n; (n = queue.shift());) await withPage({ viewport: { width: 1280, height: n === 'preview' ? 720 : 800 }, query: { avatar: 1 } }, async ({ page, host, press }) => {
  // Everything that ends has ended, and a dozen frames were drawn after that.
  const still = () => page.evaluate(async () => { const frame = () => new Promise(requestAnimationFrame);
    for (let calm = 0; calm < 12;) { await frame(); calm = document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity) ? 0 : calm + 1; } });
  await page.waitForTimeout(5000); // past the "signed in" message
  if (IN_GAME[n]) {
    const g = (await host.games())[2], app = { appid: g.appid, gameid: String(g.appid), display_name: g.name };
    await host.setWindows(app, [{ id: 7, title: g.name, exe: 'game.exe' }, { id: 5, title: 'Mod Organizer 2', exe: 'ModOrganizer.exe' }], 7); await host.setRoute('/apprunning');
    await page.waitForSelector('#blades05-panels .b5-panel[data-side=right][data-warm=true]', { state: 'attached' }); await page.waitForTimeout(1500);
    await page.addStyleTag({ content: '[data-steam-page]{font-size:0!important}' });
  }
  for (const k of SHOTS[n] ?? IN_GAME[n]) { await press(k); await page.waitForTimeout(1400); await still(); }
  await page.waitForTimeout(500); await still(); writeFileSync(n === 'preview' ? resolve(root, 'package/assets/preview.png') : resolve(out, `${n}.png`), await page.screenshot());
}); }));
console.log(names.join(', '));
