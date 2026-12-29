// Pictures for the README and the ThemeHub card, taken from the preview (its games are made up).
//   node tools/screenshots.mjs [name ...]
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, withPage } from '../tests/harness.mjs';

const SHOTS = { live: ['down'], preview: ['down'], marketplace: ['left'], games: ['right', 'down', 'down', 'down'], media: ['right', 'right', 'down'], system: ['right', 'right', 'right', 'down'],
  library: ['right', 'down', 'a', 'down', 'down'], friends: ['down', 'down', 'a', 'down'], guide: ['steam'], game: ['right', 'down', 'a', 'x'], 'store-game': ['left', 'a', 'a'], spotlight: ['left', 'a'], 'quick-settings': ['qam', 'down', 'down'], sounds: ['steam', 'down', 'down', 'a', 'a', 'down', 'down'] };
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SHOTS), queue = [...names], out = resolve(root, 'docs/screenshots');
mkdirSync(out, { recursive: true });
await Promise.all(Array.from({ length: 3 }, async () => { for (let n; (n = queue.shift());) await withPage({ viewport: { width: 1280, height: n === 'preview' ? 720 : 800 }, query: { avatar: 1 } }, async ({ page, press }) => {
  // Everything that ends has ended, and a dozen frames were drawn after that.
  const still = () => page.evaluate(async () => { const frame = () => new Promise(requestAnimationFrame);
    for (let calm = 0; calm < 12;) { await frame(); calm = document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity) ? 0 : calm + 1; } });
  await page.waitForTimeout(5000); // past the "signed in" message
  for (const k of SHOTS[n]) { await press(k); await page.waitForTimeout(1400); await still(); }
  await page.waitForTimeout(500); await still(); writeFileSync(n === 'preview' ? resolve(root, 'package/assets/preview.png') : resolve(out, `${n}.png`), await page.screenshot());
}); }));
console.log(names.join(', '));
